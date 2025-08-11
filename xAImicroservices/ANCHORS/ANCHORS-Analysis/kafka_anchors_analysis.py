import atexit
import datetime
import gc
import json
import linecache
import signal
import sys
import time
import traceback
from collections import defaultdict
from threading import Thread, Lock

import gridfs
import paho.mqtt.client as mqtt
from bson import ObjectId
from confluent_kafka import Consumer, TopicPartition

from anchors_analysis import AnchorsTabularAnalysis
from config import Config
from DBConnection import DBConnection
from logservice import LogService

number_of_current_analyses_lock = Lock()
number_of_current_analyses = 0

db_lock = Lock()

offset_lock = Lock()
processed_offsets = defaultdict(set)


def commit_offsets(partition):
    offsets = processed_offsets[partition]

    if not offsets:
        return

    min_offset = min(offsets)
    max_offset = max(offsets)
    commit_offset = min_offset

    for i in range(min_offset, max_offset + 1):
        if i not in offsets:
            break
        commit_offset = i + 1

    if commit_offset > min_offset:
        print(f"Committing offset {commit_offset} for partition {partition}")
        consumer.commit(offsets=[TopicPartition(config.KAFKA_TOPIC, partition, commit_offset)])
        processed_offsets[partition] = {o for o in offsets if o >= commit_offset}


def signal_handler(signum, frame):
    print("CLEANING...")
    consumer.close()
    client.disconnect()
    sys.exit(0)

def handle_error(analyse_id, client, config, error_message, error_traceback, log_service):
    error_message_for_front = {'analyseId': analyse_id, 'message': error_message}
    log_service.send_message_to_kafka('ERROR', error_traceback)
    client.publish(config.MQTT_TOPIC_PUBLISH_ERROR, json.dumps(error_message_for_front), qos=2)
    log_service.send_message_to_kafka('INFO', "Error message to MQTT published...")


def get_analysis_id_from_message(msg):
    post_data = msg.value().decode('utf-8')
    post_data = json.loads(post_data)
    analyse = json.loads(post_data['analysis'])
    return analyse['id']


def container_thread_cleanup(db, fs, msg, log_service, client):
    analyse_id = get_analysis_id_from_message(msg)

    result = db.fs.files.find_one({"analyseId": analyse_id})

    if result:
        with db_lock:
            fs.delete(result['_id'])

    with db_lock:
        db.analysis.delete_one({"_id": analyse_id, "status": {'$in': ['IN_PROGRESS', 'CREATED']}})

    handle_error(analyse_id, client, config, "Container has been terminated", "Container has been terminated",
                 log_service)


def preprocess_kafka_message(msg, config, log_service, db, fs, client):
    global number_of_current_analyses
    atexit.register(container_thread_cleanup, db, fs, msg, log_service, client)

    partition = msg.partition()
    offset = msg.offset()

    post_data = msg.value().decode('utf-8')
    log_service.send_message_to_kafka('INFO', "Container " + config.KAFKA_GROUP_ID + " received kafka message")
    post_data = json.loads(post_data)
    analyse = json.loads(post_data['analysis'])
    analyse_id = analyse['id']

    result_id = None

    try:

        result = db.analysis.find_one({"_id": analyse_id})

        if result and result['status'] == 'DONE':
            info_message_for_front = {'analyseId': analyse_id, 'message': "Created"}
            client.publish(config.MQTT_TOPIC_PUBLISH, json.dumps(info_message_for_front), qos=2)
            log_service.send_message_to_kafka('INFO', "Message to MQTT published...")
            atexit.unregister(container_thread_cleanup)

            with offset_lock:
                processed_offsets[partition].add(offset)
                commit_offsets(partition)

            return

        with db_lock:
            db.analysis.update_one({"_id": analyse_id}, {"$set": {
                "status": "IN_PROGRESS",
            }})

        model = json.loads(post_data['model'])
        explainer = json.loads(post_data['explainer'])
        explainer_id = explainer['id']

        sample = analyse['sample']
        sample = json.loads(sample)

        model_url = model['url']
        model_id = model['id']
        explainer_name = explainer['name']
        input_type = model['inputType']
        model_type = model['type']

        if 'modelFileId' in model:
            model_file_id = model['modelFileId']
        else:
            model_file_id = None

        if input_type == 'tabular':

            ohe = explainer['ohe']
            if 'seed' in explainer:
                seed = explainer['seed']
            else:
                seed = None

            data_id = model['modelDatasetId']
            column_names = "".join(model['columnNames']).split(",")
            label_column = "".join(model['labelColumn'])
            feature_names = "".join(model['featureNames']).split(",")

            data = fs.get(ObjectId(data_id)).read()
            data = "".join(data.decode('utf-8'))

            categorical_features = []

            if len(model['categoricalFeatures']) != 0:
                categorical_features = "".join(model['categoricalFeatures']).split(",")

            log_service.send_message_to_kafka('INFO', "Start of ANCHORS visualization...")

            exp = AnchorsTabularAnalysis(explainer_id, explainer_name, model_id, model_url, model_type, model_file_id,
                                         label_column, column_names, categorical_features, feature_names, seed, ohe,
                                         config)

            analyse, sample_after_column_selection = exp.analyse(sample, data)

            log_service.send_message_to_kafka('INFO', "End of ANCHORS visualization...")
            log_service.send_message_to_kafka('INFO', "Saving ANCHORS visualization...")

            with db_lock:
                result_id = fs.put(json.dumps(
                    {'modelName': model['name'],
                     'explainerName': explainer_name,
                     'sample': sample_after_column_selection if sample_after_column_selection is not None else sample,
                     'visualizationData': analyse}).encode('utf-8'), explainerName=explainer_name,
                                   analyseId=analyse_id)

        if result_id:
            with db_lock:
                db.analysis.update_one({"_id": analyse_id}, {"$set": {
                    "result": result_id,
                    "status": "DONE",
                    "analysisEndDate": datetime.datetime.now(),
                }})
        else:
            raise Exception("The result was not added to the database")

        log_service.send_message_to_kafka('INFO', "ANCHORS visualization saved...")
        info_message_for_front = {'analyseId': analyse_id, 'message': "Created"}
        client.publish(config.MQTT_TOPIC_PUBLISH, json.dumps(info_message_for_front), qos=2)
        log_service.send_message_to_kafka('INFO', "Message to MQTT published...")

    except Exception as e:
        if result_id:
            fs.delete(result_id)
        db.analysis.delete_one({"_id": analyse_id})
        handle_error(analyse_id, client, config, type(e).__name__ + ":" + str(e), str(traceback.format_exc()),
                     log_service)
    finally:
        atexit.unregister(container_thread_cleanup)

        with offset_lock:
            processed_offsets[partition].add(offset)
            commit_offsets(partition)

        with number_of_current_analyses_lock:
            number_of_current_analyses -= 1

if __name__ == "__main__":
    signal.signal(signal.SIGTERM, signal_handler)
    signal.signal(signal.SIGINT, signal_handler)

    config = Config()
    log_service = LogService(config)

    log_service.send_message_to_kafka('INFO', "Kafka connection init...")
    consumer = Consumer(
        {'bootstrap.servers': config.KAFKA_BOOTSTRAP_SERVER,
         'group.id': config.KAFKA_GROUP_ID,
         'max.poll.interval.ms': 14400000,
         'auto.offset.reset': 'earliest',
         'enable.auto.commit': False})

    consumer.subscribe([config.KAFKA_TOPIC])

    log_service.send_message_to_kafka('INFO', "Database connection init...")
    db = DBConnection().get_connection(config)[config.MONGODB_DB]
    fs = gridfs.GridFS(db)
    log_service.send_message_to_kafka('INFO', config.KAFKA_GROUP_ID + " container started...")
    print("Started...")
    client = mqtt.Client()
    client.connect(config.MQTT_SERVER, port=int(config.MQTT_PORT))
    client.loop_start()

    while True:
        msg = consumer.poll(1)
        if msg is None:
            continue
        if msg.error():
            log_service.send_message_to_kafka('ERROR', str(msg.error()))
            print('Error: {}'.format(msg.error()))
            continue

        Thread(target=preprocess_kafka_message, args=(msg, config, log_service, db, fs, client), daemon=True).start()

        with number_of_current_analyses_lock:
            number_of_current_analyses += 1

        while True:
            if number_of_current_analyses < config.MAX_NUMBER_ANALYSES:
                break
            time.sleep(1)

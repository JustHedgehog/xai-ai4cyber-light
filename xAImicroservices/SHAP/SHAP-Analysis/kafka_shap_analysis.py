import atexit
import datetime
import gc
import io
import json
import linecache
import signal
import sys
import time
import traceback
from collections import defaultdict
from queue import Queue
from threading import Thread, Lock

import confluent_kafka
import gridfs
import matplotlib
import shap
from bson import ObjectId
from confluent_kafka import Consumer, TopicPartition

from config import Config

matplotlib.use('Agg')
from matplotlib import pyplot as plt

from DBConnection import DBConnection
from shap_analysis import ShapTabularAnalysis
from logservice import LogService
import paho.mqtt.client as mqtt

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
    if isinstance(msg, confluent_kafka.Message):
        analyse_id = get_analysis_id_from_message(msg)
    else:
        analyse = msg['analyse']
        analyse_id = analyse['id']

    result = db.fs.files.find_one({"analyseId": analyse_id})

    if result:
        with db_lock:
            fs.delete(result['_id'])

    with db_lock:
        db.analysis.delete_one({"_id": analyse_id, "status": {'$in': ['IN_PROGRESS', 'CREATED']}})

    handle_error(analyse_id, client, config, "Container has been terminated", "Container has been terminated",
                 log_service)


def container_queue_cleanup(queue, db, log_service, client):
    while True:
        try:
            queue_object = queue.get(timeout=3)
            analyse = queue_object['analyse']
            analyse_id = analyse['id']

            with db_lock:
                db.analysis.delete_one({"_id": analyse_id, "status": {'$in': ['IN_PROGRESS', 'CREATED']}})

            handle_error(analyse_id, client, config, "Container has been terminated", "Container has been terminated",
                         log_service)
        except Exception:
            break


def preprocess_kafka_message(queue, msg, config, log_service, fs, client):
    global number_of_current_analyses
    atexit.register(container_thread_cleanup, db, fs, msg, log_service, client)

    partition = msg.partition()
    offset = msg.offset()

    post_data = msg.value().decode('utf-8')
    log_service.send_message_to_kafka('INFO', "Container " + config.KAFKA_GROUP_ID + " received kafka message")
    post_data = json.loads(post_data)
    analyse = json.loads(post_data['analysis'])
    analyse_id = analyse['id']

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
        input_type = model['inputType']
        model_url = model['url']

        sample = analyse['sample']

        explainer_name = explainer['name']
        model_type = model['type']

        if 'modelFileId' in model:
            model_file_id = model['modelFileId']
        else:
            model_file_id = None

        # if input_type == 'text':
        #     LogService.send_message_to_kafka('INFO', "Start of SHAP visualization...")
        #
        #     exp = ShapTextVisualize()
        #     visualization = exp.visualization(sample, model_url)
        #
        #     LogService.send_message_to_kafka('INFO', "End of SHAP visualization...")
        #     LogService.send_message_to_kafka('INFO', "Saving SHAP visualization...")
        #
        #     result_id = fs.put(json.dumps(
        #         {'modelName': model['name'], 'explainerName': explainer_name,
        #          'visualizationData': visualization}).encode('utf-8'), explainerName=explainer_name,
        #                        analyseId=analyse_id)

        if input_type == 'tabular':
            algorithm = explainer['algorithm']
            output_names = "".join(explainer['outputNames']).split(",")

            if 'seed' in explainer:
                seed = explainer['seed']
            else:
                seed = None

            model_id = model['id']
            explainer_id = explainer['id']
            data_id = model['modelDatasetId']
            column_names = "".join(model['columnNames']).split(",")
            label_column = "".join(model['labelColumn'])
            feature_names = "".join(model['featureNames']).split(",")

            data = fs.get(ObjectId(data_id)).read()
            data = "".join(data.decode('utf-8'))

            categorical_features = []

            if len(model['categoricalFeatures']) != 0:
                categorical_features = "".join(model['categoricalFeatures']).split(",")

            log_service.send_message_to_kafka('INFO', "Start of SHAP visualization...")
            exp = ShapTabularAnalysis(explainer_id, explainer_name, model_id, model_url, model_type, model_file_id,
                                      label_column, column_names, categorical_features, feature_names, algorithm,
                                      output_names, seed, config)

            exp.analyse(sample, data, queue, model, explainer, analyse, partition, offset)

    except Exception as e:
        db.analysis.delete_one({"_id": analyse_id})
        handle_error(analyse_id, client, config, type(e).__name__ + ":" + str(e), str(traceback.format_exc()),
                     log_service)

        with offset_lock:
            processed_offsets[partition].add(offset)
            commit_offsets(partition)

        with number_of_current_analyses_lock:
            number_of_current_analyses -= 1
    finally:
        atexit.unregister(container_thread_cleanup)


def plot_loop(queue, log_service, config, db, fs, client):
    atexit.register(container_queue_cleanup, queue, db, log_service, client)
    while True:
        try:
            queue_object = queue.get(timeout=3)
            plot(queue_object, log_service, config, db, fs, client)
            queue.task_done()
            del queue_object
            gc.collect()
        except Exception:
            continue


def plot(queue_object, log_service, config, db, fs, client):
    global number_of_current_analyses
    atexit.register(container_thread_cleanup, db, fs, queue_object, log_service, client)

    analyse = queue_object['analyse']
    partition = queue_object['partition']
    offset = queue_object['offset']
    analyse_id = analyse['id']

    result_id = None

    try:
        exp = queue_object['exp']
        feature_names = queue_object['feature_names']
        model = queue_object['model']
        explainer = queue_object['explainer']
        explainer_name = explainer['name']

        shap.plots.waterfall(exp[0], max_display=len(feature_names), show=False)
        # shap.plots.bar(explanation, max_display=len(feature_names), show=False)

        plt.gcf().tight_layout()
        svg = io.BytesIO()
        plt.savefig(svg, format='svg')
        plt.clf()
        svg.seek(0)
        result = svg.read()

        log_service.send_message_to_kafka('INFO', "End of SHAP visualization...")
        log_service.send_message_to_kafka('INFO', "Saving SHAP visualization...")

        with db_lock:
            result_id = fs.put(json.dumps(
                {'modelName': model['name'],
                 'explainerName': explainer_name,
                 'sample': queue_object['sample'],
                 'prediction': queue_object['prediction'],
                 'visualizationData': result.decode('UTF-8')}).encode('utf-8'),
                               explainerName=explainer_name, analyseId=analyse_id)
            if result_id:
                db.analysis.update_one({"_id": analyse_id}, {"$set": {
                    "result": result_id,
                    "status": "DONE",
                    "analysisEndDate": datetime.datetime.now(),
                }})
            else:
                raise Exception("The result was not added to the database")

        log_service.send_message_to_kafka('INFO', "SHAP visualization saved...")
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
        linecache.clearcache()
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

    log_service.send_message_to_kafka('INFO',
                                      config.KAFKA_GROUP_ID + " on " + config.KAFKA_TOPIC + " container started...")
    print("Started...")
    client = mqtt.Client()
    client.connect(config.MQTT_SERVER, port=int(config.MQTT_PORT))
    client.loop_start()

    queue = Queue()
    Thread(target=plot_loop, args=(queue, log_service, config, db, fs, client), daemon=True).start()
    print("Plot worker start...")

    while True:
        msg = consumer.poll(1)
        if msg is None:
            continue
        if msg.error():
            log_service.send_message_to_kafka('ERROR', str(msg.error()))
            print('Error: {}'.format(msg.error()))
            continue

        Thread(target=preprocess_kafka_message, args=(queue, msg, config, log_service, fs, client,),
               daemon=True).start()

        with number_of_current_analyses_lock:
            number_of_current_analyses += 1

        while True:
            if number_of_current_analyses < config.MAX_NUMBER_ANALYSES:
                break
            time.sleep(1)

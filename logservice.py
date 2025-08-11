import datetime
import json

from confluent_kafka import Producer

class LogService:

    def __init__(self, config):
        self.config = config

    def send_message_to_kafka(self, type, message):
        producer = Producer({'bootstrap.servers': self.config.KAFKA_BOOTSTRAP_SERVER})

        kafka_data = {
            'Type': type,
            'Message': message,
            'Date': str(datetime.datetime.now()),
        }

        m = json.dumps(kafka_data)
        producer.poll(1)
        producer.produce('logs', m.encode('utf-8'))
        producer.flush()

import os

from confluent_kafka import Consumer


KAFKA_BOOTSTRAP_SERVER = os.environ.get("KAFKA_BOOTSTRAP_SERVER")
KAFKA_GROUP_ID = os.environ.get("KAFKA_GROUP_ID")
KAFKA_TOPIC = os.environ.get("KAFKA_TOPIC")

consumer = Consumer({'bootstrap.servers': KAFKA_BOOTSTRAP_SERVER, 'group.id': KAFKA_GROUP_ID})
consumer.subscribe([KAFKA_TOPIC])


if __name__ == "__main__":
    print("Started...")
    while True:
        msg = consumer.poll(1)
        if msg is None:
            continue
        if msg.error():
            print('Error: {}'.format(msg.error()))
            continue
        post_data = msg.value().decode('utf-8')
        print(post_data)

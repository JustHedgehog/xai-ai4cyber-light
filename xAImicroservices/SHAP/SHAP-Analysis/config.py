import os


class Config:
    # CONTAINER CONFIG
    # MAX_NUMBER_ANALYSES = 1
    MAX_NUMBER_ANALYSES = int(os.environ.get("MAX_NUMBER_ANALYSES"))

    # MONGODB
    MONGODB_IP = os.environ.get("MONGODB_IP")
    MONGODB_PORT = int(os.environ.get("MONGODB_PORT"))
    MONGODB_DB = os.environ.get("MONGODB_DB")
    MONGODB_USERNAME = os.environ.get("MONGODB_USERNAME")
    MONGODB_PASSWORD = os.environ.get("MONGODB_PASSWORD")
    MONGODB_AUTH_SOURCE = os.environ.get("MONGODB_AUTH_SOURCE")

    #KAFKA BROKER
    KAFKA_BOOTSTRAP_SERVER = os.environ.get("KAFKA_BOOTSTRAP_SERVER")
    KAFKA_GROUP_ID = os.environ.get("KAFKA_GROUP_ID")
    KAFKA_TOPIC = os.environ.get("KAFKA_TOPIC")

    #MQTT
    MQTT_SERVER = os.environ.get("MQTT_SERVER")
    MQTT_TOPIC_PUBLISH = os.environ.get("MQTT_TOPIC_PUBLISH")
    MQTT_TOPIC_PUBLISH_ERROR = os.environ.get("MQTT_TOPIC_PUBLISH_ERROR")
    MQTT_PORT = os.environ.get("MQTT_PORT")
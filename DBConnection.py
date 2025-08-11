from pymongo import MongoClient


class DBConnector:
    def __init__(self, config):
        self.config = config
        self.dbconn = None

    def create_connection(self):
        return MongoClient(
            host=self.config.MONGODB_IP,
            port=self.config.MONGODB_PORT,
            username=self.config.MONGODB_USERNAME,
            password=self.config.MONGODB_PASSWORD,
            authSource=self.config.MONGODB_AUTH_SOURCE
        )

    def __enter__(self):
        self.dbconn = self.create_connection()
        return self.dbconn

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.dbconn.close()


class DBConnection:
    connection = None

    @classmethod
    def get_connection(cls, config, new=False):
        if new or not cls.connection:
            cls.connection = DBConnector(config).create_connection()
        return cls.connection

import pickle
import gridfs
import joblib
import pandas as pd
from bson import ObjectId


class Preprocessing:
    def __init__(self, db):
        self.db = db
        self.fs = gridfs.GridFS(self.db)

    def get_encoder(self, model_id, type: str):
        type = type.replace("/", "_")

        result = self.db.encoder.find_one({'modelId': model_id,
                                           'type': {'$regex': type}})

        if str(result['type']).split(".")[1] == "pkl":
            return pickle.loads(self.fs.get(ObjectId(result['dataId'])).read())
        if str(result['type']).split(".")[1] == "joblib":
            return joblib.load(self.fs.get(ObjectId(result['dataId'])))

        raise Exception("Couldn't load scaler/encoder")

    def preprocess(self, data, column_names, categorical_features, model_id, target):
        if target == "scaling":
            data = self.scale(data, column_names, categorical_features, model_id,
                              "data_scaler.*")
        if target == "encoding":
            data = self.encode(data, column_names, categorical_features, model_id)
        if target == "scaling_and_encoding":
            data = self.encode(data, column_names, categorical_features, model_id)
            data = self.scale(data, column_names, categorical_features, model_id,
                              "data_scaler.*")
        return data

    def scale(self, data, column_names, categorical_features, model_id, type):

        data = self._prepare_data(column_names, data)

        try:
            scaler = self.get_encoder(model_id, type)
        except Exception:
            return data

        normal_columns = data.columns[~data.columns.isin(categorical_features)]

        data_after_scaler = scaler.transform(data[normal_columns])
        data_after_scaler = pd.DataFrame(data_after_scaler, columns=normal_columns)
        for normal_column in normal_columns:
            data[normal_column] = data_after_scaler[normal_column]


        return data

    def encode(self, data, column_names, categorical_features, model_id):

        data = self._prepare_data(column_names, data)

        for categorical in categorical_features:
            categorical_name = categorical + "_encoder.*"
            encoder = self.get_encoder(model_id, categorical_name)
            data[categorical] = encoder.transform(data[categorical])

        return data

    def _prepare_data(self, column_names, data):
        temp = []
        for name in column_names:
            temp.append(name.replace('\\/', '/'))
        column_names = temp
        data = pd.DataFrame(data, columns=column_names)
        return data

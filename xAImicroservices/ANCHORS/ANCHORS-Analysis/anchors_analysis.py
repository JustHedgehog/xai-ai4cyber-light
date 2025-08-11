import asyncio
import gc
import io
import json
import pickle

import gridfs
import h5py
import joblib
import numpy as np
import pandas as pd
import requests
import websockets
from alibi.explainers import AnchorTabular
from bson import ObjectId
from keras.models import load_model

from DBConnection import DBConnection
from preprocessing import Preprocessing


class AnchorsTabularAnalysis:
    def __init__(self, explainer_id, explainer_name, model_id, model_url, model_type, model_file_id, label_column,
                 column_names, categorical_features, feature_names, seed, ohe, config):
        self.label_column = label_column
        self.explainer_name = explainer_name
        self.model_id = model_id
        self.column_names = column_names
        self.column_names.remove(self.label_column)
        self.explainer_id = explainer_id
        self.categorical_features = categorical_features
        self.model_type = model_type
        self.model_file_id = model_file_id
        self.feature_names = feature_names

        self.features = None
        self.classes_encoded = None
        self.model = None
        self.categorical_names = {}
        self.label_encoder = None
        self.explainer = None

        self.seed = seed
        self.ohe = ohe

        self.config = config
        self.db = DBConnection().get_connection(self.config)[self.config.MONGODB_DB]
        self.fs = gridfs.GridFS(self.db)
        self.preprocessing = Preprocessing(self.db)

    def get_encoded_classes(self):
        self.label_encoder = self.preprocessing.get_encoder(self.model_id, 'label_encoder.*')

        if self.label_encoder is None:
            raise Exception("Not found label_encoder file")

        classes_encoded = self.label_encoder.classes_

        return classes_encoded

    def prepare_dataset(self, train_data, categorical_list, sep):
        buffer = io.StringIO(train_data)
        frames = [pd.read_csv(buffer, sep=sep, low_memory=False)]
        csv = pd.concat(frames)
        csv = csv[self.column_names]

        for c in categorical_list:
            label_en = self.preprocessing.get_encoder(self.model_id, c + '_encoder.*')
            csv[c] = label_en.transform(csv[c])
            self.categorical_names[csv.columns.get_loc(c)] = [str(element) for element in list(label_en.classes_)]

        filter_column_without_label = csv.columns[~csv.columns.isin([self.label_column])]
        data_without_label = csv[filter_column_without_label]

        classes_encoded = self.get_encoded_classes()
        feature = data_without_label.values

        return feature, classes_encoded

    def predict_probs(self, data):

        scaled_data = self.preprocessing.preprocess(data.tolist(), self.column_names, self.categorical_features,
                                                    self.model_id, "scaling")

        scaled_data = np.array(scaled_data)

        try:
            return self.model.predict_proba(scaled_data)
        except Exception:
            pass

        try:
            return np.array(self.model(scaled_data))
        except Exception:
            pass

    def init_explainer(self, train_dataset):

        self.load_offline_model()

        self.features, self.classes_encoded = self.prepare_dataset(train_dataset, self.categorical_features, sep=",")
        # creation of an explainer
        explainer = AnchorTabular(self.predict_probs, self.feature_names[:-1], categorical_names=self.categorical_names,
                                  seed=self.seed, ohe=self.ohe)
        # filling the explainer with training data
        explainer.fit(self.features)

        return explainer

    def load_offline_model(self):
        fs_model_file = self.fs.get(ObjectId(self.model_file_id))
        model_file_name = fs_model_file.filename
        if model_file_name.split('.')[-1] == "h5":
            model_file_bytes = fs_model_file.read()
            try:
                self.model = pickle.loads(model_file_bytes)
            except Exception:
                pass

            try:
                f = io.BytesIO(model_file_bytes)
                h5 = h5py.File(f, 'r')
                self.model = load_model(h5)
            except Exception:
                pass
        if model_file_name.split('.')[-1] == "joblib":
            try:
                self.model = joblib.load(fs_model_file)
            except Exception:
                pass
        if model_file_name.split('.')[-1] == "pkl":
            try:
                self.model = pickle.load(fs_model_file)
            except Exception:
                pass
        if self.model is None:
            raise Exception("Couldn't load the model from database")

    def analyse(self, sample, dataset):

        # preprocessing data
        selected_columns = self.column_names

        if isinstance(sample, dict):
            sample = {str(key).replace("\\/", '/'): sample[key] for key in sample.keys()}

        if not isinstance(sample, dict):
            sample = eval(sample)
            if isinstance(sample, list):
                sample = sample[0]
                if not isinstance(sample, dict):
                    raise Exception("Sample couldn't be converted to dict")
            sample = {str(key).replace("\\/", '/'): sample[key] for key in sample.keys()}

        sample = {key: sample[key] for key in selected_columns}
        sample_after_column_selection = {feature_name: sample[key] for key,feature_name in zip(sample.keys(), self.feature_names)}
        sample = list(sample.values())

        if self.categorical_features:
            sample = \
                self.preprocessing.preprocess(np.array(sample).reshape(1, -1), self.column_names,
                                              self.categorical_features,
                                              self.model_id, "encoding").values

            sample = sample.astype(float)[0]

        # reading explainer from database
        self.explainer = self.init_explainer(dataset)

        # model prediction
        pred = self.classes_encoded[self.explainer.predictor(np.array(sample).reshape(1, -1))[0]]
        # analyse
        explanation = self.explainer.explain(np.array(sample))

        sample_after_column_selection[self.label_column] = pred

        visualization = {
            "Prediction": str(pred),
            "Anchor": str(explanation.anchor),
            "Precision": str(explanation.precision),
            "Coverage": str(explanation.coverage),
        }

        del self.explainer
        gc.collect()

        return visualization, sample_after_column_selection

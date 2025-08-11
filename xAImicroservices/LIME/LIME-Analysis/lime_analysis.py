import asyncio
import io
import json
import pickle
import time

import gridfs
import h5py
import joblib
import lime.lime_tabular
import numpy as np
import pandas as pd
import requests
import websockets
from bson import ObjectId
from keras.models import load_model

from DBConnection import DBConnection
from preprocessing import Preprocessing


class LimeTabularAnalysis:
    def __init__(self, explainer_id, explainer_name, model_id, model_url, model_type, model_file_id, label_column,
                 column_names, categorical_features, feature_names, mode, feature_selection,
                 discretize_continuous, discretizer, sample_around_instance, kernel_width, random_state, config):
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

        self.categorical_features_idx = []
        self.label_encoder = None
        self.categorical_names = {}
        self.encoded_label = None
        self.classes_encoded = None
        self.label = None
        self.features = None
        self.model = None

        self.mode = mode
        self.feature_selection = feature_selection
        self.discretize_continuous = discretize_continuous
        self.discretizer = discretizer
        self.sample_around_instance = sample_around_instance
        self.kernel_width = kernel_width
        self.random_state = random_state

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
        print(csv)
        csv = csv[self.column_names]

        for c in categorical_list:
            self.categorical_features_idx.append(csv.columns.get_loc(c))
            label_en = self.preprocessing.get_encoder(self.model_id, c + '_encoder.*')
            csv[c] = label_en.transform(csv[c])
            self.categorical_names[csv.columns.get_loc(c)] = label_en.classes_

        filter_column_without_label = csv.columns[~csv.columns.isin([self.label_column])]
        data_without_label = csv[filter_column_without_label]

        classes_encoded = self.get_encoded_classes()
        feature = data_without_label.values

        return feature, classes_encoded

    def init_explainer(self, train_dataset):

        self.features, self.classes_encoded = self.prepare_dataset(train_dataset, self.categorical_features, sep=",")
        explainer = lime.lime_tabular.LimeTabularExplainer(self.features,
                                                           feature_names=self.feature_names,
                                                           class_names=self.classes_encoded,
                                                           categorical_features=self.categorical_features_idx,
                                                           categorical_names=self.categorical_names,
                                                           mode=self.mode,
                                                           kernel_width=self.kernel_width,
                                                           feature_selection=self.feature_selection,
                                                           discretize_continuous=self.discretize_continuous,
                                                           discretizer=self.discretizer,
                                                           sample_around_instance=self.sample_around_instance,
                                                           random_state=self.random_state
                                                           )
        return explainer

    def predict_probs(self, data):
        scaled_data = self.preprocessing.preprocess(data.tolist(), self.column_names, self.categorical_features,
                                                    self.model_id, "scaling")

        scaled_data = np.array(scaled_data)

        try:
            return self.model.predict_proba(scaled_data)
        except Exception:
            pass

        try:
            return self.model.predict(scaled_data)
        except Exception:
            pass

    def predict(self, data):
        pre_data = self.preprocessing.preprocess(data.tolist(), self.column_names, self.categorical_features,
                                                 self.model_id, "scaling")
        pre_data = np.array(pre_data)

        if str(self.model.__module__).startswith("keras"):
            classes_encoded = self.get_encoded_classes()
            return classes_encoded[np.argmax(self.model(pre_data), axis=1)[0]]
        else:
            return self.model.predict(pre_data).tolist()

    def analyse(self, sample, dataset):

        self.load_offline_model()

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

        explainer = self.init_explainer(dataset)

        prediction = self.predict(np.array(sample).reshape(1, -1))
        sample_after_column_selection[self.label_column] = prediction

        analysis = {
            'visualizationData': explainer.explain_instance(np.array(sample), self.predict_probs,
                                                            num_features=len(self.column_names)).as_list(),
            'prediction': prediction,
            'sample': sample_after_column_selection,
        }

        return analysis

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

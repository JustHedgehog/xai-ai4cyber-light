db = db.getSiblingDB('explainer');
db.kafkaTopics.insertOne({
    webName: 'ai4cyber',
    name: 'itti-model-test'
});
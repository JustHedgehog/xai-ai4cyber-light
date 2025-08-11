FROM python-image

ADD ./xAImicroservices/ANCHORS/ANCHORS-Analysis/. /app
ADD DBConnection.py /app
ADD logservice.py /app
ADD preprocessing.py /app
WORKDIR /app

CMD ["python", "-u", "kafka_anchors_analysis.py"]


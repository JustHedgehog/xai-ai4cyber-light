FROM python-image

ADD ./xAImicroservices/LIME/LIME-Analysis/. /app
ADD DBConnection.py /app
ADD logservice.py /app
ADD preprocessing.py /app
WORKDIR /app

CMD ["python", "-u", "kafka_lime_analysis.py"]


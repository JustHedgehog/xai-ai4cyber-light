FROM python-image

ADD ./xAImicroservices/SHAP/SHAP-Analysis/. /app
ADD DBConnection.py /app
ADD logservice.py /app
ADD preprocessing.py /app
WORKDIR /app

CMD ["python", "-u", "kafka_shap_analysis.py"]


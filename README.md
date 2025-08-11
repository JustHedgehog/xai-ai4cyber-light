# XAI serving component open source

How to get the code working:
The module utilizes several docker containers to facilitate serving explanations to the user. 

To deploy the component:

Have the Docker Daemon running

Go to the PythonBaseDocker directory 

Execute to build the main docker image (the dot at the end is important):

docker build -t python-image . 

Then go back to the main project directory and execute the command below to run the dockers locally

docker compose -f docker-compose-local.yml up -d 

Now go to the http://localhost and add default model and explainers for it

In Manage Models tab, press add model

Model Name: itti_model

Model Fype: offline

Model File: upload file from itti_model folder named itti_model.h5

Input Type: Tabular

Column Names: ipkt,ibyt,fwd,stos,opkt,obyt,_in,out,sas,das,smk,dmk,dtos,_dir,svln,dvln,cl,sl,al,attack_t

Feature Names: Input Packets,Input Bytes,First switched,Src IP TOS,Output Packets,Output Bytes,Input SNMP,Output SNMP,Source ASN,Destination ASN,Source Mask,Destination Mask,Destination IP TOS,Direction,Source VLAN,Destination VLAN,cl,sl,al,Total Flow

Categorical Features:

Label Column: attack_t

Default Value: none

Train Dataset: upload file from itti_model folder named test_x.csv

Data Scaler file: upload file from itti_model folder named data_scaler.pkl

Label Encoder file: upload file from itti_model folder named label_encoder.pkl

Next go to the Manage Explainers tab and add LIME,SHAP and ANCHORS explainer to the model with default options.

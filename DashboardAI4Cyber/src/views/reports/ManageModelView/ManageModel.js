import { Backdrop, Box, Button, Card, CardContent, CardHeader, CircularProgress, Divider, Grid, Input, InputLabel, makeStyles, MenuItem, Select, Typography } from "@material-ui/core";
import React, { useEffect, useState } from "react";
import clsx from "clsx";
import { DataGrid } from "@mui/x-data-grid";
import axios from "axios";
import { useFormik } from "formik";
import { toast } from "react-toastify";
import * as yup from "yup";
import { isEmpty, find } from "lodash";

const hostIp = process.env.REACT_APP_API_GATEWAY

const useStyles = makeStyles((theme) => ({
    root: {},
    backdrop: {
        zIndex: 3
    },
    select: {
        minWidth: 160,
    },
    grid: {
        margin: theme.spacing(1),
    },
    button: {
        marginTop: theme.spacing(2),
    },
}));

const validationSchema = [
    yup.object({
        name: yup.string("Enter the name").trim().required("Enter the name"),
    })];

const ManageModel = ({ className, ...rest }) => {
    const [allModels, setAllModels] = useState([])
    const [model, setModel] = useState([])
    const [selectionModel, setSelectionModel] = useState([])
    const [addModel, setAddModel] = useState(false)
    const [categoricalEncoders, setCategoricalEncoders] = useState([])
    const [isLoading, setIsLoading] = useState(false)

    const handleDelete = (id) => {
        axios.delete(hostIp + ":8080/api/models/" + id).then((response) => {
            setAllModels(allModels.filter(item => item.id != id))
        })
    }
    
    const columns = [
        { field: "id", headerName: "ID", width: 300 },
        {
            field: "name",
            headerName: "Name",
            width: 150,
        },
        {
            field: "type",
            headerName: "Type",
            width: 100,
        },
        {
            field: "inputType",
            headerName: "Input Type",
            width: 100,
          },
          {
            field: "classNames",
            headerName: "Class Names",
            width: 100,
          },
          {
            field: "columnNames",
            headerName: "Column Names",
            width: 100,
          },
          {
            field: "featureNames",
            headerName: "Feature Names",
            width: 100,
          },
          {
            field: "categoricalFeatures",
            headerName: "Categorical Features",
            width: 100,
          },
          {
            field: "numberSamples",
            headerName: "Number Samples",
            width: 30,
          },
        {
            field: 'actions',
            headerName: 'Actions',
            width: 100,
            renderCell: (params) => {
                return (
                    <Button
                        onClick={() => handleDelete(params.row.id)}
                        variant="contained"
                        color="secondary"
    
                    >
    
                        Delete
                    </Button>
                )
            }
        }
    ];
    
    const classes = useStyles()

    const initialValues = [
        {
            name: "",
            type: "offline",
            url: "",
            modelFile: "",
            dataScaler: "",
            labelEncoder: "",
            inputType: "",
            classNames: "",
            columnNames: "",
            defaultValue: "",
            numberSamples: "",
            dataTrainset: "",
            featureNames: "Input Packets,Input Bytes,First switched,Src IP TOS,Output Packets,Output Bytes,Input SNMP,Output SNMP,Source ASN,Destination ASN,Source Mask,Destination Mask,Destination IP TOS,Direction,Source VLAN,Destination VLAN,cl,sl,al,Total Flow",
            categoricalFeatures: "",
            categoricalNames: "",
            labelColumn: "",
        }
    ];

    const checkValidation = () => {
        if (formik.errors && !isEmpty(formik.errors)) {
            toast.error("Error - all fields are required!");
        }
    }

    const handleChange = (event) => {
        formik.setFieldValue(event.target.name, event.target.value);
    };



    const getModels = () => {
        axios.get(hostIp + ":8080/api/models", {params: {
            webName: 'ai4cyber'
        }}).then((res) => {
            setAllModels(res.data);
        });
    };

    useEffect(() => {
        getModels();
    }, [])

    const formik = useFormik({
        initialValues: initialValues[0],
        validationSchema: validationSchema[0],
        onSubmit: (values) => {

            setIsLoading(true)

            const data = {
                'webName': 'ai4cyber',
                'name': values.name.trim(),
                'type': values.type.trim(),
                'url' : values.url.trim(),
                'inputType': values.inputType.trim(),
                'columnNames': values.columnNames.trim(),
                'labelColumn': values.labelColumn.trim(),
                'defaultValue': values.defaultValue.trim(),
                'featureNames': values.featureNames.trim(),
                'categoricalFeatures': values.categoricalFeatures.trim(),
                'classNames': values.classNames.trim(),
                'numberSamples': values.numberSamples.trim(),
            }

            const formData = new FormData();
            
            let scalersAndEncoders = [values.dataScaler, values.labelEncoder]

            if(values.type === 'offline') formData.append("modelFile", values.modelFile)
            if(categoricalEncoders.length != 0) scalersAndEncoders.push(...categoricalEncoders)

            formData.append('dataset', values.dataTrainset)
            formData.append('model', new Blob([JSON.stringify(data)], {type: "application/json"}))

            for(let i=0; i< scalersAndEncoders.length; i++){
                formData.append("scalersAndEncoders",scalersAndEncoders[i]);
              }

            axios.post(hostIp + ":8080/api/models", formData, {
                headers: {
                    "content-type": "multipart/form-data"
                }
            }).then((response) => {
                setIsLoading(false)
                formik.resetForm()
                setAddModel(false)
                setAllModels((prev) => [...prev, response.data])
            }).catch(error => {
                setIsLoading(false)
                toast.error(error.response.data.error);
            })
        },
    });


    const handleFileUpload = (event) => {
        if (!event.target.files) return;
        const file = event.target.files[0]
        formik.setFieldValue(event.target.name, file);
    }

    const addCategoricalEncoder = () => {
        setCategoricalEncoders([...categoricalEncoders, {file: ""}])
    }

    const handleRemoveClick = (index) => {
        const list = [...categoricalEncoders];
        list.splice(index, 1);
        setCategoricalEncoders(list);
    };

    const handleInputFileChange = (e, index) => {
        if (!e.target.files) return;
        const file = e.target.files[0]
        const list = [...categoricalEncoders];
        list[index] = file;
        setCategoricalEncoders(list)
    }

    return (
        <Card className={clsx(classes.root, className)} {...rest}>
            <Backdrop
                className={clsx(classes.backdrop, className)}
                sx={{ color: "#fff" }}
                open={isLoading}
                >
            <CircularProgress />
            </Backdrop>
            <CardHeader title={"Models"}></CardHeader>
            <Divider></Divider>
            <CardContent>
                <Box position={"relative"}>
                    {!addModel && (<><Box>
                        <Button variant="contained" color="primary" onClick={() => setAddModel(true)}>
                            Add model
                        </Button>
                    </Box>
                        <Box>
                            <Grid item className={classes.grid} xs={12}>
                                <div
                                    style={{
                                        height: 600,
                                        width: "100%",
                                    }}
                                >
                                    <DataGrid
                                        rows={allModels}
                                        columns={columns}
                                        pageSize={20}
                                        rowsPerPageOptions={[20]}
                                        checkboxSelection
                                        disableSelectionOnClick
                                        selectionModel={model}
                                        onSelectionModelChange={(selection) => {
                                            if (selection.length > 1) {
                                                const selectionSet = new Set(selectionModel);
                                                const result = selection.filter(
                                                    (s) => !selectionSet.has(s)
                                                );
                                                setModel(result);
                                                setSelectionModel(result);
                                            } else {
                                                setModel(selection);
                                                setSelectionModel(selection);
                                            }
                                        }}
                                    >
                                    </DataGrid>
                                </div>
                            </Grid>
                        </Box></>)}

                        {addModel && (<>
                        <form
                            onSubmit={(event) => {
                                checkValidation();
                                formik.handleSubmit(event);
                            }}>
                            <Box>
                                <Grid item xs={12} className={clsx(classes.grid, className)}>

                                <InputLabel id="name-label">Model name</InputLabel>
                                <Input
                                    value={formik.values.name}
                                    name="name"
                                    onChange={handleChange}
                                    error={
                                        formik.touched.name && Boolean(formik.errors.name)
                                    }
                                    helpertext={formik.touched.name && formik.errors.name}
                                ></Input>
                                <br></br>
                                <InputLabel id="type-label">Model Type</InputLabel>
                                    <Select
                                        className={clsx(classes.select, className)}
                                        labelId="type-select-label"
                                        id="type-select"
                                        label="type"
                                        displayEmpty
                                        name="type"
                                        value={formik.values.type}
                                        onChange={handleChange}
                                        error={
                                            formik.touched.type && Boolean(formik.errors.type)
                                        }
                                        helpertext={formik.touched.type && formik.errors.type}
                                    >
                                        <MenuItem key={1} value={"offline"}>{"Offline"}</MenuItem>
                                    </Select>
                                    <br></br>
                                    <InputLabel id="modelFile-label">Model File</InputLabel>
                                        <Button
                                            variant="contained"
                                            component="label">
                                            Upload model file
                                            <input type={'file'} name="modelFile" hidden onChange={handleFileUpload}>
                                            </input>
                                        </Button>
                                    <InputLabel>File name {formik.values.modelFile.name}</InputLabel>
                                    <br></br>
                                    <InputLabel id="input-type-label">Input Type</InputLabel>
                                    <Select
                                        className={clsx(classes.select, className)}
                                        labelId="input-type-select-label"
                                        id="input-type-select"
                                        label="Input-type"
                                        displayEmpty
                                        name="inputType"
                                        value={formik.values.inputType}
                                        onChange={handleChange}
                                        error={
                                            formik.touched.inputType && Boolean(formik.errors.inputType)
                                        }
                                        helperText={formik.touched.inputType && formik.errors.inputType}
                                    >
                                        <MenuItem key={1} value={"tabular"}>{"tabular"}</MenuItem>
                                    </Select>
                                    <br></br>
                                    {formik.values.inputType === "tabular" ? 
                                    <>
                                        <InputLabel id="columnNames-label">Column names</InputLabel>
                                        <Input
                                            value={formik.values.columnNames}
                                            name="columnNames"
                                            onChange={handleChange}
                                            error={
                                                formik.touched.columnNames && Boolean(formik.errors.columnNames)
                                            }
                                            helperText={formik.touched.columnNames && formik.errors.columnNames}
                                        ></Input>
                                        <br></br>
                                        <InputLabel id="featureNames-label">Feature Names</InputLabel>
                                        <Input
                                            value={formik.values.featureNames}
                                            name="featureNames"
                                            onChange={handleChange}
                                            error={
                                                formik.touched.featureNames && Boolean(formik.errors.featureNames)
                                            }
                                            helperText={formik.touched.featureNames && formik.errors.featureNames}
                                        ></Input>
                                        <br></br>
                                        <InputLabel id="categoricalFeatures-label">Categorical Features</InputLabel>
                                        <Input
                                            value={formik.values.categoricalFeatures}
                                            name="categoricalFeatures"
                                            onChange={handleChange}
                                            error={
                                                formik.touched.categoricalFeatures && Boolean(formik.errors.categoricalFeatures)
                                            }
                                            helperText={formik.touched.categoricalFeatures && formik.errors.categoricalFeatures}
                                        ></Input>
                                        <br></br>
                                        <InputLabel id="labelColumn-label">Label column</InputLabel>
                                        <Input
                                            value={formik.values.labelColumn}
                                            name="labelColumn"
                                            onChange={handleChange}
                                            error={
                                                formik.touched.labelColumn && Boolean(formik.errors.labelColumn)
                                            }
                                            helperText={formik.touched.labelColumn && formik.errors.labelColumn}
                                        ></Input>
                                        <InputLabel id="defaultValue-label">Default value</InputLabel>
                                        <Input
                                            value={formik.values.defaultValue}
                                            name="defaultValue"
                                            onChange={handleChange}
                                            error={
                                                formik.touched.defaultValue && Boolean(formik.errors.defaultValue)
                                            }
                                            helperText={formik.touched.defaultValue && formik.errors.defaultValue}
                                        ></Input>
                                        <br></br>
                                        <br></br>
                                        <InputLabel id="trainDataset-label">Train Dataset</InputLabel>
                                        <Button
                                            variant="contained"
                                            component="label">
                                            Upload dataset
                                            <input type={'file'} name="dataTrainset" hidden onChange={handleFileUpload}>
                                            </input>
                                        </Button>
                                        <InputLabel>File name {formik.values.dataTrainset.name}</InputLabel>
                                        <br></br>
                                    </> : ""}

                                    <br></br>
                                    <InputLabel id="dataScaler-label">Data Scaler File</InputLabel>
                                        <Button
                                            variant="contained"
                                            component="label">
                                            Upload data scaler file
                                            <input type={'file'} name="dataScaler" hidden onChange={handleFileUpload}>
                                            </input>
                                        </Button>
                                    <InputLabel>File name {formik.values.dataScaler.name}</InputLabel>
                                    <br></br>
                                    <InputLabel id="labelEncoder-label">Label Encoder File</InputLabel>
                                        <Button
                                            variant="contained"
                                            component="label">
                                            Upload label encoder file
                                            <input type={'file'} name="labelEncoder" hidden onChange={handleFileUpload}>
                                            </input>
                                        </Button>
                                    <InputLabel>File name {formik.values.labelEncoder.name}</InputLabel>
                                    <br></br>
                                    <InputLabel id="categoricalEncoders-label">Categorical Encoders</InputLabel>
                                    <Button onClick={() => addCategoricalEncoder()} variant='contained'>Add categorical encoder</Button>
                                    <br></br>
                                    <br></br>

                                    {categoricalEncoders.map((x,i) => {
                                        return(
                                            <div className="box" key={i}>
                                                <Button
                                                    variant="contained"
                                                    component="label">
                                                    Upload categorical encoder file
                                                    <input type={'file'} hidden onChange={(e) => handleInputFileChange(e,i)}>
                                                    </input>
                                                </Button>
                                                <Button variant="contained" onClick={() => handleRemoveClick(i)}>Remove</Button>
                                                <InputLabel>File name {categoricalEncoders[i].name}</InputLabel>
                                                <br></br>
                                            </div>
                                        )
                                    })}
                                </Grid>

                            </Box>
                            <Box>
                                <Grid item xs={12} className={clsx(classes.grid, className)}>
                                <Button variant="contained" onClick={() => setAddModel(false)}>
                                    Cancel
                                </Button>
                                <Button variant="contained" color="primary" type="submit">
                                    Add
                                </Button>
                                </Grid>

                            </Box>
                        </form>

                    </>)}
                </Box>
            </CardContent>
        </Card>
    )
}

export default ManageModel

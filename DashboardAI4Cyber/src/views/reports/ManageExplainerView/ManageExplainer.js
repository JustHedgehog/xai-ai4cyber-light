import {
  Backdrop,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Divider,
  Grid,
  Input,
  InputLabel,
  makeStyles,
  MenuItem,
  Select,
} from "@material-ui/core";
import React, { useEffect, useState } from "react";
import clsx from "clsx";
import { DataGrid } from "@mui/x-data-grid";
import * as yup from "yup";
import axios from "axios";
import { toast } from "react-toastify";
import { isEmpty, find } from "lodash";
import { useFormik } from "formik";
import { array } from "prop-types";

const hostIp = process.env.REACT_APP_API_GATEWAY;

const useStyles = makeStyles((theme) => ({
  root: {},
  backdrop: {
    zIndex: 2,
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
  //LIME Tabular
  yup.object({
      name: yup.string("Enter the name").required("Enter the name"),
      model: yup.mixed("Enter the model content").required("Enter the model content"),
  }),
  //SHAP Tabular
  yup.object({
      name: yup.string("Enter the name").required("Enter the name"),
      model: yup.mixed("Enter the model content").required("Enter the model content"),
  }),
  //ANCHORST TABULAR
  yup.object({
      name: yup.string("Enter the name").required("Enter the name"),
      model: yup.mixed("Enter the model content").required("Enter the model content"),
  }),
];


const ManageExplainer = ({ className, ...rest }) => {
  const [allExplainers, setAllExplainers] = useState([]);
  const [addExplainer, setAddExplainer] = useState(false);
  const [explainer, setExplainer] = useState("");
  const [selectionModel, setSelectionModel] = useState([]);
  const [allModels, setAllModels] = useState([]);
  const [model, setModel] = useState("");
  const [explainerValidationKey, setExplainerValidationKey] = useState(0);
  const [selectedFile, setSelectedFile] = useState("");
  const [fileName, setFileName] = useState("");
  const [client, setClient] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [newExplainer, setNewExplainer] = useState("huh");

  const classes = useStyles();

  const initialValues = [
    {
      name: "",
      model: "",
    // LIME
      mode: "classification",
      kernelWidth: "",
      kernel: "",
      featureSelection: "auto",
      discretizeContinuous: "True",
      discretizer: "quartile",
      sampleAroundInstance: "False",
      randomState: "0",
      //SHAP
      algorithm: "auto",
      outputNames: "",
      seed: "0",
      //ANCHORS
      ohe: 'False'
    },
  ];

  const columns = [
    { field: "id", headerName: "ID", width: 300 },
    {
      field: "name",
      headerName: "Name",
      width: 150,
    },
    {
      field: "modelId",
      headerName: "Model ID",
      width: 200,
    },
    {
        field: "modelName",
        headerName: "Model Name",
        flex: 1,
        valueGetter: (params) => {
            return allModels.find(model => model.id === params.row.modelId)?.name
        }
    },
    {
      field: "actions",
      headerName: "Actions",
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
        );
      },
    },
  ];

  const formik = useFormik({
    initialValues: initialValues[0],
    validationSchema: validationSchema[explainerValidationKey],
    onSubmit: (values) => {

        setIsLoading(true)
        const formData = new FormData()
        let explainerJSONObject = {
            'name': values.name.trim(),
            'modelId': values.model.id.trim(),
            'webName': 'ai4cyber'
        }
        switch(values.name){
            case "LIME":
                explainerJSONObject = Object.assign({}, explainerJSONObject, {
                    'mode': values.mode.trim(),
                    'kernelWidth': values.kernelWidth,
                    'kernel': values.kernel,
                    'featureSelection': values.featureSelection.trim(),
                    'discretizeContinuous': values.discretizeContinuous,
                    'discretizer': values.discretizer.trim(),
                    'sampleAroundInstance': values.sampleAroundInstance,
                    'randomState': values.randomState,
                })
                break;
            case "SHAP":
                explainerJSONObject = Object.assign({}, explainerJSONObject, {
                    'algorithm': values.algorithm,
                    'outputNames': values.outputNames.trim(),
                    'seed': values.seed,
                })
                break;
            case "ANCHORS":
                explainerJSONObject = Object.assign({}, explainerJSONObject, {
                    'seed': values.seed,
                    'ohe': values.ohe
                })
                break;
            default:
                setIsLoading(false)
                break;
        }

        formData.append('explainer', new Blob([JSON.stringify(explainerJSONObject)], { type: "application/json" }))
        // formData.append('dataset', values.dataTrainset)


        axios.post(hostIp + ":8080/api/explainers", formData, {
            headers: {
                "content-type": "multipart/form-data"
            },
        }).then((response) => {
            setNewExplainer(response.data)
            setIsLoading(false)
            // client.on('message', (topic, message) => {
            //     if(JSON.parse(message.toString()).explainerId === response.data.id){
            //         if(topic === 'explainer-'+ values.name.toLowerCase() +'-generate-error'){
            //             setIsLoading(false)
            //             toast.error("Error occured: " + JSON.parse(message.toString()).message)
            //             client.end()
            //         }else{
            //             setIsLoading(false)
            //             console.log(response.data.id)
            //             console.log(message.toString())
            //             client.end()
            //             // formik.resetForm()
            //             // setAddExplainer(false)
            //             // setAllExplainers((prev) => [...prev, response.data])
            //         }
            //     } 
            // })
        }).catch(err => {
            toast.error(err.response.data.message)
            setIsLoading(false)
        })
    },
});


  const getModels = () => {
    axios.get(hostIp + ":8080/api/models", {params: {
        webName: 'ai4cyber'
    }}).then((res) => {
      setAllModels(res.data);
    });
  };

  const getExplainers = () => {
    axios.get(hostIp + ":8080/api/explainers", {params: {
        webName: 'ai4cyber'
    }}).then((res) => {
      setAllExplainers(res.data);
    });
  };

  useEffect(() => {
    getModels();
    getExplainers();
  }, []);

  const handleDelete = (id) => {
    axios.delete(hostIp + ":8080/api/explainers/" + id).then((response) => {
      setAllExplainers(allExplainers.filter((item) => item.id != id));
    });
  };

  const handleChange = (event) => {
    formik.setFieldValue(event.target.name, event.target.value);
    if (formik.values.name === "LIME") {
        setExplainerValidationKey(0)
    }
    if (formik.values.name === "SHAP") {
        setExplainerValidationKey(1)
    }
    if (formik.values.name === "ANCHORS") {
        setExplainerValidationKey(2)
    }
};

  const checkValidation = () => {
    console.log(formik.errors)
    if (formik.errors && !isEmpty(formik.errors)) {
      toast.error("Error - all fields are required!");
    }
  };

  return (
    <Card className={clsx(classes.root, className)} {...rest}>
      <Backdrop
        className={clsx(classes.backdrop, className)}
        sx={{ color: "#fff" }}
        open={isLoading}
      >
        <CircularProgress />
      </Backdrop>
      <CardHeader title={"Explainers"}></CardHeader>
      <Divider></Divider>
      <CardContent>
        <Box position={"relative"}>
          {!addExplainer && (
            <>
              <Box>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => setAddExplainer(true)}
                >
                  Add Explainer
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
                      rows={allExplainers}
                      columns={columns}
                      pageSize={20}
                      rowsPerPageOptions={[20]}
                      checkboxSelection
                      disableSelectionOnClick
                      selectionModel={explainer}
                      onSelectionModelChange={(selection) => {
                        if (selection.length > 1) {
                          const selectionSet = new Set(selectionModel);
                          const result = selection.filter(
                            (s) => !selectionSet.has(s)
                          );
                          setExplainer(result);
                          setSelectionModel(result);
                        } else {
                          setExplainer(selection);
                          setSelectionModel(selection);
                        }
                      }}
                    ></DataGrid>
                  </div>
                </Grid>
              </Box>
            </>
          )}

{addExplainer && (<>
                            <form
                                onSubmit={(event) => {
                                    checkValidation();
                                    formik.handleSubmit(event);
                                }}>
                                <Box>
                                    <Grid item xs={12} className={clsx(classes.grid, className)}>

                                        <InputLabel id="name-label">Explainer name</InputLabel>
                                        <Select
                                            className={clsx(classes.select, className)}
                                            labelId="name-select-label"
                                            id="name-select"
                                            label="Name"
                                            displayEmpty
                                            name="name"
                                            value={formik.values.name}
                                            onChange={handleChange}
                                            error={
                                                formik.touched.name && Boolean(formik.errors.name)
                                            }
                                            helperText={formik.touched.name && formik.errors.name}
                                        >
                                            <MenuItem key={0} value={"LIME"}>{"LIME"}</MenuItem>
                                            <MenuItem key={1} value={"SHAP"}>{"SHAP"}</MenuItem>
                                            <MenuItem key={5} value={"ANCHORS"}>{"ANCHORS"}</MenuItem>
                                        </Select>
                                        <InputLabel id="model-select-label">Model</InputLabel>
                                        <Select
                                            className={clsx(classes.select, className)}
                                            labelId="model-select-label"
                                            id="model-select"
                                            label="Model"
                                            displayEmpty
                                            name="model"
                                            value={formik.values.model}
                                            onChange={handleChange}
                                            error={
                                                formik.touched.model && Boolean(formik.errors.model)
                                            }
                                            helperText={formik.touched.model && formik.errors.model}
                                        >
                                            {allModels.length > 0 ? (
                                                allModels.map((model) => (
                                                    <MenuItem key={model.id} value={model}>
                                                        {model.name}
                                                    </MenuItem>
                                                ))
                                            ) : (
                                                <MenuItem key={"No models"} value={"No models"}>
                                                    {"No models"}
                                                </MenuItem>
                                            )}
                                        </Select>
                                        <br></br>
                                        {formik.values.name === "LIME" && (
                                            <>
                                                {formik.values.model.inputType === "tabular" && (
                                                    <>
                                                        <InputLabel id="mode-label">Mode</InputLabel>
                                                        <Select
                                                            className={clsx(classes.select, className)}
                                                            labelId="mode-label"
                                                            id="mode-select"
                                                            label="mode"
                                                            displayEmpty
                                                            name="mode"
                                                            value={formik.values.mode}
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.mode && Boolean(formik.errors.mode)
                                                            }
                                                            helperText={formik.touched.mode && formik.errors.mode}
                                                        >
                                                            <MenuItem key={"classification"} value={"classification"}>classification</MenuItem>
                                                            <MenuItem key={"regression"} value={"regression"}>regression</MenuItem>
                                                        </Select>

                                                        <InputLabel id="kernelWidth-label">Kernel Width</InputLabel>
                                                        <Input
                                                            value={formik.values.kernelWidth}
                                                            name="kernelWidth"
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.kernelWidth && Boolean(formik.errors.kernelWidth)
                                                            }
                                                            helperText={formik.touched.kernelWidth && formik.errors.kernelWidth}
                                                        ></Input>
                                                        <br></br>

                                                        <InputLabel id="kernel-label">Kernel</InputLabel>
                                                        <Input
                                                            value={formik.values.kernel}
                                                            name="kernel"
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.kernel && Boolean(formik.errors.kernel)
                                                            }
                                                            helperText={formik.touched.kernel && formik.errors.kernel}
                                                        ></Input>
                                                        <br></br>

                                                        <InputLabel id="featureSelection-label">Feature Selection</InputLabel>
                                                        <Select
                                                            className={clsx(classes.select, className)}
                                                            labelId="featureSelection-label"
                                                            id="featureSelection-select"
                                                            label="featureSelection"
                                                            displayEmpty
                                                            name="featureSelection"
                                                            value={formik.values.featureSelection}
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.featureSelection && Boolean(formik.errors.featureSelection)
                                                            }
                                                            helperText={formik.touched.featureSelection && formik.errors.featureSelection}
                                                        >
                                                            <MenuItem key={"auto"} value={"auto"}>auto</MenuItem>
                                                            <MenuItem key={"forward_selection"} value={"forward_selection"}>forward_selection</MenuItem>
                                                            <MenuItem key={"lasso_path"} value={"lasso_path"}>lasso_path</MenuItem>
                                                            <MenuItem key={"none"} value={"none"}>none</MenuItem>
                                                        </Select>

                                                        <InputLabel id="discretizeContinuous-label">Discretize Continuous</InputLabel>
                                                        <Select
                                                            className={clsx(classes.select, className)}
                                                            labelId="discretizeContinuous-label"
                                                            id="discretizeContinuous-select"
                                                            label="discretizeContinuous"
                                                            displayEmpty
                                                            name="discretizeContinuous"
                                                            value={formik.values.discretizeContinuous}
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.discretizeContinuous && Boolean(formik.errors.discretizeContinuous)
                                                            }
                                                            helperText={formik.touched.discretizeContinuous && formik.errors.discretizeContinuous}
                                                        >
                                                            <MenuItem key={"True"} value={"True"}>True</MenuItem>
                                                            <MenuItem key={"False"} value={"False"}>False</MenuItem>
                                                        </Select>

                                                        <InputLabel id="discretizer-label">Discretizer</InputLabel>
                                                        <Select
                                                            className={clsx(classes.select, className)}
                                                            labelId="discretizer-label"
                                                            id="discretizer-select"
                                                            label="discretizer"
                                                            displayEmpty
                                                            name="discretizer"
                                                            value={formik.values.discretizer}
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.discretizer && Boolean(formik.errors.discretizer)
                                                            }
                                                            helperText={formik.touched.discretizer && formik.errors.discretizer}
                                                        >
                                                            <MenuItem key={"quartile"} value={"quartile"}>quartile</MenuItem>
                                                            <MenuItem key={"decile"} value={"decile"}>decile</MenuItem>
                                                            <MenuItem key={"entropy"} value={"entropy"}>decile</MenuItem>
                                                        </Select>

                                                        <InputLabel id="sampleAroundInstance-label">Sample Around Instance</InputLabel>
                                                        <Select
                                                            className={clsx(classes.select, className)}
                                                            labelId="sampleAroundInstance-label"
                                                            id="sampleAroundInstance-select"
                                                            label="sampleAroundInstance"
                                                            displayEmpty
                                                            name="sampleAroundInstance"
                                                            value={formik.values.sampleAroundInstance}
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.sampleAroundInstance && Boolean(formik.errors.sampleAroundInstance)
                                                            }
                                                            helperText={formik.touched.sampleAroundInstance && formik.errors.sampleAroundInstance}
                                                        >
                                                            <MenuItem key={"True"} value={"True"}>True</MenuItem>
                                                            <MenuItem key={"False"} value={"False"}>False</MenuItem>
                                                        </Select>

                                                        <InputLabel id="randomState-label">Random State</InputLabel>
                                                        <Input
                                                            value={formik.values.randomState}
                                                            name="randomState"
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.randomState && Boolean(formik.errors.randomState)
                                                            }
                                                            helperText={formik.touched.randomState && formik.errors.randomState}
                                                        ></Input>
                                                        <br></br>
                                                    </>
                                                )}
                                            </>
                                        )}
                                        {formik.values.name === "SHAP" && (
                                            <>
                                                {formik.values.model.inputType === "tabular" && (
                                                    <>
                                                        <InputLabel id="algorithm-label">Algorithm</InputLabel>
                                                        <Select
                                                            className={clsx(classes.select, className)}
                                                            labelId="algorithm-label"
                                                            id="algorithm-select"
                                                            label="algorithm"
                                                            displayEmpty
                                                            name="algorithm"
                                                            value={formik.values.algorithm}
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.algorithm && Boolean(formik.errors.algorithm)
                                                            }
                                                            helperText={formik.touched.algorithm && formik.errors.algorithm}
                                                        >
                                                            <MenuItem key={"auto"} value={"auto"}>auto</MenuItem>
                                                            <MenuItem key={"permutation"} value={"permutation"}>permutation</MenuItem>
                                                            <MenuItem key={"partition"} value={"partition"}>partition</MenuItem>
                                                            <MenuItem key={"tree"} value={"tree"}>tree</MenuItem>
                                                            <MenuItem key={"linear"} value={"linear"}>linear</MenuItem>
                                                        </Select>

                                                        <InputLabel id="outputNames-label">Output Names</InputLabel>
                                                        <Input
                                                            value={formik.values.outputNames}
                                                            name="outputNames"
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.outputNames && Boolean(formik.errors.outputNames)
                                                            }
                                                            helperText={formik.touched.outputNames && formik.errors.outputNames}
                                                        ></Input>
                                                        <br></br>

                                                        <InputLabel id="seed-label">Seed</InputLabel>
                                                        <Input
                                                            value={formik.values.seed}
                                                            name="seed"
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.seed && Boolean(formik.errors.seed)
                                                            }
                                                            helperText={formik.touched.seed && formik.errors.seed}
                                                        ></Input>
                                                        <br></br>
                                                    </>
                                                )}
                                            </>
                                        )}
                                        {formik.values.name === "ANCHORS" && (
                                            <>
                                                {formik.values.model.inputType === "tabular" && (
                                                    <>
                                                        <InputLabel id="seed-label">Seed</InputLabel>
                                                        <Input
                                                            value={formik.values.seed}
                                                            name="seed"
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.seed && Boolean(formik.errors.seed)
                                                            }
                                                            helperText={formik.touched.seed && formik.errors.seed}
                                                        ></Input>
                                                        <br></br>

                                                        <InputLabel id="ohe-label">OHE</InputLabel>
                                                        <Select
                                                            className={clsx(classes.select, className)}
                                                            labelId="ohe-label"
                                                            id="ohe-select"
                                                            label="ohe"
                                                            displayEmpty
                                                            name="ohe"
                                                            value={formik.values.ohe}
                                                            onChange={handleChange}
                                                            error={
                                                                formik.touched.ohe && Boolean(formik.errors.ohe)
                                                            }
                                                            helperText={formik.touched.ohe && formik.errors.ohe}
                                                        >
                                                            <MenuItem key={"True"} value={"True"}>True</MenuItem>
                                                            <MenuItem key={"False"} value={"False"}>False</MenuItem>
                                                        </Select>
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </Grid>

                                </Box>
                                <Box>
                                    <Grid item xs={12} className={clsx(classes.grid, className)}>
                                        <Button variant="contained" onClick={() => setAddExplainer(false)}>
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
  );
};

export default ManageExplainer;

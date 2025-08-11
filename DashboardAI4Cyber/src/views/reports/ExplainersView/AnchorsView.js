import { Table, TableCell, TableHead, TableRow } from "@material-ui/core";
import { DataGrid } from "@mui/x-data-grid";
import React from "react";
export default function AnchorsView({ html }) {
  var result = JSON.stringify(html.visualizationData)
  result = JSON.parse(result)
  // console.log(html.Alternatives === null)
  // console.log(html.Examples)
  // console.log(Array.isArray(html.Alternatives))

  var sample = []
  sample.push(html?.sample)
  var featureNames = Object.keys(html?.sample)
  var columns = []
  
  featureNames.forEach(element => {
    columns.push({ field: element, headerName: element })
  })

  return (
    <div style={{ paddingBottom: "5px" }}>
      <div
        style={{ margin: "20px" }}
      />
      {/* <p style={{wordBreak: "break-word"}}>Sample: {JSON.stringify(html?.sample)}</p> */}
      <h3 class="MuiTypography-root MuiTypography-h3">Sample</h3>
      <div
                style={{
                    height: 120,
                    width: "100%",
                }}
            >
        <DataGrid
            rows={sample}
            columns={columns}
            getRowId={(row) => row}
            disableSelectionOnClick
            pageSize={1}
            rowsPerPageOptions={[1]}
            hideFooterPagination={true}
            hideFooter={true}
        />
      </div>
      <br></br>
      {/* <p>Prediction: {result?.Prediction}</p>
      {/* <br></br> */}
      {result.Anchor && <p>Anchor: {result?.Anchor}</p>}
      <br></br>
      <p>Precision: {result?.Precision}</p>
      <br></br>
      <p>Coverage: {result?.Coverage}</p>
      <br></br>
      {result.Examples !== null && Array.isArray(result.Examples) ? 
      <>
        <p>Examples where anchor applies and model predicts {result?.Prediction}:</p>
        <br></br>
        {Array.isArray(result.Examples) ? result.Examples.map(example => <p>{example}</p>) : null}
      </> : null}
      <br></br>
      {result.Alternatives !== null && Array.isArray(result.Alternatives) ? 
      <>
        <p>Examples where anchor applies and model predicts alternative:</p>
        <br></br>
        {Array.isArray(result.Alternatives) ? result.Alternatives?.map(alternative => <p>{alternative}</p>) : null}
      </> : null}
      <br></br>
      {result.Visualization && <img src={`data:image/png;base64,${result.Visualization}`}></img>}
    </div>
  );
}
import { DataGrid } from "@mui/x-data-grid";
import React from "react";
export default function ShapView({ html }) {
  console.log(html)
  var originalSample = []
  var sample = html?.sample
  originalSample.push(sample)
  var featureNames = Object.keys(sample)
  var columns = []
  featureNames.map(element => {
    columns.push({ field: element, headerName: element })
  })

  return (
    <div style={{ paddingBottom: "5px" }}>
      {/* <div style={{wordWrap: "break-word", textAlign: "left"}}> */}
            {/* <p>Sample: {html?.sample}</p> */}
            {/* <br></br> */}
            {/* <p>Prediction: {html?.prediction}</p> */}
            {/* <br></br> */}
        {/* </div> */}
        <h3 class="MuiTypography-root MuiTypography-h3">Sample</h3>
            <div
                style={{
                    height: 120,
                    width: "100%",
                }}
            >
                <DataGrid
                    rows={originalSample}
                    columns={columns}
                    getRowId={(row) => row}
                    pageSize={1}
                    rowsPerPageOptions={[1]}
                    hideFooterPagination={true}
                    hideFooter={true}
                    disableSelectionOnClick
                />
            </div>
      <div
        style={{ margin: "20px" }}
        dangerouslySetInnerHTML={{
          __html:
            '<?xml version="1.0" encoding="iso-8859-1"?>' + html?.visualizationData + "</xml>",
        }}
      />
    </div>
  );
}

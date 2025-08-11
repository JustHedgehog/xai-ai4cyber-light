import { DataGrid } from "@mui/x-data-grid";
import React from "react";
import Plot from "react-plotly.js";

export default function LimeView({response}){
    let chartX = [], chartY = [], colorBar = []
    response?.visualizationData.map( array => {
      chartX.push(array[1])
      chartY.push(array[0])
    })
    response?.visualizationData.map( array => {
        colorBar.push( array[1] < 0 ? "#e74c3c" : "#2980b9")
    })

    var originalSample = []
    originalSample.push(response?.sample)
    var featureNames = Object.keys(response?.sample)
    var columns = []
    featureNames.map(element => {
        columns.push({ field: element, headerName: element })
    })


    return(
        <>
        {/* <div style={{wordWrap: "break-word", textAlign: "left"}}> */}
            {/* </><p>Sample: {JSON.stringify(response?.sample)}</p> */}
            {/* <br></br> */}
            {/* <p>Prediction: {response?.prediction}</p> */}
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

            <Plot
                data={[
                    {
                        type: 'bar',
                        x: chartX,
                        y: chartY,
                        orientation: 'h',
                        marker: {
                            color: colorBar
                        },

                    }
                ]}
                layout={{
                    autosize: false,
                    margin: {
                        l: 50,
                        r: 50,
                        b: 50,
                        t: 50
                    },
                    yaxis: {
                        automargin: true,
                    },
                    width: 1200,
                    height: chartY.length < 6 ? chartY.length * 70 : chartY.length * 30,
                }
                }>
            </Plot>
        </>
    )
}
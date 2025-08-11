package com.itti.api.api.model.analyse;

import com.itti.api.api.model.enums.Status;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@NoArgsConstructor
@Data
@Builder
@AllArgsConstructor
public class AnalysisDTO {

    private String id;
    private String explainerName;
    private String modelName;
    private String modelId;
    private String result;
    private Date analysisStartDate;
    private Date analysisEndDate;
    private Status status;

    public AnalysisDTO(Analysis analysis){
        this.id = analysis.getId();
        this.explainerName = analysis.getExplainerName();
        this.modelName = analysis.getModelName();
        this.modelId = analysis.getModelId();
        this.result = analysis.getResult();
        this.analysisStartDate = analysis.getAnalysisStartDate();
        this.analysisEndDate = analysis.getAnalysisEndDate();
        this.status = analysis.getStatus();
    }

}


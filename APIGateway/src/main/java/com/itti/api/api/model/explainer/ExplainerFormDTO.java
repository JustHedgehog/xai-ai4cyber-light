package com.itti.api.api.model.explainer;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@NoArgsConstructor
@Data
@Builder
@AllArgsConstructor
public class ExplainerFormDTO {

    private String name;
    private String modelId;
    private String webName;

    //SHAP && ANCHROS
    private Integer seed;

    //LIME
    private String mode;
    private Double kernelWidth;
    private String featureSelection;
    private Boolean discretizeContinuous;
    private String discretizer;
    private Boolean sampleAroundInstance;
    private Integer randomState;

    //SHAP
    private String algorithm;
    private String outputNames;

    //DICE
    private Integer totalCounterfactuals;
    private String method;
    //ANCHORS
    private Boolean ohe;

}

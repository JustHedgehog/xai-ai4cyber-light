package com.itti.api.api.model.explainer;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.UUID;

@Document
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Explainer {

    @Id
    private String id;
    private String name;
    private String modelId;
    private String webName;

    //SHAP && ANCHORS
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

    public Explainer(ExplainerFormDTO explainerFormDTO) {
        this.id = UUID.randomUUID().toString();
        this.name = explainerFormDTO.getName();
        this.modelId = explainerFormDTO.getModelId();
        this.webName = explainerFormDTO.getWebName();
        //SHAP && ANCHORS
        this.seed = explainerFormDTO.getSeed();
        //LIME
        this.mode = explainerFormDTO.getMode();
        this.kernelWidth = explainerFormDTO.getKernelWidth();
        this.featureSelection = explainerFormDTO.getFeatureSelection();
        this.discretizeContinuous = explainerFormDTO.getDiscretizeContinuous();
        this.discretizer = explainerFormDTO.getDiscretizer();
        this.sampleAroundInstance = explainerFormDTO.getSampleAroundInstance();
        this.randomState = explainerFormDTO.getRandomState();
        //SHAP
        this.algorithm = explainerFormDTO.getAlgorithm();
        this.outputNames = explainerFormDTO.getOutputNames();
        //DICE
        this.totalCounterfactuals = explainerFormDTO.getTotalCounterfactuals();
        this.method = explainerFormDTO.getMethod();
        //ANCHORS
        this.ohe = explainerFormDTO.getOhe();

    }

    public void update(ExplainerFormDTO explainerFormDTO){
        this.modelId = explainerFormDTO.getModelId();
    }

}

package com.itti.api.api.model.model;

import jakarta.validation.constraints.NotEmpty;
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
public class Model {

    @Id
    private String id;
    private String name;
    private String url;
    private String type;
    private String inputType;
    private String webName;
    private String defaultValue;
    //    Tabular Explainers
    private String featureNames;
    private String categoricalFeatures;
    private String columnNames;
    private String labelColumn;
    //    Text Explainers
    private String classNames;
    private String numberSamples;

    private String modelFileId;
    private String modelDatasetId;

    public Model(ModelFormDTO modelFormDTO){
        this.id = UUID.randomUUID().toString();
        this.name = modelFormDTO.getName();
        this.url = modelFormDTO.getUrl();
        this.type = modelFormDTO.getType();
        this.inputType = modelFormDTO.getInputType();
        this.classNames = modelFormDTO.getClassNames();
        this.columnNames = modelFormDTO.getColumnNames();
        this.numberSamples = modelFormDTO.getNumberSamples();
        this.featureNames = modelFormDTO.getFeatureNames();
        this.categoricalFeatures = modelFormDTO.getCategoricalFeatures();
        this.labelColumn = modelFormDTO.getLabelColumn();
        this.webName = modelFormDTO.getWebName();
        this.defaultValue = modelFormDTO.getDefaultValue();
    }

    public void update(ModelFormDTO modelFormDTO){
        this.name = modelFormDTO.getName();
        this.url = modelFormDTO.getUrl();
        this.type = modelFormDTO.getType();
        this.inputType = modelFormDTO.getInputType();
        this.classNames = modelFormDTO.getClassNames();
        this.columnNames = modelFormDTO.getColumnNames();
        this.numberSamples = modelFormDTO.getNumberSamples();
        this.featureNames = modelFormDTO.getFeatureNames();
        this.categoricalFeatures = modelFormDTO.getCategoricalFeatures();
        this.labelColumn = modelFormDTO.getLabelColumn();
        this.defaultValue = modelFormDTO.getDefaultValue();
    }

}

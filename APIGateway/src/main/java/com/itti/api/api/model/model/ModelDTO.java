package com.itti.api.api.model.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ModelDTO {

    private String id;
    private String name;
    private String url;
    private String type;
    private String inputType;
    private String defaultValue;
    //    Tabular Explainers
    private String featureNames;
    private String categoricalFeatures;
    private String columnNames;
    //  Text explainers
    private String classNames;
    private String numberSamples;
    public ModelDTO(Model model){
        this.id = model.getId();
        this.name = model.getName();
        this.url = model.getUrl();
        this.type = model.getType();
        this.inputType = model.getInputType();
        this.defaultValue = model.getDefaultValue();
        this.classNames = model.getClassNames();
        this.columnNames = model.getColumnNames();
        this.numberSamples = model.getNumberSamples();
        this.featureNames = model.getFeatureNames();
        this.categoricalFeatures = model.getCategoricalFeatures();
    }

}

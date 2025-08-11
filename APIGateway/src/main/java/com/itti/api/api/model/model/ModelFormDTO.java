package com.itti.api.api.model.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ModelFormDTO {

    private String name;
    private String url;
    private String type;
    private String inputType;
    private String webName;
    private String defaultValue;
    //    TABULAR EXPLAINERS
    private String columnNames;
    private String labelColumn;
    private String featureNames;
    private String categoricalFeatures;
    //    TEXT EXPLAINERS
    private String classNames;
    private String numberSamples;
}

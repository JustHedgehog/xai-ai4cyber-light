package com.itti.api.api.model.analyse;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LocalAnalysisFormDTO {

    private String topic;
    private String webName;
    private List<String> samples;
    private String explainerId;
    private String modelId;

}

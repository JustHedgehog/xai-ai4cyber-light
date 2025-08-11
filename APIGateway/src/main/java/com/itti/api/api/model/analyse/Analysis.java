package com.itti.api.api.model.analyse;

import com.itti.api.api.model.enums.Status;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.mongodb.core.mapping.Document;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.UUID;

@Document
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Analysis {

    private String id;
    private String webName;
    private String explainerId;
    private String explainerName;
    private String modelId;
    private String modelName;
    private Date analysisStartDate;
    private Date analysisEndDate;
    private String source;
    private String topic;
    private String sample;
    private String result;
    private Status status;

    public Analysis(LocalAnalysisFormDTO localAnalysisFormDTO) {
        this.id = UUID.randomUUID().toString();
        this.explainerId = localAnalysisFormDTO.getExplainerId();
        this.modelId = localAnalysisFormDTO.getModelId();
        this.topic = localAnalysisFormDTO.getTopic();
        this.analysisStartDate = Timestamp.from(Instant.now());
        this.webName = localAnalysisFormDTO.getWebName();
        this.status = Status.CREATED;
    }


}

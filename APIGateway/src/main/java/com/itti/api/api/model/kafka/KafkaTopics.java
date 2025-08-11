package com.itti.api.api.model.kafka;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KafkaTopics {
    @Id
    private String id;
    private String webName;
    private String name;

    public KafkaTopics(String webName, String name){
        this.name = name;
        this.webName = webName;
    }
}

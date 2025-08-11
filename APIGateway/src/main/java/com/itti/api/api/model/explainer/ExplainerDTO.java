package com.itti.api.api.model.explainer;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;

@Data
@NoArgsConstructor
@Builder
@AllArgsConstructor
public class ExplainerDTO {

    @Id
    private String id;
    private String name;
    private String modelId;



    public ExplainerDTO(Explainer entity){
        this.id = entity.getId();
        this.name = entity.getName();
        this.modelId = entity.getModelId();
    }

}

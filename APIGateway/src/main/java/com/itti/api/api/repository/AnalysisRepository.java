package com.itti.api.api.repository;

import com.itti.api.api.model.analyse.Analysis;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnalysisRepository extends MongoRepository<Analysis, String> {
    Analysis findByModelIdAndExplainerName(String modelId, String explainerName);
    Analysis findByModelIdAndExplainerIdAndSample(String modelId, String explainerId, String sample);
    List<Analysis> findByModelId(String modelId);
    List<Analysis> findByExplainerId(String explainerId);
}

package com.itti.api.api.service.explainer;

import com.itti.api.api.exceptions.ExplainerNotFound;
import com.itti.api.api.model.analyse.Analysis;
import com.itti.api.api.model.explainer.Explainer;
import com.itti.api.api.model.explainer.ExplainerDTO;
import com.itti.api.api.model.explainer.ExplainerFormDTO;
import com.itti.api.api.repository.AnalysisRepository;
import com.itti.api.api.repository.EncoderRepository;
import com.itti.api.api.repository.ExplainerRepository;
import com.itti.api.api.repository.ModelRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.stereotype.Service;

import java.lang.reflect.InvocationTargetException;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class ExplainerServiceImpl implements ExplainerService {

    private final ExplainerRepository explainerRepository;
    private final GridFsTemplate gridFsTemplate;
    private final ModelRepository modelRepository;
    private final ProducerFactory<String, String> producerFactory;
    private final EncoderRepository encoderRepository;
    private final AnalysisRepository analysisRepository;

    @Override
    public List<ExplainerDTO> getAll(String webName) {
        return explainerRepository.findAll()
                .stream()
                .filter(explainer -> explainer.getWebName().equals(webName))
                .map(ExplainerDTO::new)
                .collect(Collectors.toList());
    }

    @Override
    public Optional<ExplainerDTO> getOneById(String id) {
        return explainerRepository.findById(id).map(ExplainerDTO::new);
    }

    @Override
    public List<ExplainerDTO> getAllByModelId(String id) {
        return explainerRepository.findAllByModelId(id)
                .stream()
                .map(ExplainerDTO::new)
                .collect(Collectors.toList());
    }

    @Override
    public ExplainerDTO update(String id, ExplainerFormDTO explainerFormDTO) {
        Explainer explainer = explainerRepository.findById(id).orElseThrow(ExplainerNotFound::new);
        explainer.update(explainerFormDTO);
        explainerRepository.save(explainer);
        return new ExplainerDTO(explainer);
    }

    @Override
    public ExplainerDTO save(ExplainerFormDTO explainerFormDTO) {

        Explainer explainer = new Explainer(explainerFormDTO);
        explainerRepository.save(explainer);
        return new ExplainerDTO(explainer);
    }

    @Override
    public void delete(String id) {
        explainerRepository.deleteById(id);
        List<Analysis> analyses = analysisRepository.findByExplainerId(id);
        for (Analysis analysis : analyses) {
            analysisRepository.delete(analysis);
            gridFsTemplate.delete(new Query(Criteria.where("analyseId").is(analysis.getId())));
        }
    }

}

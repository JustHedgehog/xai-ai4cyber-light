package com.itti.api.api.service.model;

import com.itti.api.api.exceptions.DatasetSaveException;
import com.itti.api.api.exceptions.ModelNotFound;
import com.itti.api.api.model.analyse.Analysis;
import com.itti.api.api.model.encoder.Encoder;
import com.itti.api.api.model.explainer.Explainer;
import com.itti.api.api.model.model.Model;
import com.itti.api.api.model.model.ModelDTO;
import com.itti.api.api.model.model.ModelFormDTO;
import com.itti.api.api.repository.AnalysisRepository;
import com.itti.api.api.repository.EncoderRepository;
import com.itti.api.api.repository.ExplainerRepository;
import com.itti.api.api.repository.ModelRepository;
import com.itti.api.api.service.explainer.ExplainerService;
import com.mongodb.BasicDBObject;
import com.mongodb.DBObject;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ModelServiceImpl implements ModelService {

    private final ModelRepository modelRepository;
    private final AnalysisRepository analysisRepository;
    private final ExplainerRepository explainerRepository;
    private final ExplainerService explainerService;
    private final EncoderRepository encoderRepository;
    private final GridFsTemplate gridFsTemplate;

    @Override
    public List<ModelDTO> getAll(String webName) {
        return modelRepository.findAll()
                .stream()
                .filter(model -> model.getWebName().equals(webName))
                .map(ModelDTO::new)
                .collect(Collectors.toList());
    }

    @Override
    public Optional<ModelDTO> findOneById(String id) {
        return modelRepository.findById(id).map(ModelDTO::new);
    }

    @Override
    public ModelDTO update(String id, ModelFormDTO modelFormDTO) {
        Model model = modelRepository.findById(id).orElseThrow(ModelNotFound::new);
        model.update(modelFormDTO);
        modelRepository.save(model);
        return new ModelDTO(model);
    }

    @Override
    public ModelDTO save(ModelFormDTO modelFormDTO, MultipartFile modelFile, List<MultipartFile> scalersAndEncoders, MultipartFile dataset) {
        Model model = new Model(modelFormDTO);

        if ("offline".equals(model.getType())) {
            ObjectId modelFileId = uploadFileToDatabase(modelFile, model);
            model.setModelFileId(modelFileId.toString());
        }

        if (dataset != null) {
            ObjectId datasetId = uploadFileToDatabase(dataset, model);
            model.setModelDatasetId(datasetId.toString());
        }

        modelRepository.insert(model);

        for (MultipartFile file :
                scalersAndEncoders) {
            ObjectId encoderFileId = uploadFileToDatabase(file, model);
            Encoder encoder = new Encoder(model.getId(), file.getOriginalFilename(), encoderFileId.toString());
            encoderRepository.insert(encoder);
        }
        return new ModelDTO(model);
    }

    private ObjectId uploadFileToDatabase(MultipartFile file, Model model) {
        DBObject metadata = new BasicDBObject();
        metadata.put("modelId", model.getId());
        metadata.put("modelName", model.getName());
        metadata.put("type", file.getOriginalFilename());
        ObjectId fileId;
        try {
            fileId = gridFsTemplate.store(
                    file.getInputStream(), file.getOriginalFilename(), file.getContentType(), metadata
            );
        } catch (IOException e) {
            throw new DatasetSaveException();
        }
        return fileId;
    }

    @Override
    public void delete(String id) {
        List<Explainer> explainers = explainerRepository.findAllByModelId(id);
        for (Explainer explainer :
                explainers) {
            explainerService.delete(explainer.getId());
        }
        List<Encoder> listOfEncoders = encoderRepository.findAllByModelId(id);
        for (Encoder encoder :
                listOfEncoders) {
            encoderRepository.delete(encoder);
        }

        List<Analysis> analyses = analysisRepository.findByModelId(id);
        for (Analysis analysis : analyses) {
            analysisRepository.delete(analysis);
            gridFsTemplate.delete(new Query(Criteria.where("analyseId").is(analysis.getId())));
        }

        gridFsTemplate.delete(new Query(Criteria.where("metadata.modelId").is(id)));
        modelRepository.deleteById(id);
    }
}

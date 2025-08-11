package com.itti.api.api.service.analyse;

import com.google.gson.*;
import com.google.gson.reflect.TypeToken;
import com.itti.api.api.exceptions.*;
import com.itti.api.api.model.analyse.Analysis;
import com.itti.api.api.model.analyse.AnalysisDTO;
import com.itti.api.api.model.analyse.LocalAnalysisFormDTO;
import com.itti.api.api.model.enums.Status;
import com.itti.api.api.model.explainer.Explainer;
import com.itti.api.api.model.model.Model;
import com.itti.api.api.repository.AnalysisRepository;
import com.itti.api.api.repository.ExplainerRepository;
import com.itti.api.api.repository.ModelRepository;
import com.mongodb.client.gridfs.model.GridFSFile;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.producer.Producer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsResource;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.kafka.core.ProducerFactory;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AnalysisServiceImpl implements AnalysisService {

    private final AnalysisRepository analysisRepository;
    private final GridFsTemplate gridFsTemplate;
    private final ModelRepository modelRepository;
    private final ExplainerRepository explainerRepository;
    private final ProducerFactory<String, String> producerFactory;
    final Gson gson = new Gson();

    @Override
    public AnalysisDTO localAnalyse(LocalAnalysisFormDTO localAnalysisFormDTO) {

        final Model model = modelRepository.findById(localAnalysisFormDTO.getModelId()).orElseThrow(ModelNotFound::new);
        final Explainer explainer = explainerRepository.findById(localAnalysisFormDTO.getExplainerId()).orElseThrow(ExplainerNotFound::new);
        final Analysis newAnalysis = new Analysis(localAnalysisFormDTO);

        String sample = getSampleWithSelectedColumnNames(localAnalysisFormDTO.getSamples().get(0), model.getColumnNames());

        newAnalysis.setSample(sample);
        newAnalysis.setExplainerName(explainer.getName());
        newAnalysis.setModelName(model.getName());
        newAnalysis.setSource("KAFKA");
        newAnalysis.setTopic(localAnalysisFormDTO.getTopic());

        Analysis analysis = searchForSameLocalAnalysis(model, explainer, sample);

        if (analysis != null) {
            return new AnalysisDTO(analysis);
        }

        HashMap<String, String> json = new HashMap<>();
        json.put("analysis", gson.toJson(newAnalysis));
        json.put("model", gson.toJson(model));
        json.put("explainer", gson.toJson(explainer));

        try (Producer<String, String> producer = producerFactory.createProducer()) {
            ProducerRecord<String, String> producerRecord = new ProducerRecord<>("explainer-" + explainer.getName().toLowerCase() + "-analyse", gson.toJson(json));
            producer.send(producerRecord, (metadata, exception) -> {
                if (exception == null) {
                    sendMessageToLogger("Api Gateway send message to kafka topic " + "explainer-" + explainer.getName().toLowerCase() + "-analyse", "INFO");
                    log.info("Send");
                    analysisRepository.save(newAnalysis);
                } else {
                    log.error("error");
                    sendMessageToLogger("Api Gateway gets error when sending message to kafka theme " + "explainer-" + explainer.getName().toLowerCase() + "-analyse", "ERROR");
                    throw new ProducerSendException("explainer-" + explainer.getName().toLowerCase() + "-analyse");
                }
            });
        }
        return new AnalysisDTO(newAnalysis);
    }

    @Override
    public AnalysisDTO getOne(String id) {
        Analysis analysis = analysisRepository.findById(id).orElseThrow(AnalyseNotFound::new);
        String resultId = analysis.getResult();
        GridFSFile gridFSFile = gridFsTemplate.findOne(new Query(Criteria.where("_id").is(resultId)));
        GridFsResource resource = gridFsTemplate.getResource(gridFSFile);
        String resultData = "";
        try {
            try (BufferedReader br = new BufferedReader(new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                resultData += br.readLine();
            }
        } catch (IOException | NullPointerException e) {
            throw new ResultReadException();
        }
        analysis.setResult(resultData);

        return new AnalysisDTO(analysis);
    }

    @Override
    public List<AnalysisDTO> getAll(String webName) {
        return analysisRepository.findAll()
                .stream()
                .filter((analysis -> analysis.getWebName().equals(webName)))
                .filter(analysis -> analysis.getStatus().equals(Status.DONE))
                .map(AnalysisDTO::new)
                .collect(Collectors.toList());
    }

    private Analysis searchForSameLocalAnalysis(Model model, Explainer explainer, String sample) {
        return analysisRepository.findByModelIdAndExplainerIdAndSample(model.getId(), explainer.getId(), sample);
    }

    private String getSampleWithSelectedColumnNames(String originalSample, String columnNames) {
        List<String> modelColumnNames = List.of(columnNames.split(","));
        String sample = handleJsonSample(originalSample);
        Map<String, Object> sampleHashMap = gson.fromJson(sample, new TypeToken<HashMap<String, Object>>() {
        }.getType());

        sampleHashMap.keySet().removeIf(key -> !modelColumnNames.contains(key));

        return gson.toJson(sampleHashMap);
    }

    private String handleJsonSample(String originalSample) {
        try {
            JsonElement jsonElement = gson.fromJson(originalSample, JsonElement.class);

            if (jsonElement.isJsonObject()) {
                JsonObject jsonObject = gson.fromJson(originalSample, JsonObject.class);

                if (jsonObject.has("innerJson")) {
                    return jsonObject.get("innerJson").getAsString();
                } else {
                    return jsonObject.toString();
                }
            } else if (jsonElement.isJsonPrimitive()) {
                return jsonElement.getAsJsonPrimitive().getAsString();
            } else {
                throw new RuntimeException("Unexpected JSON type: " + jsonElement.getClass().getSimpleName());
            }
        } catch (JsonSyntaxException e) {
            throw new RuntimeException(e);
        }
    }

    private void sendMessageToLogger(String message, String type) {
        try (Producer<String, String> logProducer = producerFactory.createProducer()) {
            Map<String, String> logData = new HashMap<>();
            logData.put("Date", String.valueOf(new Date()));
            logData.put("Type", type);
            logData.put("Message", message);
            ProducerRecord<String, String> producerRecord = new ProducerRecord<>("logs", gson.toJson(logData));
            logProducer.send(producerRecord);
        } catch (Exception exception) {
            throw new ProducerSendException("Kafka Logger Error");
        }
    }
}

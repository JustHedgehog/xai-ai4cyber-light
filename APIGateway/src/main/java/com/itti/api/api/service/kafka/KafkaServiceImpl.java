package com.itti.api.api.service.kafka;

import com.itti.api.api.model.kafka.KafkaMessageDTO;
import com.itti.api.api.model.kafka.KafkaTopics;
import com.itti.api.api.repository.KafkaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.admin.AdminClient;
import org.apache.kafka.clients.admin.AdminClientConfig;
import org.apache.kafka.clients.admin.ListTopicsOptions;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.ConsumerFactory;
import org.springframework.stereotype.Service;

import javax.swing.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ExecutionException;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaServiceImpl implements KafkaService {
    @Value("${app.kafka.url}")
    private String bootstrapAddress;

    @Autowired
    private final ConsumerFactory<String, String> consumerFactory;

    @Autowired
    private KafkaRepository kafkaRepository;

    @Override
    public Set<String> getTopics(String webName) {
        return kafkaRepository.findAll().stream()
                .filter(kafkaTopics -> kafkaTopics.getWebName().equals(webName))
                .map(KafkaTopics::getName).collect(Collectors.toSet());
    }


    @Override
    public Set<KafkaMessageDTO> getMessages(String topic, Integer range) {

        String[] addressArray = bootstrapAddress.split(",");
        Set<KafkaMessageDTO> result = new HashSet<>();

        for (String address :
                addressArray) {
            int i = 0;
            int maxMessagesToReturn = range == null || range == 0 ? 10000 : range;

            Map<String, Object> props = new HashMap<>();

            props.put(
                    ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG,
                    address);
            props.put(
                    ConsumerConfig.GROUP_ID_CONFIG,
                    "ai4-cyber-message-consumer-xai");
            props.put(
                    ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG,
                    true);
            props.put(
                    ConsumerConfig.AUTO_COMMIT_INTERVAL_MS_CONFIG,
                    1000);
            props.put(
                    ConsumerConfig.AUTO_OFFSET_RESET_CONFIG,
                    "earliest");
            props.put(
                    ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG,
                    StringDeserializer.class);
            props.put(
                    ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG,
                    StringDeserializer.class);
            props.put(
                    ConsumerConfig.MAX_POLL_RECORDS_CONFIG,
                    maxMessagesToReturn
            );

            try (Consumer<String, String> consumer = new KafkaConsumer<>(props)) {
                if (consumer.listTopics().containsKey(topic)) {
                    // Explore available partitions
                    List<TopicPartition> partitions = consumer
                            .partitionsFor(topic)
                            .stream()
                            .map(partitionInfo ->
                                    new TopicPartition(topic, partitionInfo.partition()))
                            .collect(Collectors.toList());

                    // Explicitly assign the partitions to our consumer
                    consumer.assign(partitions);
                    consumer.seekToBeginning(partitions);

                    ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(10000));
                    log.info("Kafka received messages count " + records.count());

                    // Iterate over messages and return opaque to DTO
                    for (ConsumerRecord<String, String> record : records) {
                        if (record.value() != null) {
                            if (i < maxMessagesToReturn) {
//                        log.info("Kafka message " + record.value());
                                result.add(new KafkaMessageDTO(record.key(), record.timestamp(), record.value()));
                            }
                            i++;
                        }
                    }
                    log.info(String.valueOf(i));
                }
            } catch (Exception exc) {
                log.error("Error during connection or retrieving messages from topic " + topic, exc);
            }
        }

        log.info(String.valueOf(result.size()));

        return result;
    }
}

package com.itti.api.api.repository;

import com.itti.api.api.model.kafka.KafkaTopics;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface KafkaRepository extends MongoRepository<KafkaTopics, String> {
}

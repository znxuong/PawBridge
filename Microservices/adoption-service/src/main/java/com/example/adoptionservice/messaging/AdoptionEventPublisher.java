package com.example.adoptionservice.messaging;

import com.example.pawmate.events.AdoptionRequestCreatedEvent;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.MessagePostProcessor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;

import static com.example.adoptionservice.messaging.AdoptionMessagingConfiguration.ADOPTION_REQUEST_ROUTING_KEY;
import static com.example.adoptionservice.messaging.AdoptionMessagingConfiguration.EXCHANGE;

@Component
public class AdoptionEventPublisher {
    private final RabbitTemplate rabbitTemplate;

    public AdoptionEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void publishRequestCreated(Long requestId, Long adopterId, Long petId) {
        AdoptionRequestCreatedEvent event = new AdoptionRequestCreatedEvent(
                UUID.randomUUID().toString(),
                "ADOPTION_REQUEST_CREATED",
                Instant.now(),
                requestId,
                adopterId,
                petId
        );
        MessagePostProcessor persistentMessage = message -> {
            message.getMessageProperties().setDeliveryMode(MessageDeliveryMode.PERSISTENT);
            message.getMessageProperties().setMessageId(event.eventId());
            return message;
        };
        rabbitTemplate.convertAndSend(EXCHANGE, ADOPTION_REQUEST_ROUTING_KEY, event, persistentMessage);
    }
}

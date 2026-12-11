package com.example.adoptionservice.messaging;

import com.example.pawmate.events.AdoptionRequestCreatedEvent;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.MessagePostProcessor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.time.Instant;

import static com.example.adoptionservice.messaging.AdoptionMessagingConfiguration.ADOPTION_REQUEST_ROUTING_KEY;
import static com.example.adoptionservice.messaging.AdoptionMessagingConfiguration.EXCHANGE;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class AdoptionEventPublisherTest {
    @Mock
    private RabbitTemplate rabbitTemplate;

    @Test
    void publishesPersistentRequestCreatedEvent() {
        AdoptionEventPublisher publisher = new AdoptionEventPublisher(rabbitTemplate);
        ArgumentCaptor<AdoptionRequestCreatedEvent> eventCaptor =
                ArgumentCaptor.forClass(AdoptionRequestCreatedEvent.class);
        ArgumentCaptor<MessagePostProcessor> processorCaptor =
                ArgumentCaptor.forClass(MessagePostProcessor.class);

        publisher.publishRequestCreated(10L, 20L, 30L);

        verify(rabbitTemplate).convertAndSend(
                eq(EXCHANGE),
                eq(ADOPTION_REQUEST_ROUTING_KEY),
                eventCaptor.capture(),
                processorCaptor.capture()
        );
        AdoptionRequestCreatedEvent event = eventCaptor.getValue();
        assertNotNull(event.eventId());
        assertEquals("ADOPTION_REQUEST_CREATED", event.eventType());
        assertEquals(10L, event.adoptionRequestId());
        assertEquals(20L, event.adopterId());
        assertEquals(30L, event.petId());

        Message message = processorCaptor.getValue().postProcessMessage(new Message(new byte[0]));
        assertEquals(MessageDeliveryMode.PERSISTENT, message.getMessageProperties().getDeliveryMode());
        assertEquals(event.eventId(), message.getMessageProperties().getMessageId());
    }

    @Test
    void serializesSharedEventContractAsJson() {
        AdoptionRequestCreatedEvent event = new AdoptionRequestCreatedEvent(
                "event-2", "ADOPTION_REQUEST_CREATED", Instant.parse("2026-12-05T00:00:00Z"),
                11L, 21L, 31L
        );
        Jackson2JsonMessageConverter converter = new Jackson2JsonMessageConverter();

        Message message = converter.toMessage(event, new MessageProperties());
        AdoptionRequestCreatedEvent decoded =
                (AdoptionRequestCreatedEvent) converter.fromMessage(message, AdoptionRequestCreatedEvent.class);

        assertEquals(event, decoded);
    }
}

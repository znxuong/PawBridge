package com.example.notificationservice.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class NotificationMessagingConfiguration {
    public static final String EXCHANGE = "pawmate.events";
    public static final String ADOPTION_REQUEST_QUEUE = "pawmate.adoption-request.created";
    public static final String ADOPTION_REQUEST_ROUTING_KEY = "adoption.request.created";

    @Bean
    TopicExchange pawMateEventsExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    Queue adoptionRequestCreatedQueue() {
        return QueueBuilder.durable(ADOPTION_REQUEST_QUEUE).build();
    }

    @Bean
    Binding adoptionRequestCreatedBinding(Queue adoptionRequestCreatedQueue, TopicExchange pawMateEventsExchange) {
        return BindingBuilder.bind(adoptionRequestCreatedQueue)
                .to(pawMateEventsExchange)
                .with(ADOPTION_REQUEST_ROUTING_KEY);
    }

    @Bean
    MessageConverter rabbitMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}

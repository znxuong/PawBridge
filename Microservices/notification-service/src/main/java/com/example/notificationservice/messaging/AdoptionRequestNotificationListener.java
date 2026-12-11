package com.example.notificationservice.messaging;

import com.example.notificationservice.NotificationRecord;
import com.example.notificationservice.NotificationRecordRepository;
import com.example.pawmate.events.AdoptionRequestCreatedEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import static com.example.notificationservice.messaging.NotificationMessagingConfiguration.ADOPTION_REQUEST_QUEUE;

@Component
public class AdoptionRequestNotificationListener {
    private static final Logger log = LoggerFactory.getLogger(AdoptionRequestNotificationListener.class);

    private final NotificationRecordRepository notifications;

    public AdoptionRequestNotificationListener(NotificationRecordRepository notifications) {
        this.notifications = notifications;
    }

    @RabbitListener(queues = ADOPTION_REQUEST_QUEUE)
    public void onAdoptionRequestCreated(AdoptionRequestCreatedEvent event) {
        if (notifications.existsByEventId(event.eventId())) {
            log.info("Ignoring duplicate adoption event eventId={}", event.eventId());
            return;
        }

        String message = "Adoption request " + event.adoptionRequestId()
                + " received for pet " + event.petId();
        NotificationRecord notification = new NotificationRecord(
                event.eventId(),
                event.eventType(),
                event.adoptionRequestId(),
                event.adopterId(),
                event.petId(),
                event.occurredAt(),
                message
        );
        notifications.save(notification);
        log.info("Processed adoption notification eventId={}, requestId={}",
                event.eventId(), event.adoptionRequestId());
    }
}

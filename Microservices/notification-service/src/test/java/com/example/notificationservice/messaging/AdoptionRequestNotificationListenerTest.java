package com.example.notificationservice.messaging;

import com.example.pawmate.events.AdoptionRequestCreatedEvent;
import com.example.notificationservice.NotificationRecord;
import com.example.notificationservice.NotificationRecordRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdoptionRequestNotificationListenerTest {
    @Mock
    private NotificationRecordRepository notifications;

    @Test
    void storesRequestCreatedNotificationOnce() {
        AdoptionRequestNotificationListener listener = new AdoptionRequestNotificationListener(notifications);
        AdoptionRequestCreatedEvent event = new AdoptionRequestCreatedEvent(
                "event-1", "ADOPTION_REQUEST_CREATED", Instant.parse("2026-12-05T00:00:00Z"),
                10L, 20L, 30L
        );
        when(notifications.existsByEventId("event-1")).thenReturn(false);

        listener.onAdoptionRequestCreated(event);

        ArgumentCaptor<NotificationRecord> savedCaptor = ArgumentCaptor.forClass(NotificationRecord.class);
        verify(notifications).save(savedCaptor.capture());
        assertEquals("event-1", savedCaptor.getValue().getEventId());
        assertEquals(10L, savedCaptor.getValue().getAdoptionRequestId());
        assertEquals(20L, savedCaptor.getValue().getAdopterId());
        assertEquals(30L, savedCaptor.getValue().getPetId());
    }

    @Test
    void ignoresDuplicateEvent() {
        AdoptionRequestNotificationListener listener = new AdoptionRequestNotificationListener(notifications);
        AdoptionRequestCreatedEvent event = new AdoptionRequestCreatedEvent(
                "event-1", "ADOPTION_REQUEST_CREATED", Instant.parse("2026-12-05T00:00:00Z"),
                10L, 20L, 30L
        );
        when(notifications.existsByEventId("event-1")).thenReturn(true);

        listener.onAdoptionRequestCreated(event);

        verify(notifications, never()).save(org.mockito.ArgumentMatchers.any(NotificationRecord.class));
    }
}

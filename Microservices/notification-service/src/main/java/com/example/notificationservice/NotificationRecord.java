package com.example.notificationservice;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "notification_records", uniqueConstraints = @UniqueConstraint(columnNames = "event_id"))
public class NotificationRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "event_id", nullable = false, unique = true)
    private String eventId;
    @Column(nullable = false)
    private String eventType;
    @Column(nullable = false)
    private Long adoptionRequestId;
    @Column(nullable = false)
    private Long adopterId;
    @Column(nullable = false)
    private Long petId;
    @Column(nullable = false)
    private Instant occurredAt;
    @Column(nullable = false)
    private Instant processedAt = Instant.now();
    @Column(nullable = false, length = 500)
    private String message;

    protected NotificationRecord() {}

    public NotificationRecord(String eventId, String eventType, Long adoptionRequestId,
                              Long adopterId, Long petId, Instant occurredAt, String message) {
        this.eventId = eventId;
        this.eventType = eventType;
        this.adoptionRequestId = adoptionRequestId;
        this.adopterId = adopterId;
        this.petId = petId;
        this.occurredAt = occurredAt;
        this.message = message;
    }

    public Long getId() { return id; }
    public String getEventId() { return eventId; }
    public String getEventType() { return eventType; }
    public Long getAdoptionRequestId() { return adoptionRequestId; }
    public Long getAdopterId() { return adopterId; }
    public Long getPetId() { return petId; }
    public Instant getOccurredAt() { return occurredAt; }
    public Instant getProcessedAt() { return processedAt; }
    public String getMessage() { return message; }
}

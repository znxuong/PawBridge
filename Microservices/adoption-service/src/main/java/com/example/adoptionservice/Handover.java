package com.example.adoptionservice;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Handover {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true) private Long requestId;
    @Column(nullable = false) private LocalDateTime scheduledAt;
    private LocalDateTime completedAt;
    protected Handover() {}
    public Handover(Long requestId, LocalDateTime scheduledAt) { this.requestId = requestId; this.scheduledAt = scheduledAt; }
    public Long getId() { return id; }
    public Long getRequestId() { return requestId; }
    public LocalDateTime getScheduledAt() { return scheduledAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public void complete() { completedAt = LocalDateTime.now(); }
}

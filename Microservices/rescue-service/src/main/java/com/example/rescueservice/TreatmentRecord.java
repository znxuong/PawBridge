package com.example.rescueservice;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class TreatmentRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long caseId;
    @Column(nullable = false) private String details;
    @Column(nullable = false) private LocalDateTime recordedAt = LocalDateTime.now();
    protected TreatmentRecord() {}
    public TreatmentRecord(Long caseId, String details) { this.caseId = caseId; this.details = details; }
    public Long getId() { return id; }
    public Long getCaseId() { return caseId; }
    public String getDetails() { return details; }
    public LocalDateTime getRecordedAt() { return recordedAt; }
}

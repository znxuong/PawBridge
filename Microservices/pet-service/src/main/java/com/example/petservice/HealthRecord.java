package com.example.petservice;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
public class HealthRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long petId;
    @Column(nullable = false) private String details;
    private LocalDate recordedOn = LocalDate.now();
    protected HealthRecord() {}
    public HealthRecord(Long petId, String details) { this.petId = petId; this.details = details; }
    public Long getId() { return id; }
    public Long getPetId() { return petId; }
    public String getDetails() { return details; }
    public LocalDate getRecordedOn() { return recordedOn; }
}

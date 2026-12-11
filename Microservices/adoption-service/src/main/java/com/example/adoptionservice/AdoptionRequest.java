package com.example.adoptionservice;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class AdoptionRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long petId;
    @Column(nullable = false) private Long adopterId;
    @Column(nullable = false) private String status = "PENDING";
    @Column(nullable = false) private LocalDateTime createdAt = LocalDateTime.now();
    protected AdoptionRequest() {}
    public AdoptionRequest(Long petId, Long adopterId) { this.petId = petId; this.adopterId = adopterId; }
    public Long getId() { return id; }
    public Long getPetId() { return petId; }
    public Long getAdopterId() { return adopterId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}

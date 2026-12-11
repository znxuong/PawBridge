package com.example.adoptionservice;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
public class AdoptionAgreement {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true) private Long requestId;
    @Column(nullable = false) private String commitments;
    private LocalDate signedOn;
    protected AdoptionAgreement() {}
    public AdoptionAgreement(Long requestId, String commitments) {
        this.requestId = requestId; this.commitments = commitments;
    }
    public Long getId() { return id; }
    public Long getRequestId() { return requestId; }
    public String getCommitments() { return commitments; }
    public LocalDate getSignedOn() { return signedOn; }
    public void sign() { signedOn = LocalDate.now(); }
}

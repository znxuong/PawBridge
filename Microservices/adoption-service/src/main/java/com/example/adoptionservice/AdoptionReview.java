package com.example.adoptionservice;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class AdoptionReview {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long requestId;
    @Column(nullable = false) private String decision;
    private String comment;
    @Column(nullable = false) private LocalDateTime reviewedAt = LocalDateTime.now();
    protected AdoptionReview() {}
    public AdoptionReview(Long requestId, String decision, String comment) {
        this.requestId = requestId; this.decision = decision; this.comment = comment;
    }
    public Long getId() { return id; }
    public Long getRequestId() { return requestId; }
    public String getDecision() { return decision; }
    public String getComment() { return comment; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
}

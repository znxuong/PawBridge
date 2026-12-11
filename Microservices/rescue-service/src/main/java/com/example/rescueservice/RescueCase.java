package com.example.rescueservice;

import jakarta.persistence.*;

@Entity
public class RescueCase {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true) private Long reportId;
    @Column(nullable = false) private Long rescueTeamId;
    @Column(nullable = false) private String status = "IN_PROGRESS";

    protected RescueCase() {}
    public RescueCase(Long reportId, Long rescueTeamId) { this.reportId = reportId; this.rescueTeamId = rescueTeamId; }
    public Long getId() { return id; }
    public Long getReportId() { return reportId; }
    public Long getRescueTeamId() { return rescueTeamId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}

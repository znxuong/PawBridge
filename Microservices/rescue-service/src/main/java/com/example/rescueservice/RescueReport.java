package com.example.rescueservice;

import jakarta.persistence.*;

@Entity
public class RescueReport {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String description;
    @Column(nullable = false) private String location;
    private String initialCondition;
    @Column(nullable = false) private String status = "RECEIVED";

    protected RescueReport() {}
    public RescueReport(String description, String location, String initialCondition) {
        this.description = description;
        this.location = location;
        this.initialCondition = initialCondition;
    }
    public Long getId() { return id; }
    public String getDescription() { return description; }
    public String getLocation() { return location; }
    public String getInitialCondition() { return initialCondition; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}

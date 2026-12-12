package com.example.rescueservice;

import jakarta.persistence.*;

@Entity
public class RescueTeam {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true) private String name;
    private String contact;
    protected RescueTeam() {}
    public RescueTeam(String name, String contact) { this.name = name; this.contact = contact; }
    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getContact() { return contact; }
    public void setContact(String contact) { this.contact = contact; }
}

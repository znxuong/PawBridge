package com.example.petservice;

import jakarta.persistence.*;

@Entity
public class Species {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, unique = true) private String name;
    protected Species() {}
    public Species(String name) { this.name = name; }
    public Long getId() { return id; }
    public String getName() { return name; }
}

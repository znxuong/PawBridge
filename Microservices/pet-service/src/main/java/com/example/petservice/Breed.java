package com.example.petservice;

import jakarta.persistence.*;

@Entity
public class Breed {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private Long speciesId;
    protected Breed() {}
    public Breed(String name, Long speciesId) { this.name = name; this.speciesId = speciesId; }
    public Long getId() { return id; }
    public String getName() { return name; }
    public Long getSpeciesId() { return speciesId; }
}

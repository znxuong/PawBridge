package com.example.petservice;

import jakarta.persistence.*;

@Entity
public class PetImage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long petId;
    @Column(nullable = false, length = 2048) private String imageUrl;
    protected PetImage() {}
    public PetImage(Long petId, String imageUrl) { this.petId = petId; this.imageUrl = imageUrl; }
    public Long getId() { return id; }
    public Long getPetId() { return petId; }
    public String getImageUrl() { return imageUrl; }
}

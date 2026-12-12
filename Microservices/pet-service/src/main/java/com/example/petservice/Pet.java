package com.example.petservice;

import jakarta.persistence.*;

@Entity
public class Pet {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String name;
    private Long speciesId;
    private Long breedId;
    @Column(length = 2000) private String description;
    @Lob @Column(columnDefinition = "CLOB") private String imageUrl;
    private Long rescueReportId;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private PetStatus status = PetStatus.AVAILABLE;

    protected Pet() {}
    public Pet(String name, Long speciesId, Long breedId, String description, Long rescueReportId) {
        this(name, speciesId, breedId, description, null, rescueReportId);
    }
    public Pet(String name, Long speciesId, Long breedId, String description, String imageUrl, Long rescueReportId) {
        this.name = name;
        this.speciesId = speciesId;
        this.breedId = breedId;
        this.description = description;
        this.imageUrl = imageUrl;
        this.rescueReportId = rescueReportId;
    }
    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Long getSpeciesId() { return speciesId; }
    public void setSpeciesId(Long speciesId) { this.speciesId = speciesId; }
    public Long getBreedId() { return breedId; }
    public void setBreedId(Long breedId) { this.breedId = breedId; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public Long getRescueReportId() { return rescueReportId; }
    public PetStatus getStatus() { return status; }
    public void setStatus(PetStatus status) { this.status = status; }
}

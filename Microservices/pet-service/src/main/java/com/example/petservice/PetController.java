package com.example.petservice;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PetController {
    private final PetRepository pets;
    private final SpeciesRepository species;
    private final BreedRepository breeds;
    private final PetImageRepository images;
    private final HealthRecordRepository healthRecords;
    private final String serverPort;
    private final String instanceId;

    public PetController(PetRepository pets, SpeciesRepository species, BreedRepository breeds,
                         PetImageRepository images, HealthRecordRepository healthRecords,
                         @Value("${server.port}") String serverPort,
                         @Value("${eureka.instance.instance-id:pet-service}") String instanceId) {
        this.pets = pets;
        this.species = species;
        this.breeds = breeds;
        this.images = images;
        this.healthRecords = healthRecords;
        this.serverPort = serverPort;
        this.instanceId = instanceId;
    }

    @GetMapping("/pets/instance-info")
    public Map<String, String> instanceInfo() {
        return Map.of("service", "pet-service", "port", serverPort, "instanceId", instanceId);
    }

    @GetMapping("/pets")
    public List<Pet> search(@RequestParam(required = false) PetStatus status,
                            @RequestParam(required = false) Long speciesId) {
        if (status != null && speciesId != null) return pets.findByStatusAndSpeciesId(status, speciesId);
        if (status != null) return pets.findByStatus(status);
        if (speciesId != null) return pets.findBySpeciesId(speciesId);
        return pets.findAll();
    }

    @GetMapping("/pets/{id}")
    public Pet getPet(@PathVariable Long id) { return pet(id); }

    @PostMapping("/pets/from-rescue")
    @ResponseStatus(HttpStatus.CREATED)
    public Pet rescuedPet(@Valid @RequestBody PetInput input) {
        return pets.save(new Pet(input.name(), input.speciesId(), input.breedId(),
                input.description(), input.rescueReportId()));
    }

    @GetMapping("/species")
    public List<Species> allSpecies() { return species.findAll(); }

    @PostMapping("/species")
    @ResponseStatus(HttpStatus.CREATED)
    public Species addSpecies(@Valid @RequestBody NameInput input) { return species.save(new Species(input.name())); }

    @GetMapping("/breeds")
    public List<Breed> allBreeds(@RequestParam(required = false) Long speciesId) {
        return speciesId == null ? breeds.findAll() : breeds.findBySpeciesId(speciesId);
    }

    @PostMapping("/breeds")
    @ResponseStatus(HttpStatus.CREATED)
    public Breed addBreed(@Valid @RequestBody BreedInput input) {
        if (!species.existsById(input.speciesId()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Species not found");
        return breeds.save(new Breed(input.name(), input.speciesId()));
    }

    @PostMapping("/pets/{id}/images")
    @ResponseStatus(HttpStatus.CREATED)
    public PetImage addImage(@PathVariable Long id, @Valid @RequestBody ImageInput input) {
        pet(id);
        return images.save(new PetImage(id, input.imageUrl()));
    }

    @GetMapping("/pets/{id}/images")
    public List<PetImage> images(@PathVariable Long id) {
        pet(id);
        return images.findByPetId(id);
    }

    @PostMapping("/pets/{id}/health-records")
    @ResponseStatus(HttpStatus.CREATED)
    public HealthRecord addHealthRecord(@PathVariable Long id, @Valid @RequestBody HealthInput input) {
        pet(id);
        return healthRecords.save(new HealthRecord(id, input.details()));
    }

    @GetMapping("/pets/{id}/health-records")
    public List<HealthRecord> healthRecords(@PathVariable Long id) {
        pet(id);
        return healthRecords.findByPetId(id);
    }

    @PutMapping("/pets/{id}/status")
    public Pet changeStatus(@PathVariable Long id, @Valid @RequestBody StatusInput input) {
        Pet pet = pet(id);
        PetStatus target;
        try { target = PetStatus.valueOf(input.status()); }
        catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid pet status", exception);
        }
        boolean validTransition = (pet.getStatus() == PetStatus.AVAILABLE && target == PetStatus.RESERVED)
                || (pet.getStatus() == PetStatus.RESERVED
                && (target == PetStatus.AVAILABLE || target == PetStatus.ADOPTED));
        if (!validTransition)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invalid pet status transition");
        pet.setStatus(target);
        return pets.save(pet);
    }

    private Pet pet(Long id) {
        return pets.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));
    }
    public record PetInput(@NotBlank String name, Long speciesId, Long breedId, String description, Long rescueReportId) {}
    public record NameInput(@NotBlank String name) {}
    public record BreedInput(@NotBlank String name, @NotNull Long speciesId) {}
    public record StatusInput(@NotBlank String status) {}
    public record ImageInput(@NotBlank String imageUrl) {}
    public record HealthInput(@NotBlank String details) {}
}

package com.example.petservice;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PetRepository extends JpaRepository<Pet, Long> {
    List<Pet> findByStatus(PetStatus status);
    List<Pet> findBySpeciesId(Long speciesId);
    List<Pet> findByStatusAndSpeciesId(PetStatus status, Long speciesId);
}

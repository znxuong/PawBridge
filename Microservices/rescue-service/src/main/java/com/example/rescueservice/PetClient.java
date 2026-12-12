package com.example.rescueservice;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "pet-service")
public interface PetClient {
    @PostMapping("/api/pets/from-rescue")
    void createRescuedPet(@RequestBody PetIntake input);

    record PetIntake(String name, Long speciesId, Long breedId, String description, Long rescueReportId) {}
}

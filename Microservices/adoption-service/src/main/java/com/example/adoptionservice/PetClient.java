package com.example.adoptionservice;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import java.util.Map;

@FeignClient(name = "pet-service")
public interface PetClient {
    @GetMapping("/api/pets/{id}")
    PetView getPet(@PathVariable("id") Long id);

    @PutMapping("/api/pets/{id}/status")
    void updatePetStatus(@PathVariable("id") Long id, @RequestBody Map<String, String> body);

    @GetMapping("/api/pets/instance-info")
    Map<String, String> getPetInstanceInfo();

    record PetView(Long id, String status) {}
}

package com.example.adoptionservice;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AdopterRepository extends JpaRepository<Adopter, Long> {
    Optional<Adopter> findByEmail(String email);
}

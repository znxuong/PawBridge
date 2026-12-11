package com.example.adoptionservice;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AdoptionAgreementRepository extends JpaRepository<AdoptionAgreement, Long> {
    Optional<AdoptionAgreement> findByRequestId(Long requestId);
}

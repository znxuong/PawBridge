package com.example.rescueservice;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RescueCaseRepository extends JpaRepository<RescueCase, Long> {
    Optional<RescueCase> findByReportId(Long reportId);
}

package com.example.notificationservice;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRecordRepository extends JpaRepository<NotificationRecord, Long> {
    boolean existsByEventId(String eventId);
    List<NotificationRecord> findAllByOrderByProcessedAtDesc();
}

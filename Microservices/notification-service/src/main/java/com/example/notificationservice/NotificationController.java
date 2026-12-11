package com.example.notificationservice;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationRecordRepository notifications;

    public NotificationController(NotificationRecordRepository notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public List<NotificationRecord> findAll() {
        return notifications.findAllByOrderByProcessedAtDesc();
    }
}

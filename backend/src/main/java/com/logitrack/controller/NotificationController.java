package com.logitrack.controller;

import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.Notification;
import com.logitrack.repository.NotificationRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping
    public List<Notification> list() {
        return notificationRepository.findTop100ByOrderByCreatedAtDesc();
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", notificationRepository.countByReadFlagFalse());
    }

    @PatchMapping("/{id}/read")
    public Notification markRead(@PathVariable UUID id) {
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));
        n.setReadFlag(true);
        return notificationRepository.save(n);
    }

    @PatchMapping("/read-all")
    @Transactional
    public Map<String, String> markAllRead() {
        List<Notification> all = notificationRepository.findTop100ByOrderByCreatedAtDesc();
        all.forEach(n -> n.setReadFlag(true));
        notificationRepository.saveAll(all);
        return Map.of("message", "All notifications marked read.");
    }
}

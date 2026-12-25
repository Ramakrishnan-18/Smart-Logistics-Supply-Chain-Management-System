package com.logitrack.service;

import com.logitrack.model.Notification;
import com.logitrack.repository.NotificationRepository;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public Notification push(String type, String severity, String title, String message) {
        Notification n = new Notification();
        n.setType(type);
        n.setSeverity(severity);
        n.setTitle(title);
        n.setMessage(message);
        n.setReadFlag(false);
        return notificationRepository.save(n);
    }
}

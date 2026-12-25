package com.logitrack.controller;

import com.logitrack.dto.DomainDtos.IncidentRequest;
import com.logitrack.dto.DomainDtos.ResolveIncidentRequest;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.Incident;
import com.logitrack.repository.IncidentRepository;
import com.logitrack.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/incidents")
public class IncidentController {

    private final IncidentRepository incidentRepository;
    private final NotificationService notificationService;

    public IncidentController(IncidentRepository incidentRepository, NotificationService notificationService) {
        this.incidentRepository = incidentRepository;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<Incident> listAll() {
        return incidentRepository.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incident create(@Valid @RequestBody IncidentRequest req) {
        Incident inc = new Incident();
        inc.setTitle(req.title().trim());
        inc.setCategory(req.category().trim().toUpperCase());
        inc.setSeverity(req.severity().trim().toUpperCase());
        inc.setReferenceCode(req.referenceCode());
        inc.setDescription(req.description().trim());
        inc.setStatus("OPEN");
        Incident saved = incidentRepository.save(inc);

        notificationService.push("INCIDENT",
                "CRITICAL".equals(saved.getSeverity()) ? "CRITICAL" : "WARNING",
                "Incident Logged: " + saved.getTitle(),
                saved.getCategory() + " • Severity: " + saved.getSeverity());

        return saved;
    }

    @PatchMapping("/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    public Incident resolve(@PathVariable UUID id, @Valid @RequestBody ResolveIncidentRequest req) {
        Incident inc = incidentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Incident not found: " + id));
        inc.setStatus("RESOLVED");
        inc.setResolutionNote(req.resolutionNote().trim());
        inc.setResolvedAt(Instant.now());
        return incidentRepository.save(inc);
    }
}

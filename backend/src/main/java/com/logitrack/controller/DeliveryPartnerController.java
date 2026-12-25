package com.logitrack.controller;

import com.logitrack.dto.DomainDtos.PartnerRequest;
import com.logitrack.exception.BusinessException;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.DeliveryPartner;
import com.logitrack.repository.DeliveryPartnerRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/partners")
public class DeliveryPartnerController {

    private final DeliveryPartnerRepository partnerRepository;

    public DeliveryPartnerController(DeliveryPartnerRepository partnerRepository) {
        this.partnerRepository = partnerRepository;
    }

    @GetMapping
    public List<DeliveryPartner> listAll() {
        return partnerRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER')")
    public DeliveryPartner create(@Valid @RequestBody PartnerRequest req) {
        if (partnerRepository.existsByCodeIgnoreCase(req.code())) {
            throw new BusinessException("Partner code already exists: " + req.code());
        }
        DeliveryPartner p = new DeliveryPartner();
        p.setCode(req.code().trim().toUpperCase());
        p.setName(req.name().trim());
        p.setVehicleType(req.vehicleType().trim().toUpperCase());
        p.setHubCity(req.hubCity().trim());
        p.setPhone(req.phone().trim());
        p.setAvailable(true);
        return partnerRepository.save(p);
    }

    @PatchMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'DELIVERY_PARTNER')")
    public DeliveryPartner toggle(@PathVariable UUID id, @RequestBody Map<String, Boolean> body) {
        DeliveryPartner p = partnerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Partner not found: " + id));
        p.setAvailable(body.getOrDefault("available", !p.isAvailable()));
        return partnerRepository.save(p);
    }
}

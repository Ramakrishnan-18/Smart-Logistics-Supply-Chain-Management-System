package com.logitrack.controller;

import com.logitrack.dto.DomainDtos.WarehouseRequest;
import com.logitrack.exception.BusinessException;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.Warehouse;
import com.logitrack.repository.WarehouseRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/warehouses")
public class WarehouseController {

    private final WarehouseRepository warehouseRepository;

    public WarehouseController(WarehouseRepository warehouseRepository) {
        this.warehouseRepository = warehouseRepository;
    }

    @GetMapping
    public List<Warehouse> listAll() {
        return warehouseRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER')")
    public Warehouse create(@Valid @RequestBody WarehouseRequest req) {
        if (warehouseRepository.existsByCodeIgnoreCase(req.code())) {
            throw new BusinessException("Warehouse code already exists: " + req.code());
        }
        Warehouse w = new Warehouse();
        apply(w, req);
        return warehouseRepository.save(w);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    public Warehouse update(@PathVariable UUID id, @Valid @RequestBody WarehouseRequest req) {
        Warehouse w = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found: " + id));
        apply(w, req);
        return warehouseRepository.save(w);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    public Warehouse updateStatus(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        Warehouse w = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found: " + id));
        String status = body.getOrDefault("status", "ACTIVE").toUpperCase();
        w.setStatus(status);
        return warehouseRepository.save(w);
    }

    private void apply(Warehouse w, WarehouseRequest req) {
        w.setCode(req.code().trim().toUpperCase());
        w.setName(req.name().trim());
        w.setCity(req.city().trim());
        w.setAddress(req.address().trim());
        w.setCapacityUnits(req.capacityUnits());
        w.setUsedUnits(req.usedUnits() != null ? req.usedUnits() : 0);
        w.setManagerName(req.managerName().trim());
        w.setStatus(req.status() != null && !req.status().isBlank() ? req.status().toUpperCase() : "ACTIVE");
    }
}

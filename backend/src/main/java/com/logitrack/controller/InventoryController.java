package com.logitrack.controller;

import com.logitrack.dto.DomainDtos.CreateInventoryRequest;
import com.logitrack.dto.DomainDtos.InventoryAdjustRequest;
import com.logitrack.exception.BusinessException;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.InventoryItem;
import com.logitrack.model.StockMovement;
import com.logitrack.repository.InventoryRepository;
import com.logitrack.repository.StockMovementRepository;
import com.logitrack.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/inventory")
public class InventoryController {

    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository movementRepository;
    private final NotificationService notificationService;

    public InventoryController(InventoryRepository inventoryRepository,
                               StockMovementRepository movementRepository,
                               NotificationService notificationService) {
        this.inventoryRepository = inventoryRepository;
        this.movementRepository = movementRepository;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<InventoryItem> listAll() {
        return inventoryRepository.findAll();
    }

    @GetMapping("/low-stock")
    public List<InventoryItem> lowStock() {
        return inventoryRepository.findLowStockItems();
    }

    @GetMapping("/movements")
    public List<StockMovement> movements() {
        return movementRepository.findTop100ByOrderByCreatedAtDesc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    @Transactional
    public InventoryItem add(@Valid @RequestBody CreateInventoryRequest req) {
        InventoryItem item = new InventoryItem();
        item.setSku(req.sku().trim().toUpperCase());
        item.setProductName(req.productName().trim());
        item.setWarehouseCode(req.warehouseCode().trim().toUpperCase());
        item.setAvailableStock(req.availableStock());
        item.setReservedStock(0);
        item.setReorderThreshold(req.reorderThreshold() != null ? req.reorderThreshold() : 20);
        InventoryItem saved = inventoryRepository.save(item);

        StockMovement m = new StockMovement();
        m.setSku(saved.getSku());
        m.setWarehouseCode(saved.getWarehouseCode());
        m.setMovementType("INBOUND");
        m.setQuantityDelta(saved.getAvailableStock());
        m.setBalanceAfter(saved.getAvailableStock());
        m.setReason("Initial stock registration");
        movementRepository.save(m);

        return saved;
    }

    @PostMapping("/{id}/adjust")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    @Transactional
    public InventoryItem adjust(@PathVariable UUID id, @Valid @RequestBody InventoryAdjustRequest req) {
        InventoryItem item = inventoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory record not found: " + id));

        int updated = item.getAvailableStock() + req.delta();
        if (updated < 0) {
            throw new BusinessException("Adjustment would make available stock negative (" + updated + ").");
        }
        item.setAvailableStock(updated);
        InventoryItem saved = inventoryRepository.save(item);

        StockMovement m = new StockMovement();
        m.setSku(saved.getSku());
        m.setWarehouseCode(saved.getWarehouseCode());
        m.setMovementType(req.movementType() != null && !req.movementType().isBlank()
                ? req.movementType().toUpperCase() : (req.delta() >= 0 ? "INBOUND" : "ADJUSTMENT"));
        m.setQuantityDelta(req.delta());
        m.setBalanceAfter(saved.getAvailableStock());
        m.setReason(req.reason());
        movementRepository.save(m);

        if (saved.getAvailableStock() <= saved.getReorderThreshold()) {
            notificationService.push("INVENTORY", "WARNING",
                    "Low Stock Alert: " + saved.getSku(),
                    saved.getProductName() + " at " + saved.getWarehouseCode()
                            + " has only " + saved.getAvailableStock() + " units left.");
        }

        return saved;
    }
}

package com.logitrack.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.UUID;

public class DomainDtos {

    public record ProductRequest(
            @NotBlank @Size(max = 60) String sku,
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Size(max = 80) String category,
            @Size(max = 500) String description,
            @NotNull @DecimalMin("0.01") BigDecimal unitPrice,
            @NotNull @DecimalMin("0.01") Double weightKg,
            Boolean active
    ) {}

    public record WarehouseRequest(
            @NotBlank @Size(max = 40) String code,
            @NotBlank @Size(max = 140) String name,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Size(max = 240) String address,
            @NotNull @Min(1) Integer capacityUnits,
            @Min(0) Integer usedUnits,
            @NotBlank @Size(max = 120) String managerName,
            String status
    ) {}

    public record InventoryAdjustRequest(
            @NotNull Integer delta,
            @NotBlank @Size(max = 200) String reason,
            String movementType
    ) {}

    public record CreateInventoryRequest(
            @NotBlank @Size(max = 60) String sku,
            @NotBlank @Size(max = 160) String productName,
            @NotBlank @Size(max = 40) String warehouseCode,
            @NotNull @Min(0) Integer availableStock,
            @Min(0) Integer reorderThreshold
    ) {}

    public record AssignPartnerRequest(@NotNull UUID partnerId) {}

    public record ShipmentEventRequest(
            @NotBlank String status,
            @NotBlank @Size(max = 120) String location,
            @Size(max = 300) String note
    ) {}

    public record PartnerRequest(
            @NotBlank @Size(max = 40) String code,
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 40) String vehicleType,
            @NotBlank @Size(max = 80) String hubCity,
            @NotBlank @Size(max = 40) String phone
    ) {}

    public record IncidentRequest(
            @NotBlank @Size(max = 140) String title,
            @NotBlank @Size(max = 40) String category,
            @NotBlank @Size(max = 20) String severity,
            @Size(max = 80) String referenceCode,
            @NotBlank @Size(max = 600) String description
    ) {}

    public record ResolveIncidentRequest(@NotBlank @Size(max = 500) String resolutionNote) {}
}

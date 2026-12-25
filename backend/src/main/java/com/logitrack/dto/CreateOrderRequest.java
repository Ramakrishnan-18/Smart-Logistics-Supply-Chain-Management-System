package com.logitrack.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateOrderRequest(
        @NotBlank @Size(max = 120) String customerName,
        @NotBlank @Size(max = 60) String sku,
        @NotNull @Min(1) @Max(10000) Integer quantity,
        @NotNull @DecimalMin("0.01") BigDecimal unitPrice,
        @NotBlank @Size(max = 120) String destinationCity
) {}

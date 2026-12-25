package com.logitrack.dto;

import com.logitrack.model.OrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateStatusRequest(
        @NotNull OrderStatus status,
        @Size(max = 240) String note
) {}

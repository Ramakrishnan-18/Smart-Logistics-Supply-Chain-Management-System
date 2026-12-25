package com.logitrack.dto;

import com.logitrack.model.Order;
import com.logitrack.model.OrderStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record OrderResponse(
        UUID id,
        String orderNumber,
        String customerName,
        String sku,
        String warehouseCode,
        Integer quantity,
        BigDecimal totalAmount,
        String destinationCity,
        OrderStatus status,
        Instant createdAt,
        Instant updatedAt
) {
    public static OrderResponse from(Order o) {
        return new OrderResponse(
                o.getId(), o.getOrderNumber(), o.getCustomerName(), o.getSku(),
                o.getWarehouseCode(), o.getQuantity(), o.getTotalAmount(),
                o.getDestinationCity(), o.getStatus(), o.getCreatedAt(), o.getUpdatedAt()
        );
    }
}

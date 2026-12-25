package com.logitrack.model;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public enum OrderStatus {
    CREATED,
    PENDING_INVENTORY,
    CONFIRMED,
    PROCESSING,
    PACKED,
    SHIPPED,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCELLED,
    FAILED,
    RETURN_REQUESTED,
    RETURNED;

    private static final Map<OrderStatus, Set<OrderStatus>> ALLOWED_TRANSITIONS =
            new EnumMap<>(OrderStatus.class);

    static {
        ALLOWED_TRANSITIONS.put(CREATED, EnumSet.of(PENDING_INVENTORY, CANCELLED, FAILED));
        ALLOWED_TRANSITIONS.put(PENDING_INVENTORY, EnumSet.of(CONFIRMED, FAILED, CANCELLED));
        ALLOWED_TRANSITIONS.put(CONFIRMED, EnumSet.of(PROCESSING, CANCELLED));
        ALLOWED_TRANSITIONS.put(PROCESSING, EnumSet.of(PACKED, CANCELLED));
        ALLOWED_TRANSITIONS.put(PACKED, EnumSet.of(SHIPPED));
        ALLOWED_TRANSITIONS.put(SHIPPED, EnumSet.of(OUT_FOR_DELIVERY, FAILED));
        ALLOWED_TRANSITIONS.put(OUT_FOR_DELIVERY, EnumSet.of(DELIVERED, FAILED));
        ALLOWED_TRANSITIONS.put(DELIVERED, EnumSet.of(RETURN_REQUESTED));
        ALLOWED_TRANSITIONS.put(RETURN_REQUESTED, EnumSet.of(RETURNED));
        ALLOWED_TRANSITIONS.put(CANCELLED, EnumSet.noneOf(OrderStatus.class));
        ALLOWED_TRANSITIONS.put(FAILED, EnumSet.noneOf(OrderStatus.class));
        ALLOWED_TRANSITIONS.put(RETURNED, EnumSet.noneOf(OrderStatus.class));
    }

    public boolean canTransitionTo(OrderStatus next) {
        return ALLOWED_TRANSITIONS.getOrDefault(this, Set.of()).contains(next);
    }
}

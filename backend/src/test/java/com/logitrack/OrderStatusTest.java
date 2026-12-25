package com.logitrack;

import com.logitrack.model.OrderStatus;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class OrderStatusTest {

    @Test
    void allowsValidLifecycleTransitions() {
        assertTrue(OrderStatus.CREATED.canTransitionTo(OrderStatus.PENDING_INVENTORY));
        assertTrue(OrderStatus.CONFIRMED.canTransitionTo(OrderStatus.PROCESSING));
        assertTrue(OrderStatus.PROCESSING.canTransitionTo(OrderStatus.PACKED));
        assertTrue(OrderStatus.PACKED.canTransitionTo(OrderStatus.SHIPPED));
        assertTrue(OrderStatus.SHIPPED.canTransitionTo(OrderStatus.OUT_FOR_DELIVERY));
        assertTrue(OrderStatus.OUT_FOR_DELIVERY.canTransitionTo(OrderStatus.DELIVERED));
        assertTrue(OrderStatus.DELIVERED.canTransitionTo(OrderStatus.RETURN_REQUESTED));
    }

    @Test
    void blocksInvalidTransitions() {
        assertFalse(OrderStatus.DELIVERED.canTransitionTo(OrderStatus.CANCELLED));
        assertFalse(OrderStatus.CANCELLED.canTransitionTo(OrderStatus.SHIPPED));
        assertFalse(OrderStatus.CONFIRMED.canTransitionTo(OrderStatus.DELIVERED));
        assertFalse(OrderStatus.PACKED.canTransitionTo(OrderStatus.CANCELLED));
    }
}

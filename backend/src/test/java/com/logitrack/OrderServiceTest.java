package com.logitrack;

import com.logitrack.dto.CreateOrderRequest;
import com.logitrack.dto.OrderResponse;
import com.logitrack.exception.BusinessException;
import com.logitrack.model.InventoryItem;
import com.logitrack.model.Order;
import com.logitrack.model.OrderStatus;
import com.logitrack.repository.*;
import com.logitrack.service.NotificationService;
import com.logitrack.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock OrderRepository orderRepository;
    @Mock InventoryRepository inventoryRepository;
    @Mock ShipmentRepository shipmentRepository;
    @Mock ShipmentEventRepository shipmentEventRepository;
    @Mock StockMovementRepository stockMovementRepository;
    @Mock OrderStatusHistoryRepository historyRepository;
    @Mock NotificationRepository notificationRepository;

    OrderService orderService;

    @BeforeEach
    void setUp() {
        NotificationService notificationService = new NotificationService(notificationRepository);
        orderService = new OrderService(orderRepository, inventoryRepository, shipmentRepository,
                shipmentEventRepository, stockMovementRepository, historyRepository, notificationService);
    }

    @Test
    void returnsExistingOrderForDuplicateIdempotencyKey() {
        Order existing = new Order();
        existing.setOrderNumber("LT-DUP001");
        existing.setCustomerName("Acme");
        existing.setSku("SKU-1");
        existing.setQuantity(2);
        existing.setTotalAmount(new BigDecimal("200.00"));
        existing.setDestinationCity("Mumbai");
        existing.setStatus(OrderStatus.CONFIRMED);

        when(orderRepository.findByIdempotencyKey("key-123")).thenReturn(Optional.of(existing));

        OrderResponse resp = orderService.createOrder(
                new CreateOrderRequest("Acme", "SKU-1", 2, new BigDecimal("100.00"), "Mumbai"),
                "key-123", "test@logitrack.local");

        assertEquals("LT-DUP001", resp.orderNumber());
        verify(inventoryRepository, never()).findFirstBySkuOrderByAvailableStockDesc(any());
    }

    @Test
    void throwsConflictWhenStockInsufficient() {
        InventoryItem item = new InventoryItem();
        item.setSku("SKU-LOW");
        item.setAvailableStock(2);
        item.setReservedStock(0);
        item.setWarehouseCode("HUB-BLR");

        when(orderRepository.findByIdempotencyKey("key-low")).thenReturn(Optional.empty());
        when(inventoryRepository.findFirstBySkuOrderByAvailableStockDesc("SKU-LOW")).thenReturn(Optional.of(item));

        assertThrows(BusinessException.class, () -> orderService.createOrder(
                new CreateOrderRequest("Acme", "SKU-LOW", 5, new BigDecimal("50.00"), "Delhi"),
                "key-low", "test@logitrack.local"));

        verify(orderRepository, never()).save(any());
    }

    @Test
    void releasesReservedStockWhenOrderCancelled() {
        UUID orderId = UUID.randomUUID();
        Order order = new Order();
        order.setOrderNumber("LT-CAN001");
        order.setSku("SKU-1");
        order.setWarehouseCode("HUB-BLR");
        order.setQuantity(5);
        order.setStatus(OrderStatus.CONFIRMED);

        InventoryItem item = new InventoryItem();
        item.setSku("SKU-1");
        item.setWarehouseCode("HUB-BLR");
        item.setAvailableStock(10);
        item.setReservedStock(5);

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(orderRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(inventoryRepository.findBySkuAndWarehouseCode("SKU-1", "HUB-BLR")).thenReturn(Optional.of(item));
        when(shipmentRepository.findByOrderNumber("LT-CAN001")).thenReturn(Optional.empty());

        OrderResponse resp = orderService.updateStatus(orderId, OrderStatus.CANCELLED, "Customer requested", "admin");

        assertEquals(OrderStatus.CANCELLED, resp.status());
        assertEquals(15, item.getAvailableStock());
        assertEquals(0, item.getReservedStock());
    }
}

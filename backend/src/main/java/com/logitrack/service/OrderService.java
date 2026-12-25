package com.logitrack.service;

import com.logitrack.dto.CreateOrderRequest;
import com.logitrack.dto.OrderResponse;
import com.logitrack.exception.BusinessException;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.*;
import com.logitrack.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final InventoryRepository inventoryRepository;
    private final ShipmentRepository shipmentRepository;
    private final ShipmentEventRepository shipmentEventRepository;
    private final StockMovementRepository stockMovementRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final NotificationService notificationService;

    public OrderService(OrderRepository orderRepository,
                        InventoryRepository inventoryRepository,
                        ShipmentRepository shipmentRepository,
                        ShipmentEventRepository shipmentEventRepository,
                        StockMovementRepository stockMovementRepository,
                        OrderStatusHistoryRepository historyRepository,
                        NotificationService notificationService) {
        this.orderRepository = orderRepository;
        this.inventoryRepository = inventoryRepository;
        this.shipmentRepository = shipmentRepository;
        this.shipmentEventRepository = shipmentEventRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.historyRepository = historyRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest req, String idempotencyKey, String actor) {
        return orderRepository.findByIdempotencyKey(idempotencyKey)
                .map(OrderResponse::from)
                .orElseGet(() -> processNewOrder(req, idempotencyKey, actor));
    }

    private OrderResponse processNewOrder(CreateOrderRequest req, String idempotencyKey, String actor) {
        InventoryItem item = inventoryRepository.findFirstBySkuOrderByAvailableStockDesc(req.sku())
                .orElseThrow(() -> new ResourceNotFoundException("SKU not found in inventory: " + req.sku()));

        if (item.getAvailableStock() < req.quantity()) {
            throw new BusinessException("Insufficient stock for SKU " + req.sku()
                    + ". Available: " + item.getAvailableStock());
        }

        item.setAvailableStock(item.getAvailableStock() - req.quantity());
        item.setReservedStock(item.getReservedStock() + req.quantity());
        inventoryRepository.save(item);

        Order order = new Order();
        order.setIdempotencyKey(idempotencyKey);
        order.setOrderNumber("LT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setCustomerName(req.customerName());
        order.setSku(req.sku());
        order.setWarehouseCode(item.getWarehouseCode());
        order.setQuantity(req.quantity());
        order.setTotalAmount(req.unitPrice().multiply(BigDecimal.valueOf(req.quantity())));
        order.setDestinationCity(req.destinationCity());
        order.setStatus(OrderStatus.CONFIRMED);
        Order saved = orderRepository.save(order);

        recordMovement(item.getSku(), item.getWarehouseCode(), "RESERVE",
                -req.quantity(), item.getAvailableStock(),
                "Reserved for order " + saved.getOrderNumber(), saved.getOrderNumber());

        if (item.getAvailableStock() <= item.getReorderThreshold()) {
            notificationService.push("INVENTORY", "WARNING",
                    "Low Stock Alert: " + item.getSku(),
                    item.getProductName() + " at " + item.getWarehouseCode()
                            + " dropped to " + item.getAvailableStock() + " units.");
        }

        recordHistory(saved.getId(), "CREATED", OrderStatus.CONFIRMED.name(),
                "Stock reserved at " + item.getWarehouseCode(), actor);

        Shipment shipment = new Shipment();
        shipment.setTrackingNumber("TRK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        shipment.setOrderNumber(saved.getOrderNumber());
        shipment.setDeliveryPartner("Auto-Assign Queue");
        shipment.setOriginHub(item.getWarehouseCode());
        shipment.setDestinationCity(req.destinationCity());
        shipment.setStatus("CONFIRMED");
        shipment.setProgressPercent(20);
        shipment.setEstimatedDelivery(Instant.now().plus(3, ChronoUnit.DAYS));
        Shipment savedShip = shipmentRepository.save(shipment);

        ShipmentEvent ev = new ShipmentEvent();
        ev.setShipmentId(savedShip.getId());
        ev.setStatus("CONFIRMED");
        ev.setLocation(item.getWarehouseCode());
        ev.setNote("Order confirmed and stock reserved.");
        shipmentEventRepository.save(ev);

        notificationService.push("ORDER", "SUCCESS",
                "Order Confirmed: " + saved.getOrderNumber(),
                saved.getQuantity() + "× " + saved.getSku() + " scheduled for " + saved.getDestinationCity());

        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> listOrders(OrderStatus status, Pageable pageable) {
        if (status != null) {
            return orderRepository.findByStatus(status, pageable).map(OrderResponse::from);
        }
        return orderRepository.findAll(pageable).map(OrderResponse::from);
    }

    @Transactional(readOnly = true)
    public OrderResponse getById(UUID id) {
        return orderRepository.findById(id)
                .map(OrderResponse::from)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<OrderStatusHistory> getHistory(UUID orderId) {
        return historyRepository.findByOrderIdOrderByCreatedAtAsc(orderId);
    }

    @Transactional
    public OrderResponse updateStatus(UUID orderId, OrderStatus targetStatus, String note, String actor) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        OrderStatus previous = order.getStatus();
        if (!previous.canTransitionTo(targetStatus)) {
            throw new BusinessException("Invalid transition from " + previous + " to " + targetStatus);
        }

        order.setStatus(targetStatus);
        Order saved = orderRepository.save(order);

        recordHistory(saved.getId(), previous.name(), targetStatus.name(),
                note != null && !note.isBlank() ? note : "Status updated via Control Tower", actor);

        // Release stock back if cancelled
        if (targetStatus == OrderStatus.CANCELLED && saved.getWarehouseCode() != null) {
            inventoryRepository.findBySkuAndWarehouseCode(saved.getSku(), saved.getWarehouseCode())
                    .ifPresent(item -> {
                        item.setAvailableStock(item.getAvailableStock() + saved.getQuantity());
                        item.setReservedStock(Math.max(0, item.getReservedStock() - saved.getQuantity()));
                        inventoryRepository.save(item);
                        recordMovement(item.getSku(), item.getWarehouseCode(), "RELEASE",
                                saved.getQuantity(), item.getAvailableStock(),
                                "Released from cancelled order " + saved.getOrderNumber(), saved.getOrderNumber());
                    });
        }

        // Convert reserved stock to outbound when delivered
        if (targetStatus == OrderStatus.DELIVERED && saved.getWarehouseCode() != null) {
            inventoryRepository.findBySkuAndWarehouseCode(saved.getSku(), saved.getWarehouseCode())
                    .ifPresent(item -> {
                        item.setReservedStock(Math.max(0, item.getReservedStock() - saved.getQuantity()));
                        inventoryRepository.save(item);
                        recordMovement(item.getSku(), item.getWarehouseCode(), "OUTBOUND",
                                0, item.getAvailableStock(),
                                "Fulfilled & delivered order " + saved.getOrderNumber(), saved.getOrderNumber());
                    });
        }

        shipmentRepository.findByOrderNumber(saved.getOrderNumber()).ifPresent(shipment -> {
            shipment.setStatus(targetStatus.name());
            shipment.setProgressPercent(progressFor(targetStatus));
            Shipment updatedShip = shipmentRepository.save(shipment);

            ShipmentEvent ev = new ShipmentEvent();
            ev.setShipmentId(updatedShip.getId());
            ev.setStatus(targetStatus.name());
            ev.setLocation(targetStatus == OrderStatus.DELIVERED ? saved.getDestinationCity() : shipment.getOriginHub());
            ev.setNote("Order moved to " + targetStatus.name());
            shipmentEventRepository.save(ev);
        });

        String sev = switch (targetStatus) {
            case DELIVERED -> "SUCCESS";
            case CANCELLED, FAILED -> "CRITICAL";
            default -> "INFO";
        };
        notificationService.push("ORDER", sev,
                "Order " + saved.getOrderNumber() + " → " + targetStatus.name(),
                "Customer: " + saved.getCustomerName() + " • Destination: " + saved.getDestinationCity());

        return OrderResponse.from(saved);
    }

    private void recordHistory(UUID orderId, String from, String to, String note, String actor) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrderId(orderId);
        h.setFromStatus(from);
        h.setToStatus(to);
        h.setNote(note);
        h.setChangedBy(actor != null ? actor : "system");
        historyRepository.save(h);
    }

    private void recordMovement(String sku, String wh, String type, int delta, int balance, String reason, String ref) {
        StockMovement m = new StockMovement();
        m.setSku(sku);
        m.setWarehouseCode(wh);
        m.setMovementType(type);
        m.setQuantityDelta(delta);
        m.setBalanceAfter(balance);
        m.setReason(reason);
        m.setReferenceCode(ref);
        stockMovementRepository.save(m);
    }

    public static int progressFor(OrderStatus status) {
        return switch (status) {
            case CREATED, PENDING_INVENTORY -> 10;
            case CONFIRMED -> 20;
            case PROCESSING -> 38;
            case PACKED -> 55;
            case SHIPPED -> 72;
            case OUT_FOR_DELIVERY -> 88;
            case DELIVERED -> 100;
            default -> 0;
        };
    }
}

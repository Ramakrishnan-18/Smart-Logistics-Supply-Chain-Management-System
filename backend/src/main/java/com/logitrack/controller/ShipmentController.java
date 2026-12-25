package com.logitrack.controller;

import com.logitrack.dto.DomainDtos.AssignPartnerRequest;
import com.logitrack.dto.DomainDtos.ShipmentEventRequest;
import com.logitrack.exception.ResourceNotFoundException;
import com.logitrack.model.DeliveryPartner;
import com.logitrack.model.OrderStatus;
import com.logitrack.model.Shipment;
import com.logitrack.model.ShipmentEvent;
import com.logitrack.repository.DeliveryPartnerRepository;
import com.logitrack.repository.OrderRepository;
import com.logitrack.repository.ShipmentEventRepository;
import com.logitrack.repository.ShipmentRepository;
import com.logitrack.service.NotificationService;
import com.logitrack.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/shipments")
public class ShipmentController {

    private final ShipmentRepository shipmentRepository;
    private final ShipmentEventRepository eventRepository;
    private final DeliveryPartnerRepository partnerRepository;
    private final OrderRepository orderRepository;
    private final NotificationService notificationService;

    public ShipmentController(ShipmentRepository shipmentRepository,
                              ShipmentEventRepository eventRepository,
                              DeliveryPartnerRepository partnerRepository,
                              OrderRepository orderRepository,
                              NotificationService notificationService) {
        this.shipmentRepository = shipmentRepository;
        this.eventRepository = eventRepository;
        this.partnerRepository = partnerRepository;
        this.orderRepository = orderRepository;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<Shipment> listAll() {
        return shipmentRepository.findAll();
    }

    @GetMapping("/track/{trackingNumber}")
    public Map<String, Object> track(@PathVariable String trackingNumber) {
        Shipment s = shipmentRepository.findByTrackingNumberIgnoreCase(trackingNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Tracking number not found: " + trackingNumber));
        List<ShipmentEvent> events = eventRepository.findByShipmentIdOrderByCreatedAtAsc(s.getId());
        return Map.of("shipment", s, "events", events);
    }

    @GetMapping("/{id}/events")
    public List<ShipmentEvent> events(@PathVariable UUID id) {
        return eventRepository.findByShipmentIdOrderByCreatedAtAsc(id);
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER')")
    @Transactional
    public Shipment assignPartner(@PathVariable UUID id, @Valid @RequestBody AssignPartnerRequest req) {
        Shipment s = shipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Shipment not found: " + id));
        DeliveryPartner partner = partnerRepository.findById(req.partnerId())
                .orElseThrow(() -> new ResourceNotFoundException("Partner not found: " + req.partnerId()));

        s.setPartnerId(partner.getId());
        s.setDeliveryPartner(partner.getName());
        Shipment saved = shipmentRepository.save(s);

        partner.setActiveAssignments(partner.getActiveAssignments() + 1);
        partnerRepository.save(partner);

        ShipmentEvent ev = new ShipmentEvent();
        ev.setShipmentId(saved.getId());
        ev.setStatus(saved.getStatus());
        ev.setLocation(partner.getHubCity());
        ev.setNote("Assigned to delivery partner: " + partner.getName() + " (" + partner.getVehicleType() + ")");
        eventRepository.save(ev);

        notificationService.push("SHIPMENT", "INFO",
                "Partner Assigned: " + saved.getTrackingNumber(),
                partner.getName() + " will handle delivery to " + saved.getDestinationCity());

        return saved;
    }

    @PostMapping("/{id}/events")
    @PreAuthorize("hasAnyRole('ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER', 'DELIVERY_PARTNER')")
    @Transactional
    public Shipment addEvent(@PathVariable UUID id, @Valid @RequestBody ShipmentEventRequest req) {
        Shipment s = shipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Shipment not found: " + id));

        String nextStatus = req.status().trim().toUpperCase();
        s.setStatus(nextStatus);

        try {
            OrderStatus os = OrderStatus.valueOf(nextStatus);
            s.setProgressPercent(OrderService.progressFor(os));
            orderRepository.findByOrderNumber(s.getOrderNumber()).ifPresent(o -> {
                if (o.getStatus().canTransitionTo(os)) {
                    o.setStatus(os);
                    orderRepository.save(o);
                }
            });
        } catch (IllegalArgumentException ignored) {
            if ("DELAYED".equals(nextStatus)) {
                s.setProgressPercent(Math.max(10, s.getProgressPercent()));
            }
        }

        if ("DELIVERED".equals(nextStatus)) {
            s.setProgressPercent(100);
            s.setProofOfDeliveryNote(req.note() != null ? req.note() : "Delivered and signed");
            if (s.getPartnerId() != null) {
                partnerRepository.findById(s.getPartnerId()).ifPresent(p -> {
                    p.setActiveAssignments(Math.max(0, p.getActiveAssignments() - 1));
                    p.setCompletedDeliveries(p.getCompletedDeliveries() + 1);
                    partnerRepository.save(p);
                });
            }
        }

        Shipment saved = shipmentRepository.save(s);

        ShipmentEvent ev = new ShipmentEvent();
        ev.setShipmentId(saved.getId());
        ev.setStatus(nextStatus);
        ev.setLocation(req.location().trim());
        ev.setNote(req.note());
        eventRepository.save(ev);

        String sev = "DELIVERED".equals(nextStatus) ? "SUCCESS"
                : ("FAILED".equals(nextStatus) || "DELAYED".equals(nextStatus)) ? "WARNING" : "INFO";
        notificationService.push("SHIPMENT", sev,
                "Shipment " + saved.getTrackingNumber() + " • " + nextStatus,
                "Location: " + req.location() + (req.note() != null && !req.note().isBlank() ? " — " + req.note() : ""));

        return saved;
    }
}

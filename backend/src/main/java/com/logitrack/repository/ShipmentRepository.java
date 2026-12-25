package com.logitrack.repository;

import com.logitrack.model.Shipment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ShipmentRepository extends JpaRepository<Shipment, UUID> {
    Optional<Shipment> findByOrderNumber(String orderNumber);
    Optional<Shipment> findByTrackingNumberIgnoreCase(String trackingNumber);
    long countByStatusNotIn(java.util.List<String> statuses);
}

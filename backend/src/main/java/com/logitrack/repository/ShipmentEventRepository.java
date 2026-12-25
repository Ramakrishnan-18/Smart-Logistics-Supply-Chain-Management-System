package com.logitrack.repository;

import com.logitrack.model.ShipmentEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ShipmentEventRepository extends JpaRepository<ShipmentEvent, UUID> {
    List<ShipmentEvent> findByShipmentIdOrderByCreatedAtAsc(UUID shipmentId);
}

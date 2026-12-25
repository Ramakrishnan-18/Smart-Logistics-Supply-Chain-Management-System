package com.logitrack.repository;

import com.logitrack.model.DeliveryPartner;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface DeliveryPartnerRepository extends JpaRepository<DeliveryPartner, UUID> {
    boolean existsByCodeIgnoreCase(String code);
    Optional<DeliveryPartner> findByCodeIgnoreCase(String code);
}

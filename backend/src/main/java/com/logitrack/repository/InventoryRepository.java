package com.logitrack.repository;

import com.logitrack.model.InventoryItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InventoryRepository extends JpaRepository<InventoryItem, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<InventoryItem> findFirstBySkuOrderByAvailableStockDesc(String sku);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<InventoryItem> findBySkuAndWarehouseCode(String sku, String warehouseCode);

    @Query("SELECT i FROM InventoryItem i WHERE i.availableStock <= i.reorderThreshold ORDER BY i.availableStock ASC")
    List<InventoryItem> findLowStockItems();

    @Query("SELECT COUNT(i) FROM InventoryItem i WHERE i.availableStock <= i.reorderThreshold")
    long countLowStockItems();
}

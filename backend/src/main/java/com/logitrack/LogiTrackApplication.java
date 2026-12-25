package com.logitrack;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import com.logitrack.model.InventoryItem;
import com.logitrack.repository.InventoryRepository;

@SpringBootApplication
public class LogiTrackApplication {
    public static void main(String[] args) {
        SpringApplication.run(LogiTrackApplication.class, args);
    }

    @Bean
    CommandLineRunner seedInventory(InventoryRepository inventoryRepository) {
        return args -> {
            seedItem(inventoryRepository, "LT-MOBILE-001", "Mobiles", "HUB-NORTH", 75, 20);
            seedItem(inventoryRepository, "LT-LAPTOP-101", "Laptops", "HUB-WEST", 40, 12);
            seedItem(inventoryRepository, "LT-BOX-101", "Shipping Boxes", "HUB-CENTRAL", 180, 30);
            seedItem(inventoryRepository, "LT-CABLE-221", "USB-C Cables", "HUB-EAST", 120, 25);
        };
    }

    private void seedItem(InventoryRepository repository, String sku, String productName,
                          String warehouseCode, int availableStock, int reservedStock) {
        boolean exists = repository.findAll().stream()
                .anyMatch(item -> item.getSku().equalsIgnoreCase(sku)
                        && item.getWarehouseCode().equalsIgnoreCase(warehouseCode));
        if (exists) {
            return;
        }

        InventoryItem item = new InventoryItem();
        item.setSku(sku);
        item.setProductName(productName);
        item.setWarehouseCode(warehouseCode);
        item.setAvailableStock(availableStock);
        item.setReservedStock(reservedStock);
        repository.save(item);
    }
}

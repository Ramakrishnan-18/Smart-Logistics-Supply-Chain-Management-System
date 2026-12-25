package com.logitrack.config;

import com.logitrack.model.*;
import com.logitrack.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final DeliveryPartnerRepository partnerRepository;
    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final ShipmentRepository shipmentRepository;
    private final ShipmentEventRepository shipmentEventRepository;
    private final StockMovementRepository movementRepository;
    private final NotificationRepository notificationRepository;
    private final IncidentRepository incidentRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.demo-password:ChangeMe@123}")
    private String demoPassword;

    public DataSeeder(UserRepository userRepository,
                      WarehouseRepository warehouseRepository,
                      ProductRepository productRepository,
                      InventoryRepository inventoryRepository,
                      DeliveryPartnerRepository partnerRepository,
                      OrderRepository orderRepository,
                      OrderStatusHistoryRepository historyRepository,
                      ShipmentRepository shipmentRepository,
                      ShipmentEventRepository shipmentEventRepository,
                      StockMovementRepository movementRepository,
                      NotificationRepository notificationRepository,
                      IncidentRepository incidentRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.warehouseRepository = warehouseRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.partnerRepository = partnerRepository;
        this.orderRepository = orderRepository;
        this.historyRepository = historyRepository;
        this.shipmentRepository = shipmentRepository;
        this.shipmentEventRepository = shipmentEventRepository;
        this.movementRepository = movementRepository;
        this.notificationRepository = notificationRepository;
        this.incidentRepository = incidentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        if (warehouseRepository.count() == 0) seedWarehouses();
        if (productRepository.count() == 0) seedProducts();
        if (inventoryRepository.count() == 0) seedInventory();
        if (partnerRepository.count() == 0) seedPartners();
        if (orderRepository.count() == 0) seedOrdersAndShipments();
        if (incidentRepository.count() == 0) seedIncidents();
        if (notificationRepository.count() == 0) seedNotifications();
        log.info("LogiTrack seed check complete.");
    }

    private void seedUsers() {
        createUserIfMissing("Aarav Mehta", "admin@logitrack.local", Role.ADMIN);
        createUserIfMissing("Priya Nair", "ops@logitrack.local", Role.OPERATIONS_MANAGER);
        createUserIfMissing("Rohan Sharma", "warehouse@logitrack.local", Role.WAREHOUSE_MANAGER);
        createUserIfMissing("Vikram Rao", "driver@logitrack.local", Role.DELIVERY_PARTNER);
        createUserIfMissing("Ananya Kapoor", "customer@logitrack.local", Role.CUSTOMER);
    }

    private void createUserIfMissing(String name, String email, Role role) {
        if (userRepository.existsByEmailIgnoreCase(email)) return;
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(demoPassword));
        u.setRole(role);
        u.setActive(true);
        userRepository.save(u);
    }

    private void seedWarehouses() {
        warehouseRepository.saveAll(List.of(
                wh("HUB-BLR", "Bengaluru South Fulfillment", "Bengaluru", "Electronic City Phase 2, Plot 44", 12000, 8450, "Rohan Sharma", "ACTIVE"),
                wh("HUB-MUM", "Mumbai West Port Depot", "Mumbai", "Bhiwandi Logistics Park, Gate 7", 15000, 11800, "Kabir Joshi", "ACTIVE"),
                wh("HUB-DEL", "NCR North Distribution", "Gurugram", "Manesar Industrial Zone, Sector 8", 10000, 6200, "Sneha Verma", "ACTIVE"),
                wh("HUB-CHE", "Chennai Harbor Cross-Dock", "Chennai", "Sriperumbudur Corridor, Block B", 8000, 2900, "Karthik Iyer", "MAINTENANCE")
        ));
    }

    private Warehouse wh(String code, String name, String city, String addr, int cap, int used, String mgr, String status) {
        Warehouse w = new Warehouse();
        w.setCode(code); w.setName(name); w.setCity(city); w.setAddress(addr);
        w.setCapacityUnits(cap); w.setUsedUnits(used); w.setManagerName(mgr); w.setStatus(status);
        return w;
    }

    private void seedProducts() {
        productRepository.saveAll(List.of(
                prod("LT-SCN-201", "Laser Barcode Scanner Pro", "Hardware", "Wireless industrial 2D scanner with dock", "149.00", 0.45),
                prod("LT-PAL-104", "Smart IoT Pallet Sensor", "IoT", "GPS + temperature + shock telemetry node", "89.50", 0.30),
                prod("LT-BOX-500", "Reinforced Export Crate XL", "Packaging", "Heavy-duty stackable corrugated shipping crate", "42.00", 4.20),
                prod("LT-LBL-880", "Thermal Shipping Labels (10K)", "Supplies", "Waterproof 4x6 direct thermal roll pack", "34.00", 2.10),
                prod("LT-BAT-310", "Lithium Fleet Battery Pack", "Power", "Cold-chain safe 48V portable backup unit", "310.00", 6.50),
                prod("LT-CON-770", "Cold-Chain Gel Container", "Cold Chain", "48-hour insulated pharma transport box", "124.00", 3.40)
        ));
    }

    private Product prod(String sku, String name, String cat, String desc, String price, double wt) {
        Product p = new Product();
        p.setSku(sku); p.setName(name); p.setCategory(cat); p.setDescription(desc);
        p.setUnitPrice(new BigDecimal(price)); p.setWeightKg(wt); p.setActive(true);
        return p;
    }

    private void seedInventory() {
        List<InventoryItem> items = List.of(
                inv("LT-SCN-201", "Laser Barcode Scanner Pro", "HUB-BLR", 142, 12, 25),
                inv("LT-PAL-104", "Smart IoT Pallet Sensor", "HUB-MUM", 14, 18, 25),
                inv("LT-BOX-500", "Reinforced Export Crate XL", "HUB-DEL", 410, 40, 80),
                inv("LT-LBL-880", "Thermal Shipping Labels (10K)", "HUB-BLR", 18, 5, 30),
                inv("LT-BAT-310", "Lithium Fleet Battery Pack", "HUB-MUM", 56, 8, 15),
                inv("LT-CON-770", "Cold-Chain Gel Container", "HUB-CHE", 9, 6, 20)
        );
        inventoryRepository.saveAll(items);

        for (InventoryItem i : items) {
            StockMovement m = new StockMovement();
            m.setSku(i.getSku());
            m.setWarehouseCode(i.getWarehouseCode());
            m.setMovementType("INBOUND");
            m.setQuantityDelta(i.getAvailableStock());
            m.setBalanceAfter(i.getAvailableStock());
            m.setReason("Initial warehouse stock audit");
            movementRepository.save(m);
        }
    }

    private InventoryItem inv(String sku, String name, String wh, int avail, int res, int thresh) {
        InventoryItem i = new InventoryItem();
        i.setSku(sku); i.setProductName(name); i.setWarehouseCode(wh);
        i.setAvailableStock(avail); i.setReservedStock(res); i.setReorderThreshold(thresh);
        return i;
    }

    private void seedPartners() {
        partnerRepository.saveAll(List.of(
                partner("DP-SWIFT", "SwiftLine Express", "VAN", "Bengaluru", "+91-98450-11220", 2, 184, 4.9),
                partner("DP-BLUE", "BlueDart Freight Fleet", "TRUCK", "Mumbai", "+91-98200-44551", 1, 312, 4.8),
                partner("DP-VORTEX", "Vortex Air Cargo", "AIR_CARGO", "Gurugram", "+91-98110-77882", 1, 96, 4.9),
                partner("DP-METRO", "MetroDash Last-Mile", "BIKE", "Chennai", "+91-98400-33449", 0, 140, 4.7)
        ));
    }

    private DeliveryPartner partner(String code, String name, String vt, String city, String phone, int active, int done, double rating) {
        DeliveryPartner p = new DeliveryPartner();
        p.setCode(code); p.setName(name); p.setVehicleType(vt); p.setHubCity(city);
        p.setPhone(phone); p.setAvailable(true); p.setActiveAssignments(active);
        p.setCompletedDeliveries(done); p.setRating(rating);
        return p;
    }

    private void seedOrdersAndShipments() {
        DeliveryPartner swift = partnerRepository.findByCodeIgnoreCase("DP-SWIFT").orElse(null);
        DeliveryPartner blue = partnerRepository.findByCodeIgnoreCase("DP-BLUE").orElse(null);
        DeliveryPartner vortex = partnerRepository.findByCodeIgnoreCase("DP-VORTEX").orElse(null);

        createSeedOrder("LT-20261001", "Nova MedTech Pvt Ltd", "LT-CON-770", "HUB-CHE", 10, "1240.00", "Hyderabad", OrderStatus.OUT_FOR_DELIVERY, swift, 88);
        createSeedOrder("LT-20261002", "Apex Retail Group", "LT-SCN-201", "HUB-BLR", 12, "1788.00", "Pune", OrderStatus.SHIPPED, blue, 72);
        createSeedOrder("LT-20261003", "Horizon Auto Parts", "LT-BAT-310", "HUB-MUM", 4, "1240.00", "Ahmedabad", OrderStatus.DELIVERED, blue, 100);
        createSeedOrder("LT-20261004", "Orbit E-Commerce", "LT-BOX-500", "HUB-DEL", 40, "1680.00", "Jaipur", OrderStatus.PACKED, vortex, 55);
        createSeedOrder("LT-20261005", "Meridian Cold Logistics", "LT-PAL-104", "HUB-MUM", 18, "1611.00", "Kochi", OrderStatus.CONFIRMED, null, 20);
        createSeedOrder("LT-20261006", "Zenith Pharma Corp", "LT-LBL-880", "HUB-BLR", 15, "510.00", "Bengaluru", OrderStatus.DELIVERED, swift, 100);
    }

    private void createSeedOrder(String orderNum, String customer, String sku, String wh, int qty,
                                 String total, String dest, OrderStatus status, DeliveryPartner partner, int pct) {
        Order o = new Order();
        o.setIdempotencyKey("seed-" + orderNum);
        o.setOrderNumber(orderNum);
        o.setCustomerName(customer);
        o.setSku(sku);
        o.setWarehouseCode(wh);
        o.setQuantity(qty);
        o.setTotalAmount(new BigDecimal(total));
        o.setDestinationCity(dest);
        o.setStatus(status);
        Order saved = orderRepository.save(o);

        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrderId(saved.getId());
        h.setFromStatus("CREATED");
        h.setToStatus(status.name());
        h.setNote("Seeded operational order");
        h.setChangedBy("system");
        historyRepository.save(h);

        Shipment s = new Shipment();
        s.setTrackingNumber("TRK-" + orderNum.substring(3));
        s.setOrderNumber(orderNum);
        s.setPartnerId(partner != null ? partner.getId() : null);
        s.setDeliveryPartner(partner != null ? partner.getName() : "Auto-Assign Queue");
        s.setOriginHub(wh);
        s.setDestinationCity(dest);
        s.setStatus(status.name());
        s.setProgressPercent(pct);
        s.setEstimatedDelivery(Instant.now().plus(status == OrderStatus.DELIVERED ? -1 : 2, ChronoUnit.DAYS));
        Shipment savedShip = shipmentRepository.save(s);

        ShipmentEvent ev = new ShipmentEvent();
        ev.setShipmentId(savedShip.getId());
        ev.setStatus("CONFIRMED");
        ev.setLocation(wh);
        ev.setNote("Stock reserved & manifest generated.");
        shipmentEventRepository.save(ev);

        if (pct > 20) {
            ShipmentEvent ev2 = new ShipmentEvent();
            ev2.setShipmentId(savedShip.getId());
            ev2.setStatus(status.name());
            ev2.setLocation(pct == 100 ? dest : "Transit Hub → " + dest);
            ev2.setNote(pct == 100 ? "Signed proof of delivery captured." : "Package cleared sorting scan.");
            shipmentEventRepository.save(ev2);
        }
    }

    private void seedIncidents() {
        Incident i1 = new Incident();
        i1.setTitle("Reefer truck delay near Nellore toll");
        i1.setCategory("SHIPMENT_DELAY");
        i1.setSeverity("HIGH");
        i1.setStatus("OPEN");
        i1.setReferenceCode("TRK-20261001");
        i1.setDescription("Heavy highway congestion caused a 95-minute delay on cold-chain route to Hyderabad.");
        incidentRepository.save(i1);

        Incident i2 = new Incident();
        i2.setTitle("Conveyor belt calibration at HUB-CHE");
        i2.setCategory("WAREHOUSE_OUTAGE");
        i2.setSeverity("MEDIUM");
        i2.setStatus("OPEN");
        i2.setReferenceCode("HUB-CHE");
        i2.setDescription("Scheduled preventive maintenance reducing dock throughput by 25% today.");
        incidentRepository.save(i2);
    }

    private void seedNotifications() {
        Notification n1 = new Notification();
        n1.setType("INVENTORY"); n1.setSeverity("WARNING");
        n1.setTitle("Low Stock Alert: LT-CON-770");
        n1.setMessage("Cold-Chain Gel Container at HUB-CHE has 9 units left (threshold: 20).");
        notificationRepository.save(n1);

        Notification n2 = new Notification();
        n2.setType("SHIPMENT"); n2.setSeverity("INFO");
        n2.setTitle("Out for Delivery: TRK-20261001");
        n2.setMessage("SwiftLine Express dispatched Nova MedTech order to Hyderabad.");
        notificationRepository.save(n2);

        Notification n3 = new Notification();
        n3.setType("ORDER"); n3.setSeverity("SUCCESS");
        n3.setTitle("Delivered: LT-20261003");
        n3.setMessage("Horizon Auto Parts shipment completed successfully in Ahmedabad.");
        n3.setReadFlag(true);
        notificationRepository.save(n3);
    }
}

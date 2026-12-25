package com.logitrack.service;

import com.logitrack.dto.DashboardStatsResponse;
import com.logitrack.dto.DashboardStatsResponse.DailyTrendPoint;
import com.logitrack.dto.DashboardStatsResponse.WarehouseUtilPoint;
import com.logitrack.model.Order;
import com.logitrack.model.OrderStatus;
import com.logitrack.model.Warehouse;
import com.logitrack.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AnalyticsService {

    private final OrderRepository orderRepository;
    private final ShipmentRepository shipmentRepository;
    private final InventoryRepository inventoryRepository;
    private final WarehouseRepository warehouseRepository;
    private final IncidentRepository incidentRepository;
    private final NotificationRepository notificationRepository;

    public AnalyticsService(OrderRepository orderRepository,
                            ShipmentRepository shipmentRepository,
                            InventoryRepository inventoryRepository,
                            WarehouseRepository warehouseRepository,
                            IncidentRepository incidentRepository,
                            NotificationRepository notificationRepository) {
        this.orderRepository = orderRepository;
        this.shipmentRepository = shipmentRepository;
        this.inventoryRepository = inventoryRepository;
        this.warehouseRepository = warehouseRepository;
        this.incidentRepository = incidentRepository;
        this.notificationRepository = notificationRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getSummary() {
        long total = orderRepository.count();
        BigDecimal revenue = orderRepository.sumActiveRevenue(List.of(OrderStatus.CANCELLED, OrderStatus.FAILED));
        long delivered = orderRepository.countByStatus(OrderStatus.DELIVERED);
        long active = shipmentRepository.countByStatusNotIn(List.of("DELIVERED", "CANCELLED"));
        long lowStock = inventoryRepository.countLowStockItems();
        long openIncidents = incidentRepository.countByStatusNot("RESOLVED");
        long unread = notificationRepository.countByReadFlagFalse();
        double onTimeRate = total == 0 ? 100.0 : Math.round((delivered * 1000.0) / total) / 10.0;

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (Object[] row : orderRepository.countGroupedByStatus()) {
            byStatus.put(row[0].toString(), (Long) row[1]);
        }

        List<Warehouse> whList = warehouseRepository.findAll();
        int totalCap = 0;
        int totalUsed = 0;
        List<WarehouseUtilPoint> whPoints = new ArrayList<>();
        for (Warehouse w : whList) {
            totalCap += w.getCapacityUnits();
            totalUsed += w.getUsedUnits();
            double pct = w.getCapacityUnits() == 0 ? 0.0
                    : Math.round((w.getUsedUnits() * 1000.0) / w.getCapacityUnits()) / 10.0;
            whPoints.add(new WarehouseUtilPoint(w.getCode(), w.getName(), w.getCity(),
                    w.getUsedUnits(), w.getCapacityUnits(), pct));
        }
        double utilPct = totalCap == 0 ? 0.0 : Math.round((totalUsed * 1000.0) / totalCap) / 10.0;

        // 7-day order & revenue trend
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM dd");
        Map<LocalDate, long[]> orderBuckets = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> revBuckets = new LinkedHashMap<>();
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            orderBuckets.put(d, new long[]{0});
            revBuckets.put(d, BigDecimal.ZERO);
        }

        for (Order o : orderRepository.findAll()) {
            LocalDate d = o.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate();
            if (orderBuckets.containsKey(d)) {
                orderBuckets.get(d)[0]++;
                if (o.getStatus() != OrderStatus.CANCELLED && o.getStatus() != OrderStatus.FAILED) {
                    revBuckets.put(d, revBuckets.get(d).add(o.getTotalAmount()));
                }
            }
        }

        List<DailyTrendPoint> trend = new ArrayList<>();
        for (LocalDate d : orderBuckets.keySet()) {
            trend.add(new DailyTrendPoint(d.format(fmt), orderBuckets.get(d)[0], revBuckets.get(d)));
        }

        return new DashboardStatsResponse(
                total, revenue, active, delivered, lowStock, openIncidents,
                onTimeRate, utilPct, unread, byStatus, whPoints, trend
        );
    }
}

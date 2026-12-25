package com.logitrack.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardStatsResponse(
        long totalOrders,
        BigDecimal totalRevenue,
        long activeShipments,
        long deliveredOrders,
        long lowStockItems,
        long openIncidents,
        double onTimeRate,
        double warehouseUtilization,
        long unreadNotifications,
        Map<String, Long> ordersByStatus,
        List<WarehouseUtilPoint> warehouses,
        List<DailyTrendPoint> dailyTrend
) {
    public record WarehouseUtilPoint(String code, String name, String city, int usedUnits, int capacityUnits, double percent) {}
    public record DailyTrendPoint(String day, long orders, BigDecimal revenue) {}
}

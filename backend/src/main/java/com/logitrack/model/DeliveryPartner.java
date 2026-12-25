package com.logitrack.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "delivery_partners", indexes = {
        @Index(name = "idx_partner_code", columnList = "code", unique = true)
})
public class DeliveryPartner {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 40)
    private String vehicleType; // VAN, TRUCK, BIKE, AIR_CARGO

    @Column(nullable = false, length = 80)
    private String hubCity;

    @Column(nullable = false, length = 40)
    private String phone;

    @Column(nullable = false)
    private boolean available = true;

    @Column(nullable = false)
    private Integer activeAssignments = 0;

    @Column(nullable = false)
    private Integer completedDeliveries = 0;

    @Column(nullable = false)
    private Double rating = 4.8;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public String getHubCity() { return hubCity; }
    public void setHubCity(String hubCity) { this.hubCity = hubCity; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public Integer getActiveAssignments() { return activeAssignments; }
    public void setActiveAssignments(Integer activeAssignments) { this.activeAssignments = activeAssignments; }
    public Integer getCompletedDeliveries() { return completedDeliveries; }
    public void setCompletedDeliveries(Integer completedDeliveries) { this.completedDeliveries = completedDeliveries; }
    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }
    public Instant getCreatedAt() { return createdAt; }
}

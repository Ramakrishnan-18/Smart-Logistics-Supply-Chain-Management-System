package com.logitrack.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "shipments", indexes = {
        @Index(name = "idx_shipments_tracking", columnList = "trackingNumber")
})
public class Shipment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 40)
    private String trackingNumber;

    @Column(nullable = false, length = 40)
    private String orderNumber;

    private UUID partnerId;

    @Column(nullable = false, length = 80)
    private String deliveryPartner;

    @Column(nullable = false, length = 80)
    private String originHub;

    @Column(nullable = false, length = 80)
    private String destinationCity;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(nullable = false)
    private Integer progressPercent = 10;

    @Column(length = 300)
    private String proofOfDeliveryNote;

    @Column(nullable = false)
    private Instant estimatedDelivery;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getTrackingNumber() { return trackingNumber; }
    public void setTrackingNumber(String trackingNumber) { this.trackingNumber = trackingNumber; }
    public String getOrderNumber() { return orderNumber; }
    public void setOrderNumber(String orderNumber) { this.orderNumber = orderNumber; }
    public UUID getPartnerId() { return partnerId; }
    public void setPartnerId(UUID partnerId) { this.partnerId = partnerId; }
    public String getDeliveryPartner() { return deliveryPartner; }
    public void setDeliveryPartner(String deliveryPartner) { this.deliveryPartner = deliveryPartner; }
    public String getOriginHub() { return originHub; }
    public void setOriginHub(String originHub) { this.originHub = originHub; }
    public String getDestinationCity() { return destinationCity; }
    public void setDestinationCity(String destinationCity) { this.destinationCity = destinationCity; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Integer getProgressPercent() { return progressPercent; }
    public void setProgressPercent(Integer progressPercent) { this.progressPercent = progressPercent; }
    public String getProofOfDeliveryNote() { return proofOfDeliveryNote; }
    public void setProofOfDeliveryNote(String proofOfDeliveryNote) { this.proofOfDeliveryNote = proofOfDeliveryNote; }
    public Instant getEstimatedDelivery() { return estimatedDelivery; }
    public void setEstimatedDelivery(Instant estimatedDelivery) { this.estimatedDelivery = estimatedDelivery; }
    public Instant getUpdatedAt() { return updatedAt; }
}

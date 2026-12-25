import React from 'react';

function badgeTone(status) {
  if (status === 'DELIVERED') return 'emerald';
  if (status === 'FAILED' || status === 'CANCELLED') return 'rose';
  if (status === 'OUT_FOR_DELIVERY' || status === 'SHIPPED') return 'cyan';
  return 'amber';
}

export default function ShipmentTimeline({ shipments }) {
  if (!shipments.length) {
    return <div className="empty-state">No active shipments available.</div>;
  }

  return (
    <div className="shipment-list">
      {shipments.map((s) => (
        <div className="shipment-item" key={s.id || s.trackingNumber}>
          <div className="shipment-top">
            <span className="mono">{s.trackingNumber}</span>
            <span className={`status-badge ${badgeTone(s.status)}`}>{s.status}</span>
          </div>
          <div className="shipment-route">
            <strong>{s.originHub}</strong>
            <span>──────────▸</span>
            <strong>{s.destinationCity}</strong>
          </div>
          <div className="progress-rail">
            <div className="progress-fill" style={{ width: `${s.progressPercent || 0}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

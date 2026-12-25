import React, { useState } from 'react';
import { logitrackApi } from '../api/logitrackApi.js';

function tone(status) {
  if (status === 'DELIVERED') return 'emerald';
  if (status === 'FAILED' || status === 'CANCELLED' || status === 'DELAYED') return 'rose';
  if (status === 'OUT_FOR_DELIVERY' || status === 'SHIPPED') return 'cyan';
  return 'amber';
}

export default function ShipmentsView({ shipments, partners, role, onRefresh, notify }) {
  const [trackCode, setTrackCode] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [activeShipment, setActiveShipment] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventForm, setEventForm] = useState({ status: 'SHIPPED', location: '', note: '' });
  const [partnerChoice, setPartnerChoice] = useState('');

  const canManage = ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER'].includes(role);
  const canUpdateEvent = ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER', 'DELIVERY_PARTNER'].includes(role);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackCode.trim()) return;
    try {
      const data = await logitrackApi.trackShipment(trackCode.trim());
      setTrackResult(data);
    } catch (err) {
      setTrackResult(null);
      notify(err.message, 'error');
    }
  };

  const openShipment = async (s) => {
    setActiveShipment(s);
    setPartnerChoice(s.partnerId || '');
    setEventForm({ status: s.status === 'CONFIRMED' ? 'SHIPPED' : s.status === 'SHIPPED' ? 'OUT_FOR_DELIVERY' : 'DELIVERED', location: s.destinationCity, note: '' });
    const list = await logitrackApi.getShipmentEvents(s.id).catch(() => []);
    setEvents(list);
  };

  const handleAssign = async () => {
    if (!partnerChoice || !activeShipment) return;
    try {
      const updated = await logitrackApi.assignPartner(activeShipment.id, partnerChoice);
      setActiveShipment(updated);
      setEvents(await logitrackApi.getShipmentEvents(updated.id));
      await onRefresh();
      notify('Delivery partner assigned!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handlePostEvent = async (e) => {
    e.preventDefault();
    if (!activeShipment) return;
    try {
      const updated = await logitrackApi.addShipmentEvent(activeShipment.id, eventForm);
      setActiveShipment(updated);
      setEvents(await logitrackApi.getShipmentEvents(updated.id));
      setEventForm({ ...eventForm, note: '' });
      await onRefresh();
      notify(`Shipment moved to ${eventForm.status}`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Live Tracking Lookup</h2>
          <span className="panel-tag">PUBLIC TRACKER</span>
        </div>
        <form onSubmit={handleTrack} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="search-box"
            style={{ flex: 1 }}
            placeholder="Enter tracking number (e.g., TRK-20261001)"
            value={trackCode}
            onChange={(e) => setTrackCode(e.target.value)}
          />
          <button className="btn-primary" type="submit">Track Shipment</button>
          {trackResult && (
            <button className="btn-ghost" type="button" onClick={() => setTrackResult(null)}>Clear</button>
          )}
        </form>

        {trackResult && (
          <div className="shipment-item" style={{ marginTop: 16 }}>
            <div className="shipment-top">
              <strong className="mono">{trackResult.shipment.trackingNumber}</strong>
              <span className={`status-badge ${tone(trackResult.shipment.status)}`}>
                {trackResult.shipment.status}
              </span>
            </div>
            <div className="shipment-route">
              <strong>{trackResult.shipment.originHub}</strong>
              <span>──────────▸</span>
              <strong>{trackResult.shipment.destinationCity}</strong>
              <span style={{ marginLeft: 'auto' }}>Partner: {trackResult.shipment.deliveryPartner}</span>
            </div>
            <div className="progress-rail">
              <div className="progress-fill" style={{ width: `${trackResult.shipment.progressPercent}%` }} />
            </div>
            <div className="timeline">
              {trackResult.events.map((ev) => (
                <div className="timeline-step" key={ev.id}>
                  <strong>{ev.status} · {ev.location}</strong>
                  <span>{ev.note}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Fleet Shipments</h2>
          <span className="panel-tag">{shipments.length} ACTIVE &amp; ARCHIVED</span>
        </div>

        <div className="shipment-list">
          {shipments.map((s) => (
            <div className="shipment-item" key={s.id}>
              <div className="shipment-top">
                <div>
                  <span className="mono">{s.trackingNumber}</span>
                  <span style={{ color: 'var(--text-muted)', marginLeft: 10, fontSize: 12 }}>
                    Order {s.orderNumber}
                  </span>
                </div>
                <div className="actions-row">
                  <span className={`status-badge ${tone(s.status)}`}>{s.status}</span>
                  <button className="btn-ghost btn-sm" onClick={() => openShipment(s)}>
                    Manage / Timeline
                  </button>
                </div>
              </div>
              <div className="shipment-route">
                <strong>{s.originHub}</strong>
                <span>──────────▸</span>
                <strong>{s.destinationCity}</strong>
                <span style={{ marginLeft: 'auto', fontSize: 12 }}>
                  Carrier: <strong style={{ color: 'var(--cyan)' }}>{s.deliveryPartner}</strong>
                </span>
              </div>
              <div className="progress-rail">
                <div
                  className={`progress-fill ${s.status === 'FAILED' || s.status === 'DELAYED' ? 'rose' : ''}`}
                  style={{ width: `${s.progressPercent || 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {activeShipment && (
        <div className="drawer-backdrop" onClick={() => setActiveShipment(null)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <div>
                <span className="panel-tag">{activeShipment.trackingNumber}</span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 21, marginTop: 8 }}>
                  {activeShipment.originHub} → {activeShipment.destinationCity}
                </h2>
              </div>
              <button className="btn-ghost btn-sm" onClick={() => setActiveShipment(null)}>✕</button>
            </div>

            <div className="info-kv">
              <div><small>Status</small><strong>{activeShipment.status}</strong></div>
              <div><small>Progress</small><strong>{activeShipment.progressPercent}%</strong></div>
              <div><small>Order</small><strong className="mono">{activeShipment.orderNumber}</strong></div>
              <div><small>Partner</small><strong>{activeShipment.deliveryPartner}</strong></div>
            </div>

            {canManage && (
              <div className="panel" style={{ marginBottom: 0, padding: 16 }}>
                <div className="form-field" style={{ marginBottom: 10 }}>
                  <label>Assign Delivery Partner</label>
                  <select value={partnerChoice} onChange={(e) => setPartnerChoice(e.target.value)}>
                    <option value="">Select partner...</option>
                    {partners.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.vehicleType} · {p.hubCity})
                      </option>
                    ))}
                  </select>
                </div>
                <button className="btn-primary btn-sm" onClick={handleAssign}>Assign Partner</button>
              </div>
            )}

            {canUpdateEvent && (
              <form className="panel form-grid" style={{ marginBottom: 0, padding: 16 }} onSubmit={handlePostEvent}>
                <strong style={{ fontSize: 13 }}>Log Transit Checkpoint / Proof of Delivery</strong>
                <div className="form-row">
                  <div className="form-field">
                    <label>Status</label>
                    <select value={eventForm.status} onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}>
                      <option value="PROCESSING">PROCESSING</option>
                      <option value="PACKED">PACKED</option>
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                      <option value="DELIVERED">DELIVERED</option>
                      <option value="DELAYED">DELAYED</option>
                      <option value="FAILED">FAILED</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Location</label>
                    <input value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} required />
                  </div>
                </div>
                <div className="form-field">
                  <label>Note / Proof of Delivery</label>
                  <input value={eventForm.note} onChange={(e) => setEventForm({ ...eventForm, note: e.target.value })} placeholder="Signed by receiver / hub scan note" />
                </div>
                <button className="btn-primary btn-sm" type="submit">Post Checkpoint</button>
              </form>
            )}

            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>Tracking History</h3>
              <div className="timeline">
                {events.map((ev) => (
                  <div className="timeline-step" key={ev.id}>
                    <strong>{ev.status} · {ev.location}</strong>
                    <span>{ev.note}</span>
                    <br />
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

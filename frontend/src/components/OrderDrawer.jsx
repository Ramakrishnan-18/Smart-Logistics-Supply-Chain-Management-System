import React, { useEffect, useState } from 'react';
import { logitrackApi } from '../api/logitrackApi.js';

const NEXT_TRANSITIONS = {
  CREATED: ['PENDING_INVENTORY', 'CANCELLED'],
  PENDING_INVENTORY: ['CONFIRMED', 'FAILED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['PACKED', 'CANCELLED'],
  PACKED: ['SHIPPED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'FAILED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  DELIVERED: ['RETURN_REQUESTED'],
  RETURN_REQUESTED: ['RETURNED'],
  CANCELLED: [],
  FAILED: [],
  RETURNED: [],
};

export default function OrderDrawer({ order, onClose, onStatusChange, canManage }) {
  const [history, setHistory] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!order) return;
    logitrackApi.getOrderHistory(order.id).then(setHistory).catch(() => setHistory([]));
  }, [order]);

  if (!order) return null;
  const options = NEXT_TRANSITIONS[order.status] || [];

  const handleMove = async (target) => {
    setBusy(true);
    try {
      await onStatusChange(order.id, target, note);
      setNote('');
      const refreshed = await logitrackApi.getOrderHistory(order.id);
      setHistory(refreshed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <span className="panel-tag">{order.orderNumber}</span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginTop: 8 }}>
              {order.customerName}
            </h2>
          </div>
          <button className="btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <div className="info-kv">
          <div><small>Status</small><strong>{order.status}</strong></div>
          <div><small>Total</small><strong className="mono">${Number(order.totalAmount).toFixed(2)}</strong></div>
          <div><small>SKU</small><strong className="mono">{order.sku}</strong></div>
          <div><small>Quantity</small><strong>{order.quantity} units</strong></div>
          <div><small>Origin Hub</small><strong className="mono">{order.warehouseCode || '—'}</strong></div>
          <div><small>Destination</small><strong>{order.destinationCity}</strong></div>
        </div>

        {canManage && options.length > 0 && (
          <div className="panel" style={{ marginBottom: 0, padding: 16 }}>
            <div className="form-field" style={{ marginBottom: 12 }}>
              <label>Update Lifecycle Status</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (e.g., packed at bay 4)"
              />
            </div>
            <div className="actions-row">
              {options.map((st) => (
                <button
                  key={st}
                  disabled={busy}
                  className={st === 'CANCELLED' || st === 'FAILED' ? 'btn-danger' : st === 'DELIVERED' ? 'btn-success' : 'btn-primary btn-sm'}
                  onClick={() => handleMove(st)}
                >
                  {st === 'CANCELLED' ? 'Cancel & Release Stock' : `→ ${st}`}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, marginBottom: 8 }}>
            Audit Timeline
          </h3>
          {history.length === 0 ? (
            <div className="empty-state">No transition history yet.</div>
          ) : (
            <div className="timeline">
              {history.map((h) => (
                <div className="timeline-step" key={h.id}>
                  <strong>{h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : h.toStatus}</strong>
                  <span>{h.note}</span>
                  <br />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {new Date(h.createdAt).toLocaleString()} · {h.changedBy}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

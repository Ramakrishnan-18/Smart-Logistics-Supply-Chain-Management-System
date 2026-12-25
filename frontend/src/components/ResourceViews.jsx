import React, { useState } from 'react';
import { logitrackApi } from '../api/logitrackApi.js';

/* ---------- PRODUCTS VIEW ---------- */
export function ProductsView({ products, role, onRefresh, notify }) {
  const canEdit = ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER'].includes(role);
  const [cat, setCat] = useState('ALL');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ sku: '', name: '', category: 'Hardware', description: '', unitPrice: 99, weightKg: 1 });

  const cats = ['ALL', ...new Set(products.map((p) => p.category))];
  const shown = cat === 'ALL' ? products : products.filter((p) => p.category === cat);

  const openNew = () => {
    setForm({ sku: '', name: '', category: 'Hardware', description: '', unitPrice: 99, weightKg: 1 });
    setModal('new');
  };

  const openEdit = (p) => {
    setForm({ sku: p.sku, name: p.name, category: p.category, description: p.description || '', unitPrice: Number(p.unitPrice), weightKg: Number(p.weightKg) });
    setModal(p.id);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (modal === 'new') await logitrackApi.createProduct(form);
      else await logitrackApi.updateProduct(modal, form);
      setModal(null);
      await onRefresh();
      notify('Product saved successfully.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await logitrackApi.deleteProduct(id);
      await onRefresh();
      notify('Product deleted.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Product Catalog</h2>
        <div className="actions-row">
          <span className="panel-tag">{shown.length} SKUS</span>
          {canEdit && <button className="btn-primary btn-sm" onClick={openNew}>+ Add Product</button>}
        </div>
      </div>

      <div className="filter-bar">
        {cats.map((c) => (
          <button key={c} className={`pill-btn ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>

      <div className="card-grid">
        {shown.map((p) => (
          <div className="entity-card" key={p.id}>
            <div className="entity-top">
              <div>
                <div className="mono" style={{ color: 'var(--cyan)' }}>{p.sku}</div>
                <div className="entity-title" style={{ marginTop: 4 }}>{p.name}</div>
              </div>
              <span className="status-badge violet">{p.category}</span>
            </div>
            <p className="entity-sub">{p.description || 'Enterprise supply chain SKU'}</p>
            <div className="info-kv">
              <div><small>Unit Price</small><strong className="mono">${Number(p.unitPrice).toFixed(2)}</strong></div>
              <div><small>Weight</small><strong>{p.weightKg} kg</strong></div>
            </div>
            {canEdit && (
              <div className="actions-row">
                <button className="btn-ghost btn-sm" onClick={() => openEdit(p)}>Edit</button>
                <button className="btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>{modal === 'new' ? 'Register Product' : 'Edit Product'}</h2>
            <form className="form-grid" onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-field"><label>SKU</label><input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required /></div>
                <div className="form-field"><label>Category</label><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required /></div>
              </div>
              <div className="form-field"><label>Product Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-field"><label>Description</label><textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-field"><label>Unit Price ($)</label><input type="number" step="0.01" min="0.01" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} required /></div>
                <div className="form-field"><label>Weight (kg)</label><input type="number" step="0.01" min="0.01" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })} required /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- INVENTORY VIEW ---------- */
export function InventoryView({ inventory, movements, warehouses, onRefresh, notify }) {
  const [lowOnly, setLowOnly] = useState(false);
  const [adjustItem, setAdjustItem] = useState(null);
  const [adjForm, setAdjForm] = useState({ delta: 25, reason: 'Restock shipment received' });
  const [showAdd, setShowAdd] = useState(false);
  const [newForm, setNewForm] = useState({ sku: '', productName: '', warehouseCode: warehouses[0]?.code || 'HUB-BLR', availableStock: 50, reorderThreshold: 20 });

  const shown = lowOnly ? inventory.filter((i) => i.availableStock <= i.reorderThreshold) : inventory;

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await logitrackApi.adjustInventory(adjustItem.id, adjForm);
      setAdjustItem(null);
      await onRefresh();
      notify('Inventory updated & audited.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await logitrackApi.addInventory(newForm);
      setShowAdd(false);
      await onRefresh();
      notify('Inventory SKU registered.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Warehouse Stock Matrix</h2>
          <div className="actions-row">
            <button className={`pill-btn ${lowOnly ? 'active' : ''}`} onClick={() => setLowOnly(!lowOnly)}>
              Low Stock Only
            </button>
            <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Add Stock Line</button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>SKU</th><th>Product</th><th>Warehouse</th><th>Available</th><th>Reserved</th><th>Threshold</th><th>Health</th><th>Action</th></tr>
            </thead>
            <tbody>
              {shown.map((item) => {
                const low = item.availableStock <= item.reorderThreshold;
                return (
                  <tr key={item.id}>
                    <td className="mono">{item.sku}</td>
                    <td>{item.productName}</td>
                    <td className="mono">{item.warehouseCode}</td>
                    <td><strong>{item.availableStock}</strong></td>
                    <td>{item.reservedStock}</td>
                    <td>{item.reorderThreshold}</td>
                    <td><span className={`status-badge ${low ? 'rose' : 'emerald'}`}>{low ? 'LOW STOCK' : 'HEALTHY'}</span></td>
                    <td><button className="btn-ghost btn-sm" onClick={() => { setAdjustItem(item); setAdjForm({ delta: 25, reason: 'Restock batch received' }); }}>Adjust</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Stock Movement Audit Log</h2>
          <span className="panel-tag">{movements.length} EVENTS</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Time</th><th>Type</th><th>SKU</th><th>Hub</th><th>Delta</th><th>Balance</th><th>Reason</th></tr></thead>
            <tbody>
              {movements.slice(0, 20).map((m) => (
                <tr key={m.id}>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(m.createdAt).toLocaleString()}</td>
                  <td><span className={`status-badge ${m.movementType === 'RELEASE' || m.movementType === 'INBOUND' ? 'emerald' : 'cyan'}`}>{m.movementType}</span></td>
                  <td className="mono">{m.sku}</td>
                  <td className="mono">{m.warehouseCode}</td>
                  <td className="mono" style={{ color: m.quantityDelta >= 0 ? 'var(--emerald)' : 'var(--amber)' }}>
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </td>
                  <td className="mono">{m.balanceAfter}</td>
                  <td>{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {adjustItem && (
        <div className="modal-backdrop" onClick={() => setAdjustItem(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Adjust Stock · {adjustItem.sku}</h2>
            <p className="entity-sub" style={{ marginBottom: 14 }}>Current available: {adjustItem.availableStock} at {adjustItem.warehouseCode}</p>
            <form className="form-grid" onSubmit={handleAdjust}>
              <div className="form-field"><label>Quantity Change (+ add / - remove)</label><input type="number" value={adjForm.delta} onChange={(e) => setAdjForm({ ...adjForm, delta: Number(e.target.value) })} required /></div>
              <div className="form-field"><label>Reason</label><input value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} required /></div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setAdjustItem(null)}>Cancel</button>
                <button type="submit" className="btn-primary">Apply Adjustment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Add Stock Record</h2>
            <form className="form-grid" onSubmit={handleAdd}>
              <div className="form-row">
                <div className="form-field"><label>SKU</label><input value={newForm.sku} onChange={(e) => setNewForm({ ...newForm, sku: e.target.value })} required /></div>
                <div className="form-field"><label>Warehouse Code</label><input value={newForm.warehouseCode} onChange={(e) => setNewForm({ ...newForm, warehouseCode: e.target.value })} required /></div>
              </div>
              <div className="form-field"><label>Product Name</label><input value={newForm.productName} onChange={(e) => setNewForm({ ...newForm, productName: e.target.value })} required /></div>
              <div className="form-row">
                <div className="form-field"><label>Initial Stock</label><input type="number" min="0" value={newForm.availableStock} onChange={(e) => setNewForm({ ...newForm, availableStock: Number(e.target.value) })} required /></div>
                <div className="form-field"><label>Reorder Threshold</label><input type="number" min="0" value={newForm.reorderThreshold} onChange={(e) => setNewForm({ ...newForm, reorderThreshold: Number(e.target.value) })} required /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- WAREHOUSES VIEW ---------- */
export function WarehousesView({ warehouses, onRefresh, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', city: '', address: '', capacityUnits: 8000, usedUnits: 0, managerName: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await logitrackApi.createWarehouse(form);
      setShowAdd(false);
      await onRefresh();
      notify('Warehouse hub created.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleStatus = async (w) => {
    const next = w.status === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE';
    try {
      await logitrackApi.updateWarehouseStatus(w.id, next);
      await onRefresh();
      notify(`${w.code} set to ${next}`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Fulfillment Hubs &amp; Capacity</h2>
        <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Register Hub</button>
      </div>
      <div className="card-grid">
        {warehouses.map((w) => {
          const pct = w.capacityUnits ? Math.round((w.usedUnits * 100) / w.capacityUnits) : 0;
          return (
            <div className="entity-card" key={w.id}>
              <div className="entity-top">
                <div>
                  <div className="mono" style={{ color: 'var(--cyan)' }}>{w.code}</div>
                  <div className="entity-title" style={{ marginTop: 4 }}>{w.name}</div>
                </div>
                <span className={`status-badge ${w.status === 'ACTIVE' ? 'emerald' : 'amber'}`}>{w.status}</span>
              </div>
              <p className="entity-sub">{w.address}, {w.city}</p>
              <div className="gauge-head">
                <span>Capacity Used</span>
                <strong className="mono">{w.usedUnits}/{w.capacityUnits} ({pct}%)</strong>
              </div>
              <div className="progress-rail">
                <div className={`progress-fill ${pct >= 85 ? 'rose' : pct >= 70 ? 'amber' : ''}`} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <div className="entity-top" style={{ marginTop: 4 }}>
                <span className="entity-sub">Manager: <strong>{w.managerName}</strong></span>
                <button className="btn-ghost btn-sm" onClick={() => toggleStatus(w)}>Toggle Status</button>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Register Warehouse Hub</h2>
            <form className="form-grid" onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-field"><label>Code</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="HUB-HYD" required /></div>
                <div className="form-field"><label>City</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></div>
              </div>
              <div className="form-field"><label>Hub Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-field"><label>Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required /></div>
              <div className="form-row">
                <div className="form-field"><label>Capacity (units)</label><input type="number" min="1" value={form.capacityUnits} onChange={(e) => setForm({ ...form, capacityUnits: Number(e.target.value) })} required /></div>
                <div className="form-field"><label>Manager</label><input value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} required /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Hub</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- DELIVERY PARTNERS VIEW ---------- */
export function PartnersView({ partners, onRefresh, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', vehicleType: 'VAN', hubCity: '', phone: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await logitrackApi.createPartner(form);
      setShowAdd(false);
      await onRefresh();
      notify('Delivery partner onboarded.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggle = async (p) => {
    try {
      await logitrackApi.togglePartnerAvailability(p.id, !p.available);
      await onRefresh();
      notify(`${p.name} marked ${!p.available ? 'Available' : 'Busy'}`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Delivery Fleet &amp; Partners</h2>
        <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Add Partner</button>
      </div>
      <div className="card-grid">
        {partners.map((p) => (
          <div className="entity-card" key={p.id}>
            <div className="entity-top">
              <div>
                <div className="mono" style={{ color: 'var(--cyan)' }}>{p.code} · {p.vehicleType}</div>
                <div className="entity-title" style={{ marginTop: 4 }}>{p.name}</div>
              </div>
              <span className={`status-badge ${p.available ? 'emerald' : 'amber'}`}>{p.available ? 'AVAILABLE' : 'BUSY'}</span>
            </div>
            <p className="entity-sub">Hub: {p.hubCity} · {p.phone}</p>
            <div className="info-kv">
              <div><small>Active Loads</small><strong>{p.activeAssignments}</strong></div>
              <div><small>Delivered</small><strong>{p.completedDeliveries} (★ {p.rating})</strong></div>
            </div>
            <button className="btn-ghost btn-sm" onClick={() => toggle(p)}>
              Mark {p.available ? 'Busy' : 'Available'}
            </button>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Onboard Delivery Partner</h2>
            <form className="form-grid" onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-field"><label>Code</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="DP-RAPID" required /></div>
                <div className="form-field">
                  <label>Vehicle</label>
                  <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>
                    <option value="VAN">VAN</option>
                    <option value="TRUCK">TRUCK</option>
                    <option value="BIKE">BIKE</option>
                    <option value="AIR_CARGO">AIR_CARGO</option>
                  </select>
                </div>
              </div>
              <div className="form-field"><label>Partner Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-row">
                <div className="form-field"><label>Hub City</label><input value={form.hubCity} onChange={(e) => setForm({ ...form, hubCity: e.target.value })} required /></div>
                <div className="form-field"><label>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Onboard</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- NOTIFICATIONS VIEW ---------- */
export function NotificationsView({ notifications, onRefresh, notify }) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const shown = unreadOnly ? notifications.filter((n) => !n.readFlag) : notifications;

  const markOne = async (id) => {
    await logitrackApi.markNotificationRead(id);
    await onRefresh();
  };

  const markAll = async () => {
    await logitrackApi.markAllNotificationsRead();
    await onRefresh();
    notify('All notifications marked read.', 'success');
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Notification Center</h2>
        <div className="actions-row">
          <button className={`pill-btn ${unreadOnly ? 'active' : ''}`} onClick={() => setUnreadOnly(!unreadOnly)}>Unread Only</button>
          <button className="btn-ghost btn-sm" onClick={markAll}>Mark All Read</button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="empty-state">All caught up! No notifications to display.</div>
      ) : (
        shown.map((n) => (
          <div className={`notif-item ${!n.readFlag ? 'unread' : ''}`} key={n.id}>
            <div>
              <div className="actions-row" style={{ marginBottom: 6 }}>
                <span className={`status-badge ${n.severity === 'CRITICAL' ? 'rose' : n.severity === 'WARNING' ? 'amber' : n.severity === 'SUCCESS' ? 'emerald' : 'cyan'}`}>
                  {n.type}
                </span>
                <strong style={{ fontSize: 14 }}>{n.title}</strong>
              </div>
              <p className="entity-sub">{n.message}</p>
              <small style={{ color: 'var(--text-muted)', fontSize: 11 }}>{new Date(n.createdAt).toLocaleString()}</small>
            </div>
            {!n.readFlag && <button className="btn-ghost btn-sm" onClick={() => markOne(n.id)}>Mark Read</button>}
          </div>
        ))
      )}
    </div>
  );
}

/* ---------- INCIDENTS VIEW ---------- */
export function IncidentsView({ incidents, onRefresh, notify }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'SHIPMENT_DELAY', severity: 'HIGH', referenceCode: '', description: '' });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await logitrackApi.createIncident(form);
      setShowAdd(false);
      await onRefresh();
      notify('Incident logged.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleResolve = async (id) => {
    try {
      await logitrackApi.resolveIncident(id, 'Resolved via Control Tower ops review.');
      await onRefresh();
      notify('Incident marked resolved.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Operational Incidents</h2>
        <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Report Incident</button>
      </div>
      <div className="card-grid">
        {incidents.map((inc) => (
          <div className="entity-card" key={inc.id}>
            <div className="entity-top">
              <span className={`status-badge ${inc.severity === 'CRITICAL' || inc.severity === 'HIGH' ? 'rose' : 'amber'}`}>{inc.severity}</span>
              <span className={`status-badge ${inc.status === 'RESOLVED' ? 'emerald' : 'cyan'}`}>{inc.status}</span>
            </div>
            <div className="entity-title">{inc.title}</div>
            <p className="entity-sub">{inc.description}</p>
            <small className="mono" style={{ color: 'var(--text-muted)' }}>
              {inc.category}{inc.referenceCode ? ` · ${inc.referenceCode}` : ''}
            </small>
            {inc.status !== 'RESOLVED' ? (
              <button className="btn-success btn-sm" onClick={() => handleResolve(inc.id)}>Resolve Incident</button>
            ) : (
              <small style={{ color: 'var(--emerald)' }}>Resolved: {inc.resolutionNote}</small>
            )}
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Report Operational Incident</h2>
            <form className="form-grid" onSubmit={handleCreate}>
              <div className="form-field"><label>Title</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
              <div className="form-row">
                <div className="form-field">
                  <label>Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="SHIPMENT_DELAY">SHIPMENT_DELAY</option>
                    <option value="STOCK_DISCREPANCY">STOCK_DISCREPANCY</option>
                    <option value="WAREHOUSE_OUTAGE">WAREHOUSE_OUTAGE</option>
                    <option value="DELIVERY_FAILURE">DELIVERY_FAILURE</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Severity</label>
                  <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>
              <div className="form-field"><label>Reference Code (optional)</label><input value={form.referenceCode} onChange={(e) => setForm({ ...form, referenceCode: e.target.value })} placeholder="TRK-... / HUB-..." /></div>
              <div className="form-field"><label>Description</label><textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Submit Incident</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- USERS & ROLES VIEW ---------- */
export function UsersView({ users, currentRole, onRefresh, notify }) {
  const isAdmin = currentRole === 'ADMIN';

  const changeRole = async (id, role) => {
    try {
      await logitrackApi.updateUser(id, { role });
      await onRefresh();
      notify('User role updated.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">Users &amp; Role Access Control</h2>
        <span className="panel-tag">{users.length} ACCOUNTS</span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.fullName}</strong></td>
                <td className="mono">{u.email}</td>
                <td>
                  {isAdmin ? (
                    <select
                      className="search-box"
                      style={{ minWidth: 165, padding: '6px 10px' }}
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value)}
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="OPERATIONS_MANAGER">OPERATIONS_MANAGER</option>
                      <option value="WAREHOUSE_MANAGER">WAREHOUSE_MANAGER</option>
                      <option value="DELIVERY_PARTNER">DELIVERY_PARTNER</option>
                      <option value="CUSTOMER">CUSTOMER</option>
                    </select>
                  ) : (
                    <span className="status-badge violet">{u.role}</span>
                  )}
                </td>
                <td><span className={`status-badge ${u.active ? 'emerald' : 'rose'}`}>{u.active ? 'ACTIVE' : 'DISABLED'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

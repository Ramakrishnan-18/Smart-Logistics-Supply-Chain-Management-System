import React, { useMemo, useState } from 'react';

export default function CreateOrderModal({ products = [], inventory = [], defaultCustomer = '', onClose, onSubmit }) {
  const firstProduct = products[0];
  const [form, setForm] = useState({
    customerName: defaultCustomer,
    sku: firstProduct?.sku || '',
    quantity: 1,
    unitPrice: Number(firstProduct?.unitPrice || 100),
    destinationCity: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const selectedStock = useMemo(() => {
    const matches = inventory.filter((i) => i.sku === form.sku);
    return matches.reduce((sum, m) => sum + Number(m.availableStock || 0), 0);
  }, [inventory, form.sku]);

  const handleProductPick = (sku) => {
    const prod = products.find((p) => p.sku === sku);
    setForm((prev) => ({
      ...prev,
      sku,
      unitPrice: prod ? Number(prod.unitPrice) : prev.unitPrice,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const total = (Number(form.quantity || 0) * Number(form.unitPrice || 0)).toFixed(2);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2>Create Dispatch Order</h2>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Customer Name</label>
            <input
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              placeholder="Nova MedTech Pvt Ltd"
              required
            />
          </div>

          <div className="form-field">
            <label>Product / SKU</label>
            {products.length > 0 ? (
              <select value={form.sku} onChange={(e) => handleProductPick(e.target.value)} required>
                <option value="" disabled>Select product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.sku}>
                    {p.sku} — {p.name} (${Number(p.unitPrice).toFixed(2)})
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="LT-SCN-201"
                required
              />
            )}
            {form.sku && (
              <small style={{ color: selectedStock > 0 ? 'var(--emerald)' : 'var(--rose)', fontSize: 11.5 }}>
                Available stock across hubs: {selectedStock} units
              </small>
            )}
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>Quantity</label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                required
              />
            </div>
            <div className="form-field">
              <label>Unit Price ($)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label>Destination City</label>
            <input
              value={form.destinationCity}
              onChange={(e) => setForm({ ...form, destinationCity: e.target.value })}
              placeholder="Mumbai, Pune, Hyderabad..."
              required
            />
          </div>

          <div className="info-kv">
            <div><small>Order Total</small><strong className="mono">${total}</strong></div>
            <div><small>Protection</small><strong>Idempotent + Lock</strong></div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Reserving Stock...' : 'Place Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

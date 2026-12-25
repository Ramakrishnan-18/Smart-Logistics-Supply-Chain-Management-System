import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AuthScreen from './components/AuthScreen.jsx';
import Sidebar from './components/Sidebar.jsx';
import KpiCard from './components/KpiCard.jsx';
import ShipmentTimeline from './components/ShipmentTimeline.jsx';
import CreateOrderModal from './components/CreateOrderModal.jsx';
import OrderDrawer from './components/OrderDrawer.jsx';
import ShipmentsView from './components/ShipmentsView.jsx';
import { TrendChart, DonutChart, BarGaugeList } from './components/Charts.jsx';
import {
  ProductsView,
  InventoryView,
  WarehousesView,
  PartnersView,
  NotificationsView,
  IncidentsView,
  UsersView,
} from './components/ResourceViews.jsx';
import { logitrackApi, tokenStore } from './api/logitrackApi.js';

const ORDER_FILTERS = ['ALL', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

function statusTone(status) {
  if (status === 'DELIVERED') return 'emerald';
  if (status === 'FAILED' || status === 'CANCELLED') return 'rose';
  if (status === 'SHIPPED' || status === 'OUT_FOR_DELIVERY') return 'cyan';
  return 'amber';
}

export default function App() {
  const [user, setUser] = useState(() => tokenStore.getUser());
  const [activeView, setActiveView] = useState('overview');
  const [search, setSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [summary, setSummary] = useState({
    totalOrders: 0, totalRevenue: 0, activeShipments: 0, deliveredOrders: 0,
    lowStockItems: 0, openIncidents: 0, onTimeRate: 100, warehouseUtilization: 0,
    unreadNotifications: 0, ordersByStatus: {}, warehouses: [], dailyTrend: [],
  });
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [movements, setMovements] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [partners, setPartners] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [users, setUsers] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const handleLogout = useCallback(async () => {
    await logitrackApi.logout();
    tokenStore.clear();
    setUser(null);
    setActiveView('overview');
  }, []);

  useEffect(() => {
    const onForceLogout = () => setUser(null);
    window.addEventListener('logitrack:logout', onForceLogout);
    return () => window.removeEventListener('logitrack:logout', onForceLogout);
  }, []);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const canSeeUsers = ['ADMIN', 'OPERATIONS_MANAGER'].includes(user.role);
      const results = await Promise.allSettled([
        logitrackApi.getSummary(),
        logitrackApi.getOrders(),
        logitrackApi.getProducts(),
        logitrackApi.getWarehouses(),
        logitrackApi.getInventory(),
        logitrackApi.getMovements(),
        logitrackApi.getShipments(),
        logitrackApi.getPartners(),
        logitrackApi.getNotifications(),
        logitrackApi.getIncidents(),
        canSeeUsers ? logitrackApi.getUsers() : Promise.resolve([]),
      ]);

      const val = (idx, fallback) => (results[idx].status === 'fulfilled' ? results[idx].value : fallback);
      setSummary(val(0, {}));
      const ordPage = val(1, []);
      setOrders(ordPage.content || ordPage || []);
      setProducts(val(2, []));
      setWarehouses(val(3, []));
      setInventory(val(4, []));
      setMovements(val(5, []));
      setShipments(val(6, []));
      setPartners(val(7, []));
      setNotifications(val(8, []));
      setIncidents(val(9, []));
      setUsers(val(10, []));
    } catch (err) {
      notify(err.message || 'Failed to sync dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => orderFilter === 'ALL' || o.status === orderFilter)
      .filter((o) => !q || [o.orderNumber, o.customerName, o.sku, o.destinationCity, o.status]
        .filter(Boolean).some((v) => v.toLowerCase().includes(q)));
  }, [orders, search, orderFilter]);

  const handleCreateOrder = async (payload) => {
    try {
      const created = await logitrackApi.createOrder(payload);
      await loadAll();
      notify(`Order ${created.orderNumber} confirmed & stock reserved!`, 'success');
    } catch (err) {
      notify(err.message, 'error');
      throw err;
    }
  };

  const handleOrderStatus = async (orderId, targetStatus, note) => {
    try {
      const updated = await logitrackApi.updateOrderStatus(orderId, targetStatus, note);
      setSelectedOrder(updated);
      await loadAll();
      notify(`Order ${updated.orderNumber} → ${targetStatus}`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (!user) {
    return <AuthScreen onAuthenticated={(u) => setUser(u)} />;
  }

  const canManageOrders = ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER'].includes(user.role);
  const canCreateOrder = ['CUSTOMER', 'ADMIN', 'OPERATIONS_MANAGER'].includes(user.role);
  const showNewOrderButton = canCreateOrder && (activeView === 'overview' || activeView === 'orders');

  const TITLES = {
    overview: ['Supply Chain Control Tower', 'Live command view across hubs, orders, inventory, and active fleet lanes'],
    analytics: ['Executive Analytics', 'Revenue trends, order lifecycle distribution, and hub utilization telemetry'],
    orders: ['Order Management', 'Idempotent order creation, status transitions, cancellation restocking & audit log'],
    products: ['Product Catalog', 'Manage SKUs, pricing, weights, and categories'],
    inventory: ['Inventory & Stock Audits', 'Warehouse stock levels, low-stock alerts, and movement ledger'],
    warehouses: ['Warehouse Hubs', 'Monitor storage utilization, hub status, and fulfillment managers'],
    shipments: ['Shipments & Live Tracking', 'Track shipments publicly, assign delivery partners, and post transit checkpoints'],
    partners: ['Delivery Partners', 'Manage carriers, fleet types, active loads, and availability'],
    notifications: ['Notification Center', 'Real-time alerts for orders, shipments, stock thresholds, and incidents'],
    incidents: ['Operational Incidents', 'Report and resolve delays, stock discrepancies, and outages'],
    users: ['Users & Role Control', 'Manage platform accounts and role-based access permissions'],
  };

  const [title, subtitle] = TITLES[activeView] || TITLES.overview;

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        user={user}
        onLogout={handleLogout}
        unreadCount={summary.unreadNotifications || 0}
        openIncidents={summary.openIncidents || 0}
      />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1 className="page-title">{title}</h1>
            <p className="page-subtitle">{subtitle}</p>
          </div>
          <div className="topbar-actions">
            {(activeView === 'overview' || activeView === 'orders') && (
              <input
                className="search-box"
                placeholder="Search order #, SKU, city..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            )}
            <button className="btn-ghost" onClick={loadAll}>{loading ? 'Syncing...' : '↻ Sync'}</button>
            {showNewOrderButton && (
              <button className="btn-primary" onClick={() => setShowOrderModal(true)}>+ New Order</button>
            )}
          </div>
        </header>

        {/* COMMAND CENTER OVERVIEW */}
        {activeView === 'overview' && (
          <>
            <section className="kpi-grid">
              <KpiCard
                label="Total Revenue"
                value={`$${Number(summary.totalRevenue || 0).toLocaleString()}`}
                meta={`${summary.totalOrders || 0} total orders`}
                accent="var(--cyan)"
                bars={[30, 48, 42, 65, 70, 86, 100]}
              />
              <KpiCard
                label="Active Shipments"
                value={summary.activeShipments || 0}
                meta={`${shipments.length} tracked manifests`}
                accent="var(--amber)"
                bars={[40, 58, 52, 72, 66, 82, 88]}
              />
              <KpiCard
                label="Delivery Rate"
                value={`${summary.onTimeRate || 0}%`}
                meta={`${summary.deliveredOrders || 0} orders completed`}
                accent="var(--emerald)"
                bars={[62, 68, 72, 78, 84, 90, 96]}
              />
              <KpiCard
                label="Alerts & Incidents"
                value={(summary.lowStockItems || 0) + (summary.openIncidents || 0)}
                meta={`${summary.lowStockItems || 0} low stock · ${summary.openIncidents || 0} open incidents`}
                accent="var(--rose)"
                bars={[55, 45, 62, 40, 48, 34, 28]}
              />
            </section>

            <section className="bento-grid">
              <div className="panel" style={{ marginBottom: 0 }}>
                <div className="panel-header">
                  <h2 className="panel-title">7-Day Order Revenue</h2>
                  <span className="panel-tag">LIVE TREND</span>
                </div>
                <TrendChart data={summary.dailyTrend || []} />
              </div>

              <div className="panel" style={{ marginBottom: 0 }}>
                <div className="panel-header">
                  <h2 className="panel-title">Order Lifecycle Mix</h2>
                  <span className="panel-tag">REAL-TIME</span>
                </div>
                <DonutChart counts={summary.ordersByStatus || {}} />
              </div>
            </section>

            <section className="bento-grid">
              <div className="panel" style={{ marginBottom: 0 }}>
                <div className="panel-header">
                  <h2 className="panel-title">Recent Orders</h2>
                  <button className="btn-ghost btn-sm" onClick={() => setActiveView('orders')}>View All →</button>
                </div>
                {filteredOrders.length === 0 ? (
                  <div className="empty-state">No orders found. Place your first order to begin!</div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>Order #</th><th>Customer</th><th>SKU</th><th>Total</th><th>Status</th></tr></thead>
                      <tbody>
                        {filteredOrders.slice(0, 6).map((o) => (
                          <tr key={o.id} className="clickable" onClick={() => setSelectedOrder(o)}>
                            <td className="mono">{o.orderNumber}</td>
                            <td>{o.customerName}</td>
                            <td className="mono">{o.sku}</td>
                            <td className="mono">${Number(o.totalAmount).toFixed(2)}</td>
                            <td><span className={`status-badge ${statusTone(o.status)}`}>{o.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="panel" style={{ marginBottom: 0 }}>
                <div className="panel-header">
                  <h2 className="panel-title">Active Transit Lanes</h2>
                  <button className="btn-ghost btn-sm" onClick={() => setActiveView('shipments')}>Track →</button>
                </div>
                <ShipmentTimeline shipments={shipments.slice(0, 3)} />
              </div>
            </section>
          </>
        )}

        {/* ANALYTICS */}
        {activeView === 'analytics' && (
          <>
            <section className="kpi-grid">
              <KpiCard label="Gross Order Value" value={`$${Number(summary.totalRevenue || 0).toLocaleString()}`} meta="Excluding cancelled/failed" accent="var(--cyan)" bars={[40, 50, 65, 72, 85, 92, 100]} />
              <KpiCard label="Hub Utilization" value={`${summary.warehouseUtilization || 0}%`} meta={`${warehouses.length} active facilities`} accent="var(--violet)" bars={[60, 64, 68, 70, 74, 72, 76]} />
              <KpiCard label="Completed Deliveries" value={summary.deliveredOrders || 0} meta={`${summary.onTimeRate || 0}% completion`} accent="var(--emerald)" bars={[45, 58, 60, 74, 80, 90, 96]} />
              <KpiCard label="Open Incidents" value={summary.openIncidents || 0} meta={`${summary.lowStockItems || 0} low stock SKUs`} accent="var(--rose)" bars={[60, 48, 52, 44, 38, 30, 24]} />
            </section>

            <section className="two-col">
              <div className="panel"><div className="panel-header"><h2 className="panel-title">Revenue Trend (7 Days)</h2></div><TrendChart data={summary.dailyTrend || []} /></div>
              <div className="panel"><div className="panel-header"><h2 className="panel-title">Status Breakdown</h2></div><DonutChart counts={summary.ordersByStatus || {}} /></div>
            </section>

            <section className="two-col">
              <div className="panel">
                <div className="panel-header"><h2 className="panel-title">Warehouse Utilization</h2></div>
                <BarGaugeList items={summary.warehouses || []} />
              </div>
              <div className="panel">
                <div className="panel-header"><h2 className="panel-title">Partner Leaderboard</h2></div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Partner</th><th>Vehicle</th><th>Active</th><th>Completed</th><th>Rating</th></tr></thead>
                    <tbody>
                      {partners.map((p) => (
                        <tr key={p.id}>
                          <td><strong>{p.name}</strong></td>
                          <td className="mono">{p.vehicleType}</td>
                          <td>{p.activeAssignments}</td>
                          <td><strong>{p.completedDeliveries}</strong></td>
                          <td style={{ color: 'var(--amber)' }}>★ {p.rating}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ORDERS */}
        {activeView === 'orders' && (
          <div className="panel">
            <div className="panel-header">
              <h2 className="panel-title">All Orders</h2>
              <span className="panel-tag">{filteredOrders.length} RECORDS</span>
            </div>

            <div className="filter-bar">
              {ORDER_FILTERS.map((f) => (
                <button key={f} className={`pill-btn ${orderFilter === f ? 'active' : ''}`} onClick={() => setOrderFilter(f)}>{f}</button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="empty-state">No matching orders found.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Order #</th><th>Customer</th><th>SKU</th><th>Hub</th><th>Qty</th><th>Destination</th><th>Total</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="clickable" onClick={() => setSelectedOrder(o)}>
                        <td className="mono">{o.orderNumber}</td>
                        <td>{o.customerName}</td>
                        <td className="mono">{o.sku}</td>
                        <td className="mono">{o.warehouseCode || '—'}</td>
                        <td>{o.quantity}</td>
                        <td>{o.destinationCity}</td>
                        <td className="mono">${Number(o.totalAmount).toFixed(2)}</td>
                        <td><span className={`status-badge ${statusTone(o.status)}`}>{o.status}</span></td>
                        <td><button className="btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setSelectedOrder(o); }}>Details</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeView === 'products' && <ProductsView products={products} role={user.role} onRefresh={loadAll} notify={notify} />}
        {activeView === 'inventory' && <InventoryView inventory={inventory} movements={movements} warehouses={warehouses} onRefresh={loadAll} notify={notify} />}
        {activeView === 'warehouses' && <WarehousesView warehouses={warehouses} onRefresh={loadAll} notify={notify} />}
        {activeView === 'shipments' && <ShipmentsView shipments={shipments} partners={partners} role={user.role} onRefresh={loadAll} notify={notify} />}
        {activeView === 'partners' && <PartnersView partners={partners} onRefresh={loadAll} notify={notify} />}
        {activeView === 'notifications' && <NotificationsView notifications={notifications} onRefresh={loadAll} notify={notify} />}
        {activeView === 'incidents' && <IncidentsView incidents={incidents} onRefresh={loadAll} notify={notify} />}
        {activeView === 'users' && <UsersView users={users} currentRole={user.role} onRefresh={loadAll} notify={notify} />}
      </main>

      {showOrderModal && canCreateOrder && (
        <CreateOrderModal
          products={products}
          inventory={inventory}
          defaultCustomer={user.role === 'CUSTOMER' ? user.fullName : ''}
          onClose={() => setShowOrderModal(false)}
          onSubmit={handleCreateOrder}
        />
      )}

      {selectedOrder && (
        <OrderDrawer
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={handleOrderStatus}
          canManage={canManageOrders}
        />
      )}

      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>
        ))}
      </div>
    </div>
  );
}

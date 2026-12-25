import React from 'react';

const GROUPS = [
  {
    label: 'Command',
    items: [
      { id: 'overview', label: 'Control Tower', icon: '◈', roles: ['ALL'] },
      { id: 'analytics', label: 'Analytics', icon: '◩', roles: ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER'] },
    ],
  },
  {
    label: 'Operations',
    items: [
      { id: 'orders', label: 'Orders', icon: '◫', roles: ['ALL'] },
      { id: 'products', label: 'Products', icon: '◰', roles: ['ALL'] },
      { id: 'inventory', label: 'Inventory', icon: '◱', roles: ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER'] },
      { id: 'warehouses', label: 'Warehouses', icon: '◲', roles: ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER'] },
    ],
  },
  {
    label: 'Fulfillment',
    items: [
      { id: 'shipments', label: 'Shipments & Track', icon: '➤', roles: ['ALL'] },
      { id: 'partners', label: 'Delivery Partners', icon: '◬', roles: ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER'] },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'notifications', label: 'Notifications', icon: '◉', roles: ['ALL'], badgeKey: 'unread' },
      { id: 'incidents', label: 'Incidents', icon: '▲', roles: ['ADMIN', 'OPERATIONS_MANAGER', 'WAREHOUSE_MANAGER', 'DELIVERY_PARTNER'], badgeKey: 'incidents' },
      { id: 'users', label: 'Users & Roles', icon: '◎', roles: ['ADMIN', 'OPERATIONS_MANAGER'] },
    ],
  },
];

export default function Sidebar({ activeView, onSelect, user, onLogout, unreadCount, openIncidents }) {
  const role = user?.role || 'CUSTOMER';
  const initials = (user?.fullName || 'LT').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">LT</div>
        <div>
          <div className="brand-title">LogiTrack</div>
          <div className="brand-sub">Control Tower</div>
        </div>
      </div>

      {GROUPS.map((group) => {
        const visible = group.items.filter((it) => it.roles.includes('ALL') || it.roles.includes(role));
        if (!visible.length) return null;
        return (
          <div className="nav-section" key={group.label}>
            <div className="nav-label">{group.label}</div>
            {visible.map((item) => {
              const badgeVal = item.badgeKey === 'unread' ? unreadCount : item.badgeKey === 'incidents' ? openIncidents : 0;
              return (
                <button
                  key={item.id}
                  className={`nav-btn ${activeView === item.id ? 'active' : ''}`}
                  onClick={() => onSelect(item.id)}
                >
                  <span className="nav-btn-left">
                    <span className="nav-icon">{item.icon}</span>
                    {item.label}
                  </span>
                  {badgeVal > 0 && <span className="nav-badge">{badgeVal}</span>}
                </button>
              );
            })}
          </div>
        );
      })}

      <div className="user-card">
        <div className="user-row">
          <div className="avatar">{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div className="user-name">{user?.fullName}</div>
            <div className="user-role">{role.replace('_', ' ')}</div>
          </div>
        </div>
        <button className="signout-btn" onClick={onLogout}>Sign Out</button>
      </div>
    </aside>
  );
}

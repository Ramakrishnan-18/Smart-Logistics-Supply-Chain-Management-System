const API_BASE = '/api/v1';

const STORAGE_ACCESS = 'logitrack_access_token';
const STORAGE_REFRESH = 'logitrack_refresh_token';
const STORAGE_USER = 'logitrack_user';

export const tokenStore = {
  getAccess: () => localStorage.getItem(STORAGE_ACCESS),
  getRefresh: () => localStorage.getItem(STORAGE_REFRESH),
  getUser: () => {
    try {
      const raw = localStorage.getItem(STORAGE_USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setSession: ({ accessToken, refreshToken, user }) => {
    localStorage.setItem(STORAGE_ACCESS, accessToken);
    localStorage.setItem(STORAGE_REFRESH, refreshToken);
    localStorage.setItem(STORAGE_USER, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(STORAGE_ACCESS);
    localStorage.removeItem(STORAGE_REFRESH);
    localStorage.removeItem(STORAGE_USER);
  },
};

let refreshPromise = null;

async function tryRefresh() {
  const rt = tokenStore.getRefresh();
  if (!rt) return false;
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    })
      .then(async (res) => {
        if (!res.ok) return false;
        const data = await res.json();
        tokenStore.setSession(data);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request(path, options = {}, retry = true) {
  const token = tokenStore.getAccess();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    const refreshed = await tryRefresh();
    if (refreshed) return request(path, options, false);
    tokenStore.clear();
    window.dispatchEvent(new Event('logitrack:logout'));
  }

  if (response.status === 204) return null;

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.message || `Request failed (${response.status})`);
  }
  return response.json();
}

export const logitrackApi = {
  // Auth
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }, false),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }, false),
  logout: () =>
    request('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: tokenStore.getRefresh() }),
    }, false).catch(() => null),
  me: () => request('/auth/me'),

  // Users
  getUsers: () => request('/users'),
  updateUser: (id, payload) => request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Analytics
  getSummary: () => request('/analytics/summary'),

  // Products
  getProducts: () => request('/products'),
  createProduct: (payload) => request('/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  // Warehouses
  getWarehouses: () => request('/warehouses'),
  createWarehouse: (payload) => request('/warehouses', { method: 'POST', body: JSON.stringify(payload) }),
  updateWarehouse: (id, payload) => request(`/warehouses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateWarehouseStatus: (id, status) =>
    request(`/warehouses/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Inventory
  getInventory: () => request('/inventory'),
  getMovements: () => request('/inventory/movements'),
  addInventory: (payload) => request('/inventory', { method: 'POST', body: JSON.stringify(payload) }),
  adjustInventory: (id, payload) =>
    request(`/inventory/${id}/adjust`, { method: 'POST', body: JSON.stringify(payload) }),

  // Orders
  getOrders: (status) => request(`/orders${status && status !== 'ALL' ? `?status=${status}` : ''}`),
  getOrderHistory: (id) => request(`/orders/${id}/history`),
  createOrder: (payload) =>
    request('/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(payload),
    }),
  updateOrderStatus: (id, status, note = '') =>
    request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }),

  // Shipments & Tracking
  getShipments: () => request('/shipments'),
  trackShipment: (trackingNumber) => request(`/shipments/track/${encodeURIComponent(trackingNumber)}`),
  getShipmentEvents: (id) => request(`/shipments/${id}/events`),
  assignPartner: (id, partnerId) =>
    request(`/shipments/${id}/assign`, { method: 'PATCH', body: JSON.stringify({ partnerId }) }),
  addShipmentEvent: (id, payload) =>
    request(`/shipments/${id}/events`, { method: 'POST', body: JSON.stringify(payload) }),

  // Partners
  getPartners: () => request('/partners'),
  createPartner: (payload) => request('/partners', { method: 'POST', body: JSON.stringify(payload) }),
  togglePartnerAvailability: (id, available) =>
    request(`/partners/${id}/availability`, { method: 'PATCH', body: JSON.stringify({ available }) }),

  // Notifications
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' }),

  // Incidents
  getIncidents: () => request('/incidents'),
  createIncident: (payload) => request('/incidents', { method: 'POST', body: JSON.stringify(payload) }),
  resolveIncident: (id, resolutionNote) =>
    request(`/incidents/${id}/resolve`, { method: 'PATCH', body: JSON.stringify({ resolutionNote }) }),
};

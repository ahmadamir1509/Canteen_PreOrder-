/**
 * API Client Layer — University Canteen Pre-Order Management System
 * -------------------------------------------------------------------
 * Connects directly to the Python Flask REST API (Oracle + MongoDB):
 *   POST   /api/register
 *   POST   /api/login
 *   POST   /api/logout
 *   GET    /api/menu
 *   POST   /api/items
 *   PUT    /api/items/{id}
 *   DELETE /api/items/{id}
 *   POST   /api/categories
 *   PUT    /api/categories/{id}
 *   DELETE /api/categories/{id}
 *   POST   /api/orders
 *   GET    /api/orders
 *   GET    /api/orders/{id}
 *   PUT    /api/orders/{id}/status
 *   POST   /api/feedback
 *   GET    /api/feedback
 *   GET    /api/feedback/item/{id}
 *   GET    /api/reports/sales
 *   GET    /api/settings
 *   PUT    /api/settings
 */
(function (global) {
  const SESSION_KEY = 'canteen_auth_session';

  const isFlaskOrigin =
    global.location &&
    global.location.protocol.startsWith('http') &&
    global.location.port === '5000';

  const API_CONFIG = {
    BASE_URL: isFlaskOrigin ? '' : 'http://127.0.0.1:5000'
  };

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(session) {
    try {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) {
      /* ignore */
    }
  }

  async function sha256Hex(text) {
    if (global.crypto && global.crypto.subtle) {
      const data = new TextEncoder().encode(text);
      const hashBuffer = await global.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }
    return 'fallback-' + Math.abs(hash).toString(16);
  }

  async function computeOrderRequestHash(items, pickupTime) {
    const normalized = (items || [])
      .map((i) => ({ item_id: Number(i.item_id), quantity: Number(i.quantity) }))
      .sort((a, b) => a.item_id - b.item_id);
    const canonical = JSON.stringify({
      items: normalized,
      pickup_time: pickupTime || null
    });
    return sha256Hex(canonical);
  }

  async function liveFetch(path, options = {}) {
    const session = getSession();
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    if (session && session.token) {
      headers['Authorization'] = `Bearer ${session.token}`;
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include'
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data.error || data.message || `Request failed (${response.status})`);
      err.status = response.status;
      err.payload = data;
      throw err;
    }
    return data;
  }

  global.CanteenAPI = {
    config: API_CONFIG,
    getSession,
    setSession,
    computeOrderRequestHash,

    register: (payload) =>
      liveFetch('/api/register', { method: 'POST', body: JSON.stringify(payload) }),

    login: async (payload) => {
      const data = await liveFetch('/api/login', { method: 'POST', body: JSON.stringify(payload) });
      setSession(data);
      return data;
    },

    logout: async () => {
      try {
        await liveFetch('/api/logout', { method: 'POST' });
      } catch (e) {
        /* ignore if offline or stateless JWT */
      }
      setSession(null);
      return { message: 'Logged out.' };
    },

    getMenu: () => liveFetch('/api/menu', { method: 'GET' }),

    createItem: (payload) =>
      liveFetch('/api/items', { method: 'POST', body: JSON.stringify(payload) }),

    updateItem: (id, payload) =>
      liveFetch(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

    deleteItem: (id) =>
      liveFetch(`/api/items/${id}`, { method: 'DELETE' }),

    createCategory: (payload) =>
      liveFetch('/api/categories', { method: 'POST', body: JSON.stringify(payload) }),

    updateCategory: (id, payload) =>
      liveFetch(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

    deleteCategory: (id) =>
      liveFetch(`/api/categories/${id}`, { method: 'DELETE' }),

    placeOrder: (payload) =>
      liveFetch('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),

    getOrders: () => liveFetch('/api/orders', { method: 'GET' }),

    getOrderDetails: (id) => liveFetch(`/api/orders/${id}`, { method: 'GET' }),

    updateOrderStatus: (id, payload) =>
      liveFetch(`/api/orders/${id}/status`, { method: 'PUT', body: JSON.stringify(payload) }),

    getFeedback: () => liveFetch('/api/feedback', { method: 'GET' }),

    getItemFeedback: (itemId) => liveFetch(`/api/feedback/item/${itemId}`, { method: 'GET' }),

    submitFeedback: (payload) =>
      liveFetch('/api/feedback', { method: 'POST', body: JSON.stringify(payload) }),

    getSalesReports: () => liveFetch('/api/reports/sales', { method: 'GET' }),

    getSettings: () => liveFetch('/api/settings', { method: 'GET' }),

    updateSettings: (payload) =>
      liveFetch('/api/settings', { method: 'PUT', body: JSON.stringify(payload) })
  };
})(window);

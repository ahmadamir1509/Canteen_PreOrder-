/**
 * API Client Layer — University Canteen Pre-Order Management System
 * -------------------------------------------------------------------
 * Matches Part 12 (Backend API Design) and Part 6.4 (MongoDB Integration):
 *   POST   /api/register
 *   POST   /api/login
 *   GET    /api/menu
 *   POST   /api/items
 *   PUT    /api/items/{id}
 *   DELETE /api/items/{id}
 *   POST   /api/orders
 *   GET    /api/orders
 *   GET    /api/orders/{id}
 *   PUT    /api/orders/{id}/status
 *   POST   /api/feedback
 *   GET    /api/feedback
 *   GET    /api/feedback/item/{id}
 *   GET    /api/reports/sales
 *
 * Additional clean helper endpoints for Admin Category & Settings management:
 *   POST   /api/categories
 *   PUT    /api/categories/{id}
 *   DELETE /api/categories/{id}
 *   GET    /api/settings
 *   PUT    /api/settings
 *
 * When the Flask backend is ready:
 *   Set API_CONFIG.MODE = 'live' (or toggle in the navbar badge)
 *   and configure API_CONFIG.BASE_URL (e.g. 'http://127.0.0.1:5000' or '' if same-origin).
 */
(function (global) {
  const MODE_KEY = 'canteen_api_mode';
  const SESSION_KEY = 'canteen_auth_session';

  const API_CONFIG = {
    BASE_URL: 'http://127.0.0.1:5000',
    DEFAULT_MODE: 'demo' // Switch to 'live' when Flask backend is running
  };

  function getMode() {
    try {
      return localStorage.getItem(MODE_KEY) || API_CONFIG.DEFAULT_MODE;
    } catch (e) {
      return API_CONFIG.DEFAULT_MODE;
    }
  }

  function setMode(mode) {
    try {
      localStorage.setItem(MODE_KEY, mode === 'live' ? 'live' : 'demo');
    } catch (e) {
      /* ignore */
    }
  }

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
    // Simple deterministic fallback if crypto.subtle is unavailable on insecure origins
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

  // --------------------------------------------------------------------------
  // Demo / Local Mock Handler (mirrors Oracle + MongoDB + PL/SQL business rules)
  // --------------------------------------------------------------------------
  function requireRole(allowedRoles) {
    const session = getSession();
    if (!session || !session.user) {
      const err = new Error('Authentication required. Please log in.');
      err.status = 401;
      throw err;
    }
    if (allowedRoles && !allowedRoles.includes(session.user.role)) {
      const err = new Error('Access denied. Insufficient permissions for this operation.');
      err.status = 403;
      throw err;
    }
    return session.user;
  }

  const demoHandlers = {
    async register({ full_name, email, password }) {
      const db = global.CanteenMockStore.getDB();
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!full_name || !cleanEmail || !password) {
        throw new Error('Full name, email, and password are required.');
      }
      if (db.app_users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        throw new Error('An account with this email already exists.');
      }
      const nextId = Math.max(0, ...db.app_users.map((u) => u.user_id)) + 1;
      const newUser = {
        user_id: nextId,
        full_name: full_name.trim(),
        email: cleanEmail,
        password_demo: password,
        role: 'STUDENT',
        created_at: new Date().toISOString().slice(0, 10)
      };
      db.app_users.push(newUser);
      global.CanteenMockStore.saveDB(db);
      return {
        message: 'Student account registered successfully.',
        user: {
          user_id: newUser.user_id,
          full_name: newUser.full_name,
          email: newUser.email,
          role: newUser.role
        }
      };
    },

    async login({ email, password }) {
      const db = global.CanteenMockStore.getDB();
      const cleanEmail = (email || '').trim().toLowerCase();
      const user = db.app_users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!user || user.password_demo !== password) {
        const err = new Error('Invalid email or password.');
        err.status = 401;
        throw err;
      }
      const session = {
        token: `demo-token-${user.user_id}-${Date.now()}`,
        user: {
          user_id: user.user_id,
          full_name: user.full_name,
          email: user.email,
          role: user.role
        }
      };
      setSession(session);
      return session;
    },

    async logout() {
      setSession(null);
      return { message: 'Logged out successfully.' };
    },

    async getMenu() {
      const db = global.CanteenMockStore.getDB();
      const categoriesById = Object.fromEntries(db.food_categories.map((c) => [c.category_id, c]));
      const items = db.food_items.map((item) => {
        const cat = categoriesById[item.category_id];
        const reviews = db.food_feedback.filter(
          (f) => Number(f.item_id) === Number(item.item_id) || f.food_item === item.item_name
        );
        const avgRating = reviews.length
          ? Number((reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length).toFixed(1))
          : null;
        return {
          ...item,
          category_name: cat ? cat.category_name : item.category_name || 'Uncategorized',
          avg_rating: avgRating,
          review_count: reviews.length
        };
      });
      return {
        categories: db.food_categories,
        items,
        settings: db.app_settings
      };
    },

    async createItem(payload) {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const price = Number(payload.price);
      if (!payload.item_name || !payload.category_id) {
        throw new Error('Item name and category are required.');
      }
      if (Number.isNaN(price) || price <= 0) {
        throw new Error('Price must be greater than 0 (Oracle CHECK constraint: price > 0).');
      }
      const cat = db.food_categories.find((c) => Number(c.category_id) === Number(payload.category_id));
      if (!cat) {
        throw new Error('Selected category does not exist.');
      }
      const nextId = Math.max(0, ...db.food_items.map((i) => i.item_id)) + 1;
      const newItem = {
        item_id: nextId,
        category_id: Number(payload.category_id),
        category_name: cat.category_name,
        item_name: payload.item_name.trim(),
        description: (payload.description || '').trim(),
        price: Number(price.toFixed(2)),
        is_available: payload.is_available === 'N' ? 'N' : 'Y',
        emoji: payload.emoji || '🍽️',
        created_at: new Date().toISOString().slice(0, 10)
      };
      db.food_items.push(newItem);
      global.CanteenMockStore.saveDB(db);
      return { message: 'Food item added.', item: newItem };
    },

    async updateItem(itemId, payload) {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const idx = db.food_items.findIndex((i) => Number(i.item_id) === Number(itemId));
      if (idx === -1) throw new Error('Food item not found.');

      const current = db.food_items[idx];
      const nextPrice = payload.price !== undefined ? Number(payload.price) : current.price;
      if (Number.isNaN(nextPrice) || nextPrice <= 0) {
        throw new Error('Price must be greater than 0.');
      }
      const nextCatId = payload.category_id !== undefined ? Number(payload.category_id) : current.category_id;
      const cat = db.food_categories.find((c) => Number(c.category_id) === nextCatId);
      if (!cat) throw new Error('Selected category does not exist.');

      const updated = {
        ...current,
        item_name: payload.item_name !== undefined ? payload.item_name.trim() : current.item_name,
        category_id: nextCatId,
        category_name: cat.category_name,
        description: payload.description !== undefined ? payload.description.trim() : current.description,
        price: Number(nextPrice.toFixed(2)),
        is_available: payload.is_available !== undefined ? (payload.is_available === 'N' ? 'N' : 'Y') : current.is_available,
        emoji: payload.emoji !== undefined ? payload.emoji : current.emoji
      };
      db.food_items[idx] = updated;
      global.CanteenMockStore.saveDB(db);
      return { message: 'Food item updated.', item: updated };
    },

    async deleteItem(itemId) {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const usedInOrders = db.order_details.some((d) => Number(d.item_id) === Number(itemId));
      if (usedInOrders) {
        throw new Error('Cannot delete item referenced by existing orders. Mark it Unavailable (N) instead.');
      }
      db.food_items = db.food_items.filter((i) => Number(i.item_id) !== Number(itemId));
      global.CanteenMockStore.saveDB(db);
      return { message: 'Food item deleted.' };
    },

    async createCategory(payload) {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const name = (payload.category_name || '').trim();
      if (!name) throw new Error('Category name is required.');
      if (db.food_categories.some((c) => c.category_name.toLowerCase() === name.toLowerCase())) {
        throw new Error('Category name must be unique.');
      }
      const nextId = Math.max(0, ...db.food_categories.map((c) => c.category_id)) + 1;
      const cat = {
        category_id: nextId,
        category_name: name,
        parent_category_id: payload.parent_category_id ? Number(payload.parent_category_id) : null
      };
      db.food_categories.push(cat);
      global.CanteenMockStore.saveDB(db);
      return { message: 'Category added.', category: cat };
    },

    async updateCategory(categoryId, payload) {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const idx = db.food_categories.findIndex((c) => Number(c.category_id) === Number(categoryId));
      if (idx === -1) throw new Error('Category not found.');
      const name = (payload.category_name || '').trim();
      if (!name) throw new Error('Category name is required.');
      const parentId = payload.parent_category_id ? Number(payload.parent_category_id) : null;
      if (parentId === Number(categoryId)) {
        throw new Error('A category cannot be its own parent.');
      }
      db.food_categories[idx] = {
        ...db.food_categories[idx],
        category_name: name,
        parent_category_id: parentId
      };
      db.food_items.forEach((item) => {
        if (Number(item.category_id) === Number(categoryId)) {
          item.category_name = name;
        }
      });
      global.CanteenMockStore.saveDB(db);
      return { message: 'Category updated.', category: db.food_categories[idx] };
    },

    async deleteCategory(categoryId) {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const hasItems = db.food_items.some((i) => Number(i.category_id) === Number(categoryId));
      const hasChildren = db.food_categories.some((c) => Number(c.parent_category_id) === Number(categoryId));
      if (hasItems || hasChildren) {
        throw new Error('Category is in use by food items or subcategories and cannot be deleted.');
      }
      db.food_categories = db.food_categories.filter((c) => Number(c.category_id) !== Number(categoryId));
      global.CanteenMockStore.saveDB(db);
      return { message: 'Category deleted.' };
    },

    async placeOrder(payload) {
      const user = requireRole(['STUDENT', 'ADMIN']);
      const db = global.CanteenMockStore.getDB();

      if (!payload.client_request_id || !payload.request_hash) {
        throw new Error('client_request_id and request_hash are required.');
      }

      // Part 7: Safe retry and duplicate prevention
      const existing = db.orders.find((o) => o.client_request_id === payload.client_request_id);
      if (existing) {
        if (existing.request_hash === payload.request_hash) {
          return {
            message: 'Duplicate request detected with matching details. Returning existing order.',
            duplicate_retry: true,
            order: existing
          };
        }
        const err = new Error(
          'Conflict: client_request_id already exists with different order details. Request rejected.'
        );
        err.status = 409;
        throw err;
      }

      if (!Array.isArray(payload.items) || payload.items.length === 0) {
        throw new Error('Order must contain at least one food item.');
      }

      // Validate all items atomically before mutating state (simulating SP_PLACE_ORDER rollback)
      const detailRows = [];
      let totalAmount = 0;

      for (const reqItem of payload.items) {
        const qty = Number(reqItem.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          throw new Error('All item quantities must be positive integers.');
        }
        const menuItem = db.food_items.find((f) => Number(f.item_id) === Number(reqItem.item_id));
        if (!menuItem) {
          throw new Error(`Food item #${reqItem.item_id} does not exist (NO_DATA_FOUND).`);
        }
        if (menuItem.is_available !== 'Y') {
          throw new Error(`"${menuItem.item_name}" is currently unavailable. Transaction rolled back.`);
        }
        const lineTotal = Number((menuItem.price * qty).toFixed(2));
        totalAmount += lineTotal;
        detailRows.push({
          item_id: menuItem.item_id,
          item_name: menuItem.item_name,
          quantity: qty,
          unit_price: menuItem.price,
          line_total: lineTotal
        });
      }

      const nextOrderId = Math.max(100, ...db.orders.map((o) => o.order_id)) + 1;
      const nowIso = new Date().toISOString();
      const newOrder = {
        order_id: nextOrderId,
        user_id: user.user_id,
        full_name: user.full_name,
        client_request_id: payload.client_request_id,
        request_hash: payload.request_hash,
        total_amount: Number(totalAmount.toFixed(2)),
        order_status: 'PENDING',
        pickup_time: payload.pickup_time || null,
        created_at: nowIso
      };

      let nextDetailId = Math.max(0, ...db.order_details.map((d) => d.order_detail_id)) + 1;
      detailRows.forEach((d) => {
        db.order_details.push({
          order_detail_id: nextDetailId++,
          order_id: nextOrderId,
          ...d
        });
      });

      const nextHistId = Math.max(0, ...db.order_status_history.map((h) => h.history_id)) + 1;
      db.order_status_history.push({
        history_id: nextHistId,
        order_id: nextOrderId,
        changed_by: user.user_id,
        changed_by_name: user.full_name,
        old_status: null,
        new_status: 'PENDING',
        changed_at: nowIso
      });

      db.orders.unshift(newOrder);
      global.CanteenMockStore.saveDB(db);

      return {
        message: 'Order placed successfully.',
        duplicate_retry: false,
        order: newOrder
      };
    },

    async getOrders() {
      const user = requireRole(['STUDENT', 'ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const filtered =
        user.role === 'ADMIN'
          ? db.orders
          : db.orders.filter((o) => Number(o.user_id) === Number(user.user_id));

      const enriched = [...filtered]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((o) => ({
          ...o,
          items: db.order_details.filter((d) => Number(d.order_id) === Number(o.order_id))
        }));

      return { orders: enriched };
    },

    async getOrderDetails(orderId) {
      const user = requireRole(['STUDENT', 'ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const order = db.orders.find((o) => Number(o.order_id) === Number(orderId));
      if (!order) throw new Error('Order not found.');
      if (user.role !== 'ADMIN' && Number(order.user_id) !== Number(user.user_id)) {
        const err = new Error('Access denied.');
        err.status = 403;
        throw err;
      }
      const order_details = db.order_details.filter((d) => Number(d.order_id) === Number(orderId));
      const status_history = db.order_status_history
        .filter((h) => Number(h.order_id) === Number(orderId))
        .sort((a, b) => new Date(a.changed_at) - new Date(b.changed_at));

      return { order, order_details, status_history };
    },

    async updateOrderStatus(orderId, payload) {
      const user = requireRole(['ADMIN']);
      const validStatuses = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'];
      const nextStatus = payload.order_status;
      if (!validStatuses.includes(nextStatus)) {
        throw new Error('Invalid order status.');
      }

      const db = global.CanteenMockStore.getDB();
      const order = db.orders.find((o) => Number(o.order_id) === Number(orderId));
      if (!order) throw new Error('Order not found.');
      if (order.order_status === nextStatus) {
        return { message: 'Order already in this status.', order };
      }

      const oldStatus = order.order_status;
      order.order_status = nextStatus;

      const nextHistId = Math.max(0, ...db.order_status_history.map((h) => h.history_id)) + 1;
      db.order_status_history.push({
        history_id: nextHistId,
        order_id: order.order_id,
        changed_by: user.user_id,
        changed_by_name: user.full_name,
        old_status: oldStatus,
        new_status: nextStatus,
        changed_at: new Date().toISOString()
      });

      global.CanteenMockStore.saveDB(db);
      return { message: `Order #${order.order_id} updated to ${nextStatus}.`, order };
    },

    async getFeedback(itemId = null) {
      const db = global.CanteenMockStore.getDB();
      let list = [...db.food_feedback].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      if (itemId !== null && itemId !== undefined) {
        const item = db.food_items.find((i) => Number(i.item_id) === Number(itemId));
        list = list.filter(
          (f) => Number(f.item_id) === Number(itemId) || (item && f.food_item === item.item_name)
        );
      }
      return { feedback: list };
    },

    async submitFeedback(payload) {
      const user = requireRole(['STUDENT', 'ADMIN']);
      const rating = Number(payload.rating);
      if (!payload.food_item || Number.isNaN(rating) || rating < 1 || rating > 5) {
        throw new Error('Please select a food item and a rating between 1 and 5.');
      }
      const db = global.CanteenMockStore.getDB();
      const matchedItem = db.food_items.find((i) => i.item_name === payload.food_item);
      const nextNum = 100 + db.food_feedback.length + 1;
      const doc = {
        _id: `FB${nextNum}`,
        user_id: user.user_id,
        user_name: user.full_name,
        order_id: payload.order_id ? Number(payload.order_id) : null,
        item_id: matchedItem ? matchedItem.item_id : payload.item_id || null,
        food_item: payload.food_item,
        rating,
        comment: (payload.comment || '').trim(),
        tags: Array.isArray(payload.tags) ? payload.tags : [],
        created_at: new Date().toISOString()
      };
      db.food_feedback.unshift(doc);
      global.CanteenMockStore.saveDB(db);
      return { message: 'Feedback submitted to MongoDB.', feedback: doc };
    },

    async getSalesReports() {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      const nonCancelled = db.orders.filter((o) => o.order_status !== 'CANCELLED');

      const summary = {
        total_orders: db.orders.length,
        pending_orders: db.orders.filter((o) => ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.order_status)).length,
        completed_orders: db.orders.filter((o) => o.order_status === 'COMPLETED').length,
        total_sales: Number(nonCancelled.reduce((s, o) => s + Number(o.total_amount), 0).toFixed(2))
      };

      // Group daily sales
      const dailyMap = {};
      nonCancelled.forEach((o) => {
        const day = o.created_at.slice(0, 10);
        if (!dailyMap[day]) dailyMap[day] = { order_date: day, order_count: 0, daily_sales: 0 };
        dailyMap[day].order_count += 1;
        dailyMap[day].daily_sales += Number(o.total_amount);
      });

      const days = Object.values(dailyMap).sort((a, b) => a.order_date.localeCompare(b.order_date));
      let running = 0;
      const daily_running_sales = days.map((d, idx) => {
        running += d.daily_sales;
        const windowSlice = days.slice(Math.max(0, idx - 2), idx + 1);
        const movingAvg = windowSlice.reduce((s, x) => s + x.daily_sales, 0) / windowSlice.length;
        const prevSales = idx > 0 ? days[idx - 1].daily_sales : null;
        return {
          order_date: d.order_date,
          order_count: d.order_count,
          daily_sales: Number(d.daily_sales.toFixed(2)),
          running_total: Number(running.toFixed(2)),
          moving_avg_3d: Number(movingAvg.toFixed(2)),
          prev_day_sales: prevSales !== null ? Number(prevSales.toFixed(2)) : null,
          sales_diff: prevSales !== null ? Number((d.daily_sales - prevSales).toFixed(2)) : null
        };
      });

      // Food item ranking by category: RANK() OVER (PARTITION BY category_id ORDER BY total_sold DESC)
      const catMap = Object.fromEntries(db.food_categories.map((c) => [c.category_id, c.category_name]));
      const validOrderIds = new Set(nonCancelled.map((o) => o.order_id));
      const itemSales = db.food_items.map((item) => {
        const lines = db.order_details.filter(
          (d) => Number(d.item_id) === Number(item.item_id) && validOrderIds.has(d.order_id)
        );
        const total_sold = lines.reduce((s, l) => s + Number(l.quantity), 0);
        const total_revenue = lines.reduce((s, l) => s + Number(l.line_total), 0);
        return {
          category_id: item.category_id,
          category_name: catMap[item.category_id] || item.category_name,
          item_id: item.item_id,
          item_name: item.item_name,
          total_sold,
          total_revenue: Number(total_revenue.toFixed(2))
        };
      });

      const byCat = {};
      itemSales.forEach((row) => {
        if (!byCat[row.category_id]) byCat[row.category_id] = [];
        byCat[row.category_id].push(row);
      });
      Object.values(byCat).forEach((arr) => {
        arr.sort((a, b) => b.total_sold - a.total_sold);
        let rank = 1;
        arr.forEach((row, i) => {
          if (i > 0 && row.total_sold < arr[i - 1].total_sold) {
            rank = i + 1;
          }
          row.item_rank = rank;
        });
      });

      const popular_items = [...itemSales].sort((a, b) => b.total_sold - a.total_sold);

      return {
        summary,
        daily_running_sales,
        item_ranking: itemSales.sort((a, b) => a.category_id - b.category_id || a.item_rank - b.item_rank),
        popular_items
      };
    },

    async getSettings() {
      const db = global.CanteenMockStore.getDB();
      return { settings: db.app_settings };
    },

    async updateSettings(payload) {
      requireRole(['ADMIN']);
      const db = global.CanteenMockStore.getDB();
      Object.entries(payload).forEach(([key, value]) => {
        const existing = db.app_settings.find((s) => s.setting_name === key);
        if (existing) {
          existing.setting_value = String(value).trim();
        } else {
          db.app_settings.push({
            setting_id: db.app_settings.length + 1,
            setting_name: key,
            setting_value: String(value).trim()
          });
        }
      });
      global.CanteenMockStore.saveDB(db);
      return { message: 'Canteen settings updated.', settings: db.app_settings };
    }
  };

  // --------------------------------------------------------------------------
  // Unified Public API (routes to Live Flask API or Demo Mock Handler)
  // --------------------------------------------------------------------------
  async function callApi(demoFn, liveFn) {
    if (getMode() === 'live') {
      return liveFn();
    }
    return demoFn();
  }

  global.CanteenAPI = {
    config: API_CONFIG,
    getMode,
    setMode,
    getSession,
    setSession,
    computeOrderRequestHash,

    register: (payload) =>
      callApi(
        () => demoHandlers.register(payload),
        () => liveFetch('/api/register', { method: 'POST', body: JSON.stringify(payload) })
      ),

    login: (payload) =>
      callApi(
        () => demoHandlers.login(payload),
        async () => {
          const data = await liveFetch('/api/login', { method: 'POST', body: JSON.stringify(payload) });
          setSession(data);
          return data;
        }
      ),

    logout: () =>
      callApi(
        () => demoHandlers.logout(),
        async () => {
          try {
            await liveFetch('/api/logout', { method: 'POST' });
          } catch (e) {
            /* ignore if stateless JWT */
          }
          setSession(null);
          return { message: 'Logged out.' };
        }
      ),

    getMenu: () =>
      callApi(
        () => demoHandlers.getMenu(),
        () => liveFetch('/api/menu', { method: 'GET' })
      ),

    createItem: (payload) =>
      callApi(
        () => demoHandlers.createItem(payload),
        () => liveFetch('/api/items', { method: 'POST', body: JSON.stringify(payload) })
      ),

    updateItem: (id, payload) =>
      callApi(
        () => demoHandlers.updateItem(id, payload),
        () => liveFetch(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
      ),

    deleteItem: (id) =>
      callApi(
        () => demoHandlers.deleteItem(id),
        () => liveFetch(`/api/items/${id}`, { method: 'DELETE' })
      ),

    createCategory: (payload) =>
      callApi(
        () => demoHandlers.createCategory(payload),
        () => liveFetch('/api/categories', { method: 'POST', body: JSON.stringify(payload) })
      ),

    updateCategory: (id, payload) =>
      callApi(
        () => demoHandlers.updateCategory(id, payload),
        () => liveFetch(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
      ),

    deleteCategory: (id) =>
      callApi(
        () => demoHandlers.deleteCategory(id),
        () => liveFetch(`/api/categories/${id}`, { method: 'DELETE' })
      ),

    placeOrder: (payload) =>
      callApi(
        () => demoHandlers.placeOrder(payload),
        () => liveFetch('/api/orders', { method: 'POST', body: JSON.stringify(payload) })
      ),

    getOrders: () =>
      callApi(
        () => demoHandlers.getOrders(),
        () => liveFetch('/api/orders', { method: 'GET' })
      ),

    getOrderDetails: (id) =>
      callApi(
        () => demoHandlers.getOrderDetails(id),
        () => liveFetch(`/api/orders/${id}`, { method: 'GET' })
      ),

    updateOrderStatus: (id, payload) =>
      callApi(
        () => demoHandlers.updateOrderStatus(id, payload),
        () => liveFetch(`/api/orders/${id}/status`, { method: 'PUT', body: JSON.stringify(payload) })
      ),

    getFeedback: () =>
      callApi(
        () => demoHandlers.getFeedback(null),
        () => liveFetch('/api/feedback', { method: 'GET' })
      ),

    getItemFeedback: (itemId) =>
      callApi(
        () => demoHandlers.getFeedback(itemId),
        () => liveFetch(`/api/feedback/item/${itemId}`, { method: 'GET' })
      ),

    submitFeedback: (payload) =>
      callApi(
        () => demoHandlers.submitFeedback(payload),
        () => liveFetch('/api/feedback', { method: 'POST', body: JSON.stringify(payload) })
      ),

    getSalesReports: () =>
      callApi(
        () => demoHandlers.getSalesReports(),
        () => liveFetch('/api/reports/sales', { method: 'GET' })
      ),

    getSettings: () =>
      callApi(
        () => demoHandlers.getSettings(),
        () => liveFetch('/api/settings', { method: 'GET' })
      ),

    updateSettings: (payload) =>
      callApi(
        () => demoHandlers.updateSettings(payload),
        () => liveFetch('/api/settings', { method: 'PUT', body: JSON.stringify(payload) })
      )
  };
})(window);

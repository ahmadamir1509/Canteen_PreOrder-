/**
 * Mock / Demo Seed Data matching Oracle & MongoDB schemas in the proposal.
 * Used ONLY when API_CONFIG.USE_MOCK_FALLBACK is true (or Flask backend is offline).
 * Field names match the exact Oracle & MongoDB columns from Part 4 and Part 6.
 */
(function (global) {
  const STORAGE_KEY = 'canteen_preorder_mock_db_v1';

  const DEFAULT_SEED = {
    app_settings: [
      { setting_id: 1, setting_name: 'canteen_name', setting_value: 'CampusBite University Canteen' },
      { setting_id: 2, setting_name: 'opening_time', setting_value: '08:00 AM' },
      { setting_id: 3, setting_name: 'closing_time', setting_value: '06:00 PM' }
    ],
    app_users: [
      {
        user_id: 1,
        full_name: 'Canteen Administrator',
        email: 'admin@university.edu',
        password_demo: 'admin123',
        role: 'ADMIN',
        created_at: '2026-11-01'
      },
      {
        user_id: 12,
        full_name: 'Ayesha Khan',
        email: 'ayesha@student.edu',
        password_demo: 'student123',
        role: 'STUDENT',
        created_at: '2026-11-05'
      },
      {
        user_id: 13,
        full_name: 'Bilal Ahmed',
        email: 'bilal@student.edu',
        password_demo: 'student123',
        role: 'STUDENT',
        created_at: '2026-11-08'
      }
    ],
    food_categories: [
      { category_id: 1, category_name: 'Food', parent_category_id: null },
      { category_id: 2, category_name: 'Fast Food', parent_category_id: 1 },
      { category_id: 3, category_name: 'Burgers', parent_category_id: 2 },
      { category_id: 4, category_name: 'Sandwiches', parent_category_id: 2 },
      { category_id: 5, category_name: 'Snacks', parent_category_id: 1 },
      { category_id: 6, category_name: 'Meals', parent_category_id: 1 },
      { category_id: 7, category_name: 'Drinks', parent_category_id: null },
      { category_id: 8, category_name: 'Hot Drinks', parent_category_id: 7 },
      { category_id: 9, category_name: 'Cold Drinks', parent_category_id: 7 }
    ],
    food_items: [
      {
        item_id: 1,
        category_id: 3,
        category_name: 'Burgers',
        item_name: 'Chicken Burger',
        description: 'Crispy grilled chicken fillet with lettuce, cheese, and house sauce in a toasted bun.',
        price: 350.0,
        is_available: 'Y',
        emoji: '🍔',
        created_at: '2026-11-01'
      },
      {
        item_id: 2,
        category_id: 3,
        category_name: 'Burgers',
        item_name: 'Zinger Crunch Burger',
        description: 'Spicy fried chicken patty with jalapenos, cheddar slice, and garlic mayo.',
        price: 420.0,
        is_available: 'Y',
        emoji: '🍔',
        created_at: '2026-11-01'
      },
      {
        item_id: 3,
        category_id: 4,
        category_name: 'Sandwiches',
        item_name: 'Club Sandwich',
        description: 'Triple-decker toasted sandwich with grilled chicken, egg, cucumber, and fries.',
        price: 320.0,
        is_available: 'Y',
        emoji: '🥪',
        created_at: '2026-11-02'
      },
      {
        item_id: 4,
        category_id: 5,
        category_name: 'Snacks',
        item_name: 'Crispy Fries',
        description: 'Golden salted potato fries served hot with tomato ketchup.',
        price: 150.0,
        is_available: 'Y',
        emoji: '🍟',
        created_at: '2026-11-02'
      },
      {
        item_id: 5,
        category_id: 5,
        category_name: 'Snacks',
        item_name: 'Chicken Samosa (2 pcs)',
        description: 'Crunchy pastry triangles stuffed with spiced minced chicken and herbs.',
        price: 120.0,
        is_available: 'Y',
        emoji: '🥟',
        created_at: '2026-11-03'
      },
      {
        item_id: 6,
        category_id: 6,
        category_name: 'Meals',
        item_name: 'Chicken Biryani',
        description: 'Aromatic basmati rice cooked with tender spiced chicken and served with raita.',
        price: 380.0,
        is_available: 'Y',
        emoji: '🍛',
        created_at: '2026-11-03'
      },
      {
        item_id: 7,
        category_id: 6,
        category_name: 'Meals',
        item_name: 'Pasta Alfredo',
        description: 'Creamy penne pasta tossed with grilled chicken strips and parmesan.',
        price: 450.0,
        is_available: 'N',
        emoji: '🍝',
        created_at: '2026-11-04'
      },
      {
        item_id: 8,
        category_id: 8,
        category_name: 'Hot Drinks',
        item_name: 'Masala Tea',
        description: 'Freshly brewed cardamom milk tea served piping hot.',
        price: 80.0,
        is_available: 'Y',
        emoji: '☕',
        created_at: '2026-11-01'
      },
      {
        item_id: 9,
        category_id: 8,
        category_name: 'Hot Drinks',
        item_name: 'Cappuccino Coffee',
        description: 'Rich espresso topped with steamed milk foam.',
        price: 180.0,
        is_available: 'Y',
        emoji: '☕',
        created_at: '2026-11-01'
      },
      {
        item_id: 10,
        category_id: 9,
        category_name: 'Cold Drinks',
        item_name: 'Fresh Mint Margarita',
        description: 'Chilled lime and fresh mint cooler blended with crushed ice.',
        price: 160.0,
        is_available: 'Y',
        emoji: '🥤',
        created_at: '2026-11-05'
      }
    ],
    orders: [
      {
        order_id: 101,
        user_id: 12,
        full_name: 'Ayesha Khan',
        client_request_id: 'req-demo-101',
        request_hash: 'demo-hash-101',
        total_amount: 1010.0,
        order_status: 'COMPLETED',
        pickup_time: '2026-12-01T12:30:00',
        created_at: '2026-12-01T11:45:00'
      },
      {
        order_id: 102,
        user_id: 13,
        full_name: 'Bilal Ahmed',
        client_request_id: 'req-demo-102',
        request_hash: 'demo-hash-102',
        total_amount: 540.0,
        order_status: 'COMPLETED',
        pickup_time: '2026-12-02T13:15:00',
        created_at: '2026-12-02T12:20:00'
      },
      {
        order_id: 103,
        user_id: 12,
        full_name: 'Ayesha Khan',
        client_request_id: 'req-demo-103',
        request_hash: 'demo-hash-103',
        total_amount: 930.0,
        order_status: 'READY',
        pickup_time: '2026-12-04T12:00:00',
        created_at: '2026-12-04T10:15:00'
      },
      {
        order_id: 104,
        user_id: 13,
        full_name: 'Bilal Ahmed',
        client_request_id: 'req-demo-104',
        request_hash: 'demo-hash-104',
        total_amount: 500.0,
        order_status: 'PENDING',
        pickup_time: '2026-12-04T13:00:00',
        created_at: '2026-12-04T10:50:00'
      }
    ],
    order_details: [
      { order_detail_id: 1, order_id: 101, item_id: 1, item_name: 'Chicken Burger', quantity: 2, unit_price: 350.0, line_total: 700.0 },
      { order_detail_id: 2, order_id: 101, item_id: 4, item_name: 'Crispy Fries', quantity: 1, unit_price: 150.0, line_total: 150.0 },
      { order_detail_id: 3, order_id: 101, item_id: 8, item_name: 'Masala Tea', quantity: 2, unit_price: 80.0, line_total: 160.0 },
      { order_detail_id: 4, order_id: 102, item_id: 6, item_name: 'Chicken Biryani', quantity: 1, unit_price: 380.0, line_total: 380.0 },
      { order_detail_id: 5, order_id: 102, item_id: 10, item_name: 'Fresh Mint Margarita', quantity: 1, unit_price: 160.0, line_total: 160.0 },
      { order_detail_id: 6, order_id: 103, item_id: 1, item_name: 'Chicken Burger', quantity: 2, unit_price: 350.0, line_total: 700.0 },
      { order_detail_id: 7, order_id: 103, item_id: 4, item_name: 'Crispy Fries', quantity: 1, unit_price: 150.0, line_total: 150.0 },
      { order_detail_id: 8, order_id: 103, item_id: 8, item_name: 'Masala Tea', quantity: 1, unit_price: 80.0, line_total: 80.0 },
      { order_detail_id: 9, order_id: 104, item_id: 3, item_name: 'Club Sandwich', quantity: 1, unit_price: 320.0, line_total: 320.0 },
      { order_detail_id: 10, order_id: 104, item_id: 9, item_name: 'Cappuccino Coffee', quantity: 1, unit_price: 180.0, line_total: 180.0 }
    ],
    order_status_history: [
      { history_id: 1, order_id: 101, changed_by: 12, changed_by_name: 'Ayesha Khan', old_status: null, new_status: 'PENDING', changed_at: '2026-12-01T11:45:00' },
      { history_id: 2, order_id: 101, changed_by: 1, changed_by_name: 'Canteen Administrator', old_status: 'PENDING', new_status: 'ACCEPTED', changed_at: '2026-12-01T11:50:00' },
      { history_id: 3, order_id: 101, changed_by: 1, changed_by_name: 'Canteen Administrator', old_status: 'ACCEPTED', new_status: 'COMPLETED', changed_at: '2026-12-01T12:35:00' },
      { history_id: 4, order_id: 103, changed_by: 12, changed_by_name: 'Ayesha Khan', old_status: null, new_status: 'PENDING', changed_at: '2026-12-04T10:15:00' },
      { history_id: 5, order_id: 103, changed_by: 1, changed_by_name: 'Canteen Administrator', old_status: 'PENDING', new_status: 'PREPARING', changed_at: '2026-12-04T10:25:00' },
      { history_id: 6, order_id: 103, changed_by: 1, changed_by_name: 'Canteen Administrator', old_status: 'PREPARING', new_status: 'READY', changed_at: '2026-12-04T10:42:00' },
      { history_id: 7, order_id: 104, changed_by: 13, changed_by_name: 'Bilal Ahmed', old_status: null, new_status: 'PENDING', changed_at: '2026-12-04T10:50:00' }
    ],
    food_feedback: [
      {
        _id: 'FB101',
        user_id: 12,
        user_name: 'Ayesha Khan',
        order_id: 101,
        item_id: 1,
        food_item: 'Chicken Burger',
        rating: 5,
        comment: 'Fresh and delicious food. Ready right on time for pickup!',
        tags: ['fresh', 'good-quality', 'on-time'],
        created_at: '2026-12-01T13:05:00'
      },
      {
        _id: 'FB102',
        user_id: 13,
        user_name: 'Bilal Ahmed',
        order_id: 102,
        item_id: 6,
        food_item: 'Chicken Biryani',
        rating: 5,
        comment: 'Generous portion and authentic flavor. Worth the price.',
        tags: ['value-for-money', 'hot'],
        created_at: '2026-12-02T14:00:00'
      },
      {
        _id: 'FB103',
        user_id: 12,
        user_name: 'Ayesha Khan',
        order_id: 101,
        item_id: 8,
        food_item: 'Masala Tea',
        rating: 4,
        comment: 'Warm and refreshing between classes.',
        tags: ['warm', 'quick-pickup'],
        created_at: '2026-12-01T13:10:00'
      },
      {
        _id: 'FB104',
        user_id: 13,
        user_name: 'Bilal Ahmed',
        order_id: 102,
        item_id: 10,
        food_item: 'Fresh Mint Margarita',
        rating: 4,
        comment: 'Very chilled and refreshing.',
        tags: ['refreshing', 'chilled'],
        created_at: '2026-12-02T14:05:00'
      }
    ]
  };

  function getMockDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('Unable to read mock storage:', e);
    }
    const copy = JSON.parse(JSON.stringify(DEFAULT_SEED));
    saveMockDB(copy);
    return copy;
  }

  function saveMockDB(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('Unable to save mock storage:', e);
    }
  }

  function resetMockDB() {
    const copy = JSON.parse(JSON.stringify(DEFAULT_SEED));
    saveMockDB(copy);
    return copy;
  }

  global.CanteenMockStore = {
    getDB: getMockDB,
    saveDB: saveMockDB,
    resetDB: resetMockDB
  };
})(window);

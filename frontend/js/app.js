/**
 * Main Application Logic & Screen Controllers
 * University Canteen Pre-Order Management System
 */
(function (global) {
  const CART_KEY = 'canteen_cart_v1';
  const REQUEST_ID_KEY = 'canteen_active_client_request_id';
  const STATUS_FLOW = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED'];

  // --------------------------------------------------------------------------
  // Utilities
  // --------------------------------------------------------------------------
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatRs(amount) {
    const num = Number(amount || 0);
    return `Rs. ${num.toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return escapeHtml(iso);
    return d.toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function generateUUID() {
    if (global.crypto && global.crypto.randomUUID) {
      return global.crypto.randomUUID();
    }
    return 'req-' + Date.now() + '-' + Math.random().toString(16).slice(2, 10);
  }

  const FOOD_IMAGE_MAP = {
    'chicken burger': 'images/chicken-burger.jpg',
    'zinger crunch burger': 'images/zinger-burger.jpg',
    'zinger burger': 'images/zinger-burger.jpg',
    'club sandwich': 'images/club-sandwich.jpg',
    'crispy fries': 'images/crispy-fries.jpg',
    'french fries': 'images/crispy-fries.jpg',
    'chicken samosa (2 pcs)': 'images/chicken-samosa.jpg',
    'chicken samosa': 'images/chicken-samosa.jpg',
    'chicken biryani': 'images/chicken-biryani.jpg',
    'pasta alfredo': 'images/pasta-alfredo.jpg',
    'masala tea': 'images/masala-tea.jpg',
    'tea': 'images/masala-tea.jpg',
    'cappuccino coffee': 'images/cappuccino.jpg',
    'coffee': 'images/cappuccino.jpg',
    'fresh mint margarita': 'images/mint-margarita.jpg'
  };

  const IMAGE_KEY_MAP = {
    'chicken-burger': 'images/chicken-burger.jpg',
    'zinger-burger': 'images/zinger-burger.jpg',
    'club-sandwich': 'images/club-sandwich.jpg',
    'crispy-fries': 'images/crispy-fries.jpg',
    'chicken-samosa': 'images/chicken-samosa.jpg',
    'chicken-biryani': 'images/chicken-biryani.jpg',
    'pasta-alfredo': 'images/pasta-alfredo.jpg',
    'masala-tea': 'images/masala-tea.jpg',
    'cappuccino': 'images/cappuccino.jpg',
    'mint-margarita': 'images/mint-margarita.jpg'
  };

  function getFoodImageUrl(item) {
    if (!item) return 'images/chicken-burger.jpg';
    if (item.image_url) return item.image_url;
    const key = String(item.emoji || '').trim().toLowerCase();
    if (IMAGE_KEY_MAP[key]) return IMAGE_KEY_MAP[key];

    const name = String(item.item_name || '').trim().toLowerCase();
    if (FOOD_IMAGE_MAP[name]) return FOOD_IMAGE_MAP[name];

    if (name.includes('zinger')) return 'images/zinger-burger.jpg';
    if (name.includes('burger')) return 'images/chicken-burger.jpg';
    if (name.includes('sandwich')) return 'images/club-sandwich.jpg';
    if (name.includes('fries')) return 'images/crispy-fries.jpg';
    if (name.includes('samosa')) return 'images/chicken-samosa.jpg';
    if (name.includes('biryani') || name.includes('rice')) return 'images/chicken-biryani.jpg';
    if (name.includes('pasta')) return 'images/pasta-alfredo.jpg';
    if (name.includes('tea') || name.includes('chai')) return 'images/masala-tea.jpg';
    if (name.includes('coffee') || name.includes('cappuccino') || name.includes('latte')) return 'images/cappuccino.jpg';
    if (name.includes('margarita') || name.includes('mint') || name.includes('drink') || name.includes('juice')) {
      return 'images/mint-margarita.jpg';
    }

    const cat = String(item.category_name || '').toLowerCase();
    if (cat.includes('sandwich')) return 'images/club-sandwich.jpg';
    if (cat.includes('snack')) return 'images/crispy-fries.jpg';
    if (cat.includes('meal')) return 'images/chicken-biryani.jpg';
    if (cat.includes('hot')) return 'images/masala-tea.jpg';
    if (cat.includes('cold') || cat.includes('drink')) return 'images/mint-margarita.jpg';

    return 'images/chicken-burger.jpg';
  }

  function renderStars(rating) {
    const r = Math.round(Number(rating || 0));
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += `<i class="bi ${i <= r ? 'bi-star-fill' : 'bi-star'}"></i>`;
    }
    return `<span class="cb-stars">${html}</span>`;
  }

  function showToast(message, type = 'success') {
    let container = document.getElementById('cb-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'cb-toast-container';
      container.className = 'toast-container position-fixed top-0 end-0 p-3';
      container.style.zIndex = '1090';
      document.body.appendChild(container);
    }

    const bgClass =
      type === 'danger'
        ? 'text-bg-danger'
        : type === 'warning'
        ? 'text-bg-warning'
        : type === 'info'
        ? 'text-bg-info'
        : 'text-bg-success';

    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center ${bgClass} border-0 shadow`;
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body fw-semibold">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    `;
    container.appendChild(toastEl);
    if (global.bootstrap && global.bootstrap.Toast) {
      const toast = new global.bootstrap.Toast(toastEl, { delay: 3200 });
      toast.show();
      toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
    } else {
      setTimeout(() => toastEl.remove(), 3500);
    }
  }

  // --------------------------------------------------------------------------
  // Cart State + Active Idempotency Request ID
  // --------------------------------------------------------------------------
  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(items, resetRequestId = true) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    if (resetRequestId) {
      localStorage.removeItem(REQUEST_ID_KEY);
    }
    updateCartBadges();
  }

  function addToCart(item, qty = 1) {
    const session = global.CanteenAPI.getSession();
    if (session && session.user && session.user.role === 'ADMIN') {
      showToast('Administrators cannot place student orders. Log in as a Student to order.', 'warning');
      return;
    }
    if (item.is_available !== 'Y') {
      showToast(`${item.item_name} is currently unavailable.`, 'warning');
      return;
    }
    const cart = getCart();
    const existing = cart.find((c) => Number(c.item_id) === Number(item.item_id));
    if (existing) {
      existing.quantity += Number(qty);
      existing.price = Number(item.price);
    } else {
      cart.push({
        item_id: Number(item.item_id),
        item_name: item.item_name,
        category_name: item.category_name,
        price: Number(item.price),
        image_url: getFoodImageUrl(item),
        quantity: Number(qty)
      });
    }
    saveCart(cart, true);
    showToast(`Added ${qty} × ${item.item_name} to cart.`);
  }

  function getOrCreateClientRequestId() {
    let id = localStorage.getItem(REQUEST_ID_KEY);
    if (!id) {
      id = generateUUID();
      localStorage.setItem(REQUEST_ID_KEY, id);
    }
    return id;
  }

  function clearClientRequestId() {
    localStorage.removeItem(REQUEST_ID_KEY);
  }

  function updateCartBadges() {
    const cart = getCart();
    const count = cart.reduce((s, i) => s + Number(i.quantity), 0);
    const total = cart.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = count;
      el.classList.toggle('d-none', count === 0);
    });
    document.querySelectorAll('[data-cart-total]').forEach((el) => {
      el.textContent = formatRs(total);
    });
    const stickyBar = document.getElementById('sticky-cart-bar');
    if (stickyBar) {
      stickyBar.classList.toggle('d-none', count === 0);
    }
  }

  // --------------------------------------------------------------------------
  // Shared Navbar & Footer
  // --------------------------------------------------------------------------
  function renderNavbar(activePage) {
    const mount = document.getElementById('app-navbar');
    if (!mount) return;

    const session = global.CanteenAPI.getSession();
    const user = session ? session.user : null;
    const isAdmin = user && user.role === 'ADMIN';

    const navLinks = [
      { id: 'home', href: 'index.html', label: 'Home', icon: 'bi-house-door', show: true },
      { id: 'menu', href: 'menu.html', label: 'Food Menu', icon: 'bi-grid', show: true },
      { id: 'cart', href: 'cart.html', label: 'Cart', icon: 'bi-bag', show: !isAdmin, badge: true },
      { id: 'orders', href: 'orders.html', label: isAdmin ? 'Manage Orders' : 'My Orders & Reviews', icon: 'bi-receipt', show: Boolean(user) },
      { id: 'manage_food', href: 'manage_food.html', label: 'Manage Menu', icon: 'bi-sliders', show: isAdmin },
      { id: 'dashboard', href: 'dashboard.html', label: 'Dashboard & Reports', icon: 'bi-bar-chart-line', show: isAdmin }
    ];

    const linksHtml = navLinks
      .filter((l) => l.show)
      .map(
        (l) => `
        <li class="nav-item">
          <a class="nav-link ${activePage === l.id ? 'active' : ''}" href="${l.href}">
            <i class="bi ${l.icon} me-1"></i>${l.label}
            ${
              l.badge
                ? `<span class="badge rounded-pill text-bg-warning ms-1 d-none" data-cart-count>0</span>`
                : ''
            }
          </a>
        </li>`
      )
      .join('');

    const authSection = user
      ? `
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <span class="badge ${isAdmin ? 'text-bg-warning' : 'text-bg-info'} text-uppercase">
            ${escapeHtml(user.role)}
          </span>
          <span class="text-white small fw-semibold">${escapeHtml(user.full_name)}</span>
          <button id="btn-logout" class="btn btn-sm btn-outline-light">
            <i class="bi bi-box-arrow-right me-1"></i>Logout
          </button>
        </div>`
      : `
        <div class="d-flex align-items-center gap-2">
          <a href="login.html" class="btn btn-sm btn-outline-light">Login</a>
          <a href="register.html" class="btn btn-sm btn-cb-primary">Register</a>
        </div>`;

    mount.innerHTML = `
      <nav class="navbar navbar-expand-lg navbar-dark cb-navbar sticky-top">
        <div class="container">
          <a class="navbar-brand cb-brand" href="index.html">
            <span class="cb-brand-icon"><i class="bi bi-cup-hot-fill"></i></span>
            <span>CampusBite</span>
          </a>
          <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#cbNavMenu">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="cbNavMenu">
            <ul class="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3">${linksHtml}</ul>
            <div class="d-flex align-items-center gap-3 flex-wrap pt-2 pt-lg-0">
              ${authSection}
            </div>
          </div>
        </div>
      </nav>
    `;

    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        await global.CanteenAPI.logout();
        showToast('Logged out successfully.');
        setTimeout(() => (window.location.href = 'login.html'), 350);
      });
    }

    updateCartBadges();
  }

  function renderFooter() {
    const mount = document.getElementById('app-footer');
    if (!mount) return;
    mount.innerHTML = `
      <footer class="cb-footer py-4 mt-5">
        <div class="container">
          <div class="row align-items-center gy-3">
            <div class="col-md-5 text-center text-md-start">
              <div class="fw-bold text-dark">
                <i class="bi bi-cup-hot-fill text-warning me-1"></i>CampusBite University Canteen
              </div>
              <div class="small text-muted">Fresh campus meals &bull; Pre-order online &bull; Self-pickup at counter</div>
            </div>
            <div class="col-md-4 text-center">
              <div class="d-inline-flex gap-3 small fw-semibold">
                <a href="index.html" class="text-decoration-none text-muted">Home</a>
                <a href="menu.html" class="text-decoration-none text-muted">Menu</a>
                <a href="cart.html" class="text-decoration-none text-muted">Cart</a>
                <a href="orders.html" class="text-decoration-none text-muted">Orders</a>
              </div>
            </div>
            <div class="col-md-3 text-center text-md-end small text-muted">
              &copy; ${new Date().getFullYear()} CampusBite
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  function renderAccessDenied(containerId, requiredRole) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const session = global.CanteenAPI.getSession();
    el.innerHTML = `
      <div class="cb-card p-5 text-center my-4">
        <div class="display-5 text-warning mb-3"><i class="bi bi-shield-lock"></i></div>
        <h3 class="fw-bold">Access Restricted (${escapeHtml(requiredRole)} Only)</h3>
        <p class="text-muted mb-4">
          ${
            session
              ? `You are logged in as <strong>${escapeHtml(session.user.full_name)}</strong> (${escapeHtml(
                  session.user.role
                )}). This screen is restricted to ${escapeHtml(requiredRole)} accounts.`
              : 'Please log in with an authorized account to access this page.'
          }
        </p>
        <div class="d-flex justify-content-center gap-2 flex-wrap">
          <a href="login.html" class="btn btn-cb-primary px-4">Go to Login</a>
          <a href="menu.html" class="btn btn-cb-outline px-4">Browse Food Menu</a>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Category Tree Helper (supports FOOD_CATEGORIES parent_category_id)
  // --------------------------------------------------------------------------
  function getCategoryDescendants(categories, rootId) {
    const ids = new Set([Number(rootId)]);
    let added = true;
    while (added) {
      added = false;
      categories.forEach((c) => {
        if (c.parent_category_id && ids.has(Number(c.parent_category_id)) && !ids.has(Number(c.category_id))) {
          ids.add(Number(c.category_id));
          added = true;
        }
      });
    }
    return ids;
  }

  function buildCategoryLabel(categories, cat) {
    if (!cat.parent_category_id) return cat.category_name;
    const parent = categories.find((c) => Number(c.category_id) === Number(cat.parent_category_id));
    return parent ? `${parent.category_name} › ${cat.category_name}` : cat.category_name;
  }

  // --------------------------------------------------------------------------
  // PAGE 1: Home (index.html)
  // --------------------------------------------------------------------------
  async function initHomePage() {
    const settingsMount = document.getElementById('home-canteen-hours');
    const featuredMount = document.getElementById('home-featured-menu');
    const ctaMount = document.getElementById('home-hero-cta');

    const session = global.CanteenAPI.getSession();
    if (ctaMount && session && session.user) {
      const target = session.user.role === 'ADMIN' ? 'dashboard.html' : 'menu.html';
      const label = session.user.role === 'ADMIN' ? 'Open Admin Dashboard' : 'Order Food Now';
      ctaMount.innerHTML = `
        <a href="${target}" class="btn btn-cb-primary btn-lg px-4">
          <i class="bi bi-arrow-right-circle me-2"></i>${label}
        </a>
        <a href="orders.html" class="btn btn-outline-light btn-lg px-4">
          <i class="bi bi-receipt me-2"></i>View Orders
        </a>
      `;
    }

    try {
      const menuData = await global.CanteenAPI.getMenu();
      const settings = Object.fromEntries((menuData.settings || []).map((s) => [s.setting_name, s.setting_value]));
      if (settingsMount) {
        const name = settings.canteen_name || 'University Canteen';
        const open = settings.opening_time || '08:00 AM';
        const close = settings.closing_time || '06:00 PM';
        settingsMount.innerHTML = `
          <i class="bi bi-clock me-1 text-warning"></i>
          <strong>${escapeHtml(name)}</strong> &bull; Open Daily ${escapeHtml(open)} – ${escapeHtml(close)}
        `;
      }

      if (featuredMount) {
        const topItems = (menuData.items || []).filter((i) => i.is_available === 'Y').slice(0, 4);
        featuredMount.innerHTML = topItems
          .map(
            (item) => `
            <div class="col-12 col-sm-6 col-lg-3">
              <div class="cb-card cb-card-hover cb-food-card">
                <div class="cb-food-visual">
                  <img src="${escapeHtml(getFoodImageUrl(item))}" alt="${escapeHtml(item.item_name)}" class="cb-food-img" loading="lazy" />
                  <div class="cb-food-overlay">
                    <span class="badge text-bg-light border shadow-sm">${escapeHtml(item.category_name)}</span>
                  </div>
                </div>
                <div class="p-3 d-flex flex-column flex-grow-1">
                  <h6 class="fw-bold mb-1">${escapeHtml(item.item_name)}</h6>
                  <p class="small text-muted flex-grow-1 mb-3">${escapeHtml(item.description || '')}</p>
                  <div class="d-flex justify-content-between align-items-center">
                    <span class="cb-price-tag">${formatRs(item.price)}</span>
                    <a href="menu.html" class="btn btn-sm btn-cb-outline">View Menu</a>
                  </div>
                </div>
              </div>
            </div>`
          )
          .join('');
      }
    } catch (err) {
      if (featuredMount) {
        featuredMount.innerHTML = `<div class="col-12"><div class="alert alert-warning">${escapeHtml(err.message)}</div></div>`;
      }
    }
  }

  // --------------------------------------------------------------------------
  // PAGE 2: Login (login.html)
  // --------------------------------------------------------------------------
  function initLoginPage() {
    const form = document.getElementById('login-form');
    const errorBox = document.getElementById('login-error');
    const togglePwBtn = document.getElementById('toggle-login-password');
    const pwInput = document.getElementById('login-password');

    if (togglePwBtn && pwInput) {
      togglePwBtn.addEventListener('click', () => {
        const isHidden = pwInput.type === 'password';
        pwInput.type = isHidden ? 'text' : 'password';
        togglePwBtn.innerHTML = `<i class="bi ${isHidden ? 'bi-eye-slash' : 'bi-eye'}"></i>`;
      });
    }

    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.classList.add('d-none');

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      if (!email || !password) {
        errorBox.textContent = 'Please enter both email and password.';
        errorBox.classList.remove('d-none');
        return;
      }

      try {
        const res = await global.CanteenAPI.login({ email, password });
        showToast(`Welcome back, ${res.user.full_name}!`);
        setTimeout(() => {
          window.location.href = res.user.role === 'ADMIN' ? 'dashboard.html' : 'menu.html';
        }, 400);
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove('d-none');
      }
    });
  }

  // --------------------------------------------------------------------------
  // PAGE 3: Register (register.html)
  // --------------------------------------------------------------------------
  function initRegisterPage() {
    const form = document.getElementById('register-form');
    const errorBox = document.getElementById('register-error');
    const successBox = document.getElementById('register-success');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.classList.add('d-none');
      successBox.classList.add('d-none');

      const full_name = document.getElementById('reg-fullname').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirm = document.getElementById('reg-confirm').value;

      if (full_name.length < 2) {
        errorBox.textContent = 'Please enter your full name.';
        errorBox.classList.remove('d-none');
        return;
      }
      if (password.length < 6) {
        errorBox.textContent = 'Password must be at least 6 characters long.';
        errorBox.classList.remove('d-none');
        return;
      }
      if (password !== confirm) {
        errorBox.textContent = 'Passwords do not match.';
        errorBox.classList.remove('d-none');
        return;
      }

      try {
        await global.CanteenAPI.register({ full_name, email, password });
        successBox.textContent = 'Student account created! Redirecting to login...';
        successBox.classList.remove('d-none');
        form.reset();
        setTimeout(() => (window.location.href = 'login.html'), 900);
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove('d-none');
      }
    });
  }

  // --------------------------------------------------------------------------
  // PAGE 4: Food Menu & Search (menu.html)
  // --------------------------------------------------------------------------
  async function initMenuPage() {
    const grid = document.getElementById('menu-grid');
    const catBar = document.getElementById('menu-category-pills');
    const searchInput = document.getElementById('menu-search');
    const availableOnlyCheck = document.getElementById('menu-available-only');

    let allCategories = [];
    let allItems = [];
    let selectedCategoryId = 'ALL';

    async function loadMenu() {
      try {
        const data = await global.CanteenAPI.getMenu();
        allCategories = data.categories || [];
        allItems = data.items || [];
        renderCategoryPills();
        renderItems();
      } catch (err) {
        grid.innerHTML = `<div class="col-12"><div class="alert alert-danger">${escapeHtml(err.message)}</div></div>`;
      }
    }

    function renderCategoryPills() {
      const pills = [
        `<button type="button" class="cb-cat-pill ${selectedCategoryId === 'ALL' ? 'active' : ''}" data-cat="ALL">All Items</button>`,
        ...allCategories.map(
          (c) => `
          <button type="button" class="cb-cat-pill ${String(selectedCategoryId) === String(c.category_id) ? 'active' : ''}" data-cat="${c.category_id}">
            ${escapeHtml(c.parent_category_id ? '↳ ' : '')}${escapeHtml(c.category_name)}
          </button>`
        )
      ];
      catBar.innerHTML = pills.join('');
      catBar.querySelectorAll('.cb-cat-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedCategoryId = btn.dataset.cat;
          renderCategoryPills();
          renderItems();
        });
      });
    }

    function renderItems() {
      const query = (searchInput.value || '').trim().toLowerCase();
      const onlyAvail = availableOnlyCheck.checked;
      const allowedCats =
        selectedCategoryId === 'ALL' ? null : getCategoryDescendants(allCategories, selectedCategoryId);

      const filtered = allItems.filter((item) => {
        if (onlyAvail && item.is_available !== 'Y') return false;
        if (allowedCats && !allowedCats.has(Number(item.category_id))) return false;
        if (query) {
          const text = `${item.item_name} ${item.description || ''} ${item.category_name || ''}`.toLowerCase();
          if (!text.includes(query)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="col-12">
            <div class="cb-card p-5 text-center text-muted">
              <i class="bi bi-search display-6 d-block mb-2"></i>
              No food items match your current filter.
            </div>
          </div>`;
        return;
      }

      grid.innerHTML = filtered
        .map((item) => {
          const isAvail = item.is_available === 'Y';
          return `
          <div class="col-12 col-sm-6 col-lg-4">
            <div class="cb-card cb-card-hover cb-food-card ${isAvail ? '' : 'cb-food-unavailable'}">
              <div class="cb-food-visual">
                <img src="${escapeHtml(getFoodImageUrl(item))}" alt="${escapeHtml(item.item_name)}" class="cb-food-img" loading="lazy" />
                <div class="cb-food-overlay">
                  <span class="badge text-bg-light border shadow-sm">${escapeHtml(item.category_name)}</span>
                  <span class="badge ${isAvail ? 'text-bg-success' : 'text-bg-secondary'} shadow-sm">
                    ${isAvail ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>
              <div class="p-3 d-flex flex-column flex-grow-1">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                  <h5 class="fw-bold mb-0">${escapeHtml(item.item_name)}</h5>
                  <span class="cb-price-tag text-nowrap">${formatRs(item.price)}</span>
                </div>
                <p class="small text-muted mb-3 flex-grow-1">${escapeHtml(item.description || 'Freshly prepared canteen item.')}</p>
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none text-dark btn-view-reviews" data-item-id="${item.item_id}" data-item-name="${escapeHtml(item.item_name)}">
                    ${
                      item.avg_rating
                        ? `${renderStars(item.avg_rating)} <span class="small fw-semibold ms-1">${item.avg_rating} (${item.review_count})</span>`
                        : '<span class="small text-muted"><i class="bi bi-chat-square-text me-1"></i>View Reviews</span>'
                    }
                  </button>
                </div>
                <div class="d-flex gap-2 align-items-center">
                  <div class="input-group input-group-sm" style="width: 105px;">
                    <button class="btn btn-outline-secondary btn-qty-dec" type="button" ${isAvail ? '' : 'disabled'}>-</button>
                    <input type="number" min="1" max="20" value="1" class="form-control text-center item-qty-input" ${isAvail ? '' : 'disabled'} />
                    <button class="btn btn-outline-secondary btn-qty-inc" type="button" ${isAvail ? '' : 'disabled'}>+</button>
                  </div>
                  <button type="button" class="btn btn-cb-primary btn-sm flex-grow-1 btn-add-cart" data-item-id="${item.item_id}" ${isAvail ? '' : 'disabled'}>
                    <i class="bi bi-bag-plus me-1"></i>${isAvail ? 'Add to Cart' : 'Unavailable'}
                  </button>
                </div>
              </div>
            </div>
          </div>`;
        })
        .join('');

      grid.querySelectorAll('.btn-qty-dec').forEach((btn) => {
        btn.addEventListener('click', () => {
          const input = btn.parentElement.querySelector('.item-qty-input');
          input.value = Math.max(1, Number(input.value) - 1);
        });
      });

      grid.querySelectorAll('.btn-qty-inc').forEach((btn) => {
        btn.addEventListener('click', () => {
          const input = btn.parentElement.querySelector('.item-qty-input');
          input.value = Math.min(20, Number(input.value) + 1);
        });
      });

      grid.querySelectorAll('.btn-add-cart').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = allItems.find((i) => Number(i.item_id) === Number(btn.dataset.itemId));
          const card = btn.closest('.cb-food-card');
          const qty = Math.max(1, Number(card.querySelector('.item-qty-input').value || 1));
          if (item) addToCart(item, qty);
        });
      });

      grid.querySelectorAll('.btn-view-reviews').forEach((btn) => {
        btn.addEventListener('click', () => openItemReviewsModal(btn.dataset.itemId, btn.dataset.itemName));
      });
    }

    async function openItemReviewsModal(itemId, itemName) {
      const titleEl = document.getElementById('reviewsModalTitle');
      const bodyEl = document.getElementById('reviewsModalBody');
      titleEl.textContent = `Reviews for ${itemName}`;
      bodyEl.innerHTML = '<div class="text-center py-3 text-muted">Loading customer reviews...</div>';

      const modal = new global.bootstrap.Modal(document.getElementById('itemReviewsModal'));
      modal.show();

      try {
        const res = await global.CanteenAPI.getItemFeedback(itemId);
        const list = res.feedback || [];
        if (list.length === 0) {
          bodyEl.innerHTML = '<p class="text-muted text-center py-3 mb-0">No reviews yet for this food item.</p>';
          return;
        }
        bodyEl.innerHTML = list
          .map(
            (r) => `
          <div class="border-bottom pb-3 mb-3">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <strong>${escapeHtml(r.user_name || 'Student #' + r.user_id)}</strong>
              <span>${renderStars(r.rating)}</span>
            </div>
            <p class="mb-1 small">${escapeHtml(r.comment || '')}</p>
            <div class="d-flex justify-content-between align-items-center">
              <div class="d-flex gap-1 flex-wrap">
                ${(r.tags || []).map((t) => `<span class="badge text-bg-light border">#${escapeHtml(t)}</span>`).join('')}
              </div>
              <span class="text-muted" style="font-size: 0.72rem;">${formatDateTime(r.created_at)}</span>
            </div>
          </div>`
          )
          .join('');
      } catch (err) {
        bodyEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
      }
    }

    searchInput.addEventListener('input', renderItems);
    availableOnlyCheck.addEventListener('change', renderItems);
    await loadMenu();
  }

  // --------------------------------------------------------------------------
  // PAGE 5: Manage Food Items & Categories (manage_food.html - Admin)
  // --------------------------------------------------------------------------
  async function initManageFoodPage() {
    const session = global.CanteenAPI.getSession();
    if (!session || session.user.role !== 'ADMIN') {
      renderAccessDenied('manage-food-container', 'ADMIN');
      return;
    }

    let categories = [];
    let items = [];

    const itemsBody = document.getElementById('manage-items-tbody');
    const catsBody = document.getElementById('manage-categories-tbody');
    const searchInput = document.getElementById('manage-search');
    const itemModal = new global.bootstrap.Modal(document.getElementById('itemFormModal'));
    const catModal = new global.bootstrap.Modal(document.getElementById('categoryFormModal'));

    async function loadAll() {
      const data = await global.CanteenAPI.getMenu();
      categories = data.categories || [];
      items = data.items || [];
      populateCategoryDropdowns();
      renderItemsTable();
      renderCategoriesTable();
      populateSettingsForm(data.settings || []);
    }

    function populateCategoryDropdowns() {
      const itemCatSelect = document.getElementById('item-category-id');
      const parentCatSelect = document.getElementById('cat-parent-id');
      itemCatSelect.innerHTML = categories
        .map((c) => `<option value="${c.category_id}">${escapeHtml(buildCategoryLabel(categories, c))}</option>`)
        .join('');
      parentCatSelect.innerHTML =
        `<option value="">None (Top-level Category)</option>` +
        categories.map((c) => `<option value="${c.category_id}">${escapeHtml(buildCategoryLabel(categories, c))}</option>`).join('');
    }

    function renderItemsTable() {
      const q = (searchInput.value || '').trim().toLowerCase();
      const filtered = items.filter((i) =>
        `${i.item_name} ${i.category_name} ${i.description || ''}`.toLowerCase().includes(q)
      );

      if (filtered.length === 0) {
        itemsBody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">No food items found.</td></tr>`;
        return;
      }

      itemsBody.innerHTML = filtered
        .map(
          (i) => `
        <tr>
          <td class="fw-semibold text-muted">#${i.item_id}</td>
          <td>
            <div class="d-flex align-items-center gap-3">
              <img src="${escapeHtml(getFoodImageUrl(i))}" alt="${escapeHtml(i.item_name)}" class="cb-food-thumb" />
              <div>
                <div class="fw-bold">${escapeHtml(i.item_name)}</div>
                <div class="small text-muted">${escapeHtml(i.description || '')}</div>
              </div>
            </div>
          </td>
          <td><span class="badge text-bg-light border">${escapeHtml(i.category_name)}</span></td>
          <td class="fw-bold">${formatRs(i.price)}</td>
          <td>
            <div class="form-check form-switch">
              <input class="form-check-input toggle-avail" type="checkbox" data-id="${i.item_id}" ${
                i.is_available === 'Y' ? 'checked' : ''
              }>
              <label class="form-check-label small fw-semibold ${
                i.is_available === 'Y' ? 'text-success' : 'text-danger'
              }">${i.is_available === 'Y' ? 'Available (Y)' : 'Unavailable (N)'}</label>
            </div>
          </td>
          <td class="text-end text-nowrap">
            <button class="btn btn-sm btn-outline-primary me-1 btn-edit-item" data-id="${i.item_id}">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-sm btn-outline-danger btn-delete-item" data-id="${i.item_id}">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>`
        )
        .join('');

      itemsBody.querySelectorAll('.toggle-avail').forEach((chk) => {
        chk.addEventListener('change', async () => {
          try {
            await global.CanteenAPI.updateItem(chk.dataset.id, { is_available: chk.checked ? 'Y' : 'N' });
            showToast('Availability updated.');
            await loadAll();
          } catch (err) {
            showToast(err.message, 'danger');
            chk.checked = !chk.checked;
          }
        });
      });

      itemsBody.querySelectorAll('.btn-edit-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = items.find((x) => Number(x.item_id) === Number(btn.dataset.id));
          if (!item) return;
          document.getElementById('item-modal-title').textContent = 'Edit Food Item';
          document.getElementById('item-edit-id').value = item.item_id;
          document.getElementById('item-name').value = item.item_name;
          document.getElementById('item-category-id').value = item.category_id;
          document.getElementById('item-price').value = item.price;
          document.getElementById('item-available').value = item.is_available;
          document.getElementById('item-description').value = item.description || '';
          const photoSelect = document.getElementById('item-emoji');
          const keyVal = String(item.emoji || '').trim().toLowerCase();
          photoSelect.value = IMAGE_KEY_MAP[keyVal] ? keyVal : '';
          itemModal.show();
        });
      });

      itemsBody.querySelectorAll('.btn-delete-item').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this food item?')) return;
          try {
            await global.CanteenAPI.deleteItem(btn.dataset.id);
            showToast('Food item deleted.');
            await loadAll();
          } catch (err) {
            showToast(err.message, 'danger');
          }
        });
      });
    }

    function renderCategoriesTable() {
      const catById = Object.fromEntries(categories.map((c) => [c.category_id, c]));
      catsBody.innerHTML = categories
        .map((c) => {
          const parent = c.parent_category_id ? catById[c.parent_category_id] : null;
          const count = items.filter((i) => Number(i.category_id) === Number(c.category_id)).length;
          return `
          <tr>
            <td class="text-muted fw-semibold">#${c.category_id}</td>
            <td class="fw-bold">${escapeHtml(c.category_name)}</td>
            <td>${parent ? `<span class="badge text-bg-light border">${escapeHtml(parent.category_name)}</span>` : '<span class="text-muted small">Root</span>'}</td>
            <td>${count} items</td>
            <td class="text-end text-nowrap">
              <button class="btn btn-sm btn-outline-primary me-1 btn-edit-cat" data-id="${c.category_id}">
                <i class="bi bi-pencil"></i>
              </button>
              <button class="btn btn-sm btn-outline-danger btn-delete-cat" data-id="${c.category_id}">
                <i class="bi bi-trash"></i>
              </button>
            </td>
          </tr>`;
        })
        .join('');

      catsBody.querySelectorAll('.btn-edit-cat').forEach((btn) => {
        btn.addEventListener('click', () => {
          const c = categories.find((x) => Number(x.category_id) === Number(btn.dataset.id));
          if (!c) return;
          document.getElementById('cat-modal-title').textContent = 'Edit Category';
          document.getElementById('cat-edit-id').value = c.category_id;
          document.getElementById('cat-name').value = c.category_name;
          document.getElementById('cat-parent-id').value = c.parent_category_id || '';
          catModal.show();
        });
      });

      catsBody.querySelectorAll('.btn-delete-cat').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this unused category?')) return;
          try {
            await global.CanteenAPI.deleteCategory(btn.dataset.id);
            showToast('Category deleted.');
            await loadAll();
          } catch (err) {
            showToast(err.message, 'danger');
          }
        });
      });
    }

    function populateSettingsForm(settingsList) {
      const map = Object.fromEntries(settingsList.map((s) => [s.setting_name, s.setting_value]));
      document.getElementById('setting-canteen-name').value = map.canteen_name || '';
      document.getElementById('setting-opening-time').value = map.opening_time || '';
      document.getElementById('setting-closing-time').value = map.closing_time || '';
    }

    document.getElementById('btn-open-add-item').addEventListener('click', () => {
      document.getElementById('item-modal-title').textContent = 'Add New Food Item';
      document.getElementById('item-form').reset();
      document.getElementById('item-edit-id').value = '';
      document.getElementById('item-emoji').value = '';
      itemModal.show();
    });

    document.getElementById('btn-open-add-cat').addEventListener('click', () => {
      document.getElementById('cat-modal-title').textContent = 'Add Food Category';
      document.getElementById('cat-form').reset();
      document.getElementById('cat-edit-id').value = '';
      catModal.show();
    });

    document.getElementById('item-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('item-edit-id').value;
      const payload = {
        item_name: document.getElementById('item-name').value.trim(),
        category_id: Number(document.getElementById('item-category-id').value),
        price: Number(document.getElementById('item-price').value),
        is_available: document.getElementById('item-available').value,
        description: document.getElementById('item-description').value.trim(),
        emoji: document.getElementById('item-emoji').value.trim() || 'auto'
      };
      try {
        if (id) {
          await global.CanteenAPI.updateItem(id, payload);
          showToast('Food item updated.');
        } else {
          await global.CanteenAPI.createItem(payload);
          showToast('Food item added.');
        }
        itemModal.hide();
        await loadAll();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });

    document.getElementById('cat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('cat-edit-id').value;
      const parentVal = document.getElementById('cat-parent-id').value;
      const payload = {
        category_name: document.getElementById('cat-name').value.trim(),
        parent_category_id: parentVal ? Number(parentVal) : null
      };
      try {
        if (id) {
          await global.CanteenAPI.updateCategory(id, payload);
          showToast('Category updated.');
        } else {
          await global.CanteenAPI.createCategory(payload);
          showToast('Category created.');
        }
        catModal.hide();
        await loadAll();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });

    document.getElementById('settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await global.CanteenAPI.updateSettings({
          canteen_name: document.getElementById('setting-canteen-name').value.trim(),
          opening_time: document.getElementById('setting-opening-time').value.trim(),
          closing_time: document.getElementById('setting-closing-time').value.trim()
        });
        showToast('Canteen settings updated.');
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });

    searchInput.addEventListener('input', renderItemsTable);
    await loadAll();
  }

  // --------------------------------------------------------------------------
  // PAGE 6: Cart & Place Order (cart.html)
  // --------------------------------------------------------------------------
  async function initCartPage() {
    const session = global.CanteenAPI.getSession();
    const container = document.getElementById('cart-page-content');
    if (session && session.user && session.user.role === 'ADMIN') {
      renderAccessDenied('cart-page-content', 'STUDENT');
      return;
    }

    const itemsMount = document.getElementById('cart-items-list');
    const summaryCount = document.getElementById('cart-summary-count');
    const summaryTotal = document.getElementById('cart-summary-total');
    const requestIdEl = document.getElementById('cart-client-request-id');
    const pickupInput = document.getElementById('cart-pickup-time');
    const placeBtn = document.getElementById('btn-place-order');
    const retryTestBtn = document.getElementById('btn-test-safe-retry');
    const confirmationBox = document.getElementById('order-confirmation-box');
    const cartMainRow = document.getElementById('cart-main-row');

    // Default pickup time = +30 minutes today
    if (pickupInput && !pickupInput.value) {
      const soon = new Date(Date.now() + 30 * 60000);
      const pad = (n) => String(n).padStart(2, '0');
      pickupInput.value = `${soon.getFullYear()}-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}T${pad(
        soon.getHours()
      )}:${pad(soon.getMinutes())}`;
    }

    function renderCart() {
      const cart = getCart();
      const reqId = cart.length ? getOrCreateClientRequestId() : '—';
      if (requestIdEl) requestIdEl.textContent = reqId;

      if (cart.length === 0) {
        itemsMount.innerHTML = `
          <div class="cb-card p-5 text-center">
            <i class="bi bi-bag-x display-4 text-muted mb-3 d-block"></i>
            <h5 class="fw-bold">Your cart is empty</h5>
            <p class="text-muted mb-4">Browse the canteen menu to add burgers, fries, meals, or drinks.</p>
            <a href="menu.html" class="btn btn-cb-primary px-4">Browse Food Menu</a>
          </div>`;
        summaryCount.textContent = '0 items';
        summaryTotal.textContent = formatRs(0);
        placeBtn.disabled = true;
        if (retryTestBtn) retryTestBtn.disabled = true;
        return;
      }

      placeBtn.disabled = false;
      if (retryTestBtn) retryTestBtn.disabled = false;

      const totalQty = cart.reduce((s, i) => s + Number(i.quantity), 0);
      const totalAmt = cart.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
      summaryCount.textContent = `${totalQty} item${totalQty > 1 ? 's' : ''}`;
      summaryTotal.textContent = formatRs(totalAmt);

      itemsMount.innerHTML = cart
        .map(
          (item, idx) => `
          <div class="cb-card p-3 mb-3">
            <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
              <div class="d-flex align-items-center gap-3">
                <img src="${escapeHtml(getFoodImageUrl(item))}" alt="${escapeHtml(item.item_name)}" class="cb-food-thumb" />
                <div>
                  <h6 class="fw-bold mb-0">${escapeHtml(item.item_name)}</h6>
                  <div class="small text-muted">${escapeHtml(item.category_name || '')} &bull; Unit Price: ${formatRs(
            item.price
          )}</div>
                </div>
              </div>
              <div class="d-flex align-items-center justify-content-between justify-content-sm-end gap-3">
                <div class="input-group input-group-sm" style="width: 110px;">
                  <button class="btn btn-outline-secondary btn-cart-dec" data-idx="${idx}" type="button">-</button>
                  <input type="text" class="form-control text-center fw-bold" value="${item.quantity}" readonly />
                  <button class="btn btn-outline-secondary btn-cart-inc" data-idx="${idx}" type="button">+</button>
                </div>
                <div class="fw-bold text-end" style="min-width: 85px;">
                  ${formatRs(item.price * item.quantity)}
                </div>
                <button class="btn btn-sm btn-outline-danger btn-cart-remove" data-idx="${idx}" title="Remove item">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </div>`
        )
        .join('');

      itemsMount.querySelectorAll('.btn-cart-dec').forEach((b) => {
        b.addEventListener('click', () => {
          const c = getCart();
          const i = Number(b.dataset.idx);
          if (c[i].quantity > 1) {
            c[i].quantity -= 1;
          } else {
            c.splice(i, 1);
          }
          saveCart(c, true);
          renderCart();
        });
      });

      itemsMount.querySelectorAll('.btn-cart-inc').forEach((b) => {
        b.addEventListener('click', () => {
          const c = getCart();
          c[Number(b.dataset.idx)].quantity += 1;
          saveCart(c, true);
          renderCart();
        });
      });

      itemsMount.querySelectorAll('.btn-cart-remove').forEach((b) => {
        b.addEventListener('click', () => {
          const c = getCart();
          c.splice(Number(b.dataset.idx), 1);
          saveCart(c, true);
          renderCart();
        });
      });
    }

    async function submitOrder(isSimulatedRetry = false) {
      const currentSession = global.CanteenAPI.getSession();
      if (!currentSession || !currentSession.user) {
        showToast('Please log in as a Student to place an order.', 'warning');
        setTimeout(() => (window.location.href = 'login.html'), 600);
        return;
      }

      const cart = getCart();
      if (!cart.length) return;

      const client_request_id = getOrCreateClientRequestId();
      const pickup_time = pickupInput.value ? new Date(pickupInput.value).toISOString() : null;
      const items = cart.map((c) => ({ item_id: c.item_id, quantity: c.quantity }));
      const request_hash = await global.CanteenAPI.computeOrderRequestHash(items, pickup_time);

      try {
        placeBtn.disabled = true;
        const res = await global.CanteenAPI.placeOrder({
          client_request_id,
          request_hash,
          pickup_time,
          items
        });

        if (isSimulatedRetry) {
          // Send exact same payload a second time to verify idempotent retry protection
          const retryRes = await global.CanteenAPI.placeOrder({
            client_request_id,
            request_hash,
            pickup_time,
            items
          });
          showToast(
            retryRes.duplicate_retry
              ? `Safe Retry Verified: Returned existing Order #${retryRes.order.order_id} without duplicating!`
              : 'Retry completed.',
            'info'
          );
        } else {
          showToast(`Order #${res.order.order_id} placed successfully!`);
        }

        // Clear cart and active request ID after successful confirmation
        saveCart([], false);
        clearClientRequestId();

        cartMainRow.classList.add('d-none');
        confirmationBox.classList.remove('d-none');
        confirmationBox.innerHTML = `
          <div class="cb-card p-5 text-center">
            <div class="display-4 text-success mb-3"><i class="bi bi-check-circle-fill"></i></div>
            <h3 class="fw-bold mb-2">Pre-Order Confirmed!</h3>
            <p class="text-muted mb-4">
              Your order <strong>#${res.order.order_id}</strong> has been recorded with status
              <span class="status-badge status-${res.order.order_status}">${res.order.order_status}</span>.
              Please collect it at the canteen counter at your pickup time.
            </p>
            <div class="bg-light border rounded-3 p-3 text-start mx-auto mb-4" style="max-width: 460px;">
              <div class="d-flex justify-content-between small mb-1">
                <span class="text-muted">Order ID:</span>
                <strong>#${res.order.order_id}</strong>
              </div>
              <div class="d-flex justify-content-between small mb-1">
                <span class="text-muted">Total Amount:</span>
                <strong>${formatRs(res.order.total_amount)}</strong>
              </div>
              <div class="d-flex justify-content-between small mb-1">
                <span class="text-muted">Pickup Time:</span>
                <span>${formatDateTime(res.order.pickup_time)}</span>
              </div>
              <div class="d-flex justify-content-between small">
                <span class="text-muted">Client Request ID:</span>
                <code class="text-truncate" style="max-width: 220px;">${escapeHtml(res.order.client_request_id)}</code>
              </div>
            </div>
            <div class="d-flex justify-content-center gap-2 flex-wrap">
              <a href="orders.html" class="btn btn-cb-primary px-4">Track Order Status</a>
              <a href="menu.html" class="btn btn-cb-outline px-4">Order More Food</a>
            </div>
          </div>
        `;
      } catch (err) {
        placeBtn.disabled = false;
        showToast(err.message, 'danger');
      }
    }

    placeBtn.addEventListener('click', () => submitOrder(false));
    if (retryTestBtn) {
      retryTestBtn.addEventListener('click', () => submitOrder(true));
    }

    renderCart();
  }

  // --------------------------------------------------------------------------
  // PAGE 7: Order Management, History & MongoDB Feedback (orders.html)
  // --------------------------------------------------------------------------
  async function initOrdersPage() {
    const session = global.CanteenAPI.getSession();
    if (!session || !session.user) {
      renderAccessDenied('orders-page-container', 'STUDENT or ADMIN');
      return;
    }

    const isAdmin = session.user.role === 'ADMIN';
    const ordersListEl = document.getElementById('orders-list-container');
    const statusFilterEl = document.getElementById('orders-status-filter');
    const searchOrderEl = document.getElementById('orders-search-input');
    const feedbackListEl = document.getElementById('feedback-list-container');
    const feedbackFormCard = document.getElementById('feedback-form-card');
    const pageTitleEl = document.getElementById('orders-page-title');

    if (pageTitleEl) {
      pageTitleEl.textContent = isAdmin
        ? 'Incoming Orders & Customer Feedback'
        : 'My Order History & Food Reviews';
    }
    if (feedbackFormCard && isAdmin) {
      feedbackFormCard.classList.add('d-none');
    }

    let orders = [];
    let menuItems = [];
    let selectedRating = 5;

    async function loadOrdersAndFeedback() {
      try {
        const [ordersRes, feedbackRes, menuRes] = await Promise.all([
          global.CanteenAPI.getOrders(),
          global.CanteenAPI.getFeedback(),
          global.CanteenAPI.getMenu()
        ]);
        orders = ordersRes.orders || [];
        menuItems = menuRes.items || [];
        renderOrders();
        renderFeedbackList(feedbackRes.feedback || []);
        populateFeedbackSelectors();
      } catch (err) {
        ordersListEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
      }
    }

    function renderProgressBar(status) {
      if (status === 'CANCELLED') {
        return `<div class="alert alert-danger py-2 px-3 small mb-2"><i class="bi bi-x-circle me-1"></i>This order was cancelled.</div>`;
      }
      const currentIdx = STATUS_FLOW.indexOf(status);
      return `
        <ul class="cb-progress-steps">
          ${STATUS_FLOW.map((step, i) => {
            const cls = i < currentIdx ? 'done' : i === currentIdx ? 'current' : '';
            return `
              <li class="cb-progress-step ${cls}">
                <div class="cb-progress-dot">
                  ${i < currentIdx ? '<i class="bi bi-check-lg"></i>' : i + 1}
                </div>
                <span>${step}</span>
              </li>`;
          }).join('')}
        </ul>
      `;
    }

    function renderOrders() {
      const statusFilter = statusFilterEl.value;
      const query = (searchOrderEl.value || '').trim().toLowerCase();

      const filtered = orders.filter((o) => {
        if (statusFilter !== 'ALL' && o.order_status !== statusFilter) return false;
        if (query) {
          const text = `${o.order_id} ${o.full_name || ''} ${o.order_status}`.toLowerCase();
          if (!text.includes(query)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        ordersListEl.innerHTML = `
          <div class="cb-card p-5 text-center text-muted">
            <i class="bi bi-receipt display-5 d-block mb-2"></i>
            No orders found for this filter.
          </div>`;
        return;
      }

      const allStatuses = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'];

      ordersListEl.innerHTML = filtered
        .map(
          (o) => `
        <div class="cb-card p-3 p-md-4 mb-3">
          <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-2">
            <div>
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <h5 class="fw-bold mb-0">Order #${o.order_id}</h5>
                <span class="status-badge status-${o.order_status}">${o.order_status}</span>
                ${isAdmin ? `<span class="badge text-bg-light border"><i class="bi bi-person me-1"></i>${escapeHtml(o.full_name || 'User #' + o.user_id)}</span>` : ''}
              </div>
              <div class="small text-muted mt-1">
                Placed: ${formatDateTime(o.created_at)} &bull; Pickup: ${formatDateTime(o.pickup_time)}
              </div>
            </div>
            <div class="text-md-end">
              <div class="fs-5 fw-bold">${formatRs(o.total_amount)}</div>
              <div class="small text-muted">${(o.items || []).length} line items</div>
            </div>
          </div>

          ${renderProgressBar(o.order_status)}

          <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 pt-2 border-top">
            <button class="btn btn-sm btn-cb-outline btn-view-order-details" data-id="${o.order_id}">
              <i class="bi bi-list-ul me-1"></i>View Order Details & History
            </button>
            ${
              isAdmin
                ? `
              <div class="d-flex align-items-center gap-2">
                <label class="small fw-semibold text-muted text-nowrap">Update Status:</label>
                <select class="form-select form-select-sm admin-status-select" data-id="${o.order_id}" style="width: 155px;">
                  ${allStatuses
                    .map((s) => `<option value="${s}" ${o.order_status === s ? 'selected' : ''}>${s}</option>`)
                    .join('')}
                </select>
              </div>`
                : ''
            }
          </div>
        </div>`
        )
        .join('');

      ordersListEl.querySelectorAll('.btn-view-order-details').forEach((btn) => {
        btn.addEventListener('click', () => openOrderDetailsModal(btn.dataset.id));
      });

      ordersListEl.querySelectorAll('.admin-status-select').forEach((sel) => {
        sel.addEventListener('change', async () => {
          try {
            const res = await global.CanteenAPI.updateOrderStatus(sel.dataset.id, { order_status: sel.value });
            showToast(res.message || 'Status updated.');
            await loadOrdersAndFeedback();
          } catch (err) {
            showToast(err.message, 'danger');
            await loadOrdersAndFeedback();
          }
        });
      });
    }

    async function openOrderDetailsModal(orderId) {
      const titleEl = document.getElementById('orderDetailsModalTitle');
      const bodyEl = document.getElementById('orderDetailsModalBody');
      titleEl.textContent = `Order #${orderId} Details`;
      bodyEl.innerHTML = '<div class="text-center py-4 text-muted">Loading order details...</div>';

      const modal = new global.bootstrap.Modal(document.getElementById('orderDetailsModal'));
      modal.show();

      try {
        const res = await global.CanteenAPI.getOrderDetails(orderId);
        const { order, order_details, status_history } = res;

        bodyEl.innerHTML = `
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div>
              <div class="small text-muted">Customer: <strong>${escapeHtml(order.full_name || 'User #' + order.user_id)}</strong></div>
              <div class="small text-muted">Request ID: <code>${escapeHtml(order.client_request_id)}</code></div>
            </div>
            <span class="status-badge status-${order.order_status}">${order.order_status}</span>
          </div>

          <h6 class="fw-bold mb-2">Ordered Food Items</h6>
          <div class="table-responsive mb-4">
            <table class="table table-sm table-cb">
              <thead>
                <tr>
                  <th>Food Item</th>
                  <th class="text-center">Qty</th>
                  <th class="text-end">Unit Price</th>
                  <th class="text-end">Line Total</th>
                </tr>
              </thead>
              <tbody>
                ${order_details
                  .map(
                    (d) => `
                  <tr>
                    <td class="fw-semibold">${escapeHtml(d.item_name)}</td>
                    <td class="text-center">${d.quantity}</td>
                    <td class="text-end">${formatRs(d.unit_price)}</td>
                    <td class="text-end fw-bold">${formatRs(d.line_total)}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" class="text-end fw-bold">Total Amount:</td>
                  <td class="text-end fw-bold text-primary fs-6">${formatRs(order.total_amount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <h6 class="fw-bold mb-2">Status Timeline</h6>
          <div class="list-group list-group-flush border rounded-3">
            ${(status_history || [])
              .map(
                (h) => `
              <div class="list-group-item d-flex justify-content-between align-items-center small">
                <div>
                  <strong>${h.old_status ? `${h.old_status} → ` : ''}${h.new_status}</strong>
                  <span class="text-muted ms-2">by ${escapeHtml(h.changed_by_name || 'User #' + h.changed_by)}</span>
                </div>
                <span class="text-muted">${formatDateTime(h.changed_at)}</span>
              </div>`
              )
              .join('')}
          </div>
        `;
      } catch (err) {
        bodyEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
      }
    }

    function populateFeedbackSelectors() {
      const orderSelect = document.getElementById('fb-order-id');
      const foodSelect = document.getElementById('fb-food-item');
      if (!orderSelect || !foodSelect) return;

      orderSelect.innerHTML =
        `<option value="">General / No specific order</option>` +
        orders
          .map((o) => `<option value="${o.order_id}">Order #${o.order_id} (${formatRs(o.total_amount)})</option>`)
          .join('');

      foodSelect.innerHTML = menuItems
        .map((m) => `<option value="${escapeHtml(m.item_name)}">${escapeHtml(m.item_name)}</option>`)
        .join('');
    }

    function renderFeedbackList(list) {
      if (!list.length) {
        feedbackListEl.innerHTML = `<div class="cb-card p-4 text-center text-muted">No customer feedback submitted yet.</div>`;
        return;
      }
      feedbackListEl.innerHTML = list
        .map(
          (f) => `
        <div class="cb-card p-3 mb-3">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
            <div>
              <span class="fw-bold">${escapeHtml(f.food_item)}</span>
              ${f.order_id ? `<span class="badge text-bg-light border ms-1">Order #${f.order_id}</span>` : ''}
            </div>
            <div>${renderStars(f.rating)}</div>
          </div>
          <p class="small mb-2">${escapeHtml(f.comment || '')}</p>
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div class="d-flex gap-1 flex-wrap">
              ${(f.tags || []).map((t) => `<span class="badge text-bg-light border">#${escapeHtml(t)}</span>`).join('')}
            </div>
            <span class="small text-muted">
              ${escapeHtml(f.user_name || 'User #' + f.user_id)} &bull; ${formatDateTime(f.created_at)}
            </span>
          </div>
        </div>`
        )
        .join('');
    }

    // Star picker wiring
    const starButtons = document.querySelectorAll('#fb-star-picker .btn-star');
    function updateStarPicker(val) {
      selectedRating = val;
      starButtons.forEach((b) => {
        const active = Number(b.dataset.value) <= val;
        b.classList.toggle('active', active);
      });
    }
    starButtons.forEach((btn) => {
      btn.addEventListener('click', () => updateStarPicker(Number(btn.dataset.value)));
    });
    updateStarPicker(5);

    const fbForm = document.getElementById('feedback-form');
    if (fbForm) {
      fbForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const tagsRaw = document.getElementById('fb-tags').value.trim();
        const tags = tagsRaw
          ? tagsRaw
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [];
        try {
          await global.CanteenAPI.submitFeedback({
            order_id: document.getElementById('fb-order-id').value || null,
            food_item: document.getElementById('fb-food-item').value,
            rating: selectedRating,
            comment: document.getElementById('fb-comment').value.trim(),
            tags
          });
          showToast('Thank you! Your feedback has been submitted.');
          fbForm.reset();
          updateStarPicker(5);
          await loadOrdersAndFeedback();
        } catch (err) {
          showToast(err.message, 'danger');
        }
      });
    }

    statusFilterEl.addEventListener('change', renderOrders);
    searchOrderEl.addEventListener('input', renderOrders);
    await loadOrdersAndFeedback();
  }

  // --------------------------------------------------------------------------
  // PAGE 8: Dashboard & Analytical Reports (dashboard.html - Admin)
  // --------------------------------------------------------------------------
  async function initDashboardPage() {
    const session = global.CanteenAPI.getSession();
    if (!session || session.user.role !== 'ADMIN') {
      renderAccessDenied('dashboard-container', 'ADMIN');
      return;
    }

    try {
      const [reportRes, feedbackRes] = await Promise.all([
        global.CanteenAPI.getSalesReports(),
        global.CanteenAPI.getFeedback()
      ]);

      const { summary, daily_running_sales, item_ranking, popular_items } = reportRes;

      document.getElementById('kpi-total-orders').textContent = summary.total_orders;
      document.getElementById('kpi-pending-orders').textContent = summary.pending_orders;
      document.getElementById('kpi-completed-orders').textContent = summary.completed_orders;
      document.getElementById('kpi-total-sales').textContent = formatRs(summary.total_sales);

      // Popular items list
      const popMount = document.getElementById('dashboard-popular-items');
      popMount.innerHTML = popular_items
        .slice(0, 5)
        .map(
          (item, idx) => `
        <div class="d-flex justify-content-between align-items-center py-2 ${idx < 4 ? 'border-bottom' : ''}">
          <div>
            <span class="badge text-bg-dark me-2">#${idx + 1}</span>
            <span class="fw-semibold">${escapeHtml(item.item_name)}</span>
            <div class="small text-muted ms-4 ps-1">${escapeHtml(item.category_name)}</div>
          </div>
          <div class="text-end">
            <div class="fw-bold">${item.total_sold} sold</div>
            <div class="small text-muted">${formatRs(item.total_revenue)}</div>
          </div>
        </div>`
        )
        .join('');

      // SVG Daily Sales Chart (zero external chart dependency, works offline/online)
      renderSalesSvgChart(daily_running_sales);

      // Analytical Reports Tables (Part 10)
      document.getElementById('report-daily-tbody').innerHTML = daily_running_sales
        .map(
          (d) => `
        <tr>
          <td class="fw-semibold">${escapeHtml(d.order_date)}</td>
          <td>${d.order_count}</td>
          <td class="fw-bold">${formatRs(d.daily_sales)}</td>
          <td class="text-primary fw-bold">${formatRs(d.running_total)}</td>
          <td>${formatRs(d.moving_avg_3d)}</td>
          <td>
            ${
              d.sales_diff === null
                ? '<span class="text-muted">—</span>'
                : `<span class="badge ${d.sales_diff >= 0 ? 'text-bg-success' : 'text-bg-danger'}">${
                    d.sales_diff >= 0 ? '+' : ''
                  }${formatRs(d.sales_diff)}</span>`
            }
          </td>
        </tr>`
        )
        .join('');

      document.getElementById('report-ranking-tbody').innerHTML = item_ranking
        .map(
          (r) => `
        <tr>
          <td><span class="badge text-bg-light border">${escapeHtml(r.category_name)}</span></td>
          <td class="fw-semibold">${escapeHtml(r.item_name)}</td>
          <td>${r.total_sold}</td>
          <td>${formatRs(r.total_revenue)}</td>
          <td><span class="badge text-bg-warning">Rank #${r.item_rank}</span></td>
        </tr>`
        )
        .join('');

      // Recent MongoDB Feedback preview
      const fbMount = document.getElementById('dashboard-recent-feedback');
      const reviews = (feedbackRes.feedback || []).slice(0, 4);
      fbMount.innerHTML = reviews.length
        ? reviews
            .map(
              (f) => `
          <div class="border-bottom pb-2 mb-2">
            <div class="d-flex justify-content-between align-items-center">
              <strong class="small">${escapeHtml(f.food_item)}</strong>
              <span class="small">${renderStars(f.rating)}</span>
            </div>
            <div class="small text-muted">${escapeHtml(f.comment || '')}</div>
          </div>`
            )
            .join('')
        : '<div class="text-muted small">No feedback recorded yet.</div>';
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }

  function renderSalesSvgChart(days) {
    const mount = document.getElementById('sales-chart-container');
    if (!mount) return;
    if (!days || !days.length) {
      mount.innerHTML = '<div class="text-muted text-center py-4">No sales data available yet.</div>';
      return;
    }

    const maxSale = Math.max(...days.map((d) => d.daily_sales), 100);
    const width = Math.max(460, days.length * 110);
    const height = 210;
    const barW = 46;
    const padX = 45;
    const baseY = 168;
    const maxBarH = 125;

    const bars = days
      .map((d, i) => {
        const x = padX + i * 100;
        const barH = Math.max(8, Math.round((d.daily_sales / maxSale) * maxBarH));
        const y = baseY - barH;
        return `
          <g>
            <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="8" fill="#ea580c" opacity="0.9"></rect>
            <text x="${x + barW / 2}" y="${y - 8}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">
              ${Math.round(d.daily_sales)}
            </text>
            <text x="${x + barW / 2}" y="${baseY + 18}" text-anchor="middle" font-size="11" fill="#64748b">
              ${d.order_date.slice(5)}
            </text>
          </g>`;
      })
      .join('');

    mount.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="w-100" style="min-width: 360px; max-height: 230px;">
        <line x1="20" y1="${baseY}" x2="${width - 20}" y2="${baseY}" stroke="#e2e8f0" stroke-width="2" />
        ${bars}
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // Bootstrap Page Dispatcher
  // --------------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page || 'home';
    renderNavbar(page);
    renderFooter();

    const routes = {
      home: initHomePage,
      login: initLoginPage,
      register: initRegisterPage,
      menu: initMenuPage,
      manage_food: initManageFoodPage,
      cart: initCartPage,
      orders: initOrdersPage,
      dashboard: initDashboardPage
    };

    if (routes[page]) {
      routes[page]();
    }
  });

  global.CanteenUI = {
    showToast,
    formatRs,
    formatDateTime
  };
})(window);

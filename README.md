# University Canteen Pre-Order Management System

**Course:** DB Administration and Management Lab (IT433)  
**Stack:** HTML, CSS, JavaScript, Bootstrap 5 | Python Flask | Oracle Database | MongoDB

---

## Project Folder Architecture

```text
Canteen_PreOrder/
├── frontend/
│   ├── index.html          # Home & featured menu
│   ├── login.html          # Screen 1: Student & Admin login
│   ├── register.html       # Screen 1: Student registration
│   ├── dashboard.html      # Screen 2: Admin dashboard & 4 analytical reports
│   ├── menu.html           # Screen 3: Food menu, search & category hierarchy
│   ├── manage_food.html    # Screen 4: Admin food, category & settings management
│   ├── cart.html           # Screen 5: Cart & duplicate-safe order placement
│   ├── orders.html         # Screen 6: Order tracking, history & MongoDB feedback
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── mock_data.js    # Local preview seed data (Oracle/MongoDB field names)
│       ├── api.js          # Unified API client (Demo Mode <-> Flask Live Mode)
│       └── app.js          # Screen controllers & UI state
├── backend/
│   └── routes/             # Flask API route blueprints (to be added by backend member)
├── database/               # Oracle SQL & PL/SQL scripts
├── mongodb/                # MongoDB seed JSON & CRUD scripts
├── apex/
│   └── apex_evidence/      # Oracle APEX Food Items Report evidence
├── documentation/
│   └── screenshots/        # Proposal, ERD, test report & screenshots
└── .env.example
```

---

## Previewing the Frontend (Before Backend is Connected)

You can open `frontend/index.html` directly or serve `frontend/` via a lightweight local static server:

```bash
cd frontend
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser (laptop or mobile).

- By default, the UI runs in **API: Demo Mode** using `frontend/js/mock_data.js` and `localStorage`.
- Demo credentials on `login.html`:
  - **Student:** `ayesha@student.edu` / `student123`
  - **Admin:** `admin@university.edu` / `admin123`

---

## Connecting the Flask Backend

When the Flask backend is ready in `backend/`:
1. Click the **API: Demo Mode** button in the top navbar to switch to **API: Flask Live** (or set `DEFAULT_MODE: 'live'` in `frontend/js/api.js`).
2. Configure `API_CONFIG.BASE_URL` in `frontend/js/api.js` (default `http://127.0.0.1:5000`, or `''` if Flask serves `frontend/` directly).
3. Ensure Flask implements the exact endpoints from Part 12:
   - `POST /api/register` (`full_name`, `email`, `password`)
   - `POST /api/login` (`email`, `password`) -> `{ token, user: { user_id, full_name, email, role } }`
   - `GET /api/menu` -> `{ categories, items, settings }`
   - `POST /api/items`, `PUT /api/items/<id>`, `DELETE /api/items/<id>`
   - `POST /api/categories`, `PUT /api/categories/<id>`, `DELETE /api/categories/<id>`
   - `POST /api/orders` (`client_request_id`, `request_hash`, `pickup_time`, `items: [{ item_id, quantity }]`) -> `{ order }`
   - `GET /api/orders` -> `{ orders }`
   - `GET /api/orders/<id>` -> `{ order, order_details, status_history }`
   - `PUT /api/orders/<id>/status` (`order_status`)
   - `POST /api/feedback`, `GET /api/feedback`, `GET /api/feedback/item/<id>`
   - `GET /api/reports/sales` -> `{ summary, daily_running_sales, item_ranking, popular_items }`
   - `GET /api/settings`, `PUT /api/settings`

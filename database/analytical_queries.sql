-- ============================================================================
-- ANALYTICAL SQL REPORTS (PART 10)
-- University Canteen Pre-Order Management System
-- 1. Daily Running Sales        : SUM() OVER (ORDER BY ...)
-- 2. Moving Average Sales       : AVG() OVER (ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)
-- 3. Food Item Ranking          : RANK() OVER (PARTITION BY category_id ORDER BY total_sold DESC)
-- 4. Daily Sales Comparison     : LAG() OVER (ORDER BY ...)
-- ============================================================================

-- REPORT 1: Daily Running Sales (Cumulative Total)
SELECT
    TRUNC(created_at) AS order_date,
    COUNT(*) AS total_orders,
    SUM(total_amount) AS daily_sales,
    SUM(SUM(total_amount)) OVER (
        ORDER BY TRUNC(created_at)
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total
FROM ORDERS
WHERE order_status <> 'CANCELLED'
GROUP BY TRUNC(created_at)
ORDER BY order_date;


-- REPORT 2: Moving Average Sales (3-Day Window Frame)
SELECT
    TRUNC(created_at) AS order_date,
    SUM(total_amount) AS daily_sales,
    ROUND(
        AVG(SUM(total_amount)) OVER (
            ORDER BY TRUNC(created_at)
            ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
        ),
        2
    ) AS moving_avg_3_days
FROM ORDERS
WHERE order_status <> 'CANCELLED'
GROUP BY TRUNC(created_at)
ORDER BY order_date;


-- REPORT 3: Food Item Ranking by Category
SELECT
    category_id,
    category_name,
    item_id,
    item_name,
    total_sold,
    total_revenue,
    RANK() OVER (
        PARTITION BY category_id
        ORDER BY total_sold DESC, total_revenue DESC
    ) AS item_rank
FROM (
    SELECT
        f.category_id,
        c.category_name,
        f.item_id,
        f.item_name,
        NVL(SUM(CASE WHEN o.order_status <> 'CANCELLED' THEN d.quantity ELSE 0 END), 0) AS total_sold,
        NVL(SUM(CASE WHEN o.order_status <> 'CANCELLED' THEN d.line_total ELSE 0 END), 0) AS total_revenue
    FROM FOOD_ITEMS f
    JOIN FOOD_CATEGORIES c
        ON f.category_id = c.category_id
    LEFT JOIN ORDER_DETAILS d
        ON f.item_id = d.item_id
    LEFT JOIN ORDERS o
        ON d.order_id = o.order_id
    GROUP BY
        f.category_id,
        c.category_name,
        f.item_id,
        f.item_name
)
ORDER BY category_id, item_rank, item_id;


-- REPORT 4: Sales Comparison with Previous Day (LAG)
SELECT
    order_date,
    daily_sales,
    LAG(daily_sales) OVER (ORDER BY order_date) AS prev_day_sales,
    daily_sales - LAG(daily_sales) OVER (ORDER BY order_date) AS sales_change
FROM (
    SELECT
        TRUNC(created_at) AS order_date,
        SUM(total_amount) AS daily_sales
    FROM ORDERS
    WHERE order_status <> 'CANCELLED'
    GROUP BY TRUNC(created_at)
)
ORDER BY order_date;

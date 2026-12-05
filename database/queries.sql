--Query 1 — Display the complete food menu

SELECT
    f.item_id,
    f.item_name,
    c.category_name,
    f.description,
    f.price,
    f.is_available
FROM FOOD_ITEMS f
JOIN FOOD_CATEGORIES c
    ON f.category_id = c.category_id
ORDER BY c.category_name, f.item_name;


--Query 2 — Display order details with student information

SELECT
    o.order_id,
    u.full_name AS student_name,
    f.item_name,
    od.quantity,
    od.unit_price,
    od.line_total,
    o.order_status,
    o.created_at
FROM ORDERS o
JOIN APP_USERS u
    ON o.user_id = u.user_id
JOIN ORDER_DETAILS od
    ON o.order_id = od.order_id
JOIN FOOD_ITEMS f
    ON od.item_id = f.item_id
ORDER BY o.order_id;


--Query 3 — Calculate total spending by each student

SELECT
    u.user_id,
    u.full_name,
    COUNT(o.order_id) AS total_orders,
    NVL(SUM(
        CASE
            WHEN o.order_status <> 'CANCELLED'
            THEN o.total_amount
            ELSE 0
        END
    ), 0) AS total_spending
FROM APP_USERS u
LEFT JOIN ORDERS o
    ON u.user_id = o.user_id
WHERE u.role = 'STUDENT'
GROUP BY u.user_id, u.full_name
ORDER BY total_spending DESC;


--Query 4 — Find popular food items
SELECT
    f.item_id,
    f.item_name,
    SUM(od.quantity) AS total_quantity_sold,
    SUM(od.line_total) AS total_revenue
FROM FOOD_ITEMS f
JOIN ORDER_DETAILS od
    ON f.item_id = od.item_id
JOIN ORDERS o
    ON od.order_id = o.order_id
WHERE o.order_status <> 'CANCELLED'
GROUP BY f.item_id, f.item_name
HAVING SUM(od.quantity) >= 1
ORDER BY total_quantity_sold DESC;

--Query 5 — Find students whose spending is above average

SELECT
    u.user_id,
    u.full_name,
    SUM(o.total_amount) AS total_spending
FROM APP_USERS u
JOIN ORDERS o
    ON u.user_id = o.user_id
WHERE u.role = 'STUDENT'
AND o.order_status <> 'CANCELLED'
GROUP BY u.user_id, u.full_name
HAVING SUM(o.total_amount) >
(
    SELECT AVG(student_total)
    FROM (
        SELECT
            SUM(o2.total_amount) AS student_total
        FROM ORDERS o2
        JOIN APP_USERS u2
            ON o2.user_id = u2.user_id
        WHERE u2.role = 'STUDENT'
        AND o2.order_status <> 'CANCELLED'
        GROUP BY u2.user_id
    )
);


--Query 6 — Find food items that have never been ordered

SELECT
    f.item_id,
    f.item_name,
    f.price
FROM FOOD_ITEMS f
WHERE NOT EXISTS
(
    SELECT 1
    FROM ORDER_DETAILS od
    WHERE od.item_id = f.item_id
);


--Query 7 — Display food category hierarchy

SELECT
    LEVEL AS category_level,
    LPAD(' ', 3 * (LEVEL - 1)) || category_name
        AS category_hierarchy
FROM FOOD_CATEGORIES
START WITH parent_category_id IS NULL
CONNECT BY PRIOR category_id = parent_category_id
ORDER SIBLINGS BY category_name;


--Query 8 — Count orders by status
SELECT
    order_status,
    COUNT(*) AS total_orders
FROM ORDERS
GROUP BY order_status
ORDER BY total_orders DESC;
--View 1: Complete Food Menu

CREATE OR REPLACE VIEW VW_MENU_CATALOG AS
SELECT
    f.item_id,
    f.item_name,
    f.description,
    f.category_id,
    c.category_name,
    c.parent_category_id,
    p.category_name AS parent_category_name,
    f.price,
    f.is_available,
    f.emoji,
    f.created_at
FROM FOOD_ITEMS f
JOIN FOOD_CATEGORIES c
    ON f.category_id = c.category_id
LEFT JOIN FOOD_CATEGORIES p
    ON c.parent_category_id = p.category_id;
    

--test
SELECT *
FROM VW_MENU_CATALOG
ORDER BY category_id, item_id;


--View 2: Order Summary

CREATE OR REPLACE VIEW VW_ORDER_SUMMARY AS
SELECT
    o.order_id,
    o.client_request_id,
    u.user_id,
    u.full_name AS student_name,
    u.email,
    o.total_amount,
    o.order_status,
    o.pickup_time,
    o.created_at,
    COUNT(d.order_detail_id) AS total_order_lines,
    NVL(SUM(d.quantity), 0) AS total_items
FROM ORDERS o
JOIN APP_USERS u
    ON o.user_id = u.user_id
LEFT JOIN ORDER_DETAILS d
    ON o.order_id = d.order_id
GROUP BY
    o.order_id,
    o.client_request_id,
    u.user_id,
    u.full_name,
    u.email,
    o.total_amount,
    o.order_status,
    o.pickup_time,
    o.created_at;
    
    
--test

SELECT *
FROM VW_ORDER_SUMMARY
ORDER BY order_id;


--View 3: Order Status History Report
CREATE OR REPLACE VIEW VW_ORDER_STATUS_REPORT AS
SELECT
    h.history_id,
    h.order_id,
    student.full_name AS student_name,
    changer.full_name AS changed_by_name,
    h.old_status,
    h.new_status,
    h.changed_at
FROM ORDER_STATUS_HISTORY h
JOIN ORDERS o
    ON h.order_id = o.order_id
JOIN APP_USERS student
    ON o.user_id = student.user_id
JOIN APP_USERS changer
    ON h.changed_by = changer.user_id;
    

--test
SELECT *
FROM VW_ORDER_STATUS_REPORT
ORDER BY order_id, changed_at;
    
--Verify all three views
SELECT
    VIEW_NAME
FROM USER_VIEWS
WHERE VIEW_NAME IN (
    'VW_MENU_CATALOG',
    'VW_ORDER_SUMMARY',
    'VW_ORDER_STATUS_REPORT'
)
ORDER BY VIEW_NAME;
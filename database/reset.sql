
-- PART A: RESET EXISTING SAMPLE DATA


DELETE FROM ORDER_DETAILS;
DELETE FROM ORDER_STATUS_HISTORY;
DELETE FROM AUDIT_LOG;
DELETE FROM ORDERS;

DELETE FROM FOOD_ITEMS;

-- Remove self-referencing category relationships first.
UPDATE FOOD_CATEGORIES
SET parent_category_id = NULL;

DELETE FROM FOOD_CATEGORIES;

DELETE FROM APP_SETTINGS;
DELETE FROM APP_USERS;

COMMIT;



-- PART B: ADD EMOJI COLUMN IF MISSING


DECLARE
    v_count NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO v_count
    FROM USER_TAB_COLUMNS
    WHERE TABLE_NAME = 'FOOD_ITEMS'
      AND COLUMN_NAME = 'EMOJI';

    IF v_count = 0 THEN
        EXECUTE IMMEDIATE
            'ALTER TABLE FOOD_ITEMS ADD (EMOJI VARCHAR2(20 CHAR))';
    END IF;
END;
/


-- PART C: UPDATE ORDER STATUS CONSTRAINT


DECLARE
BEGIN
    FOR r IN (
        SELECT DISTINCT c.constraint_name
        FROM user_constraints c
        JOIN user_cons_columns cc
          ON c.constraint_name = cc.constraint_name
         AND c.table_name = cc.table_name
        WHERE c.table_name = 'ORDERS'
          AND c.constraint_type = 'C'
          AND cc.column_name = 'ORDER_STATUS'
    )
    LOOP
        EXECUTE IMMEDIATE
            'ALTER TABLE ORDERS DROP CONSTRAINT "' ||
            r.constraint_name || '"';
    END LOOP;
END;
/

ALTER TABLE ORDERS
ADD CONSTRAINT CK_ORDERS_STATUS
CHECK (
    ORDER_STATUS IN (
        'PENDING',
        'ACCEPTED',
        'PREPARING',
        'READY',
        'COMPLETED',
        'CANCELLED'
    )
);

DECLARE
BEGIN
    FOR r IN (
        SELECT DISTINCT c.constraint_name
        FROM user_constraints c
        JOIN user_cons_columns cc
          ON c.constraint_name = cc.constraint_name
         AND c.table_name = cc.table_name
        WHERE c.table_name = 'ORDER_STATUS_HISTORY'
          AND c.constraint_type = 'C'
          AND cc.column_name IN ('OLD_STATUS', 'NEW_STATUS')
    )
    LOOP
        EXECUTE IMMEDIATE
            'ALTER TABLE ORDER_STATUS_HISTORY DROP CONSTRAINT "' ||
            r.constraint_name || '"';
    END LOOP;
END;
/

ALTER TABLE ORDER_STATUS_HISTORY
ADD CONSTRAINT CHK_HISTORY_OLD_STATUS
CHECK (
    OLD_STATUS IS NULL OR OLD_STATUS IN (
        'PENDING',
        'ACCEPTED',
        'PREPARING',
        'READY',
        'COMPLETED',
        'CANCELLED'
    )
);

ALTER TABLE ORDER_STATUS_HISTORY
ADD CONSTRAINT CHK_HISTORY_NEW_STATUS
CHECK (
    NEW_STATUS IN (
        'PENDING',
        'ACCEPTED',
        'PREPARING',
        'READY',
        'COMPLETED',
        'CANCELLED'
    )
);


-- PART D: FOOD CATEGORIES


INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (1, 'Food', NULL);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (2, 'Fast Food', 1);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (3, 'Burgers', 2);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (4, 'Sandwiches', 2);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (5, 'Snacks', 1);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (6, 'Meals', 1);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (7, 'Drinks', NULL);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (8, 'Hot Drinks', 7);

INSERT INTO FOOD_CATEGORIES
(category_id, category_name, parent_category_id)
VALUES (9, 'Cold Drinks', 7);



-- PART E: FOOD ITEMS


INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    1, 3, 'Chicken Burger',
    'Crispy grilled chicken fillet with lettuce, cheese, and house sauce in a toasted bun.',
    350, 'Y', '🍔'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    2, 3, 'Zinger Crunch Burger',
    'Spicy fried chicken patty with jalapenos, cheddar slice, and garlic mayo.',
    420, 'Y', '🍔'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    3, 4, 'Club Sandwich',
    'Triple-decker toasted sandwich with grilled chicken, egg, cucumber, and fries.',
    320, 'Y', '🥪'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    4, 5, 'Crispy Fries',
    'Golden salted potato fries served hot with tomato ketchup.',
    150, 'Y', '🍟'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    5, 5, 'Chicken Samosa (2 pcs)',
    'Crunchy pastry triangles stuffed with spiced minced chicken and herbs.',
    120, 'Y', '🥟'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    6, 6, 'Chicken Biryani',
    'Aromatic basmati rice cooked with tender spiced chicken and served with raita.',
    380, 'Y', '🍛'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    7, 6, 'Pasta Alfredo',
    'Creamy penne pasta tossed with grilled chicken strips and parmesan.',
    450, 'N', '🍝'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    8, 8, 'Masala Tea',
    'Freshly brewed cardamom milk tea served piping hot.',
    80, 'Y', '☕'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    9, 8, 'Cappuccino Coffee',
    'Rich espresso topped with steamed milk foam.',
    180, 'Y', '☕'
);

INSERT INTO FOOD_ITEMS
(item_id, category_id, item_name, description,
 price, is_available, emoji)
VALUES (
    10, 9, 'Fresh Mint Margarita',
    'Chilled lime and fresh mint cooler blended with crushed ice.',
    160, 'Y', '🥤'
);


-- PART F: APP USERS
INSERT INTO APP_USERS
(user_id, full_name, email, password_hash, role)
VALUES (
    1,
    'Canteen Administrator',
    'admin@university.edu',
    'REPLACE_WITH_WERKZEUG_PASSWORD_HASH',
    'ADMIN'
);

INSERT INTO APP_USERS
(user_id, full_name, email, password_hash, role)
VALUES (
    12,
    'Ayesha Khan',
    'ayesha@student.edu',
    'REPLACE_WITH_WERKZEUG_PASSWORD_HASH',
    'STUDENT'
);

INSERT INTO APP_USERS
(user_id, full_name, email, password_hash, role)
VALUES (
    13,
    'Bilal Ahmed',
    'bilal@student.edu',
    'REPLACE_WITH_WERKZEUG_PASSWORD_HASH',
    'STUDENT'
);


-- PART G: APP SETTINGS


INSERT INTO APP_SETTINGS
(setting_id, setting_name, setting_value)
VALUES (1, 'canteen_name', 'CampusBite University Canteen');

INSERT INTO APP_SETTINGS
(setting_id, setting_name, setting_value)
VALUES (2, 'opening_time', '08:00 AM');

INSERT INTO APP_SETTINGS
(setting_id, setting_name, setting_value)
VALUES (3, 'closing_time', '06:00 PM');


-- PART H: ORDERS


INSERT INTO ORDERS
(order_id, user_id, client_request_id, request_hash,
 total_amount, order_status, pickup_time, created_at)
VALUES (
    101, 12, 'req-demo-101', 'demo-hash-101',
    1010, 'COMPLETED',
    TIMESTAMP '2026-12-01 12:30:00',
    TIMESTAMP '2026-12-01 11:45:00'
);

INSERT INTO ORDERS
(order_id, user_id, client_request_id, request_hash,
 total_amount, order_status, pickup_time, created_at)
VALUES (
    102, 13, 'req-demo-102', 'demo-hash-102',
    540, 'COMPLETED',
    TIMESTAMP '2026-12-02 13:15:00',
    TIMESTAMP '2026-12-02 12:20:00'
);

INSERT INTO ORDERS
(order_id, user_id, client_request_id, request_hash,
 total_amount, order_status, pickup_time, created_at)
VALUES (
    103, 12, 'req-demo-103', 'demo-hash-103',
    930, 'READY',
    TIMESTAMP '2026-12-04 12:00:00',
    TIMESTAMP '2026-12-04 10:15:00'
);

INSERT INTO ORDERS
(order_id, user_id, client_request_id, request_hash,
 total_amount, order_status, pickup_time, created_at)
VALUES (
    104, 13, 'req-demo-104', 'demo-hash-104',
    500, 'PENDING',
    TIMESTAMP '2026-12-04 13:00:00',
    TIMESTAMP '2026-12-04 10:50:00'
);


-- PART I: ORDER DETAILS


INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (1, 101, 1, 2, 350, 700);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (2, 101, 4, 1, 150, 150);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (3, 101, 8, 2, 80, 160);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (4, 102, 6, 1, 380, 380);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (5, 102, 10, 1, 160, 160);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (6, 103, 1, 2, 350, 700);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (7, 103, 4, 1, 150, 150);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (8, 103, 8, 1, 80, 80);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (9, 104, 3, 1, 320, 320);

INSERT INTO ORDER_DETAILS
(order_detail_id, order_id, item_id, quantity, unit_price, line_total)
VALUES (10, 104, 9, 1, 180, 180);



-- PART J: ORDER STATUS HISTORY


INSERT INTO ORDER_STATUS_HISTORY
(history_id, order_id, changed_by, old_status, new_status, changed_at)
VALUES (
    1, 101, 12, NULL, 'PENDING',
    TIMESTAMP '2026-12-01 11:45:00'
);

INSERT INTO ORDER_STATUS_HISTORY
VALUES (
    2, 101, 1, 'PENDING', 'ACCEPTED',
    TIMESTAMP '2026-12-01 11:50:00'
);

INSERT INTO ORDER_STATUS_HISTORY
VALUES (
    3, 101, 1, 'ACCEPTED', 'COMPLETED',
    TIMESTAMP '2026-12-01 12:35:00'
);

INSERT INTO ORDER_STATUS_HISTORY
VALUES (
    4, 103, 12, NULL, 'PENDING',
    TIMESTAMP '2026-12-04 10:15:00'
);

INSERT INTO ORDER_STATUS_HISTORY
VALUES (
    5, 103, 1, 'PENDING', 'PREPARING',
    TIMESTAMP '2026-12-04 10:25:00'
);

INSERT INTO ORDER_STATUS_HISTORY
VALUES (
    6, 103, 1, 'PREPARING', 'READY',
    TIMESTAMP '2026-12-04 10:42:00'
);

INSERT INTO ORDER_STATUS_HISTORY
VALUES (
    7, 104, 13, NULL, 'PENDING',
    TIMESTAMP '2026-12-04 10:50:00'
);



-- PART K: AUDIT LOG (only insert if TRG_ORDER_AUDIT did not already log them)


INSERT INTO AUDIT_LOG (order_id, user_id, action, client_request_id, action_time)
SELECT 101, 12, 'ORDER_CREATED', 'req-demo-101', TIMESTAMP '2026-12-01 11:45:00'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM AUDIT_LOG WHERE order_id = 101);

INSERT INTO AUDIT_LOG (order_id, user_id, action, client_request_id, action_time)
SELECT 102, 13, 'ORDER_CREATED', 'req-demo-102', TIMESTAMP '2026-12-02 12:20:00'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM AUDIT_LOG WHERE order_id = 102);

INSERT INTO AUDIT_LOG (order_id, user_id, action, client_request_id, action_time)
SELECT 103, 12, 'ORDER_CREATED', 'req-demo-103', TIMESTAMP '2026-12-04 10:15:00'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM AUDIT_LOG WHERE order_id = 103);

INSERT INTO AUDIT_LOG (order_id, user_id, action, client_request_id, action_time)
SELECT 104, 13, 'ORDER_CREATED', 'req-demo-104', TIMESTAMP '2026-12-04 10:50:00'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM AUDIT_LOG WHERE order_id = 104);

COMMIT;

-- PART L: SYNC ALL 8 IDENTITY SEQUENCES AFTER EXPLICIT ID INSERTS
ALTER TABLE APP_USERS MODIFY (user_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE FOOD_CATEGORIES MODIFY (category_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE FOOD_ITEMS MODIFY (item_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE ORDERS MODIFY (order_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE ORDER_DETAILS MODIFY (order_detail_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE ORDER_STATUS_HISTORY MODIFY (history_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE AUDIT_LOG MODIFY (audit_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE APP_SETTINGS MODIFY (setting_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));




--categories and hierarchy
SELECT
    c.category_id,
    c.category_name,
    p.category_name AS parent_category
FROM FOOD_CATEGORIES c
LEFT JOIN FOOD_CATEGORIES p
    ON c.parent_category_id = p.category_id
ORDER BY c.category_id;

--full menu
SELECT
    f.item_id,
    f.item_name,
    c.category_name,
    f.price,
    f.is_available,
    f.emoji
FROM FOOD_ITEMS f
JOIN FOOD_CATEGORIES c
    ON f.category_id = c.category_id
ORDER BY f.item_id;


--orders and total
SELECT
    o.order_id,
    u.full_name,
    o.total_amount,
    o.order_status,
    SUM(d.line_total) AS calculated_total
FROM ORDERS o
JOIN APP_USERS u
    ON o.user_id = u.user_id
JOIN ORDER_DETAILS d
    ON o.order_id = d.order_id
GROUP BY
    o.order_id,
    u.full_name,
    o.total_amount,
    o.order_status
ORDER BY o.order_id;


--record counts
SELECT 'APP_USERS' AS table_name, COUNT(*) AS total FROM APP_USERS
UNION ALL
SELECT 'FOOD_CATEGORIES', COUNT(*) FROM FOOD_CATEGORIES
UNION ALL
SELECT 'FOOD_ITEMS', COUNT(*) FROM FOOD_ITEMS
UNION ALL
SELECT 'ORDERS', COUNT(*) FROM ORDERS
UNION ALL
SELECT 'ORDER_DETAILS', COUNT(*) FROM ORDER_DETAILS
UNION ALL
SELECT 'ORDER_STATUS_HISTORY', COUNT(*) FROM ORDER_STATUS_HISTORY
UNION ALL
SELECT 'AUDIT_LOG', COUNT(*) FROM AUDIT_LOG
UNION ALL
SELECT 'APP_SETTINGS', COUNT(*) FROM APP_SETTINGS;
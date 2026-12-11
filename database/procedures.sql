
-- PROCEDURE 1: PLACE ORDER


CREATE OR REPLACE PROCEDURE SP_PLACE_ORDER (
    p_user_id           IN NUMBER,
    p_client_request_id IN VARCHAR2,
    p_request_hash      IN VARCHAR2,
    p_items_json        IN CLOB,
    p_pickup_time       IN TIMESTAMP,
    p_order_id          OUT NUMBER
)
IS
    v_existing_order_id NUMBER;
    v_existing_hash     VARCHAR2(128);
    v_total             NUMBER(10,2);
    v_item_count        NUMBER;
    v_unavailable_count NUMBER;
    v_user_role         VARCHAR2(20);

BEGIN
    -- Check for an existing request
    BEGIN
        SELECT order_id, request_hash
        INTO v_existing_order_id, v_existing_hash
        FROM ORDERS
        WHERE client_request_id = p_client_request_id;

        IF v_existing_hash = p_request_hash THEN
            p_order_id := v_existing_order_id;
            RETURN;
        ELSE
            RAISE_APPLICATION_ERROR(
                -20010,
                'Request ID already exists with different order details.'
            );
        END IF;

    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            NULL;
    END;

    SAVEPOINT order_start;

    -- Validate required information
    IF p_client_request_id IS NULL
       OR p_request_hash IS NULL
       OR p_items_json IS NULL THEN

        RAISE_APPLICATION_ERROR(
            -20011,
            'Required order information is missing.'
        );
    END IF;

    -- Check student role
    SELECT role
    INTO v_user_role
    FROM APP_USERS
    WHERE user_id = p_user_id;

    IF v_user_role <> 'STUDENT' THEN
        RAISE_APPLICATION_ERROR(
            -20012,
            'Only students can place orders.'
        );
    END IF;

    -- Validate item IDs and quantities
    SELECT COUNT(*)
    INTO v_item_count
    FROM JSON_TABLE(
        p_items_json,
        '$[*]'
        COLUMNS (
            item_id NUMBER PATH '$.item_id',
            quantity NUMBER PATH '$.quantity'
        )
    ) jt
    WHERE jt.item_id IS NULL
       OR jt.quantity IS NULL
       OR jt.quantity <= 0;

    IF v_item_count > 0 THEN
        RAISE_APPLICATION_ERROR(
            -20013,
            'Invalid food item or quantity.'
        );
    END IF;

    -- Check empty cart
    SELECT COUNT(*)
    INTO v_item_count
    FROM JSON_TABLE(
        p_items_json,
        '$[*]'
        COLUMNS (
            item_id NUMBER PATH '$.item_id',
            quantity NUMBER PATH '$.quantity'
        )
    );

    IF v_item_count = 0 THEN
        RAISE_APPLICATION_ERROR(
            -20014,
            'Order cannot be empty.'
        );
    END IF;

    -- Check food availability
    SELECT COUNT(*)
    INTO v_unavailable_count
    FROM (
        SELECT item_id
        FROM JSON_TABLE(
            p_items_json,
            '$[*]'
            COLUMNS (
                item_id NUMBER PATH '$.item_id',
                quantity NUMBER PATH '$.quantity'
            )
        )
        GROUP BY item_id
    ) cart
    LEFT JOIN FOOD_ITEMS f
        ON cart.item_id = f.item_id
    WHERE f.item_id IS NULL
       OR f.is_available <> 'Y';

    IF v_unavailable_count > 0 THEN
        RAISE_APPLICATION_ERROR(
            -20015,
            'One or more food items are unavailable.'
        );
    END IF;

    -- Calculate total amount
    SELECT SUM(cart.quantity * f.price)
    INTO v_total
    FROM (
        SELECT item_id, SUM(quantity) AS quantity
        FROM JSON_TABLE(
            p_items_json,
            '$[*]'
            COLUMNS (
                item_id NUMBER PATH '$.item_id',
                quantity NUMBER PATH '$.quantity'
            )
        )
        GROUP BY item_id
    ) cart
    JOIN FOOD_ITEMS f
        ON cart.item_id = f.item_id;

    -- Insert order
    INSERT INTO ORDERS (
        user_id,
        client_request_id,
        request_hash,
        total_amount,
        order_status,
        pickup_time
    )
    VALUES (
        p_user_id,
        p_client_request_id,
        p_request_hash,
        v_total,
        'PENDING',
        NVL(p_pickup_time, SYSTIMESTAMP)
    )
    RETURNING order_id INTO p_order_id;

    -- Insert order details
    INSERT INTO ORDER_DETAILS (
        order_id,
        item_id,
        quantity,
        unit_price,
        line_total
    )
    SELECT
        p_order_id,
        cart.item_id,
        cart.quantity,
        f.price,
        cart.quantity * f.price
    FROM (
        SELECT item_id, SUM(quantity) AS quantity
        FROM JSON_TABLE(
            p_items_json,
            '$[*]'
            COLUMNS (
                item_id NUMBER PATH '$.item_id',
                quantity NUMBER PATH '$.quantity'
            )
        )
        GROUP BY item_id
    ) cart
    JOIN FOOD_ITEMS f
        ON cart.item_id = f.item_id;

    -- Insert initial order status history
    INSERT INTO ORDER_STATUS_HISTORY (
        order_id,
        changed_by,
        old_status,
        new_status,
        changed_at
    )
    VALUES (
        p_order_id,
        p_user_id,
        NULL,
        'PENDING',
        SYSTIMESTAMP
    );

   
EXCEPTION
    WHEN DUP_VAL_ON_INDEX THEN
        ROLLBACK TO order_start;

        BEGIN
            SELECT order_id, request_hash
            INTO v_existing_order_id, v_existing_hash
            FROM ORDERS
            WHERE client_request_id = p_client_request_id;

            IF v_existing_hash = p_request_hash THEN
                p_order_id := v_existing_order_id;
            ELSE
                RAISE_APPLICATION_ERROR(
                    -20016,
                    'Request ID already exists with different order details.'
                );
            END IF;

        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                RAISE_APPLICATION_ERROR(
                    -20017,
                    'Duplicate record detected while placing order.'
                );
        END;

    WHEN OTHERS THEN
        ROLLBACK TO order_start;
        RAISE;

END SP_PLACE_ORDER;
/

-- PROCEDURE 2: UPDATE ORDER STATUS


CREATE OR REPLACE PROCEDURE SP_UPDATE_ORDER_STATUS (
    p_order_id   IN NUMBER,
    p_new_status IN VARCHAR2,
    p_changed_by IN NUMBER
)
IS
    v_old_status VARCHAR2(20);
    v_user_role  VARCHAR2(20);

BEGIN
    -- Check admin role
    SELECT role
    INTO v_user_role
    FROM APP_USERS
    WHERE user_id = p_changed_by;

    IF v_user_role <> 'ADMIN' THEN
        RAISE_APPLICATION_ERROR(
            -20020,
            'Only administrators can update order status.'
        );
    END IF;

    -- Get current order status
    SELECT order_status
    INTO v_old_status
    FROM ORDERS
    WHERE order_id = p_order_id
    FOR UPDATE;

    -- Validate status transition
    IF NOT (
        (v_old_status = 'PENDING'
            AND p_new_status IN ('ACCEPTED', 'CANCELLED'))
        OR
        (v_old_status = 'ACCEPTED'
            AND p_new_status IN ('PREPARING', 'CANCELLED'))
        OR
        (v_old_status = 'PREPARING'
            AND p_new_status IN ('READY', 'CANCELLED'))
        OR
        (v_old_status = 'READY'
            AND p_new_status = 'COMPLETED')
    ) THEN
        RAISE_APPLICATION_ERROR(
            -20023,
            'Invalid order status transition.'
        );
    END IF;

    -- Update order status
    UPDATE ORDERS
    SET order_status = p_new_status
    WHERE order_id = p_order_id;

    -- Record status history
    INSERT INTO ORDER_STATUS_HISTORY (
        order_id,
        changed_by,
        old_status,
        new_status,
        changed_at
    )
    VALUES (
        p_order_id,
        p_changed_by,
        v_old_status,
        p_new_status,
        SYSTIMESTAMP
    );

EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(
            -20022,
            'Order or administrator was not found.'
        );

    WHEN OTHERS THEN
        RAISE;

END SP_UPDATE_ORDER_STATUS;
/

-- VERIFY BOTH PROCEDURES


SELECT
    OBJECT_NAME,
    STATUS
FROM USER_OBJECTS
WHERE OBJECT_TYPE = 'PROCEDURE'
AND OBJECT_NAME IN (
    'SP_PLACE_ORDER',
    'SP_UPDATE_ORDER_STATUS'
)
ORDER BY OBJECT_NAME;




--verification

SELECT
    OBJECT_NAME,
    STATUS
FROM USER_OBJECTS
WHERE OBJECT_TYPE = 'PROCEDURE'
AND OBJECT_NAME IN (
    'SP_PLACE_ORDER',
    'SP_UPDATE_ORDER_STATUS'
);

--checking audit records
SELECT
    ORDER_ID,
    USER_ID,
    ACTION,
    CLIENT_REQUEST_ID
FROM AUDIT_LOG
ORDER BY AUDIT_ID DESC;
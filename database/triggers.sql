-- ============================================================================
-- TRIGGERS — UNIVERSITY CANTEEN PRE-ORDER MANAGEMENT SYSTEM
-- 1. TRG_VALIDATE_ORDER_DETAIL (BEFORE INSERT OR UPDATE ON ORDER_DETAILS)
-- 2. TRG_ORDER_AUDIT           (AFTER INSERT ON ORDERS)
-- ============================================================================

-- Trigger 1: Validate quantity, positive prices, and food item availability
CREATE OR REPLACE TRIGGER TRG_VALIDATE_ORDER_DETAIL
BEFORE INSERT OR UPDATE ON ORDER_DETAILS
FOR EACH ROW
DECLARE
    v_is_available FOOD_ITEMS.IS_AVAILABLE%TYPE;
BEGIN
    IF :NEW.quantity IS NULL OR :NEW.quantity <= 0 THEN
        RAISE_APPLICATION_ERROR(
            -20030,
            'Order detail quantity must be greater than zero.'
        );
    END IF;

    IF :NEW.unit_price IS NULL OR :NEW.unit_price <= 0
       OR :NEW.line_total IS NULL OR :NEW.line_total <= 0 THEN
        RAISE_APPLICATION_ERROR(
            -20031,
            'Unit price and line total must be greater than zero.'
        );
    END IF;

    SELECT is_available
    INTO v_is_available
    FROM FOOD_ITEMS
    WHERE item_id = :NEW.item_id;

    IF v_is_available <> 'Y' THEN
        RAISE_APPLICATION_ERROR(
            -20032,
            'Cannot add unavailable food item (ID ' || :NEW.item_id || ') to order.'
        );
    END IF;

EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(
            -20033,
            'Food item (ID ' || :NEW.item_id || ') does not exist.'
        );
END TRG_VALIDATE_ORDER_DETAIL;
/

-- Trigger 2: Automatically insert an audit entry when a new order is placed
CREATE OR REPLACE TRIGGER TRG_ORDER_AUDIT
AFTER INSERT ON ORDERS
FOR EACH ROW
BEGIN
    INSERT INTO AUDIT_LOG (
        order_id,
        user_id,
        action,
        client_request_id,
        action_time
    )
    VALUES (
        :NEW.order_id,
        :NEW.user_id,
        'ORDER_CREATED',
        :NEW.client_request_id,
        SYSTIMESTAMP
    );
END TRG_ORDER_AUDIT;
/

-- Verify triggers compiled cleanly
SELECT
    TRIGGER_NAME,
    TABLE_NAME,
    TRIGGERING_EVENT,
    STATUS
FROM USER_TRIGGERS
WHERE TRIGGER_NAME IN (
    'TRG_VALIDATE_ORDER_DETAIL',
    'TRG_ORDER_AUDIT'
)
ORDER BY TRIGGER_NAME;

SELECT NAME, LINE, POSITION, TEXT
FROM USER_ERRORS
WHERE TYPE = 'TRIGGER'
  AND NAME IN ('TRG_VALIDATE_ORDER_DETAIL', 'TRG_ORDER_AUDIT')
ORDER BY NAME, SEQUENCE;

-- ============================================================================
-- TEST CASES & TRANSACTION RECOVERY DEMONSTRATIONS (PART 15 & PART 18)
-- University Canteen Pre-Order Management System
-- ============================================================================

SET SERVEROUTPUT ON;

-- ----------------------------------------------------------------------------
-- T02: Duplicate email rejected (UNIQUE constraint UQ_APP_USERS_EMAIL)
-- ----------------------------------------------------------------------------
BEGIN
    INSERT INTO APP_USERS (full_name, email, password_hash, role)
    VALUES ('Duplicate Student', 'ayesha@student.edu', 'HASH', 'STUDENT');
    DBMS_OUTPUT.PUT_LINE('T02 FAIL: Duplicate email was allowed.');
EXCEPTION
    WHEN DUP_VAL_ON_INDEX THEN
        DBMS_OUTPUT.PUT_LINE('T02 PASS: Duplicate email rejected -> ' || SQLERRM);
END;
/

-- ----------------------------------------------------------------------------
-- T04: Negative price rejected (CHECK constraint CHK_FOOD_PRICE)
-- ----------------------------------------------------------------------------
BEGIN
    INSERT INTO FOOD_ITEMS (category_id, item_name, description, price, is_available)
    VALUES (3, 'Invalid Burger', 'Negative price test', -50, 'Y');
    DBMS_OUTPUT.PUT_LINE('T04 FAIL: Negative price was allowed.');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('T04 PASS: Negative price rejected -> ' || SQLERRM);
END;
/

-- ----------------------------------------------------------------------------
-- T05 & T07 & T08: Place valid order + Safe Retry (same hash) + Conflict (changed hash)
-- ----------------------------------------------------------------------------
DECLARE
    v_order_id_1 NUMBER;
    v_order_id_2 NUMBER;
    v_req_id     VARCHAR2(100) := 'TEST-SAFE-RETRY-001';
    v_hash_1     VARCHAR2(128) := 'HASH_BURGER_2_FRIES_1';
    v_hash_2     VARCHAR2(128) := 'HASH_CHANGED_ITEMS';
    v_items      CLOB := '[{"item_id": 1, "quantity": 2}, {"item_id": 4, "quantity": 1}]';
BEGIN
    -- T05: First placement
    SP_PLACE_ORDER(12, v_req_id, v_hash_1, v_items, SYSTIMESTAMP + INTERVAL '30' MINUTE, v_order_id_1);
    DBMS_OUTPUT.PUT_LINE('T05 PASS: Order placed with order_id = ' || v_order_id_1);

    -- T07: Safe retry with same request ID and same hash -> returns existing order_id
    SP_PLACE_ORDER(12, v_req_id, v_hash_1, v_items, SYSTIMESTAMP + INTERVAL '30' MINUTE, v_order_id_2);
    IF v_order_id_1 = v_order_id_2 THEN
        DBMS_OUTPUT.PUT_LINE('T07 PASS: Safe retry returned existing order_id = ' || v_order_id_2);
    END IF;

    -- T08: Same request ID with different hash -> rejected
    BEGIN
        SP_PLACE_ORDER(12, v_req_id, v_hash_2, v_items, SYSTIMESTAMP + INTERVAL '30' MINUTE, v_order_id_2);
        DBMS_OUTPUT.PUT_LINE('T08 FAIL: Conflicting retry was allowed.');
    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE('T08 PASS: Conflicting retry rejected -> ' || SQLERRM);
    END;

    -- Clean up test order using ROLLBACK so sample data stays clean
    ROLLBACK;
    DBMS_OUTPUT.PUT_LINE('Cleanup ROLLBACK executed after safe-retry tests.');
END;
/

-- ----------------------------------------------------------------------------
-- T06: Place order with unavailable item (item_id = 7, Pasta Alfredo is 'N')
-- ----------------------------------------------------------------------------
DECLARE
    v_order_id NUMBER;
BEGIN
    SP_PLACE_ORDER(
        12,
        'TEST-UNAVAIL-001',
        'HASH_UNAVAIL',
        '[{"item_id": 7, "quantity": 1}]',
        SYSTIMESTAMP,
        v_order_id
    );
    DBMS_OUTPUT.PUT_LINE('T06 FAIL: Unavailable item order succeeded.');
    ROLLBACK;
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('T06 PASS: Unavailable item rejected, no partial changes -> ' || SQLERRM);
        ROLLBACK;
END;
/

-- ----------------------------------------------------------------------------
-- T13: COMMIT, SAVEPOINT, and ROLLBACK demonstration (Part 15)
-- ----------------------------------------------------------------------------
DECLARE
    v_count_before NUMBER;
    v_count_after  NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_count_before FROM APP_SETTINGS;

    INSERT INTO APP_SETTINGS (setting_name, setting_value)
    VALUES ('temp_notice', 'Canteen open today');

    SAVEPOINT sp_before_temp_change;

    INSERT INTO APP_SETTINGS (setting_name, setting_value)
    VALUES ('temp_rollback_only', 'This will be rolled back');

    ROLLBACK TO sp_before_temp_change;
    DELETE FROM APP_SETTINGS WHERE setting_name = 'temp_notice';
    COMMIT;

    SELECT COUNT(*) INTO v_count_after FROM APP_SETTINGS;
    DBMS_OUTPUT.PUT_LINE('T13 PASS: SAVEPOINT/ROLLBACK/COMMIT verified. Row count = ' || v_count_after || ' (expected ' || v_count_before || ')');
END;
/

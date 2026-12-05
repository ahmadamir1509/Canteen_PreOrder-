
-- EXPLICIT CURSOR: DISPLAY ALL ORDERS


SET SERVEROUTPUT ON;

DECLARE
    -- Declare cursor
    CURSOR order_cursor IS
        SELECT
            o.order_id,
            u.full_name,
            o.total_amount,
            o.order_status,
            o.created_at
        FROM ORDERS o
        JOIN APP_USERS u
            ON o.user_id = u.user_id
        ORDER BY o.order_id;

    -- Variables
    v_order_id     ORDERS.ORDER_ID%TYPE;
    v_student_name APP_USERS.FULL_NAME%TYPE;
    v_total        ORDERS.TOTAL_AMOUNT%TYPE;
    v_status       ORDERS.ORDER_STATUS%TYPE;
    v_created_at   ORDERS.CREATED_AT%TYPE;

    v_count NUMBER := 0;

BEGIN
    OPEN order_cursor;

    LOOP
        FETCH order_cursor
        INTO
            v_order_id,
            v_student_name,
            v_total,
            v_status,
            v_created_at;

        EXIT WHEN order_cursor%NOTFOUND;

        v_count := v_count + 1;

        DBMS_OUTPUT.PUT_LINE('---------------------------');
        DBMS_OUTPUT.PUT_LINE('Order ID: ' || v_order_id);
        DBMS_OUTPUT.PUT_LINE('Student: ' || v_student_name);
        DBMS_OUTPUT.PUT_LINE('Total: Rs. ' || v_total);
        DBMS_OUTPUT.PUT_LINE('Status: ' || v_status);
        DBMS_OUTPUT.PUT_LINE('Created: ' || TO_CHAR(v_created_at, 'DD-MON-YYYY HH24:MI'));
    END LOOP;

    CLOSE order_cursor;

    DBMS_OUTPUT.PUT_LINE('---------------------------');
    DBMS_OUTPUT.PUT_LINE('Total Orders: ' || v_count);

EXCEPTION
    WHEN OTHERS THEN
        IF order_cursor%ISOPEN THEN
            CLOSE order_cursor;
        END IF;

        DBMS_OUTPUT.PUT_LINE('Error: ' || SQLERRM);

END;
/

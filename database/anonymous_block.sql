
-- ANONYMOUS PL/SQL BLOCK WITH NESTED BLOCK

SET SERVEROUTPUT ON;

DECLARE
    v_order_id NUMBER := 101;
    v_total NUMBER(10,2);
    v_availability VARCHAR2(1);

BEGIN
    DBMS_OUTPUT.PUT_LINE('UNIVERSITY CANTEEN SYSTEM');
    DBMS_OUTPUT.PUT_LINE('==========================');

    -- Outer block: Calculate order total
    v_total := FN_CALCULATE_ORDER_TOTAL(v_order_id);

    DBMS_OUTPUT.PUT_LINE(
        'Order ID: ' || v_order_id
    );

    DBMS_OUTPUT.PUT_LINE(
        'Order Total: Rs. ' || v_total
    );

    -- Check valid food item
    v_availability := FN_IS_ITEM_AVAILABLE(1);

    DBMS_OUTPUT.PUT_LINE(
        'Chicken Burger Availability: ' || v_availability
    );

    -- Nested block: Handle invalid food item
    BEGIN
        DBMS_OUTPUT.PUT_LINE('Checking invalid food item...');

        v_availability := FN_IS_ITEM_AVAILABLE(999);

        DBMS_OUTPUT.PUT_LINE(
            'Availability: ' || v_availability
        );

    EXCEPTION
        WHEN OTHERS THEN
            DBMS_OUTPUT.PUT_LINE(
                'Nested Exception: ' || SQLERRM
            );
    END;

    DBMS_OUTPUT.PUT_LINE('==========================');
    DBMS_OUTPUT.PUT_LINE('PL/SQL BLOCK COMPLETED');

EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE(
            'Main Block Error: ' || SQLERRM
        );

END;
/

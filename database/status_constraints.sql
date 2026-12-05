
-- ==========================================
-- FIX ORDER STATUS CONSTRAINTS
-- UNIVERSITY CANTEEN PRE-ORDER SYSTEM
-- ==========================================

-- 1. Remove existing ORDERS status constraint
ALTER TABLE ORDERS
DROP CONSTRAINT CK_ORDERS_STATUS;

-- 2. Add corrected ORDERS status constraint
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


-- 3. Remove existing history new status constraint
ALTER TABLE ORDER_STATUS_HISTORY
DROP CONSTRAINT CHK_HISTORY_NEW_STATUS;

-- 4. Add corrected history new status constraint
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


-- 5. Remove existing history old status constraint
ALTER TABLE ORDER_STATUS_HISTORY
DROP CONSTRAINT CHK_HISTORY_OLD_STATUS;

-- 6. Add corrected history old status constraint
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


-- 7. Verify constraints
SELECT
    TABLE_NAME,
    CONSTRAINT_NAME,
    STATUS
FROM USER_CONSTRAINTS
WHERE CONSTRAINT_NAME IN (
    'CK_ORDERS_STATUS',
    'CHK_HISTORY_NEW_STATUS',
    'CHK_HISTORY_OLD_STATUS'
)
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

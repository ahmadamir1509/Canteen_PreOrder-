-- ============================================================================
-- SCRIPT 00: CREATE APPLICATION USER & RESTRICTED PRIVILEGES
-- Run as SYS / SYSTEM / PDB ADMIN before creating tables in the canteen schema
-- ============================================================================

SELECT USER AS CURRENT_USER
FROM DUAL;

-- Create dedicated application schema user
CREATE USER canteen
IDENTIFIED BY admin123;

GRANT CREATE SESSION TO canteen;
GRANT CREATE TABLE TO canteen;
GRANT CREATE VIEW TO canteen;
GRANT CREATE PROCEDURE TO canteen;
GRANT CREATE TRIGGER TO canteen;
GRANT CREATE SEQUENCE TO canteen;

ALTER USER canteen
QUOTA UNLIMITED ON USERS;

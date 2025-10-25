-- ROLLBACK Migration: Revert weight column from NUMERIC back to INTEGER
-- Run this ONLY if you need to undo the migration
-- WARNING: This will truncate decimal values (e.g., 1.5 becomes 1, 2.8 becomes 2)

ALTER TABLE tasks
ALTER COLUMN weight TYPE INTEGER USING weight::INTEGER;

-- Note: The USING clause rounds decimal values down to integers
-- e.g., 1.7 becomes 1, 2.3 becomes 2
-- This is data loss, so only run if absolutely necessary

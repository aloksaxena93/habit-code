-- Migration: Change weight column from INTEGER to NUMERIC to support decimal values
-- Run this in Supabase SQL Editor

-- Change the weight column type from INTEGER to NUMERIC(4,2)
-- This allows values like 0.5, 1.5, 10.0 etc.
-- NUMERIC(4,2) means: 4 total digits, 2 after decimal point
-- Range: -99.99 to 99.99

ALTER TABLE tasks
ALTER COLUMN weight TYPE NUMERIC(4,2);

-- Note: Existing integer values will be automatically converted to NUMERIC
-- e.g., 1 becomes 1.00, 5 becomes 5.00

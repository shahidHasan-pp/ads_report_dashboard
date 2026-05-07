-- Migration: Fix email NOT NULL and rename app_name to publisher
-- Run this once against your rtv_dashboard database

-- 1. Drop NOT NULL constraint on email (admin uses email, publisher uses username)
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;

-- 2. Rename app_name to publisher in payout_records
ALTER TABLE payout_records RENAME COLUMN app_name TO publisher;

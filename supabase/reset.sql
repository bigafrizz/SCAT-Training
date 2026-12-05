-- =============================================================================
-- !! DESTRUCTIVE !! Drops ALL application tables and ALL their data.
-- Only run this when you intentionally want a clean slate, then run schema.sql.
-- =============================================================================
DROP TABLE IF EXISTS public.sms_scat_investigations CASCADE;
DROP TABLE IF EXISTS public.sms_audit_logs CASCADE;
DROP TABLE IF EXISTS public.sms_barriers CASCADE;
DROP TABLE IF EXISTS public.sms_hazards CASCADE;
DROP TABLE IF EXISTS public.sms_processes CASCADE;

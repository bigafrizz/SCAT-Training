-- =============================================================================
-- Database Schema: SCAT Root Cause Analysis & Operational Process Risk
-- =============================================================================
-- SAFE TO RE-RUN: this script never drops tables or data. Tables are created
-- only if missing, and policies are dropped/recreated so re-runs don't fail.
-- To wipe everything and start over, run supabase/reset.sql FIRST (destructive).
--
-- !! SECURITY WARNING (open review item S1) !!
-- The policies below grant the anonymous (public) role full read/write access.
-- The anon key ships inside the browser bundle, so ANYONE who can load the app
-- can read, modify, or delete every record. Do NOT store real incident data in
-- a remote database configured with these policies. Replace them with
-- auth-scoped policies (e.g. auth.uid() / organization membership) before use.
-- =============================================================================

-- 1. Processes
CREATE TABLE IF NOT EXISTS public.sms_processes (
    process_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    process_name TEXT NOT NULL,
    location TEXT NOT NULL,
    operational_scope TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Hazards
CREATE TABLE IF NOT EXISTS public.sms_hazards (
    hazard_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    process_id UUID REFERENCES public.sms_processes(process_id) ON DELETE CASCADE NOT NULL,
    energy_category TEXT NOT NULL, -- 'Kinetic', 'Chemical', 'Electrical', 'Thermal', 'Radiation', 'Potential / Pressure'
    criticality INTEGER CHECK (criticality >= 1 AND criticality <= 5) NOT NULL,
    likelihood INTEGER CHECK (likelihood >= 1 AND likelihood <= 5) NOT NULL,
    vulnerability INTEGER CHECK (vulnerability >= 1 AND vulnerability <= 5) NOT NULL,
    hazard_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Barriers
CREATE TABLE IF NOT EXISTS public.sms_barriers (
    barrier_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hazard_id UUID REFERENCES public.sms_hazards(hazard_id) ON DELETE CASCADE NOT NULL,
    barrier_name TEXT NOT NULL,
    control_type TEXT NOT NULL, -- 'Elimination', 'Substitution', 'Engineering', 'Administrative', 'PPE'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Audit Logs
-- process_id is nullable with ON DELETE SET NULL so that deleting a process
-- does NOT erase its compliance history.
CREATE TABLE IF NOT EXISTS public.sms_audit_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    process_id UUID,
    user_name TEXT NOT NULL,
    action TEXT NOT NULL, -- 'Create', 'Update', 'Delete'
    change_reason TEXT NOT NULL,
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Upgrade path for databases created by older versions of this script, where
-- the audit log FK used ON DELETE CASCADE (which deleted history).
ALTER TABLE public.sms_audit_logs ALTER COLUMN process_id DROP NOT NULL;
ALTER TABLE public.sms_audit_logs DROP CONSTRAINT IF EXISTS sms_audit_logs_process_id_fkey;
ALTER TABLE public.sms_audit_logs
    ADD CONSTRAINT sms_audit_logs_process_id_fkey
    FOREIGN KEY (process_id) REFERENCES public.sms_processes(process_id) ON DELETE SET NULL;

-- 5. SCAT Root Cause Investigations
CREATE TABLE IF NOT EXISTS public.sms_scat_investigations (
    investigation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    incident_date TEXT NOT NULL,
    location TEXT NOT NULL,
    investigator TEXT NOT NULL,
    loss_category TEXT NOT NULL,
    severity_potential TEXT NOT NULL,
    event_description TEXT NOT NULL,
    process_id UUID REFERENCES public.sms_processes(process_id) ON DELETE SET NULL,
    contact_codes JSONB DEFAULT '[]'::jsonb NOT NULL,
    immediate_cause_codes JSONB DEFAULT '[]'::jsonb NOT NULL,
    immediate_notes JSONB DEFAULT '{}'::jsonb NOT NULL,
    basic_cause_codes JSONB DEFAULT '[]'::jsonb NOT NULL,
    basic_notes JSONB DEFAULT '{}'::jsonb NOT NULL,
    control_needs JSONB DEFAULT '[]'::jsonb NOT NULL,
    status TEXT DEFAULT 'Draft' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- =============================================================================
-- Row Level Security: ENABLED ON EVERY TABLE
-- (A table without RLS is fully exposed to the anon key by default.)
-- =============================================================================
ALTER TABLE public.sms_processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_hazards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_barriers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sms_scat_investigations ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- DEMO-ONLY public policies (see SECURITY WARNING at top of file)
-- -----------------------------------------------------------------------------

-- Processes
DROP POLICY IF EXISTS "Allow public read access to sms_processes" ON public.sms_processes;
CREATE POLICY "Allow public read access to sms_processes"
ON public.sms_processes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert access to sms_processes" ON public.sms_processes;
CREATE POLICY "Allow public insert access to sms_processes"
ON public.sms_processes FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update access to sms_processes" ON public.sms_processes;
CREATE POLICY "Allow public update access to sms_processes"
ON public.sms_processes FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow public delete access to sms_processes" ON public.sms_processes;
CREATE POLICY "Allow public delete access to sms_processes"
ON public.sms_processes FOR DELETE USING (true);

-- Hazards
DROP POLICY IF EXISTS "Allow public read access to sms_hazards" ON public.sms_hazards;
CREATE POLICY "Allow public read access to sms_hazards"
ON public.sms_hazards FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert access to sms_hazards" ON public.sms_hazards;
CREATE POLICY "Allow public insert access to sms_hazards"
ON public.sms_hazards FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update access to sms_hazards" ON public.sms_hazards;
CREATE POLICY "Allow public update access to sms_hazards"
ON public.sms_hazards FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow public delete access to sms_hazards" ON public.sms_hazards;
CREATE POLICY "Allow public delete access to sms_hazards"
ON public.sms_hazards FOR DELETE USING (true);

-- Barriers
DROP POLICY IF EXISTS "Allow public read access to sms_barriers" ON public.sms_barriers;
CREATE POLICY "Allow public read access to sms_barriers"
ON public.sms_barriers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert access to sms_barriers" ON public.sms_barriers;
CREATE POLICY "Allow public insert access to sms_barriers"
ON public.sms_barriers FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update access to sms_barriers" ON public.sms_barriers;
CREATE POLICY "Allow public update access to sms_barriers"
ON public.sms_barriers FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow public delete access to sms_barriers" ON public.sms_barriers;
CREATE POLICY "Allow public delete access to sms_barriers"
ON public.sms_barriers FOR DELETE USING (true);

-- Audit Logs: APPEND-ONLY. Read + insert only; no UPDATE or DELETE policies,
-- so entries cannot be altered or removed through the API.
DROP POLICY IF EXISTS "Allow public read access to sms_audit_logs" ON public.sms_audit_logs;
CREATE POLICY "Allow public read access to sms_audit_logs"
ON public.sms_audit_logs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert access to sms_audit_logs" ON public.sms_audit_logs;
CREATE POLICY "Allow public insert access to sms_audit_logs"
ON public.sms_audit_logs FOR INSERT WITH CHECK (true);

-- SCAT Investigations
DROP POLICY IF EXISTS "Allow public read access to sms_scat_investigations" ON public.sms_scat_investigations;
CREATE POLICY "Allow public read access to sms_scat_investigations"
ON public.sms_scat_investigations FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert access to sms_scat_investigations" ON public.sms_scat_investigations;
CREATE POLICY "Allow public insert access to sms_scat_investigations"
ON public.sms_scat_investigations FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update access to sms_scat_investigations" ON public.sms_scat_investigations;
CREATE POLICY "Allow public update access to sms_scat_investigations"
ON public.sms_scat_investigations FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow public delete access to sms_scat_investigations" ON public.sms_scat_investigations;
CREATE POLICY "Allow public delete access to sms_scat_investigations"
ON public.sms_scat_investigations FOR DELETE USING (true);

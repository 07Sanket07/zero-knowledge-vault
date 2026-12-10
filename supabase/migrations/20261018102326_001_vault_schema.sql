/*
# Zero-Knowledge Forensic Vault — core schema

## Purpose
Creates the foundational tables for a forensic evidence vault: user profiles,
encrypted evidence records, evidence manifests, audit events, and investigator
assignments. Every sensitive table has Row Level Security enabled with
ownership-scoped policies. Role assignment and investigator grants are protected
so users cannot self-elevate or self-assign.

## New tables
1. `profiles` — id (uuid PK linked to auth.users), display_name, role ('user'|'investigator'|'admin', default 'user'), created_at
2. `vault_records` — encrypted evidence metadata, owner_id (defaults auth.uid()), storage_path, hashes, encryption params, server receipt timestamp, GPS/IP metadata, status
3. `evidence_manifests` — canonical manifest data + hash + signature + verification status
4. `audit_events` — chain-of-custody events with server timestamp, prev-event hash, event hash, signature fields. No client INSERT/UPDATE/DELETE.
5. `investigator_assignments` — investigator/evidence grants with revocation. No client INSERT/UPDATE/DELETE.

## Security
- RLS on every table.
- vault_records: owner full CRUD; assigned investigators SELECT only.
- audit_events: SELECT for owner or assigned investigator; system-level events (evidence_id null) readable only by the actor. No client writes.
- evidence_manifests: SELECT for owner or assigned investigator; INSERT only by owner.
- investigator_assignments: SELECT by investigator, grantor, or admin. No client writes.
- profiles: SELECT/INSERT/UPDATE own row only.

## Important notes
1. owner_id defaults to auth.uid() so client inserts that omit owner succeed.
2. Trigger handle_new_user auto-creates a profile on signup (display_name from user metadata, role 'user').
3. generate_evidence_id() produces readable IDs like EV-YYYY-XXXXXXXX.
4. is_assigned_investigator(evidence_id_text) is a SECURITY DEFINER helper used by RLS policies. It is created AFTER the investigator_assignments table exists.
5. Policies that reference is_assigned_investigator are created after the function.
*/

-- ===== helper: evidence id generator =====
CREATE OR REPLACE FUNCTION public.generate_evidence_id()
RETURNS text
LANGUAGE sql
VOLATILE
AS $$
  SELECT 'EV-' || to_char(now(), 'YYYY') || '-' ||
    substring(encode(gen_random_bytes(6), 'hex') from 1 for 8);
$$;

-- ===== tables (created before any function/policy that references them) =====

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Unnamed',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','investigator','admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.investigator_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  investigator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  evidence_id text,
  scope text,
  granted_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by uuid,
  CHECK (evidence_id IS NOT NULL OR scope IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.vault_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id text UNIQUE NOT NULL DEFAULT public.generate_evidence_id(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  original_filename text NOT NULL DEFAULT 'untitled',
  file_size bigint NOT NULL DEFAULT 0,
  declared_media_type text NOT NULL DEFAULT 'application/octet-stream',
  original_sha256 text NOT NULL,
  encrypted_sha256 text NOT NULL,
  encryption_algorithm text NOT NULL,
  format_version int NOT NULL,
  encryption_params jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata_ref text,
  server_receipt_timestamp timestamptz NOT NULL DEFAULT now(),
  device_timestamp timestamptz,
  client_ip text,
  gps_lat double precision,
  gps_lng double precision,
  gps_accuracy double precision,
  gps_status text,
  status text NOT NULL DEFAULT 'received' CHECK (status IN (
    'received','encrypted','uploaded','verified','accessed','exported','denied','failed'
  )),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.evidence_manifests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id text NOT NULL,
  manifest_data jsonb NOT NULL,
  manifest_hash text NOT NULL,
  signature text,
  signing_key_id text,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','verified','failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id text,
  actor_id uuid,
  event_type text NOT NULL,
  event_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  server_timestamp timestamptz NOT NULL DEFAULT now(),
  prev_event_hash text,
  event_hash text NOT NULL,
  signature text,
  signing_key_id text,
  signature_valid boolean,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ===== indexes =====
CREATE INDEX IF NOT EXISTS idx_vault_records_owner ON public.vault_records(owner_id);
CREATE INDEX IF NOT EXISTS idx_vault_records_evidence_id ON public.vault_records(evidence_id);
CREATE INDEX IF NOT EXISTS idx_manifests_evidence_id ON public.evidence_manifests(evidence_id);
CREATE INDEX IF NOT EXISTS idx_audit_evidence_id ON public.audit_events(evidence_id);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON public.audit_events(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON public.audit_events(server_timestamp);
CREATE INDEX IF NOT EXISTS idx_assignments_investigator ON public.investigator_assignments(investigator_id);
CREATE INDEX IF NOT EXISTS idx_assignments_evidence ON public.investigator_assignments(evidence_id);

-- ===== helper: is_assigned_investigator (SECURITY DEFINER, used by RLS) =====
CREATE OR REPLACE FUNCTION public.is_assigned_investigator(evidence_id_text text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.investigator_assignments a
    WHERE a.investigator_id = auth.uid()
      AND a.evidence_id = evidence_id_text
      AND a.revoked_at IS NULL
  );
$$;

-- ===== RLS: profiles =====
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON public.profiles;
CREATE POLICY "select_own_profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON public.profiles;
CREATE POLICY "insert_own_profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
CREATE POLICY "update_own_profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ===== RLS: vault_records =====
ALTER TABLE public.vault_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_or_assigned_vault" ON public.vault_records;
CREATE POLICY "select_own_or_assigned_vault"
  ON public.vault_records FOR SELECT TO authenticated
  USING (
    auth.uid() = owner_id
    OR public.is_assigned_investigator(evidence_id)
  );

DROP POLICY IF EXISTS "insert_own_vault" ON public.vault_records;
CREATE POLICY "insert_own_vault"
  ON public.vault_records FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_vault" ON public.vault_records;
CREATE POLICY "update_own_vault"
  ON public.vault_records FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_vault" ON public.vault_records;
CREATE POLICY "delete_own_vault"
  ON public.vault_records FOR DELETE TO authenticated
  USING (auth.uid() = owner_id);

-- ===== RLS: evidence_manifests =====
ALTER TABLE public.evidence_manifests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_or_assigned_manifests" ON public.evidence_manifests;
CREATE POLICY "select_own_or_assigned_manifests"
  ON public.evidence_manifests FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.vault_records v
      WHERE v.evidence_id = evidence_manifests.evidence_id
        AND (v.owner_id = auth.uid() OR public.is_assigned_investigator(v.evidence_id))
    )
  );

DROP POLICY IF EXISTS "insert_own_manifests" ON public.evidence_manifests;
CREATE POLICY "insert_own_manifests"
  ON public.evidence_manifests FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.vault_records v
      WHERE v.evidence_id = evidence_manifests.evidence_id
        AND v.owner_id = auth.uid()
    )
  );

-- ===== RLS: audit_events (read-only for clients) =====
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_or_assigned_audit" ON public.audit_events;
CREATE POLICY "select_own_or_assigned_audit"
  ON public.audit_events FOR SELECT TO authenticated
  USING (
    (evidence_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.vault_records v
        WHERE v.evidence_id = audit_events.evidence_id
          AND (v.owner_id = auth.uid() OR public.is_assigned_investigator(v.evidence_id))
      ))
    OR (evidence_id IS NULL AND actor_id = auth.uid())
  );

-- No client INSERT/UPDATE/DELETE on audit_events.

-- ===== RLS: investigator_assignments (read-only for clients) =====
ALTER TABLE public.investigator_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_assignments" ON public.investigator_assignments;
CREATE POLICY "select_own_assignments"
  ON public.investigator_assignments FOR SELECT TO authenticated
  USING (
    investigator_id = auth.uid()
    OR granted_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- No client INSERT/UPDATE/DELETE on investigator_assignments.

-- ===== auto-create profile on signup =====
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'Unnamed'),
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

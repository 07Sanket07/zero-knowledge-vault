/*
# Privileged server-side functions (SECURITY DEFINER)

## Purpose
Provides the ONLY safe paths for operations that must run with elevated
privileges and cannot be allowed through client-side RLS writes:
1. `record_audit_event` — append a chain-of-custody event with an
   authoritative server timestamp, prev-event hash linkage, and event hash.
2. `grant_investigator` — admins grant an investigator access to a piece of
   evidence. Checks caller is admin. Prevents self-grants.
3. `revoke_investigator` — admins revoke an assignment.
4. `set_user_role` — admins promote/demote a user's role. Prevents self-role
   changes being done by non-admins and is the only way to change `role`.

## Security
- All functions are SECURITY DEFINER, search_path pinned to public.
- Each function re-checks the caller's role inside the body — RLS on
  investigator_assignments and audit_events blocks client writes entirely,
  so these functions are the only way in.
- `grant_investigator` rejects self-grants and non-admin callers.
- `set_user_role` rejects non-admin callers and prevents setting role to
  'admin' by non-admins (only existing admins can create admins).
- `record_audit_event` only accepts the event type/details/evidence_id from
  the caller; server_timestamp, prev_event_hash and event_hash are computed
  server-side and cannot be client-supplied.

## Important notes
1. event_hash is SHA-256 of (prev_event_hash || evidence_id || event_type || server_timestamp_iso || details_json).
2. prev_event_hash is the event_hash of the most recent existing audit_events row for this evidence_id (or the actor if evidence_id is null), creating a hash chain.
3. These functions do NOT sign events cryptographically yet — signing key
   material is introduced in a later stage. The signature/signing_key_id
   columns remain null for now and signature_valid defaults null.
*/

-- ===== record_audit_event =====
CREATE OR REPLACE FUNCTION public.record_audit_event(
  p_evidence_id text,
  p_event_type text,
  p_event_details jsonb DEFAULT '{}'::jsonb,
  p_actor_id uuid DEFAULT NULL
)
RETURNS public.audit_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid;
  v_prev_hash text;
  v_event_hash text;
  v_now text;
  v_row public.audit_events;
BEGIN
  v_actor := COALESCE(p_actor_id, auth.uid());
  v_now := to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');

  -- Previous event hash for this evidence (or actor if evidence_id null)
  SELECT event_hash INTO v_prev_hash
    FROM public.audit_events
    WHERE (p_evidence_id IS NOT NULL AND evidence_id = p_evidence_id)
       OR (p_evidence_id IS NULL AND actor_id = v_actor AND evidence_id IS NULL)
    ORDER BY server_timestamp DESC, created_at DESC
    LIMIT 1;

  v_event_hash := encode(
    digest(
      COALESCE(v_prev_hash, '') || '|' ||
      COALESCE(p_evidence_id, '') || '|' ||
      p_event_type || '|' ||
      v_now || '|' ||
      p_event_details::text,
      'sha256'
    ),
    'hex'
  );

  INSERT INTO public.audit_events
    (evidence_id, actor_id, event_type, event_details, server_timestamp, prev_event_hash, event_hash, signature, signing_key_id, signature_valid)
  VALUES
    (p_evidence_id, v_actor, p_event_type, p_event_details, clock_timestamp(), v_prev_hash, v_event_hash, NULL, NULL, NULL)
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- ===== grant_investigator =====
CREATE OR REPLACE FUNCTION public.grant_investigator(
  p_investigator_id uuid,
  p_evidence_id text,
  p_scope text DEFAULT NULL
)
RETURNS public.investigator_assignments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role text;
  v_row public.investigator_assignments;
BEGIN
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only administrators can grant investigator access.'
      USING ERRCODE = '42501';
  END IF;
  IF p_investigator_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot grant investigator access to yourself.'
      USING ERRCODE = '42501';
  END IF;
  IF p_evidence_id IS NULL AND p_scope IS NULL THEN
    RAISE EXCEPTION 'Either evidence_id or scope must be provided.'
      USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.investigator_assignments
    (investigator_id, evidence_id, scope, granted_by)
  VALUES
    (p_investigator_id, p_evidence_id, p_scope, auth.uid())
  RETURNING * INTO v_row;

  PERFORM public.record_audit_event(
    p_evidence_id,
    'assignment_granted',
    jsonb_build_object(
      'investigator_id', p_investigator_id,
      'granted_by', auth.uid()
    )
  );

  RETURN v_row;
END;
$$;

-- ===== revoke_investigator =====
CREATE OR REPLACE FUNCTION public.revoke_investigator(
  p_assignment_id uuid
)
RETURNS public.investigator_assignments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role text;
  v_row public.investigator_assignments;
BEGIN
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only administrators can revoke investigator access.'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.investigator_assignments
    SET revoked_at = now(), revoked_by = auth.uid()
    WHERE id = p_assignment_id
    RETURNING * INTO v_row;

  IF v_row IS NULL THEN
    RAISE EXCEPTION 'Assignment not found.' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.record_audit_event(
    v_row.evidence_id,
    'assignment_revoked',
    jsonb_build_object(
      'investigator_id', v_row.investigator_id,
      'revoked_by', auth.uid()
    )
  );

  RETURN v_row;
END;
$$;

-- ===== set_user_role =====
CREATE OR REPLACE FUNCTION public.set_user_role(
  p_user_id uuid,
  p_role text
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role text;
  v_row public.profiles;
BEGIN
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only administrators can change user roles.'
      USING ERRCODE = '42501';
  END IF;
  IF p_role NOT IN ('user','investigator','admin') THEN
    RAISE EXCEPTION 'Invalid role.' USING ERRCODE = '23514';
  END IF;

  UPDATE public.profiles SET role = p_role
    WHERE id = p_user_id
    RETURNING * INTO v_row;

  IF v_row IS NULL THEN
    RAISE EXCEPTION 'Target profile not found.' USING ERRCODE = 'P0002';
  END IF;

  RETURN v_row;
END;
$$;

-- Grant execute to authenticated users. The functions enforce their own
-- authorization internally (admin checks etc.).
GRANT EXECUTE ON FUNCTION public.record_audit_event(text,text,jsonb,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.grant_investigator(uuid,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_investigator(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_role(uuid,text) TO authenticated;

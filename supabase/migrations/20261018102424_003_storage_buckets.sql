/*
# Private Storage buckets and object policies

## Purpose
Creates two PRIVATE storage buckets and restrictive object-level policies:
1. `vault-files` — holds encrypted evidence ciphertext only. No plaintext.
2. `vault-exports` — optional protected exports (e.g. signed manifests).

Both buckets are private (public = false). No public URLs are ever used for
evidence. Downloads go through authorized, short-lived signed URLs only.

## Security
- Bucket creation: INSERT into storage.buckets. Idempotent via ON CONFLICT.
- Object SELECT (read/download): allowed only for the object owner OR an
  investigator with an active assignment to the evidence_id encoded in the
  object path. Object paths follow the convention
  `<owner_id>/<evidence_id>/<filename>` so we can parse owner and evidence_id
  from the path.
- Object INSERT (upload): only the authenticated owner, and the path must
  start with their own user id.
- Object UPDATE/DELETE: only the owner.
- No public access. No anon access to either bucket.

## Important notes
1. `vault-files` has a 100 MB individual file size limit (enforced at the
   app layer as well; Storage does not enforce per-object size limits at the
   policy level).
2. Object paths MUST be of the form `<owner_id>/<evidence_id>/<anything>`.
   The policies parse the first path segment as the owner id and the second
   as the evidence_id.
3. These policies assume the Supabase Storage RLS is active on storage.objects
   (it is by default). If storage.objects RLS is disabled, all objects become
   publicly readable — verify via the Supabase Dashboard.
4. Signed URL generation still honors these policies: only authorized users
   can create a signed URL for an object they can read.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('vault-files', 'vault-files', false, 104857600)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('vault-exports', 'vault-exports', false, 104857600)
ON CONFLICT (id) DO NOTHING;

-- Helper: extract owner_id (first path segment) from a storage object name.
CREATE OR REPLACE FUNCTION public.storage_object_owner(object_name text)
RETURNS uuid
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT nullif(split_part(object_name, '/', 1), '')::uuid;
$$;

-- Helper: extract evidence_id (second path segment) from a storage object name.
CREATE OR REPLACE FUNCTION public.storage_object_evidence_id(object_name text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT split_part(object_name, '/', 2);
$$;

-- ===== vault-files policies =====
DROP POLICY IF EXISTS "vault_files_select_owner_or_assigned" ON storage.objects;
CREATE POLICY "vault_files_select_owner_or_assigned"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'vault-files'
    AND (
      public.storage_object_owner(name) = auth.uid()
      OR public.is_assigned_investigator(public.storage_object_evidence_id(name))
    )
  );

DROP POLICY IF EXISTS "vault_files_insert_owner" ON storage.objects;
CREATE POLICY "vault_files_insert_owner"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'vault-files'
    AND public.storage_object_owner(name) = auth.uid()
  );

DROP POLICY IF EXISTS "vault_files_update_owner" ON storage.objects;
CREATE POLICY "vault_files_update_owner"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'vault-files'
    AND public.storage_object_owner(name) = auth.uid()
  )
  WITH CHECK (
    bucket_id = 'vault-files'
    AND public.storage_object_owner(name) = auth.uid()
  );

DROP POLICY IF EXISTS "vault_files_delete_owner" ON storage.objects;
CREATE POLICY "vault_files_delete_owner"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'vault-files'
    AND public.storage_object_owner(name) = auth.uid()
  );

-- ===== vault-exports policies (owner-only) =====
DROP POLICY IF EXISTS "vault_exports_select_owner" ON storage.objects;
CREATE POLICY "vault_exports_select_owner"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'vault-exports'
    AND public.storage_object_owner(name) = auth.uid()
  );

DROP POLICY IF EXISTS "vault_exports_insert_owner" ON storage.objects;
CREATE POLICY "vault_exports_insert_owner"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'vault-exports'
    AND public.storage_object_owner(name) = auth.uid()
  );

DROP POLICY IF EXISTS "vault_exports_delete_owner" ON storage.objects;
CREATE POLICY "vault_exports_delete_owner"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'vault-exports'
    AND public.storage_object_owner(name) = auth.uid()
  );

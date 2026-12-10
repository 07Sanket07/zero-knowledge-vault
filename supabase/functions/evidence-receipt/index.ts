import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ReceiptRequest {
  evidence_id: string;
  storage_path: string;
  original_filename: string;
  file_size: number;
  declared_media_type: string;
  original_sha256: string;
  encrypted_sha256: string;
  encryption_algorithm: string;
  format_version: number;
  encryption_params: Record<string, unknown>;
  device_timestamp: string | null;
  gps_lat: number | null;
  gps_lng: number | null;
  gps_accuracy: number | null;
  gps_status: string | null;
}

// Trust only the Supabase forwarding headers. These are set by the Supabase
// edge network and reflect the observed client connection IP. VPNs/proxies
// can mask the real origin — this is an observed IP, not a verified identity.
function observedClientIp(req: Request): string | null {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0].trim();
    if (first) return first;
  }
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  return null;
}

function bad(msg: string, status = 400) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return bad('Method not allowed', 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return bad('Missing Authorization header', 401);
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) return bad('Missing bearer token', 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Build a user-scoped client to verify the caller's JWT and identity.
    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData.user) {
      return bad('Invalid or expired session.', 401);
    }
    const userId = userData.user.id;

    const body = (await req.json()) as ReceiptRequest;
    if (!body || !body.storage_path || !body.encrypted_sha256 || !body.original_sha256) {
      return bad('Missing required fields.');
    }

    // The evidence id lives in the storage path; a client-supplied one must
    // match it so the vault record and the stored object cannot diverge.
    const pathEvidenceId = body.storage_path.split('/')[1] ?? '';
    if (body.evidence_id && body.evidence_id !== pathEvidenceId) {
      return bad('Evidence id does not match the storage path.', 400);
    }
    const evidenceId = pathEvidenceId;

    // The storage path MUST start with the caller's own user id — otherwise
    // a user could register a record pointing at someone else's object.
    if (!body.storage_path.startsWith(`${userId}/`)) {
      return bad('Storage path must be owned by the authenticated user.', 403);
    }

    const clientIp = observedClientIp(req);

    // Privileged client for the insert + audit event. Service role bypasses
    // RLS; the function itself enforces ownership by validating the path above.
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: record, error: insertErr } = await adminClient
      .from('vault_records')
      .insert({
        evidence_id: evidenceId,
        owner_id: userId,
        storage_path: body.storage_path,
        original_filename: body.original_filename.slice(0, 255),
        file_size: Math.max(0, Math.floor(body.file_size)),
        declared_media_type: body.declared_media_type.slice(0, 128),
        original_sha256: body.original_sha256,
        encrypted_sha256: body.encrypted_sha256,
        encryption_algorithm: body.encryption_algorithm,
        format_version: body.format_version,
        encryption_params: body.encryption_params,
        device_timestamp: body.device_timestamp ?? null,
        client_ip: clientIp,
        gps_lat: body.gps_lat ?? null,
        gps_lng: body.gps_lng ?? null,
        gps_accuracy: body.gps_accuracy ?? null,
        gps_status: body.gps_status ?? null,
        status: 'uploaded',
      })
      .select()
      .single();

    if (insertErr || !record) {
      return bad(`Failed to record evidence: ${insertErr?.message ?? 'unknown'}`, 500);
    }

    // Record the authoritative audit event via the SECURITY DEFINER function.
    // We pass the verified user id explicitly so the actor is trustworthy.
    const { error: auditErr } = await adminClient.rpc('record_audit_event', {
      p_evidence_id: record.evidence_id,
      p_event_type: 'evidence_received',
      p_event_details: {
        client_ip: clientIp,
        gps_status: body.gps_status,
        file_size: record.file_size,
        encryption_algorithm: body.encryption_algorithm,
        format_version: body.format_version,
      },
      p_actor_id: userId,
    });
    if (auditErr) {
      // Non-fatal: the record exists, but audit logging failed. Surface it.
      return new Response(
        JSON.stringify({
          record,
          warning: `Evidence recorded but audit log write failed: ${auditErr.message}`,
        }),
        { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ record }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

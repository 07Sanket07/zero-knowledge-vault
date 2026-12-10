import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Missing Authorization header' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: 'Invalid or expired session.' }, 401);
    const userId = userData.user.id;

    const { record_id, action } = (await req.json()) as { record_id?: string; action?: string };
    if (!record_id) return json({ error: 'Missing record_id.' }, 400);
    const act = action ?? 'access';

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Fetch the record with the service role, but enforce authorization here.
    const { data: record, error: recErr } = await adminClient
      .from('vault_records')
      .select('*')
      .eq('id', record_id)
      .maybeSingle();
    if (recErr || !record) return json({ error: 'Evidence not found.' }, 404);

    const isOwner = record.owner_id === userId;
    let isAssigned = false;
    if (!isOwner) {
      const { data: assign } = await adminClient
        .from('investigator_assignments')
        .select('id')
        .eq('investigator_id', userId)
        .eq('evidence_id', record.evidence_id)
        .is('revoked_at', null)
        .maybeSingle();
      isAssigned = !!assign;
    }

    if (!isOwner && !isAssigned) {
      // Record the denial for the audit trail, then refuse.
      await adminClient.rpc('record_audit_event', {
        p_evidence_id: record.evidence_id,
        p_event_type: 'access_denied',
        p_event_details: { attempted_by: userId },
        p_actor_id: userId,
      });
      return json({ error: 'Access denied. You are not authorized for this evidence.' }, 403);
    }

    // Authorized — create a short-lived signed URL (60 seconds).
    const { data: urlData, error: urlErr } = await adminClient.storage
      .from('vault-files')
      .createSignedUrl(record.storage_path, 60);

    if (urlErr || !urlData?.signedUrl) {
      return json({ error: `Could not create download URL: ${urlErr?.message ?? 'unknown'}` }, 500);
    }

    const eventType = act === 'export' ? 'export_performed' : 'evidence_accessed';
    await adminClient.rpc('record_audit_event', {
      p_evidence_id: record.evidence_id,
      p_event_type: eventType,
      p_event_details: { by: userId, role: isOwner ? 'owner' : 'investigator' },
      p_actor_id: userId,
    });

    return json({ signed_url: urlData.signedUrl, expires_in: 60 });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});

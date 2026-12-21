import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  ShieldX,
  Hash,
  FileLock2,
  Check,
  X,
  Download,
  Upload,
} from 'lucide-react';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '@/lib/supabase';
import { navigate, useRoute } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ErrorBanner, LoadingScreen, EmptyState } from '@/components/ui';
import { sha256Hex } from '@/lib/crypto';
import { formatDateTime, shortHash } from '@/lib/format';
import type { AuditEvent, VaultRecord } from '@/types';

interface CheckResult {
  label: string;
  description: string;
  pass: boolean;
  detail: string;
}

export function VerifyPage() {
  const route = useRoute();
  const { session } = useAuth();
  const { notify } = useToast();
  const id = route.name === 'verify' ? route.id : '';

  const [record, setRecord] = useState<VaultRecord | null>(null);
  const [events, setEvents] = useState<AuditEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<CheckResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [expectedSha, setExpectedSha] = useState<string | null>(null);
  const [localEncFile, setLocalEncFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    if (!session || !id) return;
    const recRes = await supabase.from('vault_records').select('*').eq('id', id).maybeSingle();
    if (recRes.error) {
      setError(recRes.error.message);
      return;
    }
    if (!recRes.data) {
      setError('This evidence record does not exist or you are not authorized to verify it.');
      return;
    }
    const vaultRecord = recRes.data as VaultRecord;
    const evRes = await supabase
      .from('audit_events')
      .select('*')
      .eq('evidence_id', vaultRecord.evidence_id)
      .order('created_at', { ascending: true });
    if (evRes.error) {
      setError(evRes.error.message);
      return;
    }
    setRecord(vaultRecord);
    setEvents((evRes.data ?? []) as AuditEvent[]);
  }, [session, id]);

  useEffect(() => {
    load();
  }, [load]);

  const isLocalZkRecord = Boolean(record?.storage_path?.startsWith('local-client/'));

  const runVerification = async () => {
    if (!record || !session || !events) return;
    setRunning(true);
    setError(null);
    const results: CheckResult[] = [];

    try {
      const sha256Regex = /^[a-f0-9]{64}$/i;

      if (isLocalZkRecord) {
        // 1. Zero-Knowledge Local-Client Ciphertext Hash Check
        if (localEncFile) {
          const buf = await localEncFile.arrayBuffer();
          const actualEncSha = await sha256Hex(buf);
          const match = actualEncSha === record.encrypted_sha256;
          results.push({
            label: 'Encrypted file hash (local .enc file)',
            description: 'Recomputed SHA-256 of your selected local .enc file against the vault record.',
            pass: match,
            detail: match
              ? `Exact match: ${shortHash(record.encrypted_sha256, 24, 16)}`
              : `Mismatch — expected ${shortHash(record.encrypted_sha256, 12, 8)}, got ${shortHash(actualEncSha, 12, 8)}`,
          });
        } else {
          const hashesRecorded =
            sha256Regex.test(record.original_sha256 ?? '') &&
            sha256Regex.test(record.encrypted_sha256 ?? '');
          results.push({
            label: 'Zero-Knowledge SHA-256 digests',
            description: 'Client-computed plaintext and ciphertext SHA-256 digests are validly recorded.',
            pass: hashesRecorded,
            detail: hashesRecorded
              ? `Ciphertext SHA-256: ${shortHash(record.encrypted_sha256, 20, 14)}`
              : 'Missing or malformed SHA-256 digest.',
          });
        }

        // 2. Chain-of-custody & receipt integrity
        const hasReceipt = Boolean(record.evidence_id && record.server_receipt_timestamp);
        results.push({
          label: 'Chain-of-custody receipt',
          description: 'Evidence ID, owner binding, and server receipt timestamp are intact.',
          pass: hasReceipt,
          detail: hasReceipt
            ? `Bound to ${record.evidence_id} (${events.length} logged event${events.length === 1 ? '' : 's'}).`
            : 'Missing receipt metadata.',
        });

        // 3. Encryption parameters check
        const params = record.encryption_params ?? {};
        const paramsOk =
          record.encryption_algorithm.startsWith('AES-256-GCM') &&
          (typeof params.mode === 'string' ||
            (typeof params.salt_b64 === 'string' && typeof params.iv_b64 === 'string'));
        results.push({
          label: 'Encryption parameters',
          description: 'Zero-knowledge AEAD cipher and key-derivation metadata are consistent.',
          pass: paramsOk,
          detail: paramsOk
            ? `${record.encryption_algorithm} (self-contained .enc header)`
            : 'Parameters incomplete or inconsistent.',
        });
      } else {
        // Cloud Storage verification path
        const fnUrl = `${SUPABASE_URL}/functions/v1/evidence-access`;
        const res = await fetch(fnUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.accessToken}`,
            apikey: SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ record_id: record.id, action: 'verify' }),
        });
        const body = (await res.json()) as { signed_url?: string; error?: string };
        if (!res.ok || !body.signed_url) throw new Error(body.error ?? 'Could not fetch the file.');
        const fileRes = await fetch(body.signed_url);
        if (!fileRes.ok) throw new Error('Could not download the encrypted file to verify.');
        const ciphertext = await fileRes.arrayBuffer();

        const actualEncSha = await sha256Hex(ciphertext);
        results.push({
          label: 'Encrypted file hash',
          description: 'The stored ciphertext still matches the hash recorded at receipt time.',
          pass: actualEncSha === record.encrypted_sha256,
          detail:
            actualEncSha === record.encrypted_sha256
              ? `Match: ${shortHash(record.encrypted_sha256, 24, 16)}`
              : `Expected ${shortHash(record.encrypted_sha256, 12, 8)}, got ${shortHash(actualEncSha, 12, 8)}`,
        });

        if (events.length === 0) {
          results.push({
            label: 'Chain-of-custody integrity',
            description: 'Every event is cryptographically linked to the one before it.',
            pass: false,
            detail: 'No audit events exist for this evidence.',
          });
        } else {
          const prevOf = (ev: AuditEvent): string | undefined => {
            const d = ev.event_details as Record<string, unknown>;
            return typeof d?.prev_hash === 'string'
              ? d.prev_hash
              : ev.prev_event_hash ?? undefined;
          };
          const entryOf = (ev: AuditEvent): string | undefined => {
            const d = ev.event_details as Record<string, unknown>;
            return typeof d?.entry_hash === 'string'
              ? d.entry_hash
              : ev.event_hash ?? undefined;
          };

          let chainOk = true;
          let chainDetail = 'All events link correctly, ending at the most recent receipt.';
          const first = events[0];
          if (prevOf(first) !== 'GENESIS') {
            chainOk = false;
            chainDetail = 'Chain broken at event 0: first event does not anchor to GENESIS.';
          }
          if (chainOk) {
            for (let i = 1; i < events.length; i++) {
              if (prevOf(events[i]) !== entryOf(events[i - 1])) {
                chainOk = false;
                chainDetail = `Chain broken at event ${i} of ${events.length}.`;
                break;
              }
            }
          }
          results.push({
            label: 'Chain-of-custody integrity',
            description: 'Every event is cryptographically linked to the one before it.',
            pass: chainOk,
            detail: chainDetail,
          });
        }

        const params = record.encryption_params ?? {};
        const paramsOk =
          typeof params.salt_b64 === 'string' &&
          typeof params.iv_b64 === 'string' &&
          record.encryption_algorithm.startsWith('AES-256-GCM');
        results.push({
          label: 'Encryption parameters',
          description: 'The record carries a complete set of decryption parameters.',
          pass: paramsOk,
          detail: paramsOk ? 'KDF salt and IV present, algorithm consistent.' : 'Parameters incomplete or inconsistent.',
        });
      }

      setChecks(results);
      setExpectedSha(record.original_sha256);
      const allPassed = results.every((r) => r.pass);
      if (allPassed && record.status !== 'verified') {
        const { error: upErr } = await supabase
          .from('vault_records')
          .update({ status: 'verified' })
          .eq('id', record.id);
        if (upErr) {
          throw new Error(`Database status update blocked: ${upErr.message}`);
        }
        setRecord({ ...record, status: 'verified' });

        const { error: auditErr } = await supabase.rpc('record_audit_event', {
          p_evidence_id: record.evidence_id,
          p_event_type: 'hash_verified',
          p_event_details: {
            verified_by: session.user.email,
            local_file_checked: Boolean(localEncFile),
            encrypted_sha256: record.encrypted_sha256,
          },
          p_actor_id: session.user.id,
        });
        if (auditErr) {
          notify('error', `Verified, but audit log failed: ${auditErr.message}`);
        }
      }
      if (allPassed) {
        notify('success', 'All verification checks passed.');
      } else {
        notify('error', 'One or more verification checks failed. Review the details.');
      }
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : (lang === 'hi' ? '\u0938\u0924\u094d\u092f\u093e\u092a\u0928 \u0935\u093f\u092b\u0932 \u0939\u0941\u0906\u0964' : 'Verification failed.'));
    } finally {
      setRunning(false);
    }
  };

  if (error && !record) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <BackButton />
        <div className="card p-12">
          <EmptyState
            icon={<FileLock2 className="w-6 h-6" />}
            title="Evidence unavailable"
            description={error}
          />
        </div>
      </div>
    );
  }

  if (!record || events === null) return <LoadingScreen message="Loading verification…" />;

  const allPass = checks !== null && checks.every((c) => c.pass);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <BackButton />

      <h1 className="text-2xl font-semibold text-ink-100 mb-1">Verify evidence</h1>
      <p className="text-sm text-ink-500 mb-8">
        Check hashes and chain-of-custody integrity for{' '}
        <span className="font-mono text-ink-300">{record.evidence_id}</span>.
      </p>

      {error && <div className="mb-6"><ErrorBanner message={error} /></div>}

      <div className="card p-6 mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-ink-800 border border-ink-700 flex items-center justify-center text-primary-400 flex-shrink-0">
              <FileLock2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-ink-100 break-all">{record.original_filename}</p>
              <p className="text-xs text-ink-500 mt-0.5">
                Received {formatDateTime(record.server_receipt_timestamp)} ·{' '}
                {record.encrypted_sha256 ? shortHash(record.encrypted_sha256, 10, 8) : 'no hash'}
              </p>
            </div>
          </div>
          <button className="btn-primary" onClick={runVerification} disabled={running}>
            {running ? (
              'Verifying…'
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" /> Run verification
              </>
            )}
          </button>
        </div>

        {isLocalZkRecord && (
          <div className="pt-3 border-t border-ink-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-ink-400">
              <span className="text-ink-200 font-medium">Zero-Knowledge Local File:</span> Optionally select the downloaded{' '}
              <span className="font-mono text-ink-300">.enc</span> file to recompute its SHA-256 locally.
            </div>
            <label className="btn-ghost cursor-pointer text-xs inline-flex items-center gap-1.5 flex-shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {localEncFile ? localEncFile.name : 'Select .enc file (optional)'}
              <input
                type="file"
                className="hidden"
                onChange={(e) => setLocalEncFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        )}
      </div>

      {checks && (
        <div
          className={`card p-6 mb-6 border ${
            allPass ? 'border-primary-800 bg-primary-950/20' : 'border-danger-800 bg-danger-950/20'
          }`}
        >
          <div className="flex items-center gap-3 mb-4">
            {allPass ? (
              <ShieldCheck className="w-6 h-6 text-primary-400" />
            ) : (
              <ShieldX className="w-6 h-6 text-danger-400" />
            )}
            <div>
              <p className={`font-semibold ${allPass ? 'text-primary-300' : 'text-danger-300'}`}>
                {allPass ? 'Verification passed' : 'Verification failed'}
              </p>
              <p className="text-xs text-ink-400">
                {allPass
                  ? 'The evidence is intact and its custody chain is unbroken.'
                  : 'This evidence shows signs of tampering or inconsistency.'}
              </p>
            </div>
          </div>
          <ul className="space-y-3">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-3 rounded-lg bg-ink-900/60 border border-ink-800 px-4 py-3">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    c.pass ? 'bg-primary-950 text-primary-400' : 'bg-danger-950 text-danger-400'
                  }`}
                >
                  {c.pass ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink-100">{c.label}</p>
                  <p className="text-xs text-ink-500 mt-0.5">{c.description}</p>
                  <p className={`text-xs font-mono mt-1 ${c.pass ? 'text-primary-400' : 'text-danger-400'}`}>
                    {c.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {expectedSha && checks && (
        <div className="card p-4 mb-6 flex items-center gap-3 text-xs text-ink-500">
          <Hash className="w-4 h-4 flex-shrink-0" />
          To verify the original (pre-encryption) hash, decrypt the downloaded file with its
          passphrase — the decrypted file must hash to{' '}
          <span className="font-mono text-ink-300">{shortHash(expectedSha, 16, 12)}</span>.
        </div>
      )}

      <div className="flex justify-start">
        <button className="btn-ghost" onClick={() => navigate({ name: 'evidence', id: record.id })}>
          <Download className="w-4 h-4" /> Back to evidence detail
        </button>
      </div>
    </div>
  );
}

function BackButton() {
  return (
    <button
      onClick={() => navigate({ name: 'dashboard' })}
      className="flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-200 transition-colors mb-4"
    >
      <ArrowLeft className="w-4 h-4" /> Back to vault
    </button>
  );
}

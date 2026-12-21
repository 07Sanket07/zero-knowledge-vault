import { usePreferences } from "@/context/PreferencesContext";
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ShieldCheck,
  FileLock2,
  Clock,
  Globe,
  Fingerprint,
} from 'lucide-react';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '@/lib/supabase';
import { navigate, useRoute } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Badge, ErrorBanner, LoadingScreen, EmptyState } from '@/components/ui';
import { StatusBadge } from '@/pages/DashboardPage';
import { formatBytes, formatDateTime, shortHash } from '@/lib/format';
import type { AuditEvent, VaultRecord } from '@/types';

export function EvidenceDetailPage() {
  const { lang } = usePreferences();
  const route = useRoute();
  const { session } = useAuth();
  const { notify } = useToast();
  const id = route.name === 'evidence' ? route.id : '';

  const [record, setRecord] = useState<VaultRecord | null>(null);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const load = useCallback(async () => {
    if (!session || !id) return;
    const [recRes, evRes] = await Promise.all([
      supabase.from('vault_records').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('audit_events')
        .select('*')
        .eq('evidence_id', id)
        .order('server_timestamp', { ascending: false }),
    ]);
    if (recRes.error) {
      setError(recRes.error.message);
      setRecord(null);
      return;
    }
    if (!recRes.data) {
      setError('This evidence record does not exist or you are not authorized to view it.');
      setRecord(null);
      return;
    }
    setRecord(recRes.data as VaultRecord);
    setEvents((evRes.data ?? []) as AuditEvent[]);
  }, [session, id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDownload = async () => {
    if (!record || !session) return;
    setDownloading(true);
    try {
      if (record.storage_path?.startsWith('local-client/')) {
        const certificate = {
          certificate_type: 'Zero-Knowledge Forensic Evidence Receipt',
          exported_at: new Date().toISOString(),
          exported_by: session.user.email,
          evidence_id: record.evidence_id,
          status: record.status,
          file_metadata: {
            original_filename: record.original_filename,
            file_size_bytes: record.file_size,
            declared_media_type: record.declared_media_type,
            storage_model: 'local-client (zero-knowledge; ciphertext retained on client device)',
          },
          cryptographic_integrity: {
            encryption_algorithm: record.encryption_algorithm,
            format_version: record.format_version,
            original_sha256: record.original_sha256,
            encrypted_sha256: record.encrypted_sha256,
            encryption_params: record.encryption_params,
          },
          capture_context: {
            device_timestamp: record.device_timestamp,
            server_receipt_timestamp: record.server_receipt_timestamp,
            client_ip: record.client_ip,
            gps_lat: record.gps_lat,
            gps_lng: record.gps_lng,
            gps_accuracy: record.gps_accuracy,
            gps_status: record.gps_status,
          },
          chain_of_custody: events ?? [],
        };

        const blob = new Blob([JSON.stringify(certificate, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${record.evidence_id}-forensic-certificate.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        const { error: auditErr } = await supabase.rpc('record_audit_event', {
          p_evidence_id: record.evidence_id,
          p_event_type: 'accessed',
          p_event_details: {
            action: 'forensic_certificate_exported',
            exported_by: session.user.email,
          },
          p_actor_id: session.user.id,
        });
        if (auditErr) {
          notify('error', `Certificate exported, but audit log failed: ${auditErr.message}`);
        }

        notify('success', 'Downloaded Forensic Evidence Certificate (JSON). Ciphertext remains local-only.');
        load();
        return;
      }

      const fnUrl = `${SUPABASE_URL}/functions/v1/evidence-access`;
      const res = await fetch(fnUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.accessToken}`,
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ record_id: record.id, action: 'access' }),
      });
      const body = (await res.json()) as { signed_url?: string; error?: string };
      if (!res.ok || !body.signed_url) {
        throw new Error(body.error ?? 'Could not get a download link.');
      }
      const fileRes = await fetch(body.signed_url);
      if (!fileRes.ok) throw new Error('The download link expired. Try again.');
      const blob = await fileRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${record.original_filename}.encrypted`;
      a.click();
      URL.revokeObjectURL(url);
      notify('success', 'Encrypted file downloaded. Verification can check its integrity.');
      load();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : (lang === 'hi' ? '\u0921\u093e\u0909\u0928\u0932\u094b\u0921 \u0935\u093f\u092b\u0932 \u0939\u0941\u0906\u0964' : 'Download failed.'));
    } finally {
      setDownloading(false);
    }
  };

  if (error && !record) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <BackButton />
        <div className="card p-12">
          <EmptyState
            icon={<FileLock2 className="w-6 h-6" />}
            title={lang === 'hi' ? '\u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0909\u092a\u0932\u092c\u094d\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948' : 'Evidence unavailable'}
            description={error}
          />
        </div>
      </div>
    );
  }

  if (!record) return <LoadingScreen message="Loading evidence…" />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <BackButton />

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-lg bg-ink-800 border border-ink-700 flex items-center justify-center text-primary-400 flex-shrink-0">
            <FileLock2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-ink-100 break-all">
              {record.original_filename}
            </h1>
            <div className="flex items-center gap-3 mt-1.5">
              <StatusBadge status={record.status} />
              <span className="text-xs font-mono text-ink-500">{record.evidence_id}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn-secondary"
            onClick={() => navigate({ name: 'verify', id: record.id })}
          >
            <ShieldCheck className="w-4 h-4" /> {lang === 'hi' ? '\u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924 \u0915\u0930\u0947\u0902' : 'Verify'}
          </button>
          <button className="btn-primary" onClick={handleDownload} disabled={downloading}>
            <Download className="w-4 h-4" /> {downloading ? 'Preparing…' : 'Download'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Section title={lang === 'hi' ? '\u092b\u093c\u093e\u0907\u0932' : 'File'}>
          <Row label={lang === 'hi' ? '\u092b\u093c\u093e\u0907\u0932 \u0915\u093e \u0928\u093e\u092e' : 'Filename'} value={record.original_filename} mono />
          <Row label={lang === 'hi' ? '\u0906\u0915\u093e\u0930' : 'Size'} value={formatBytes(record.file_size)} />
          <Row label={lang === 'hi' ? '\u092e\u0940\u0921\u093f\u092f\u093e \u092a\u094d\u0930\u0915\u093e\u0930' : 'Media type'} value={record.declared_media_type} mono />
          <Row label={lang === 'hi' ? '\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928' : 'Encryption'} value={record.encryption_algorithm} mono />
          <Row label={lang === 'hi' ? '\u092b\u093c\u0949\u0930\u094d\u092e\u0947\u091f \u0935\u0930\u094d\u091c\u0928' : 'Format version'} value={`v${record.format_version}`} />
        </Section>

        <Section title={lang === 'hi' ? '\u0905\u0916\u0902\u0921\u0924\u093e' : 'Integrity'}>
          <Row
            label={lang === 'hi' ? '\u092e\u0942\u0932 SHA-256' : 'Original SHA-256'}
            value={record.original_sha256}
            mono
            hint={shortHash(record.original_sha256)}
          />
          <Row
            label={lang === 'hi' ? '\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u091f\u0947\u0921 SHA-256' : 'Encrypted SHA-256'}
            value={record.encrypted_sha256}
            mono
            hint={shortHash(record.encrypted_sha256)}
          />
        </Section>

        <Section title={lang === 'hi' ? '\u091f\u093e\u0907\u092e\u0938\u094d\u091f\u0948\u0902\u092a' : 'Timestamps'}>
          <Row
            label={lang === 'hi' ? '\u0938\u0930\u094d\u0935\u0930 \u092a\u093e\u0935\u0924\u0940' : 'Server receipt'}
            value={formatDateTime(record.server_receipt_timestamp)}
            icon={<Clock className="w-3.5 h-3.5" />}
          />
          <Row label={lang === 'hi' ? '\u0921\u093f\u0935\u093e\u0907\u0938 \u091f\u093e\u0907\u092e\u0938\u094d\u091f\u0948\u0902\u092a' : 'Device timestamp'} value={formatDateTime(record.device_timestamp)} />
          <Row label={lang === 'hi' ? '\u0930\u0947\u0915\u0949\u0930\u094d\u0921 \u092c\u0928\u093e\u092f\u093e \u0917\u092f\u093e' : 'Record created'} value={formatDateTime(record.created_at)} />
        </Section>

        <Section title={lang === 'hi' ? '\u0915\u0948\u092a\u094d\u091a\u0930 \u0938\u0902\u0926\u0930\u094d\u092d' : 'Capture context'}>
          <Row
            label={lang === 'hi' ? '\u0915\u094d\u0932\u093e\u0907\u0902\u091f IP (\u0926\u0930\u094d\u091c)' : 'Client IP (observed)'}
            value={record.client_ip ?? 'Not recorded'}
            icon={<Globe className="w-3.5 h-3.5" />}
          />
          <Row
            label={lang === 'hi' ? 'GPS \u0938\u094d\u0925\u093f\u0924\u093f' : 'GPS position'}
            value={
              record.gps_lat != null && record.gps_lng != null
                ? `${record.gps_lat.toFixed(6)}, ${record.gps_lng.toFixed(6)}${
                    record.gps_accuracy ? ` (±${record.gps_accuracy.toFixed(0)} m)` : ''
                  }`
                : (lang === 'hi' ? '\u0926\u0930\u094d\u091c \u0928\u0939\u0940\u0902' : 'Not recorded')
            }
          />
          <Row label={lang === 'hi' ? 'GPS \u0938\u094d\u0915\u094d\u0930\u093f\u092f\u0924\u093e / \u0938\u094d\u0925\u093f\u0924\u093f' : 'GPS status'} value={record.gps_status ?? '—'} />
        </Section>
      </div>

      <Section title={lang === 'hi' ? '\u091a\u0947\u0928-\u0911\u095e-\u0915\u0938\u094d\u091f\u0921\u0940' : 'Chain of custody'} className="mt-8">
        {events.length === 0 ? (
          <p className="text-sm text-ink-500 py-6">{lang === 'hi' ? '\u0907\u0938 \u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0915\u0947 \u0932\u093f\u090f \u0905\u092d\u0940 \u0915\u094b\u0908 \u0918\u091f\u0928\u093e \u0926\u0930\u094d\u091c \u0928\u0939\u0940\u0902 \u0939\u0948\u0964' : 'No events recorded for this evidence yet.'}</p>
        ) : (
          <ol className="relative border-l border-ink-800 ml-3 space-y-6 py-2">
            {events.map((ev) => (
              <li key={ev.id} className="ml-6">
                <span className="absolute -left-[7px] mt-1.5 w-3.5 h-3.5 rounded-full border-2 border-ink-950 bg-primary-500" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink-100">
                    {eventTypeLabel(ev.event_type, lang)}
                  </span>
                  <span className="text-xs text-ink-500">{formatDateTime(ev.server_timestamp)}</span>
                  {ev.signature_valid === false && (
                    <Badge variant="danger">{lang === 'hi' ? '\u0939\u0938\u094d\u0924\u093e\u0915\u094d\u0937\u0930 \u0905\u092e\u093e\u0928\u094d\u092f' : 'signature invalid'}</Badge>
                  )}
                </div>
                {ev.event_details && typeof ev.event_details === 'object' && Object.keys(ev.event_details).length > 0 && (
                  <p className="text-xs text-ink-500 mt-1 font-mono break-all">
                    {JSON.stringify(ev.event_details)}
                  </p>
                )}
                <p className="text-[10px] text-ink-600 mt-1 font-mono flex items-center gap-1">
                  <Fingerprint className="w-3 h-3" /> {shortHash(ev.event_hash, 16, 12)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </div>
  );
}

function BackButton() {
  const { lang } = usePreferences();
  return (
    <button
      onClick={() => navigate({ name: 'dashboard' })}
      className="flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-200 transition-colors mb-4"
    >
      <ArrowLeft className="w-4 h-4" /> {lang === 'hi' ? '\u0935\u0949\u0932\u094d\u091f \u092a\u0930 \u0935\u093e\u092a\u0938 \u091c\u093e\u090f\u0902' : 'Back to vault'}
    </button>
  );
}

function Section({
  title,
  children,
  className = '',
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <span className="section-title block mb-3">{title}</span>
      <div className="card divide-y divide-ink-800">{children}</div>
    </div>
  );
}

function Row({
  label,
  value,
  mono = false,
  hint,
  icon,
}: {
  label: string;
  value: string;
  mono?: boolean;
  hint?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <span className="text-xs text-ink-500 flex items-center gap-1.5 flex-shrink-0 pt-0.5">
        {icon}
        {label}
      </span>
      <span
        className={`text-sm text-ink-200 text-right break-all ${mono ? 'font-mono text-xs' : ''}`}
        title={mono ? value : undefined}
      >
        {hint ?? value}
      </span>
    </div>
  );
}

export function eventTypeLabel(t: string, lang: 'en' | 'hi' = 'en'): string {
  if (lang === 'hi') {
    const hiMap: Record<string, string> = {
      evidence_received: '\u0938\u093e\u0915\u094d\u0937\u094d\u092f \u092a\u094d\u0930\u093e\u092a\u094d\u0924 \u0939\u0941\u0906',
      encryption_completed: '\u090f\u0928\u094d\u0915\u094d\u0930\u093f\u092a\u094d\u0936\u0928 \u092a\u0942\u0930\u094d\u0923',
      file_uploaded: '\u092b\u093c\u093e\u0907\u0932 \u0905\u092a\u0932\u094b\u0921 \u0939\u0941\u0908',
      hash_verified: '\u0939\u0948\u0936 \u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924',
      evidence_accessed: '\u0938\u093e\u0915\u094d\u0937\u094d\u092f \u090f\u0915\u094d\u0938\u0947\u0938 \u0915\u093f\u092f\u093e \u0917\u092f\u093e',
      accessed: '\u090f\u0915\u094d\u0938\u0947\u0938 \u0915\u093f\u092f\u093e \u0917\u092f\u093e',
      decryption_performed: '\u0921\u093f\u0915\u094d\u0930\u093f\u092a\u094d\u091f \u0915\u093f\u092f\u093e \u0917\u092f\u093e',
      export_performed: '\u090f\u0915\u094d\u0938\u092a\u094b\u0930\u094d\u091f \u0915\u093f\u092f\u093e \u0917\u092f\u093e',
      report_generated: '\u0930\u093f\u092a\u094b\u0930\u094d\u091f \u092c\u0928\u093e\u0908 \u0917\u0908',
      access_denied: '\u090f\u0915\u094d\u0938\u0947\u0938 \u0905\u0938\u094d\u0935\u0940\u0915\u0943\u0924',
      verification_failed: '\u0938\u0924\u094d\u092f\u093e\u092a\u0928 \u0935\u093f\u092b\u0932',
      assignment_granted: '\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u0915\u094b \u090f\u0915\u094d\u0938\u0947\u0938 \u0926\u093f\u092f\u093e \u0917\u092f\u093e',
      assignment_revoked: '\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u0915\u093e \u090f\u0915\u094d\u0938\u0947\u0938 \u0930\u0926\u094d\u0926 \u0915\u093f\u092f\u093e \u0917\u092f\u093e',
    };
    if (hiMap[t]) return hiMap[t];
  }
  const map: Record<string, string> = {
    evidence_received: 'Evidence received',
    encryption_completed: 'Encryption completed',
    file_uploaded: 'File uploaded',
    hash_verified: 'Hash verified',
    evidence_accessed: 'Evidence accessed',
    accessed: 'Accessed',
    decryption_performed: 'Decrypted',
    export_performed: 'Exported',
    report_generated: 'Report generated',
    access_denied: 'Access denied',
    verification_failed: 'Verification failed',
    assignment_granted: 'Investigator access granted',
    assignment_revoked: 'Investigator access revoked',
  };
  return map[t] ?? t;
}

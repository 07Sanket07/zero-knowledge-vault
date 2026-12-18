import { useEffect, useState } from 'react';
import { usePreferences } from "@/context/PreferencesContext";
import {
  FileLock2,
  ChevronRight,
  Hash,
  CheckCircle2,
  BadgeCheck,
  Image as ImageIcon,
  FileText,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { Badge, EmptyState, LoadingScreen } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import type { VaultRecord } from '@/types';

function recordTimestamp(r: VaultRecord): string | null {
  const candidates = [r.server_receipt_timestamp, r.created_at];
  for (const c of candidates) {
    if (typeof c === 'string' && c && !Number.isNaN(new Date(c).getTime())) return c;
  }
  return null;
}

function shortHash(h: string | null): string {
  if (!h) return '—';
  return h.slice(0, 10) + '…' + h.slice(-8);
}

function getFileVisual(filename: string | null) {
  const cleanName = (filename || '').replace(/\.enc$/i, '');
  if (/\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(cleanName)) {
    return { Icon: ImageIcon, colorClass: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' };
  }
  if (/\.(pdf|docx?|txt|csv|xlsx?)$/i.test(cleanName)) {
    return { Icon: FileText, colorClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
  }
  return { Icon: FileLock2, colorClass: 'text-ink-400 bg-ink-800 border-ink-700' };
}

export function DashboardPage() {
  const { t } = usePreferences();
  const { session } = useAuth();
  const [records, setRecords] = useState<VaultRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data, error } = await supabase
        .from('vault_records')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        setError(error.message);
        setRecords([]);
      } else {
        setRecords((data ?? []) as VaultRecord[]);
      }
    })();
  }, [session]);

  if (!session) return <LoadingScreen />;
  if (records === null) return <LoadingScreen message="Loading forensic records…" />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-ink-100">{t("Admin Evidence Dashboard", "एडमिन साक्ष्य डैशबोर्ड")}</h1>
        <p className="text-sm text-ink-500 mt-1">
          {t("All encrypted file metadata submitted by normal users. Zero-knowledge: passwords and raw files are never stored.", "सामान्य उपयोगकर्ताओं द्वारा सबमिट किया गया सभी एन्क्रिप्टेड फ़ाइल मेटाडेटा। ज़ीरो-नॉलेज: पासवर्ड और मूल फ़ाइलें कभी संग्रहीत नहीं की जातीं।")}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard icon={FileLock2} label={t("Total records", "कुल रिकॉर्ड")} value={records.length} />
        <StatCard
          icon={CheckCircle2}
          label={t("Verified", "सत्यापित")}
          value={records.filter((r) => r.status === 'verified').length}
          accentClass="text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
        />
        <StatCard
          icon={Hash}
          label={t("Encrypted / Pending", "एन्क्रिप्टेड / लंबित")}
          value={records.filter((r) => r.status !== 'verified').length}
          accentClass="text-amber-400 bg-amber-500/10 border-amber-500/30"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-danger-800 bg-danger-950/40 px-4 py-3 text-sm text-danger-200 mb-6">
          {error}
        </div>
      )}

      {records.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<FileLock2 className="w-6 h-6" />}
            title="No evidence recorded yet"
            description="When normal users encrypt files using the Encrypt & Decrypt tool, their forensic metadata and SHA-256 hashes will appear here automatically."
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-ink-800">
            {records.map((r) => {
              const ownerEmail =
                typeof r.encryption_params?.owner_email === 'string'
                  ? r.encryption_params.owner_email
                  : r.owner_id;
              const { Icon: FileIcon, colorClass } = getFileVisual(r.original_filename);
              const isVerified = r.status === 'verified';

              return (
                <button
                  key={r.id}
                  onClick={() => navigate({ name: 'evidence', id: r.id })}
                  className="w-full flex items-center gap-4 px-4 py-4 hover:bg-ink-800/40 transition-colors text-left"
                >
                  <div className={`w-10 h-10 rounded-lg border flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                    <FileIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-ink-100 truncate">
                        {r.original_filename || 'untitled'}
                      </span>
                      {isVerified && (
                        <BadgeCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" aria-label={t("Verified", "सत्यापित")} />
                      )}
                      <StatusBadge status={r.status} />
                      <span className="text-[11px] text-ink-400 font-mono">
                        {r.encryption_algorithm}
                      </span>
                    </div>
                    <div className="text-xs text-ink-500 mt-1 font-mono flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>EID: {r.evidence_id}</span>
                      <span>User: {ownerEmail}</span>
                      <span>SHA: {shortHash(r.encrypted_sha256 || r.original_sha256)}</span>
                      <span>{recordTimestamp(r) ? formatDateTime(recordTimestamp(r)) : 'Date unavailable'}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-600 flex-shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accentClass = 'text-primary-400 bg-ink-800 border-ink-700',
}: {
  icon: typeof FileLock2;
  label: string;
  value: number;
  accentClass?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${accentClass}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <div className="text-2xl font-semibold text-ink-100">{value}</div>
          <div className="text-xs text-ink-500">{label}</div>
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
    verified: 'success',
    received: 'info',
    encrypted: 'info',
    uploaded: 'info',
    accessed: 'warning',
    exported: 'warning',
    denied: 'danger',
    failed: 'danger',
  };
  return (
    <Badge variant={map[status] ?? 'neutral'}>
      {status === 'verified' ? (
        <span className="inline-flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          verified
        </span>
      ) : (
        status
      )}
    </Badge>
  );
}

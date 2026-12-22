import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePreferences } from "@/context/PreferencesContext";
import { FileClock, ChevronRight, Link2, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { Badge, EmptyState, ErrorBanner, LoadingScreen } from '@/components/ui';
import { eventTypeLabel } from '@/pages/EvidenceDetailPage';
import { formatDateTime, shortHash } from '@/lib/format';
import type { AuditEvent, VaultRecord } from '@/types';

export function AuditPage() {
  const { t, lang } = usePreferences();
  const { session } = useAuth();
  const [events, setEvents] = useState<AuditEvent[] | null>(null);
  const [records, setRecords] = useState<Record<string, VaultRecord>>({});
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    const userId = session?.user.id;
    if (!userId) return;
    const evRes = await supabase
      .from('audit_events')
      .select('*')
      .order('server_timestamp', { ascending: false })
      .limit(200);
    if (evRes.error) {
      setError(evRes.error.message);
      setEvents([]);
      return;
    }
    const evs = (evRes.data ?? []) as AuditEvent[];
    setEvents(evs);

    const evidenceIds = [...new Set(evs.map((e) => e.evidence_id).filter((x): x is string => !!x))];
    if (evidenceIds.length > 0) {
      const recRes = await supabase
        .from('vault_records')
        .select('id, evidence_id, original_filename')
        .in('evidence_id', evidenceIds);
      if (!recRes.error && recRes.data) {
        const map: Record<string, VaultRecord> = {};
        for (const r of recRes.data as VaultRecord[]) map[r.evidence_id] = r;
        setRecords(map);
      }
    }
  }, [session?.user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!events) return [];
    if (filter === 'all') return events;
    return events.filter((e) => e.evidence_id !== null);
  }, [events, filter]);

  if (!session) return <LoadingScreen />;
  if (events === null) return <LoadingScreen message="Loading audit trail…" />;

  return (
    <div className="animate-zk-fade-up max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-semibold text-ink-100 mb-1">{t("Audit trail", "\u0911\u0921\u093f\u091f \u091f\u094d\u0930\u0947\u0932")}</h1>
      <p className="text-sm text-ink-500 mb-8">
        {lang === 'hi'
          ? '\u091c\u093f\u0928 \u0938\u093e\u0915\u094d\u0937\u094d\u092f\u094b\u0902 \u0915\u0947 \u0938\u094d\u0935\u093e\u092e\u0940 \u0906\u092a \u0939\u0948\u0902 \u092f\u093e \u091c\u093f\u0928\u0915\u0940 \u091c\u093e\u0901\u091a \u0915\u0947 \u0932\u093f\u090f \u0906\u092a \u0905\u0927\u093f\u0915\u0943\u0924 \u0939\u0948\u0902, \u0909\u0928\u0915\u0940 \u091a\u0947\u0928-\u0911\u095e-\u0915\u0938\u094d\u091f\u0921\u0940 \u0918\u091f\u0928\u093e\u090f\u0901\u0964 \u092a\u094d\u0930\u0924\u094d\u092f\u0947\u0915 \u0918\u091f\u0928\u093e \u092a\u093f\u091b\u0932\u0947 \u0938\u0947 \u0939\u0948\u0936 \u0926\u094d\u0935\u093e\u0930\u093e \u091c\u0941\u0921\u093c\u0940 \u0939\u0948\u0964'
          : 'Chain-of-custody events for evidence you own or are authorized to investigate. Each event is hash-linked to the one before it.'}
      </p>

      {error && <div className="mb-6"><ErrorBanner message={error} /></div>}

      <div className="flex items-center gap-2 mb-6">
        {[
          { key: 'all', label: t("All events", "\u0938\u092d\u0940 \u0918\u091f\u0928\u093e\u090f\u0901") },
          { key: 'evidence', label: t("Evidence only", "\u0915\u0947\u0935\u0932 \u0938\u093e\u0915\u094d\u0937\u094d\u092f") },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              filter === tab.key
                ? 'bg-ink-800 text-ink-100 border border-ink-700'
                : 'text-ink-400 hover:text-ink-200 border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12">
          <EmptyState
            icon={<FileClock className="w-6 h-6" />}
            title={lang === 'hi' ? '\u0905\u092d\u0940 \u0915\u094b\u0908 \u0911\u0921\u093f\u091f \u0918\u091f\u0928\u093e \u0928\u0939\u0940\u0902 \u0939\u0948' : 'No audit events yet'}
            description={lang === 'hi' ? '\u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0905\u092a\u0932\u094b\u0921, \u090f\u0915\u094d\u0938\u0947\u0938 \u0914\u0930 \u0938\u0924\u094d\u092f\u093e\u092a\u093f\u0924 \u0939\u094b\u0928\u0947 \u092a\u0930 \u0918\u091f\u0928\u093e\u090f\u0901 \u0926\u0930\u094d\u091c \u0915\u0940 \u091c\u093e\u0924\u0940 \u0939\u0948\u0902\u0964' : 'Events are recorded as evidence is uploaded, accessed, and verified. Upload evidence to start the trail.'}
            action={
              <button className="btn-primary" onClick={() => navigate({ name: 'upload' })}>
                {lang === 'hi' ? '\u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0905\u092a\u0932\u094b\u0921 \u0915\u0930\u0947\u0902' : 'Upload evidence'}
              </button>
            }
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-ink-800">
            {filtered.map((ev) => {
              const rec = ev.evidence_id ? records[ev.evidence_id] : undefined;
              const broken =
                ev.prev_event_hash === null && ev.event_type !== 'evidence_received' && ev.evidence_id !== null && events.some(
                  (o) => o.evidence_id === ev.evidence_id && o.server_timestamp < ev.server_timestamp
                );
              return (
                <button
                  key={ev.id}
                  onClick={() =>
                    rec && navigate({ name: 'evidence', id: rec.id })
                  }
                  className="w-full flex items-center gap-4 px-4 py-4 hover:bg-ink-800/40 transition-colors text-left disabled:cursor-default"
                  disabled={!rec}
                >
                  <div className="w-10 h-10 rounded-lg bg-ink-800 border border-ink-700 flex items-center justify-center text-ink-400 flex-shrink-0">
                    <FileClock className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-ink-100">
                        {eventTypeLabel(ev.event_type, lang)}
                      </span>
                      {broken && (
                        <Badge variant="danger">
                          <ShieldAlert className="w-3 h-3" /> chain gap
                        </Badge>
                      )}
                      {ev.evidence_id ? (
                        <span className="text-xs font-mono text-ink-500">{ev.evidence_id}</span>
                      ) : (
                        <Badge variant="neutral">account event</Badge>
                      )}
                    </div>
                    <div className="text-xs text-ink-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>{formatDateTime(ev.server_timestamp)}</span>
                      {rec && <span>{rec.original_filename}</span>}
                      <span className="font-mono flex items-center gap-1">
                        <Link2 className="w-3 h-3" />
                        {shortHash(ev.event_hash, 12, 8)}
                      </span>
                    </div>
                  </div>
                  {rec && <ChevronRight className="w-4 h-4 text-ink-600 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

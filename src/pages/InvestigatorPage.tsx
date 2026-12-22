import { useCallback, useEffect, useState } from 'react';
import { usePreferences } from "@/context/PreferencesContext";
import { ShieldAlert, Search, ChevronRight, ShieldCheck, Eye, Lock, UserPlus, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { accessController } from '@/lib/accessControl';
import { Badge, EmptyState, ErrorBanner, LoadingScreen } from '@/components/ui';
import { StatusBadge } from '@/pages/DashboardPage';
import { formatDateTime, shortHash } from '@/lib/format';
import type { InvestigatorAssignment, VaultRecord } from '@/types';

export function InvestigatorPage() {
  const { t, lang } = usePreferences();
  const { session, role } = useAuth();
  const hasAccess = accessController.isForensicStaff(session?.user.email, role);

  if (!hasAccess) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="card p-8 border-danger-700/40">
          <EmptyState
            icon={<ShieldAlert className="w-6 h-6 text-danger-400" />}
            title={lang === 'hi' ? '\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u090f\u0915\u094d\u0938\u0947\u0938 \u0906\u0935\u0936\u094d\u092f\u0915' : 'Investigator access required'}
            description={t("This area is restricted to accounts with the investigator role. Your account does not have that role. Investigator access must be granted by an administrator — it cannot be self-assigned.", "\u092f\u0939 \u0915\u094d\u0937\u0947\u0924\u094d\u0930 \u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u092d\u0942\u092e\u093f\u0915\u093e \u0935\u093e\u0932\u0947 \u0916\u093e\u0924\u094b\u0902 \u0915\u0947 \u0932\u093f\u090f \u0938\u0940\u092e\u093f\u0924 \u0939\u0948\u0964 \u0905\u0928\u0941\u092e\u0924\u093f \u092a\u094d\u0930\u0936\u093e\u0938\u0915 \u0926\u094d\u0935\u093e\u0930\u093e \u0939\u0940 \u0926\u0940 \u091c\u093e \u0938\u0915\u0924\u0940 \u0939\u0948\u0964")}
          />
        </div>
      </div>
    );
  }

  return <AssignedEvidence />;
}

function AssignedEvidence() {
  const { t, lang } = usePreferences();
  const { session, role } = useAuth();
  const { notify } = useToast();
  const isAdmin = accessController.isAdmin(session?.user.email, role);

  const [assignments, setAssignments] = useState<InvestigatorAssignment[] | null>(null);
  const [records, setRecords] = useState<Record<string, VaultRecord>>({});
  const [allRecords, setAllRecords] = useState<VaultRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [targetInvestigatorId, setTargetInvestigatorId] = useState('');
  const [targetEvidenceId, setTargetEvidenceId] = useState('');
  const [granting, setGranting] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    setError(null);

    let query = supabase
      .from('investigator_assignments')
      .select('*')
      .is('revoked_at', null)
      .order('granted_at', { ascending: false });

    if (!isAdmin) {
      query = query.eq('investigator_id', session.user.id);
    }

    const aRes = await query;
    if (aRes.error) {
      setError(aRes.error.message);
      setAssignments([]);
      return;
    }
    const list = (aRes.data ?? []) as InvestigatorAssignment[];
    setAssignments(list);

    const evidenceIds = list
      .map((a) => a.evidence_id)
      .filter((x): x is string => !!x);

    if (evidenceIds.length > 0) {
      const rRes = await supabase
        .from('vault_records')
        .select('*')
        .in('evidence_id', evidenceIds);
      if (!rRes.error && rRes.data) {
        const map: Record<string, VaultRecord> = {};
        for (const r of rRes.data as VaultRecord[]) map[r.evidence_id] = r;
        setRecords(map);
      }
    }

    if (isAdmin) {
      const ownRes = await supabase
        .from('vault_records')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!ownRes.error && ownRes.data) {
        setAllRecords(ownRes.data as VaultRecord[]);
      }
    }
  }, [session, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetInvestigatorId.trim() || !targetEvidenceId.trim()) return;
    setGranting(true);
    const { error: rpcErr } = await supabase.rpc('grant_investigator', {
      p_investigator_id: targetInvestigatorId.trim(),
      p_evidence_id: targetEvidenceId.trim(),
      p_scope: null,
    });
    setGranting(false);
    if (rpcErr) {
      notify('error', rpcErr.message);
      return;
    }
    notify('success', `Assigned ${targetEvidenceId.trim()} to investigator.`);
    setTargetInvestigatorId('');
    setTargetEvidenceId('');
    load();
  };

  const handleRevoke = async (assignmentId: string) => {
    const { error: rpcErr } = await supabase.rpc('revoke_investigator', {
      p_assignment_id: assignmentId,
    });
    if (rpcErr) {
      notify('error', rpcErr.message);
      return;
    }
    notify('success', 'Investigator access revoked and logged.');
    load();
  };

  if (!session) return <LoadingScreen />;
  if (assignments === null) return <LoadingScreen message="Loading forensic assignments…" />;

  const directAssignments = assignments.filter((a) => a.evidence_id);
  const scopedOnly = assignments.filter((a) => !a.evidence_id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-accent-950/80 border border-accent-500/35 text-accent-300 text-xs font-mono mb-2">
            <Eye className="w-3.5 h-3.5" /> {t("FORENSIC CLEARANCE:", "\u092b\u093c\u0949\u0930\u0947\u0902\u0938\u093f\u0915 \u0915\u094d\u0932\u093f\u092f\u0930\u0947\u0902\u0938:")} {(role ?? (isAdmin ? 'admin' : 'guest')).toUpperCase()}
          </div>
          <h1 className="text-2xl font-bold text-ink-50 tracking-tight">{t("Investigator Command Console", "\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u0915\u092e\u093e\u0902\u0921 \u0915\u0902\u0938\u094b\u0932")}</h1>
          <p className="text-sm text-ink-400 mt-1">
            {t("Exhibits explicitly assigned for chain-of-custody review. Every inspection is cryptographically logged.", "\u091a\u0947\u0928-\u0911\u092b\u093c-\u0915\u0938\u094d\u091f\u0921\u0940 \u0938\u092e\u0940\u0915\u094d\u0937\u093e \u0915\u0947 \u0932\u093f\u090f \u0938\u094d\u092a\u0937\u094d\u091f \u0930\u0942\u092a \u0938\u0947 \u0938\u094c\u0902\u092a\u0947 \u0917\u090f \u0938\u093e\u0915\u094d\u0937\u094d\u092f\u0964 \u092a\u094d\u0930\u0924\u094d\u092f\u0947\u0915 \u091c\u093e\u0901\u091a \u0915\u094d\u0930\u093f\u092a\u094d\u091f\u094b\u0917\u094d\u0930\u093e\u092b\u093c\u093f\u0915 \u0930\u0942\u092a \u0938\u0947 \u0932\u0949\u0917 \u0915\u0940 \u091c\u093e\u0924\u0940 \u0939\u0948\u0964")}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:min-w-[240px]">
          <div className="card px-4 py-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-ink-400">{t("Active Grants", "\u0938\u0915\u094d\u0930\u093f\u092f \u0905\u0928\u0941\u0926\u093e\u0928")}</div>
            <div className="text-xl font-bold font-mono text-accent-300 mt-0.5">{directAssignments.length}</div>
          </div>
          <div className="card px-4 py-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-ink-400">{t("Scope Grants", "\u0938\u094d\u0915\u094b\u092a \u0905\u0928\u0941\u0926\u093e\u0928")}</div>
            <div className="text-xl font-bold font-mono text-primary-400 mt-0.5">{scopedOnly.length}</div>
          </div>
        </div>
      </div>

      {isAdmin && (
        <form onSubmit={handleGrant} className="card p-5 border-l-4 border-l-cyan-500/70 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-cyan-500/15 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <UserPlus className="w-4 h-4 text-accent-400" />
            <span className="section-title">{t("Grant Investigator Access (Admin RPC)", "\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u090f\u0915\u094d\u0938\u0947\u0938 \u092a\u094d\u0930\u0926\u093e\u0928 \u0915\u0930\u0947\u0902 (\u090f\u0921\u092e\u093f\u0928 RPC)")}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="label" htmlFor="inv-uuid">{t("Investigator User UUID", "\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u0909\u092a\u092f\u094b\u0917\u0915\u0930\u094d\u0924\u093e UUID")}</label>
              <input
                id="inv-uuid"
                type="text"
                className="input font-mono text-xs"
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                value={targetInvestigatorId}
                onChange={(e) => setTargetInvestigatorId(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="inv-ev-id">{t("Evidence ID", "\u0938\u093e\u0915\u094d\u0937\u094d\u092f ID")}</label>
              {allRecords.length > 0 ? (
                <select
                  id="inv-ev-id"
                  className="input font-mono text-xs"
                  value={targetEvidenceId}
                  onChange={(e) => setTargetEvidenceId(e.target.value)}
                  required
                >
                  <option value="">{t("Select exhibit…", "\u0938\u093e\u0915\u094d\u0937\u094d\u092f \u091a\u0941\u0928\u0947\u0902…")}</option>
                  {allRecords.map((r) => (
                    <option key={r.id} value={r.evidence_id}>
                      {r.evidence_id} — {r.original_filename}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="inv-ev-id"
                  type="text"
                  className="input font-mono text-xs"
                  placeholder="EV-2026-XXXXXXXX"
                  value={targetEvidenceId}
                  onChange={(e) => setTargetEvidenceId(e.target.value)}
                  required
                />
              )}
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={granting} className="btn-primary w-full">
                {granting ? t("Assigning…", "\u0938\u094c\u0902\u092a\u093e \u091c\u093e \u0930\u0939\u093e \u0939\u0948…") : t("Assign Exhibit", "\u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0938\u094c\u0902\u092a\u0947\u0902")}
              </button>
            </div>
          </div>
        </form>
      )}

      {error && <div className="mb-6"><ErrorBanner message={error} /></div>}

      {assignments.length === 0 ? (
        <div className="card p-12">
          <EmptyState
            icon={<Search className="w-6 h-6 text-accent-400" />}
            title={lang === 'hi' ? '\u0905\u092d\u0940 \u0915\u094b\u0908 \u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0938\u094c\u0902\u092a\u093e \u0928\u0939\u0940\u0902 \u0917\u092f\u093e \u0939\u0948' : 'No assigned evidence yet'}
            description={t("When an administrator assigns evidence to an investigator account, it will appear here. Assignments are recorded in the immutable audit trail.", "\u091c\u092c \u092a\u094d\u0930\u0936\u093e\u0938\u0915 \u0915\u093f\u0938\u0940 \u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e \u0915\u094b \u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0938\u094c\u0902\u092a\u0924\u093e \u0939\u0948, \u0924\u094b \u0935\u0939 \u092f\u0939\u093e\u0902 \u0926\u093f\u0916\u0947\u0917\u093e\u0964")}
          />
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-100/80 dark:bg-slate-900/[0.03] dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
              <span className="section-title flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-accent-400" /> {t("Assigned Evidence Docket", "\u0938\u094c\u0902\u092a\u0940 \u0917\u0908 \u0938\u093e\u0915\u094d\u0937\u094d\u092f \u0938\u0942\u091a\u0940")}
              </span>
              <span className="text-xs font-mono text-ink-400">{directAssignments.length} {t("active", "\u0938\u0915\u094d\u0930\u093f\u092f")}</span>
            </div>
            <div className="divide-y divide-accent-500/15">
              {directAssignments.map((a) => {
                const rec = records[a.evidence_id as string];
                return (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 px-5 py-4 hover:bg-accent-950/30 transition-colors"
                  >
                    <button
                      onClick={() => rec && navigate({ name: 'evidence', id: rec.id })}
                      className="flex-1 flex items-center gap-4 text-left min-w-0 group"
                      disabled={!rec}
                    >
                      <div className="w-10 h-10 rounded-lg bg-accent-950/70 border border-accent-500/35 flex items-center justify-center text-accent-300 group-hover:border-accent-400 flex-shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-sm font-semibold text-ink-100 group-hover:text-accent-200 truncate">
                            {rec ? rec.original_filename : a.evidence_id}
                          </span>
                          {rec && <StatusBadge status={rec.status} />}
                        </div>
                        <div className="text-xs text-ink-400 mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                          <span className="font-mono text-accent-300/90">{a.evidence_id}</span>
                          <span>{lang === 'hi' ? '\u091c\u093e\u0901\u091a\u0915\u0930\u094d\u0924\u093e: ' : 'Investigator: '}<span className="font-mono">{a.investigator_id.slice(0, 8)}…</span></span>
                          <span>{lang === 'hi' ? '\u092a\u094d\u0930\u0926\u0924\u094d\u0924 ' : 'Granted '}{formatDateTime(a.granted_at)}</span>
                          {rec && (
                            <span className="font-mono text-primary-300/90">
                              SHA-256: {shortHash(rec.original_sha256, 8, 6)}
                            </span>
                          )}
                        </div>
                      </div>
                      {rec && <ChevronRight className="w-4 h-4 text-accent-400/70 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />}
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(a.id)}
                        title={t("Revoke assignment", "\u0905\u0938\u093e\u0907\u0928\u092e\u0947\u0902\u091f \u0930\u0926\u094d\u0926 \u0915\u0930\u0947\u0902")}
                        className="btn-danger px-2.5 py-1.5 text-xs flex-shrink-0"
                      >
                        <XCircle className="w-3.5 h-3.5" /> {t("Revoke", "\u0930\u0926\u094d\u0926 \u0915\u0930\u0947\u0902")}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {scopedOnly.length > 0 && (
            <div className="card p-5 border-l-4 border-l-cyan-500/70 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-cyan-500/15 mt-5">
              <span className="section-title block mb-3">{lang === 'hi' ? '\u0938\u094d\u0915\u094b\u092a-\u0935\u094d\u092f\u093e\u092a\u0915 \u0915\u094d\u0932\u0940\u092f\u0930\u0947\u0902\u0938 \u0905\u0928\u0941\u092e\u0924\u093f\u092f\u093e\u0901' : 'Scope-wide clearance grants'}</span>
              <div className="flex flex-wrap gap-2">
                {scopedOnly.map((a) => (
                  <Badge key={a.id} variant="info">
                    {a.scope ?? 'scope'}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

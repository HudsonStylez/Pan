import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Mail,
  Receipt,
  ShieldAlert,
} from 'lucide-react';
import { apiFetch } from '../api.ts';
import {
  rubricCriteria,
  schoolRubricCriteria,
  virtualBank,
} from '../lib/sim/config.ts';
import {
  FinanceAlert,
  OfficialReceipt,
  TrackType,
  Winner,
} from '../types.ts';
import { AdminDashboard } from './AdminDashboard.tsx';
import { ReceiptModal } from './ReceiptModal.tsx';
import { ResilientImage } from './ResilientImage.tsx';

// ---------------------------------------------------------------------------
// Shared Types & Helpers
// ---------------------------------------------------------------------------

type RubricValues = Record<string, number>;

function buildDefaultRubric(track: string): RubricValues {
  const criteria = track === 'SCHOOL' ? schoolRubricCriteria : rubricCriteria;
  const init: RubricValues = {};
  for (const c of criteria) init[c.key] = 4;
  return init;
}

function computePreviewRubricTotal(track: string, r: RubricValues): number {
  const criteria = track === 'SCHOOL' ? schoolRubricCriteria : rubricCriteria;
  const sum = criteria.reduce((acc, c) => acc + (Number(r[c.key]) || 0), 0);
  return Math.round((sum / (criteria.length * 5)) * 100);
}

function getHasLowCriterion(track: string, r: RubricValues): boolean {
  const criteria = track === 'SCHOOL' ? schoolRubricCriteria : rubricCriteria;
  return criteria.some((c) => Number(r[c.key] || 0) <= 2);
}

// ---------------------------------------------------------------------------
// Reusable Application Screening & Rubric Card
// ---------------------------------------------------------------------------

function ScreeningApplicationCard({
  appItem,
  allowTriage,
  allowScoring,
  allowFinalDecision,
  onVerifyDoc,
  onTriage,
  onSubmitRubric,
  onFinalDecision,
}: {
  appItem: any;
  allowTriage: boolean;
  allowScoring: boolean;
  allowFinalDecision: boolean;
  onVerifyDoc: (docId: number, status: 'VERIFIED' | 'REJECTED') => Promise<void>;
  onTriage?: (
    appId: number,
    status: 'PASSED_SCREENING' | 'ELIGIBILITY_FAILED',
    reason: string
  ) => Promise<void>;
  onSubmitRubric?: (
    appId: number,
    rubric: RubricValues,
    recommendation: string,
    notes: string
  ) => Promise<void>;
  onFinalDecision?: (appId: number, decision: 'SELECTED' | 'REJECTED', note: string) => Promise<void>;
}) {
  const isSchool = appItem.track === 'SCHOOL';
  const activeCriteria = isSchool ? schoolRubricCriteria : rubricCriteria;

  const [triageReason, setTriageReason] = useState(
    appItem.screeningReason ||
      (isSchool
        ? 'Accredited school enrolment, student ID, and academic referee verified.'
        : 'Corporate registration, AU citizenship, and entity documents verified.')
  );
  const [rubric, setRubric] = useState<RubricValues>(() => buildDefaultRubric(appItem.track));
  const [recommendation, setRecommendation] = useState('RECOMMEND_SELECT');
  const [rubricNote, setRubricNote] = useState('');
  const [decisionNote, setDecisionNote] = useState('');
  const [busy, setBusy] = useState(false);

  const previewTotal = computePreviewRubricTotal(appItem.track, rubric);
  const needsLowScoreNote = getHasLowCriterion(appItem.track, rubric);

  const answers = appItem.answersJson || {};
  const businessSummary =
    answers.businessAsk?.description100 ||
    answers.businessAsk?.description ||
    answers.schoolRegistration?.projectSummary ||
    answers.impactSummary ||
    'No project summary provided yet.';
  const titleLabel =
    appItem.entityLegalName ||
    answers.schoolRegistration?.institutionName ||
    answers.entityRegistration?.legalName ||
    appItem.applicantName ||
    appItem.applicantEmail;
  const regTag =
    appItem.entityRcNumber ||
    answers.schoolRegistration?.studentId ||
    answers.identity?.idNumber ||
    'PENDING-REG';

  async function runAction(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`bento-glass rounded-3xl p-6 space-y-5 ${
        appItem.disagreementFlag ? 'border-amber-500/60 dark:border-amber-400/50' : ''
      }`}
    >
      {appItem.disagreementFlag && (
        <div className="bg-amber-500/10 border border-amber-600/40 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#92400E] dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Disagreement Flagged (&gt;25% Spread · {appItem.disagreementSpreadPercent}% variance between reviewers)
          </div>
          <span className="font-mono text-[11px]">Escalated to Top of Queue</span>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-950/15 dark:border-white/10 pb-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[#2F4942] dark:text-stone-400">
            APP-{appItem.id} · {appItem.track} · Sector: {appItem.sector} · Country:{' '}
            {appItem.country || 'Unspecified'}
          </div>
          <h3 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
            {titleLabel}{' '}
            <span className="text-sm font-mono text-[#2F4942] dark:text-stone-400">({regTag})</span>
          </h3>
          <div className="text-xs text-[#2F4942] dark:text-stone-300">
            Applicant: {appItem.applicantName || 'Draft User'} ({appItem.applicantEmail}) · Status:{' '}
            <span className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
              {appItem.status}
            </span>{' '}
            · Payment: <span className="font-mono">{appItem.paymentStatus}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-right shrink-0">
          <div className="bento-glass-subtle rounded-2xl px-3.5 py-2">
            <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">Completeness</div>
            <div className="font-mono text-lg font-semibold text-[#0D1B17] dark:text-white tabular-nums">
              {appItem.completenessScore ?? 0}%
            </div>
          </div>
          <div className="bento-glass-subtle rounded-2xl px-3.5 py-2">
            <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
              Avg Rubric Score
            </div>
            <div className="font-mono text-lg font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
              {appItem.screeningScore != null ? `${appItem.screeningScore}/100` : 'Unscored'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="space-y-2">
          <div className="font-semibold text-[#0D1B17] dark:text-white uppercase tracking-wider font-mono text-[11px]">
            Proposal &amp; Funding Overview
          </div>
          <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed bento-glass-subtle rounded-2xl p-3.5">
            {businessSummary}
          </p>
          {isSchool && answers.schoolRegistration && (
            <div className="bento-glass-subtle rounded-2xl px-3.5 py-2.5 text-[#0D1B17] dark:text-white space-y-0.5">
              <div>
                <span className="font-semibold">Institution:</span>{' '}
                {answers.schoolRegistration.institutionName || 'Unspecified'}
              </div>
              <div>
                <span className="font-semibold">Course / Level:</span>{' '}
                {answers.schoolRegistration.course || 'Unspecified'} (
                {answers.schoolRegistration.level || 'Student'})
              </div>
              {answers.schoolRegistration.refereeName && (
                <div>
                  <span className="font-semibold">Academic Referee:</span>{' '}
                  {answers.schoolRegistration.refereeName}{' '}
                  {answers.schoolRegistration.refereeContact
                    ? `(${answers.schoolRegistration.refereeContact})`
                    : ''}
                </div>
              )}
            </div>
          )}
          {appItem.screeningReason && (
            <div className="text-white bento-glass-emerald rounded-2xl px-3.5 py-2.5">
              <span className="font-semibold text-amber-300">Screening Note: </span>
              {appItem.screeningReason}
            </div>
          )}
          {appItem.virtualAccountNumber && (
            <div className="font-mono text-[11px] text-[#2F4942] dark:text-stone-400">
              Assigned Treasury Account: {appItem.virtualAccountNumber} ({virtualBank.name})
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="font-semibold text-[#0D1B17] dark:text-white uppercase tracking-wider font-mono text-[11px]">
            Uploaded Supporting Documents ({appItem.documents?.length || 0})
          </div>
          {!appItem.documents || appItem.documents.length === 0 ? (
            <div className="bento-glass-subtle rounded-2xl px-3.5 py-3 text-[#2F4942] dark:text-stone-400">
              No supporting PDF or JPG files uploaded yet.
            </div>
          ) : (
            <div className="space-y-2">
              {appItem.documents.map((doc: any) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-2 bento-glass-subtle rounded-2xl px-3.5 py-2.5"
                >
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary !min-h-8 !py-1 !px-3 text-[11px] truncate max-w-full"
                  >
                    {doc.fileName || doc.type} · ({doc.verifiedStatus})
                  </a>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(() => onVerifyDoc(doc.id, 'VERIFIED'))}
                      className="btn-primary !min-h-8 !py-1 !px-3 text-[11px]"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(() => onVerifyDoc(doc.id, 'REJECTED'))}
                      className="btn-danger !min-h-8 !py-1 !px-3 text-[11px]"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Existing Independent Reviewer Scores */}
      {appItem.scores && appItem.scores.length > 0 && (
        <div className="border-t border-emerald-950/15 dark:border-white/10 pt-4 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#2F4942] dark:text-stone-400">
            Independent Reviewer Rubric Evaluations ({appItem.scores.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {appItem.scores.map((sc: any) => (
              <div key={sc.id} className="bento-glass-subtle rounded-2xl p-3 text-xs space-y-1">
                <div className="flex items-center justify-between font-mono">
                  <span className="font-semibold text-[#0D1B17] dark:text-white">{sc.reviewerEmail}</span>
                  <span className="text-[#0B5335] dark:text-emerald-300 font-bold tabular-nums">
                    {sc.totalScore}/100
                  </span>
                </div>
                <div className="text-[11px] text-[#2F4942] dark:text-stone-400">
                  Recommendation: <span className="font-mono">{sc.recommendation}</span> · Sector:{' '}
                  {sc.sectorTrack}
                </div>
                {sc.notes && (
                  <div className="text-[#0D1B17] dark:text-stone-200 bento-glass rounded-xl px-2.5 py-1.5 mt-1">
                    Note: {sc.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stage 1: Initial Screening Triage */}
      {allowTriage && onTriage && (
        <div className="border-t border-emerald-950/15 dark:border-white/10 pt-4 space-y-3 bento-glass-subtle rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#0D1B17] dark:text-white">
            Initial Eligibility &amp; Completeness Screening Triage
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-[#2F4942] dark:text-stone-300 mb-1">
                Mandatory Screening Reason (Dispatched to Applicant Outbox)
              </label>
              <input
                value={triageReason}
                onChange={(e) => setTriageReason(e.target.value)}
                placeholder="Explain why the applicant passed or failed screening..."
                className="glass-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy || !triageReason.trim()}
                onClick={() => runAction(() => onTriage(appItem.id, 'PASSED_SCREENING', triageReason))}
                className="btn-primary flex-1 text-xs"
              >
                Pass Screening
              </button>
              <button
                type="button"
                disabled={busy || !triageReason.trim()}
                onClick={() => runAction(() => onTriage(appItem.id, 'ELIGIBILITY_FAILED', triageReason))}
                className="btn-danger text-xs"
              >
                Fail Eligibility
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage 2: 5-Criterion Independent Reviewer Scoring */}
      {allowScoring &&
        onSubmitRubric &&
        !['DRAFT', 'SUBMITTED', 'ELIGIBILITY_FAILED'].includes(appItem.status) && (
          <div className="border-t border-emerald-950/15 dark:border-white/10 pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                {isSchool
                  ? 'School Track 5-Criterion Weighted Rubric (1–5 Each · Isolated School Evaluation)'
                  : 'Business Track 5-Criterion Weighted Rubric (1–5 Each · 20% Per Criterion)'}
              </div>
              <div className="font-mono text-xs font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
                Calculated Score: {previewTotal}/100
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {activeCriteria.map((criterion) => (
                <div key={criterion.key} className="bento-glass-subtle rounded-2xl p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#0D1B17] dark:text-white leading-snug">
                    {criterion.label} ({criterion.weightPercent}%)
                  </div>
                  <select
                    value={rubric[criterion.key] ?? 4}
                    onChange={(e) =>
                      setRubric((prev) => ({
                        ...prev,
                        [criterion.key]: Number(e.target.value),
                      }))
                    }
                    className="glass-input w-full px-2 py-1.5 text-xs font-mono tabular-nums rounded-xl"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>
                        {v} / 5
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium text-[#2F4942] dark:text-stone-300 mb-1">
                  Recommendation
                </label>
                <select
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value)}
                  className="glass-input w-full px-3 py-2 text-xs font-mono rounded-xl"
                >
                  <option value="RECOMMEND_SELECT">RECOMMEND_SELECT</option>
                  <option value="RESERVE">RESERVE / SECOND CHANCE</option>
                  <option value="RECOMMEND_DECLINE">RECOMMEND_DECLINE</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-medium text-[#2F4942] dark:text-stone-300 mb-1">
                  Reviewer Note{' '}
                  {needsLowScoreNote && (
                    <span className="text-red-700 dark:text-red-300 font-semibold">
                      (Required: criterion ≤ 2 — included in decline notice)
                    </span>
                  )}
                </label>
                <input
                  value={rubricNote}
                  onChange={(e) => setRubricNote(e.target.value)}
                  placeholder="Provide structured justification for your rubric scores..."
                  className="glass-input w-full px-3 py-2 text-xs rounded-xl"
                />
              </div>
              <button
                type="button"
                disabled={busy || (needsLowScoreNote && !rubricNote.trim())}
                onClick={() =>
                  runAction(() => onSubmitRubric(appItem.id, rubric, recommendation, rubricNote))
                }
                className="btn-primary text-xs"
              >
                Record Reviewer Score
              </button>
            </div>
          </div>
        )}

      {/* Stage 3: Final Human Super Admin Governance Sign-Off */}
      {allowFinalDecision && onFinalDecision && (
        <div className="border-t border-white/15 pt-4 space-y-3 bento-glass-emerald rounded-2xl p-4 text-white">
          <div className="text-xs font-semibold text-amber-300">
            Human-in-the-Loop Final Award Decision (Super Admin Sign-Off Only — Never Automated)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-emerald-100 mb-1">
                Panel Sign-Off Note (Combined with any ≤2 reviewer notes on decline; grants second-chance if paid)
              </label>
              <input
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder="Final selection endorsement or panel decline rationale..."
                className="w-full px-3 py-2 text-xs rounded-xl bg-white/15 border border-white/25 text-white placeholder:text-emerald-200/70 outline-none focus:border-amber-300"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => onFinalDecision(appItem.id, 'SELECTED', decisionNote))}
                className="btn-amber flex-1 text-xs"
              >
                Select Winner
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => onFinalDecision(appItem.id, 'REJECTED', decisionNote))}
                className="px-3 py-2.5 min-h-10 rounded-xl border border-red-300/70 bg-red-950/40 text-red-100 hover:bg-red-900/60 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Decline (Human)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. Super Admin Console (Unified 13-Module Governance Dashboard)
// ---------------------------------------------------------------------------

export function SuperAdminConsole({
  onPublicRefresh,
  onOpenOutbox,
  targetSection,
  onConsumeTargetSection,
}: {
  onPublicRefresh: () => void;
  onOpenOutbox?: () => void;
  targetSection?: string | null;
  onConsumeTargetSection?: () => void;
}) {
  return (
    <AdminDashboard
      onPublicRefresh={onPublicRefresh}
      onOpenOutbox={onOpenOutbox}
      targetSection={targetSection}
      onConsumeTargetSection={onConsumeTargetSection}
    />
  );
}

// ---------------------------------------------------------------------------
// 2. Finance Officer Console (Payments, Alerts & Reconciliation ONLY)
// ---------------------------------------------------------------------------

export function FinanceOfficerConsole({ onOpenOutbox }: { onOpenOutbox?: () => void }) {
  const [rows, setRows] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<FinanceAlert[]>([]);
  const [filter, setFilter] = useState<
    | 'ALL'
    | 'PENDING'
    | 'PAID'
    | 'UNDERPAID'
    | 'PAID_OVERPAID'
    | 'LATE_PAYMENT'
    | 'ORPHAN_PAYMENT'
    | 'REFUNDED'
  >('ALL');
  const [activeReceipt, setActiveReceipt] = useState<OfficialReceipt | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [orphanAcct, setOrphanAcct] = useState<string>(virtualBank.orphanTestAccountNumber);
  const [orphanAmt, setOrphanAmt] = useState<number>(15000);

  const loadLedger = useCallback(async () => {
    try {
      const data = await apiFetch<{ payments: any[]; alerts: FinanceAlert[] }>('/api/finance/payments');
      setRows(data.payments || []);
      setAlerts(data.alerts || []);
    } catch (err: any) {
      setError(err?.message || 'Unable to load payment reconciliation ledger.');
    }
  }, []);

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  async function handleReconcile(id: number, status: 'PAID' | 'REFUNDED' | 'FAILED') {
    setError(null);
    try {
      await apiFetch(`/api/finance/payments/${id}/reconcile`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setFeedback(
        status === 'PAID'
          ? `Payment #${id} approved — linked application auto-published & applicant notified.`
          : `Payment #${id} reconciled as ${status} (audit logged).`
      );
      await loadLedger();
    } catch (err: any) {
      setError(err?.message || 'Unable to reconcile payment record.');
    }
  }

  async function handleResolveAlert(alertId: number) {
    setError(null);
    try {
      await apiFetch(`/api/finance/alerts/${alertId}/resolve`, { method: 'PATCH' });
      setFeedback(`Finance alert #${alertId} resolved.`);
      await loadLedger();
    } catch (err: any) {
      setError(err?.message || 'Unable to resolve finance alert.');
    }
  }

  async function handleRecordUnmatched() {
    setError(null);
    try {
      await apiFetch('/api/admin/payments/simulate-orphan', {
        method: 'POST',
        body: JSON.stringify({ accountNumber: orphanAcct, amount: orphanAmt }),
      });
      setFeedback(
        `Unmatched clearing transfer to ${orphanAcct} logged and escalated to Finance Alerts.`
      );
      await loadLedger();
    } catch (err: any) {
      setError(err?.message || 'Unable to log unmatched clearing transfer.');
    }
  }

  async function openReceipt(id: number) {
    setError(null);
    try {
      const res = await apiFetch<{ receipt: OfficialReceipt }>(`/api/payments/${id}/receipt`);
      setActiveReceipt(res.receipt);
    } catch (err: any) {
      setError(err?.message || 'Unable to load official receipt.');
    }
  }

  const filtered = filter === 'ALL' ? rows : rows.filter((r) => r.status === filter);
  const openAlerts = alerts.filter((a) => !a.resolved).length;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="bento-glass rounded-3xl p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300 font-semibold">
            Finance Officer Console · Payments, Alerts &amp; Reconciliation Only
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
            Payment Reconciliation &amp; Exception Ledger
          </h1>
        </div>
        {onOpenOutbox && (
          <button
            type="button"
            onClick={onOpenOutbox}
            className="btn-secondary text-xs shrink-0"
          >
            <Mail className="w-3.5 h-3.5" />
            Programme Outbox
          </button>
        )}
      </div>

      {feedback && (
        <div className="bento-glass-emerald rounded-2xl px-4 py-3 text-xs font-medium text-white">
          {feedback}
        </div>
      )}
      {error && (
        <div className="bg-red-500/10 border border-red-400/50 rounded-2xl px-4 py-3 text-xs text-red-900 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Unmatched Transfer & Finance Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bento-glass rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D1B17] dark:text-white">
            <ShieldAlert className="w-4 h-4 text-[#92400E] dark:text-amber-300" />
            Log Unmatched / Orphan Clearing Transfer
          </div>
          <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
            Logs an incoming bank clearing transfer for an unrecognized treasury account without auto-attaching to an application.
          </p>
          <input
            value={orphanAcct}
            onChange={(e) => setOrphanAcct(e.target.value)}
            className="glass-input w-full px-3 py-1.5 text-xs font-mono rounded-xl"
          />
          <input
            type="number"
            value={orphanAmt}
            onChange={(e) => setOrphanAmt(Number(e.target.value))}
            className="glass-input w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-xl"
          />
          <button
            type="button"
            onClick={handleRecordUnmatched}
            className="btn-amber w-full text-xs"
          >
            Record Unmatched Clearing Alert
          </button>
        </div>

        <div className="lg:col-span-2 bento-glass rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-950/15 dark:border-white/10 pb-2">
            <h2 className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
              Finance Exception Alerts ({openAlerts} Open / {alerts.length} Total)
            </h2>
          </div>
          {alerts.length === 0 ? (
            <div className="text-xs text-[#2F4942] dark:text-stone-300">
              No underpaid, overpaid, late, or orphan alerts recorded.
            </div>
          ) : (
            <div className="divide-y divide-emerald-950/15 dark:divide-white/10 max-h-64 overflow-y-auto">
              {alerts.map((al) => (
                <div key={al.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-mono font-semibold text-[#92400E] dark:text-amber-300">
                      {al.alertType} · Acct {al.accountNumber}{' '}
                      {al.applicationId ? `(APP-${al.applicationId})` : '(UNMATCHED)'}
                    </div>
                    <div className="text-[#2F4942] dark:text-stone-300">{al.notes}</div>
                  </div>
                  {al.resolved ? (
                    <span className="font-mono text-[#0B5335] dark:text-emerald-300 font-semibold shrink-0">
                      RESOLVED
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleResolveAlert(al.id)}
                      className="btn-primary !min-h-8 !py-1 !px-3 text-xs shrink-0"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bento-glass-subtle rounded-2xl">
        {(
          [
            'ALL',
            'PENDING',
            'PAID',
            'UNDERPAID',
            'PAID_OVERPAID',
            'LATE_PAYMENT',
            'ORPHAN_PAYMENT',
            'REFUNDED',
          ] as const
        ).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3 py-2 text-xs font-mono rounded-xl cursor-pointer transition-colors ${
              filter === st
                ? 'bg-[#0B5335] text-white dark:bg-emerald-400 dark:text-[#04130D] font-semibold shadow-sm'
                : 'text-[#0D1B17] dark:text-stone-200 hover:bg-emerald-950/5 dark:hover:bg-white/10'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="bento-glass rounded-3xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-emerald-950/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-white/10 text-[#2F4942] dark:text-stone-300">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Application / Account</th>
              <th className="px-4 py-3">Treasury Corridor</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-950/10 dark:divide-white/10">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#2F4942] dark:text-stone-400">
                  No payment records match the selected reconciliation filter.
                </td>
              </tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id} className="hover:bg-emerald-950/[0.03] dark:hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3 font-mono">{p.gatewayReference}</td>
                  <td className="px-4 py-3">
                    {p.applicationId ? (
                      <>
                        <div>
                          APP-{p.applicationId} · {p.entityLegalName || p.applicantEmail || 'Applicant'}
                        </div>
                        {p.notes && (
                          <div className="text-[11px] text-[#2F4942] dark:text-stone-300 mt-0.5">
                            Remark: {p.notes}
                          </div>
                        )}
                        {p.receiptUrl && p.status !== 'PAID' && p.status !== 'REFUNDED' && (
                          <a
                            href={p.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-secondary !min-h-7 !py-0.5 !px-2.5 text-[11px] font-mono mt-1"
                          >
                            View Uploaded Transfer Proof
                          </a>
                        )}
                      </>
                    ) : (
                      <span className="font-mono text-[#92400E] dark:text-amber-300 font-semibold">
                        UNMATCHED ORPHAN
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {p.targetAccountNumber || p.bankAccountNumber || 'N/A'}
                  </td>
                  <td className="px-4 py-3 font-mono text-right tabular-nums">
                    {p.currency} {Number(p.amount).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                    {p.status}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    {p.status !== 'PAID' && p.status !== 'PAID_OVERPAID' && p.applicationId && (
                      <button
                        type="button"
                        onClick={() => handleReconcile(p.id, 'PAID')}
                        className="btn-primary !min-h-8 !py-1 !px-3 text-xs"
                      >
                        Approve &amp; Auto-Publish
                      </button>
                    )}
                    {(p.status === 'PAID' || p.status === 'PAID_OVERPAID') && p.applicationId && (
                      <>
                        <button
                          type="button"
                          onClick={() => openReceipt(p.id)}
                          className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                        >
                          <Receipt className="w-3 h-3" />
                          Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReconcile(p.id, 'REFUNDED')}
                          className="btn-danger !min-h-8 !py-1 !px-3 text-xs"
                        >
                          Refund
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Screening Officer Console (Triage SUBMITTED + Document Verification)
// ---------------------------------------------------------------------------

export function ScreeningOfficerConsole({ onOpenOutbox }: { onOpenOutbox?: () => void }) {
  const [apps, setApps] = useState<any[]>([]);
  const [queueTrackTab, setQueueTrackTab] = useState<TrackType>('BUSINESS');
  const [filter, setFilter] = useState<'SUBMITTED' | 'PASSED_SCREENING' | 'ALL'>('SUBMITTED');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      const data = await apiFetch<{ applications: any[] }>(
        `/api/screening/applications?track=${queueTrackTab}`
      );
      setApps(data.applications || []);
    } catch (err: any) {
      setError(err?.message || 'Unable to load screening queue.');
    }
  }, [queueTrackTab]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  async function handleVerifyDoc(docId: number, verifiedStatus: 'VERIFIED' | 'REJECTED') {
    setError(null);
    try {
      await apiFetch(`/api/screening/documents/${docId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verifiedStatus }),
      });
      setFeedback(`Document #${docId} marked ${verifiedStatus}.`);
      await loadQueue();
    } catch (err: any) {
      setError(err?.message || 'Unable to update document status.');
    }
  }

  async function handleTriage(
    appId: number,
    status: 'PASSED_SCREENING' | 'ELIGIBILITY_FAILED',
    reason: string
  ) {
    setError(null);
    try {
      await apiFetch(`/api/screening/applications/${appId}/triage`, {
        method: 'POST',
        body: JSON.stringify({ status, reason }),
      });
      setFeedback(`APP-${appId} set to ${status} with screening reason logged to Outbox.`);
      await loadQueue();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleSubmitRubric(
    appId: number,
    rubricJson: RubricValues,
    recommendation: string,
    notes: string
  ) {
    setError(null);
    try {
      await apiFetch(`/api/screening/applications/${appId}/score`, {
        method: 'POST',
        body: JSON.stringify({ rubricJson, recommendation, notes }),
      });
      setFeedback(`Rubric score recorded for APP-${appId}.`);
      await loadQueue();
    } catch (err: any) {
      setError(err.message);
    }
  }

  const trackApps = apps.filter((a) => a.track === queueTrackTab);
  const visibleApps =
    filter === 'ALL' ? trackApps : trackApps.filter((a) => a.status === filter);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <div className="bento-glass rounded-3xl p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300 font-semibold">
            Screening Officer Console · Track-Isolated Document Checks &amp; Triage
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
            {queueTrackTab === 'SCHOOL'
              ? 'School Grant Screening Queue'
              : 'Business Grant Screening Queue'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 bento-glass-subtle rounded-2xl">
            {(['BUSINESS', 'SCHOOL'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setQueueTrackTab(t)}
                className={`px-3 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors ${
                  queueTrackTab === t
                    ? 'bg-[#0B5335] text-white dark:bg-emerald-400 dark:text-[#04130D] shadow-sm'
                    : 'text-[#0D1B17] dark:text-stone-200 hover:bg-emerald-950/5 dark:hover:bg-white/10'
                }`}
              >
                {t} Queue
              </button>
            ))}
          </div>
          <div className="flex gap-1 p-1 bento-glass-subtle rounded-2xl">
            {(
              [
                ['SUBMITTED', 'Submitted Queue'],
                ['PASSED_SCREENING', 'Passed Screening'],
                ['ALL', 'All Non-Drafts'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-2 text-xs font-mono rounded-xl cursor-pointer transition-colors ${
                  filter === k
                    ? 'bg-[#0B5335] text-white dark:bg-emerald-400 dark:text-[#04130D] font-semibold shadow-sm'
                    : 'text-[#2F4942] dark:text-stone-300 hover:bg-emerald-950/5 dark:hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {onOpenOutbox && (
            <button
              type="button"
              onClick={onOpenOutbox}
              className="btn-secondary text-xs shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              Outbox
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="bento-glass-emerald rounded-2xl px-4 py-3 text-xs font-medium text-white">
          {feedback}
        </div>
      )}
      {error && (
        <div className="bg-red-500/10 border border-red-400/50 rounded-2xl px-4 py-3 text-xs text-red-900 dark:text-red-200">
          {error}
        </div>
      )}

      {visibleApps.length === 0 ? (
        <div className="bento-glass rounded-3xl p-8 text-xs text-[#2F4942] dark:text-stone-300">
          No {queueTrackTab} track applications in the selected screening queue filter.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleApps.map((appItem) => (
            <ScreeningApplicationCard
              key={appItem.id}
              appItem={appItem}
              allowTriage={true}
              allowScoring={true}
              allowFinalDecision={false}
              onVerifyDoc={handleVerifyDoc}
              onTriage={handleTriage}
              onSubmitRubric={handleSubmitRubric}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Reviewer Console (5-Criterion Track-Isolated Scoring ONLY)
// ---------------------------------------------------------------------------

export function ReviewerConsole({ onOpenOutbox }: { onOpenOutbox?: () => void }) {
  const [apps, setApps] = useState<any[]>([]);
  const [queueTrackTab, setQueueTrackTab] = useState<TrackType>('BUSINESS');
  const [assignedSectors, setAssignedSectors] = useState<string>('');
  const [sectorFilter, setSectorFilter] = useState<'ASSIGNED' | 'ALL'>('ALL');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPool = useCallback(async () => {
    try {
      const data = await apiFetch<{ applications: any[]; assignedSectors: string }>(
        `/api/screening/applications?track=${queueTrackTab}`
      );
      setApps(
        (data.applications || []).filter(
          (a) => !['DRAFT', 'SUBMITTED', 'ELIGIBILITY_FAILED'].includes(a.status)
        )
      );
      setAssignedSectors(data.assignedSectors || 'All Sectors');
    } catch (err: any) {
      setError(err?.message || 'Unable to load reviewer pool.');
    }
  }, [queueTrackTab]);

  useEffect(() => {
    loadPool();
  }, [loadPool]);

  async function handleSubmitRubric(
    appId: number,
    rubricJson: RubricValues,
    recommendation: string,
    notes: string
  ) {
    setError(null);
    try {
      const res = await apiFetch<{ disagreementFlag: boolean }>(
        `/api/screening/applications/${appId}/score`,
        {
          method: 'POST',
          body: JSON.stringify({ rubricJson, recommendation, notes }),
        }
      );
      setFeedback(
        `Independent rubric score recorded for APP-${appId}.${
          res.disagreementFlag
            ? ' Variance >25% detected — application floated to the top for Super Admin review.'
            : ''
        }`
      );
      await loadPool();
    } catch (err: any) {
      setError(err.message);
    }
  }

  const assignedList = assignedSectors
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const trackApps = apps.filter((a) => a.track === queueTrackTab);
  const visibleApps =
    sectorFilter === 'ALL' || assignedSectors === 'ALL'
      ? trackApps
      : trackApps.filter((a) => {
          const sec = String(a.sector || '').toLowerCase();
          return assignedList.some((assigned) => sec.includes(assigned) || assigned.includes(sec));
        });

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <div className="bento-glass rounded-3xl p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300 font-semibold">
            Independent Sector Reviewer Console · Separate {queueTrackTab} Rubric
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
            {queueTrackTab === 'SCHOOL'
              ? 'School Track Evaluation Queue'
              : 'Business Track Evaluation Queue'}
          </h1>
          <div className="text-xs text-[#2F4942] dark:text-stone-300 mt-1">
            Assigned Tracks:{' '}
            <span className="font-medium text-[#0B5335] dark:text-emerald-300">
              {assignedSectors}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-1 bento-glass-subtle rounded-2xl">
            {(['BUSINESS', 'SCHOOL'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setQueueTrackTab(t)}
                className={`px-3 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors ${
                  queueTrackTab === t
                    ? 'bg-[#0B5335] text-white dark:bg-emerald-400 dark:text-[#04130D] shadow-sm'
                    : 'text-[#0D1B17] dark:text-stone-200 hover:bg-emerald-950/5 dark:hover:bg-white/10'
                }`}
              >
                {t} Queue
              </button>
            ))}
          </div>
          <div className="flex gap-1 p-1 bento-glass-subtle rounded-2xl">
            <button
              type="button"
              onClick={() => setSectorFilter('ASSIGNED')}
              className={`px-3 py-2 text-xs font-mono rounded-xl cursor-pointer transition-colors ${
                sectorFilter === 'ASSIGNED'
                  ? 'bg-[#0B5335] text-white dark:bg-emerald-400 dark:text-[#04130D] font-semibold shadow-sm'
                  : 'text-[#2F4942] dark:text-stone-300 hover:bg-emerald-950/5 dark:hover:bg-white/10'
              }`}
            >
              My Sectors
            </button>
            <button
              type="button"
              onClick={() => setSectorFilter('ALL')}
              className={`px-3 py-2 text-xs font-mono rounded-xl cursor-pointer transition-colors ${
                sectorFilter === 'ALL'
                  ? 'bg-[#0B5335] text-white dark:bg-emerald-400 dark:text-[#04130D] font-semibold shadow-sm'
                  : 'text-[#2F4942] dark:text-stone-300 hover:bg-emerald-950/5 dark:hover:bg-white/10'
              }`}
            >
              Full {queueTrackTab} Pool ({trackApps.length})
            </button>
          </div>
          {onOpenOutbox && (
            <button
              type="button"
              onClick={onOpenOutbox}
              className="btn-secondary text-xs shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              Outbox
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="bento-glass-emerald rounded-2xl px-4 py-3 text-xs font-medium text-white">
          {feedback}
        </div>
      )}
      {error && (
        <div className="bg-red-500/10 border border-red-400/50 rounded-2xl px-4 py-3 text-xs text-red-900 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="bento-glass-subtle rounded-2xl px-4 py-3 text-xs text-[#2F4942] dark:text-stone-300">
        <strong className="text-[#0D1B17] dark:text-white">Track &amp; Rubric Isolation:</strong>{' '}
        {queueTrackTab === 'SCHOOL'
          ? 'School track applications are strictly isolated from Business enterprises and evaluated against Academic Merit, Project Feasibility, Budget Appropriateness, Financial Need, and Student Impact Potential.'
          : 'Two reviewers score independently across five weighted criteria (1–5). Any score of 2 or below requires an explanatory note included in applicant decline letters. Final selection requires Super Admin sign-off.'}
      </div>

      {visibleApps.length === 0 ? (
        <div className="bento-glass rounded-3xl p-8 text-xs text-[#2F4942] dark:text-stone-300">
          No PASSED_SCREENING or PAID applications in the {queueTrackTab} review queue match your filter.
        </div>
      ) : (
        <div className="space-y-6">
          {visibleApps.map((appItem) => (
            <ScreeningApplicationCard
              key={appItem.id}
              appItem={appItem}
              allowTriage={false}
              allowScoring={true}
              allowFinalDecision={false}
              onVerifyDoc={async () => {}}
              onSubmitRubric={handleSubmitRubric}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Content Moderator Console (Winner Photos, Consent & Approve / Return)
// ---------------------------------------------------------------------------

export function ContentModeratorConsole({
  onPublicRefresh,
  onOpenOutbox,
}: {
  onPublicRefresh: () => void;
  onOpenOutbox?: () => void;
}) {
  const [winners, setWinners] = useState<Winner[]>([]);
  const [drafts, setDrafts] = useState<
    Record<
      number,
      { photoUrl: string; testimonial: string; consentPublic: boolean; moderatorNotes: string }
    >
  >({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      const data = await apiFetch<{ winners: Winner[] }>('/api/moderator/queue');
      setWinners(data.winners);
      setDrafts(() => {
        const next: Record<
          number,
          { photoUrl: string; testimonial: string; consentPublic: boolean; moderatorNotes: string }
        > = {};
        for (const w of data.winners) {
          next[w.id] = {
            photoUrl: w.photoUrl || '',
            testimonial: w.testimonial || '',
            consentPublic: Boolean(w.consentPublic),
            moderatorNotes: w.moderatorNotes || '',
          };
        }
        return next;
      });
    } catch (err: any) {
      setError(err?.message || 'Unable to load winner moderation queue.');
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  async function handleModerate(id: number, action: 'APPROVE' | 'RETURN_FOR_REVISION') {
    setError(null);
    const d = drafts[id];
    try {
      await apiFetch(`/api/moderator/winners/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action,
          photoUrl: d?.photoUrl,
          testimonial: d?.testimonial,
          consentPublic: d?.consentPublic,
          moderatorNotes: d?.moderatorNotes,
        }),
      });
      setFeedback(
        action === 'APPROVE'
          ? `Winner #${id} approved and published with photo & quote.`
          : `Winner #${id} returned for revision — anonymized publicly until approved.`
      );
      await loadQueue();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <div className="bento-glass rounded-3xl p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300 font-semibold">
            Content Moderator Console · Winner Media &amp; Testimonials Only
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
            Public Consent &amp; Grantee Publication Queue
          </h1>
        </div>
        {onOpenOutbox && (
          <button
            type="button"
            onClick={onOpenOutbox}
            className="btn-secondary text-xs shrink-0"
          >
            <Mail className="w-3.5 h-3.5" />
            Programme Outbox
          </button>
        )}
      </div>

      {feedback && (
        <div className="bento-glass-emerald rounded-2xl px-4 py-3 text-xs font-medium text-white">
          {feedback}
        </div>
      )}
      {error && (
        <div className="bg-red-500/10 border border-red-400/50 rounded-2xl px-4 py-3 text-xs text-red-900 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {winners.map((w) => {
          const d = drafts[w.id] || {
            photoUrl: w.photoUrl || '',
            testimonial: w.testimonial || '',
            consentPublic: Boolean(w.consentPublic),
            moderatorNotes: w.moderatorNotes || '',
          };
          return (
            <div
              key={w.id}
              className="bento-glass rounded-3xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-emerald-950/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-white/10 overflow-hidden flex items-center justify-center">
                  {d.photoUrl ? (
                    <ResilientImage
                      src={d.photoUrl}
                      alt={w.publicName}
                      fallbackLabel={w.publicName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-mono text-[#2F4942] dark:text-stone-400 px-4 text-center">
                      AWAITING MEDIA UPLOAD (IDENTITY PROTECTED PUBLICLY)
                    </span>
                  )}
                </div>
                <div className="p-5 space-y-3 text-xs">
                  <div className="font-mono text-[#2F4942] dark:text-stone-400">
                    #{w.id} · {w.track} · {w.country} · {w.mediaStatus === 'PENDING_MEDIA' ? 'Awaiting Media Release' : w.mediaStatus}
                  </div>
                  <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                    {w.businessName} ({w.publicName})
                  </h2>
                  {w.institutionName && (
                    <div className="font-mono text-[#2F4942] dark:text-stone-400">
                      {w.institutionName} · {w.course}
                    </div>
                  )}
                  <div>
                    <label className="block font-medium mb-1">Photo URL</label>
                    <input
                      value={d.photoUrl}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [w.id]: { ...d, photoUrl: e.target.value },
                        }))
                      }
                      className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Testimonial Quote</label>
                    <textarea
                      rows={2}
                      value={d.testimonial}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [w.id]: { ...d, testimonial: e.target.value },
                        }))
                      }
                      className="glass-input w-full px-2.5 py-1.5 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Moderator Revision Notes</label>
                    <input
                      value={d.moderatorNotes}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [w.id]: { ...d, moderatorNotes: e.target.value },
                        }))
                      }
                      placeholder="Optional revision guidance"
                      className="glass-input w-full px-2.5 py-1.5 rounded-xl"
                    />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={d.consentPublic}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [w.id]: { ...d, consentPublic: e.target.checked },
                        }))
                      }
                      className="accent-[#0B5335]"
                    />
                    <span>Grantee Explicit Public Consent Confirmed</span>
                  </label>
                </div>
              </div>

              <div className="p-5 pt-0 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                  {w.approvedAt ? 'PUBLISHED' : 'AWAITING MEDIA CONSENT'}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!d.consentPublic || !d.photoUrl.trim() || !d.testimonial.trim()}
                    onClick={() => handleModerate(w.id, 'APPROVE')}
                    className="btn-primary text-xs"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModerate(w.id, 'RETURN_FOR_REVISION')}
                    className="btn-amber text-xs"
                  >
                    Return for Revision
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Table2,
  X,
} from 'lucide-react';
import { howItWorksSteps } from '../lib/sim/config.ts';
import { LedgerPreviewRow } from '../types.ts';

interface AnimatedProcessGuideProps {
  onApplyClick: () => void;
}

const LIVE_LEDGER_ROWS: LedgerPreviewRow[] = [
  {
    refCode: 'PAEEGF-8812',
    recipientOrEntity: 'SolarShift Microgrids Ltd (Amina Okonkwo)',
    countryBranch: 'Nigeria · Abuja HQ',
    track: 'BUSINESS',
    priorityWindow: 'Women-Led Clean Energy',
    verification: 'Identity & Bank Verified',
    rubricScore: 94,
    referralsCount: 14,
    status: 'Award Disbursed',
    awardAmount: 'NGN 12,000,000',
    awardDate: '08 Nov 2026',
  },
  {
    refCode: 'PAEEGF-8829',
    recipientOrEntity: 'Tamale Widows Shea Guild (Mama Hawa)',
    countryBranch: 'Ghana · Accra Arm',
    track: 'BUSINESS',
    priorityWindow: 'Matriarch & Widow Priority',
    verification: 'Identity & Coop Verified',
    rubricScore: 92,
    referralsCount: 19,
    status: 'Award Disbursed',
    awardAmount: 'NGN 8,500,000',
    awardDate: '19 Oct 2026',
  },
  {
    refCode: 'PAEEGF-8844',
    recipientOrEntity: 'Nyeri STEM & Robotics Academy',
    countryBranch: 'Kenya · Nairobi Arm',
    track: 'SCHOOL',
    priorityWindow: 'Accredited Rural STEM',
    verification: 'Accreditation Verified',
    rubricScore: 91,
    referralsCount: 11,
    status: 'Award Disbursed',
    awardAmount: 'NGN 6,000,000',
    awardDate: '29 Oct 2026',
  },
  {
    refCode: 'PAEEGF-8901',
    recipientOrEntity: 'Kigali Merchant Dispatch Ltd',
    countryBranch: 'Rwanda · Nairobi Arm',
    track: 'BUSINESS',
    priorityWindow: '50-Referral Auto-Spot',
    verification: 'Identity & Bank Verified',
    rubricScore: 89,
    referralsCount: 51,
    status: '50-Referral Auto-Spot',
    awardAmount: 'NGN 10,000,000',
    awardDate: '14 Nov 2026',
  },
  {
    refCode: 'PAEEGF-8937',
    recipientOrEntity: 'Diaspora HealthLink Diagnostics',
    countryBranch: 'UK / Ghana · London Arm',
    track: 'BUSINESS',
    priorityWindow: 'Diaspora Impact Bridge',
    verification: 'Identity & Clinical Verified',
    rubricScore: 90,
    referralsCount: 8,
    status: 'Completed',
    awardAmount: 'NGN 11,500,000',
    awardDate: '04 Oct 2026',
  },
  {
    refCode: 'PAEEGF-8975',
    recipientOrEntity: 'Mbare Inclusive Braille STEM Club',
    countryBranch: 'Zimbabwe · Joburg Arm',
    track: 'SCHOOL',
    priorityWindow: 'Overlooked Innovators',
    verification: 'School Registry Verified',
    rubricScore: 93,
    referralsCount: 22,
    status: 'Award Disbursed',
    awardAmount: 'NGN 5,500,000',
    awardDate: '04 Mar 2026',
  },
];

export function AnimatedProcessGuide({ onApplyClick }: AnimatedProcessGuideProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ledgerExpanded, setLedgerExpanded] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % howItWorksSteps.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!ledgerExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLedgerExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ledgerExpanded]);

  const currentStep = howItWorksSteps[activeStep] || howItWorksSteps[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Animated Recording-Style Guided Process Player */}
      <div className="lg:col-span-6 bento-glass rounded-3xl p-6 sm:p-7 space-y-5 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                Guided Interactive Walkthrough
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white mt-0.5">
                How the 5-Step Award Process Works
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="btn-primary !min-h-9 !px-3.5 !py-1.5 !text-xs"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Pause Guide' : 'Play Guide'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveStep(0);
                  setPlaying(true);
                }}
                className="btn-secondary !min-h-9 !px-2.5 !py-1.5"
                aria-label="Restart guided walkthrough"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Active Stage Card */}
          <div
            key={currentStep.step}
            className="carousel-anim-slide bento-glass-emerald rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between text-xs font-mono text-emerald-200">
              <span>STEP 0{currentStep.step} OF 0{howItWorksSteps.length}</span>
              <span className="text-amber-300 tabular-nums font-semibold">
                {Math.round(((activeStep + 1) / howItWorksSteps.length) * 100)}% COMPLETE
              </span>
            </div>
            <div className="font-serif text-xl font-semibold text-white">{currentStep.title}</div>
            <p className="text-xs text-stone-100 leading-relaxed">{currentStep.detail}</p>
            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-500"
                style={{ width: `${((activeStep + 1) / howItWorksSteps.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Clickable 6-Step Sequence Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {howItWorksSteps.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  setActiveStep(idx);
                  setPlaying(false);
                }}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  idx === activeStep
                    ? 'border-[#0B5335] bg-[#0B5335]/12 ring-1 ring-[#0B5335]/30 dark:border-emerald-400 dark:bg-emerald-500/18'
                    : 'border-emerald-950/15 dark:border-white/12 bento-glass-subtle hover:border-[#0B5335]/50'
                }`}
              >
                <div className="text-[10px] font-mono font-semibold text-[#92400E] dark:text-amber-300">
                  STEP {s.step}
                </div>
                <div className="text-[11px] font-semibold text-[#0D1B17] dark:text-white line-clamp-2 mt-0.5">
                  {s.title}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-emerald-950/12 dark:border-white/12 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#0B5335] dark:text-emerald-300 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            5 Simple Steps → Step 6 Payment → Instant Referral Hub
          </div>
          <button
            type="button"
            onClick={onApplyClick}
            className="btn-primary !min-h-9 !px-4 !py-1.5 !text-xs"
          >
            Start Step 1 Now →
          </button>
        </div>
      </div>

      {/* Right: Clickable Live Cohort Result Spreadsheet / Ledger Preview */}
      <div className="lg:col-span-6 bento-glass rounded-3xl p-6 sm:p-7 space-y-4 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono font-semibold uppercase tracking-widest text-[#0B5335] dark:text-emerald-300">
                Verified Awards Register
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white mt-0.5">
                Recent Approved Grant Awards
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setLedgerExpanded(true)}
              className="btn-secondary !min-h-9 !px-3.5 !py-1.5 !text-xs"
            >
              <Table2 className="w-3.5 h-3.5" />
              Expand Full Sheet
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-emerald-950/15 dark:border-white/15 bg-white/80 dark:bg-black/35">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-emerald-950/6 dark:bg-white/6 font-mono uppercase text-[#2F4942] dark:text-stone-300">
                <tr>
                  <th className="px-3 py-2.5">Ref</th>
                  <th className="px-3 py-2.5">Recipient / Window</th>
                  <th className="px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">Refs</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-950/10 dark:divide-white/10">
                {LIVE_LEDGER_ROWS.slice(0, 5).map((row) => (
                  <tr
                    key={row.refCode}
                    onClick={() => setLedgerExpanded(true)}
                    className="hover:bg-[#0B5335]/8 dark:hover:bg-emerald-500/12 transition-colors cursor-pointer"
                  >
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#0D1B17] dark:text-white whitespace-nowrap">
                      {row.refCode}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#0D1B17] dark:text-white">
                        {row.recipientOrEntity}
                      </div>
                      <div className="text-[10px] text-[#2F4942] dark:text-stone-400">
                        {row.countryBranch} · {row.priorityWindow}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
                      {row.rubricScore}/100
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#92400E] dark:text-amber-300 tabular-nums">
                      {row.referralsCount}/50
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#0B5335] dark:text-emerald-300 whitespace-nowrap">
                      {row.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
          Click any award record above to open the full verified summary showing priority track
          windows, verification outcomes, referral auto-spot tallies, and award dates.
        </p>
      </div>

      {/* Expanded Full Result Spreadsheet Modal with Back & Close */}
      {ledgerExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Full Grant Allocation Ledger"
          onClick={() => setLedgerExpanded(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl rounded-3xl bento-glass overflow-hidden shadow-2xl flex flex-col max-h-[88vh]"
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-emerald-950/15 dark:border-white/15 bg-white/85 dark:bg-[#0D1614]/90">
              <button
                type="button"
                onClick={() => setLedgerExpanded(false)}
                className="btn-secondary !min-h-9 !px-3.5 !py-1.5 !text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-[#0B5335] dark:text-emerald-300">
                Verified Grant Awards Summary
              </div>
              <button
                type="button"
                onClick={() => setLedgerExpanded(false)}
                aria-label="Close spreadsheet preview"
                className="btn-secondary !min-h-9 !px-2.5 !py-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-auto space-y-4">
              <table className="w-full text-left text-xs">
                <thead className="bg-emerald-950/6 dark:bg-white/6 font-mono uppercase text-[11px] text-[#2F4942] dark:text-stone-300">
                  <tr>
                    <th className="px-3 py-3">Ref ID</th>
                    <th className="px-3 py-3">Awardee / Institution</th>
                    <th className="px-3 py-3">Hub / Country</th>
                    <th className="px-3 py-3">Priority Track</th>
                    <th className="px-3 py-3">Verification</th>
                    <th className="px-3 py-3">Score</th>
                    <th className="px-3 py-3">Referrals</th>
                    <th className="px-3 py-3">Amount</th>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/10 dark:divide-white/10">
                  {LIVE_LEDGER_ROWS.map((row) => (
                    <tr key={row.refCode}>
                      <td className="px-3 py-3 font-mono font-semibold text-[#0D1B17] dark:text-white whitespace-nowrap">
                        {row.refCode}
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#0D1B17] dark:text-white">
                        {row.recipientOrEntity}
                      </td>
                      <td className="px-3 py-3 text-[#2F4942] dark:text-stone-300">{row.countryBranch}</td>
                      <td className="px-3 py-3 text-[#2F4942] dark:text-stone-300">{row.priorityWindow}</td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1 text-[#0B5335] dark:text-emerald-300 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {row.verification}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono font-semibold tabular-nums">{row.rubricScore}/100</td>
                      <td className="px-3 py-3 font-mono font-semibold text-[#92400E] dark:text-amber-300 tabular-nums">
                        {row.referralsCount} / 50
                      </td>
                      <td className="px-3 py-3 font-mono font-semibold tabular-nums whitespace-nowrap">
                        {row.awardAmount}
                      </td>
                      <td className="px-3 py-3 font-mono whitespace-nowrap">{row.awardDate}</td>
                      <td className="px-3 py-3 font-mono font-semibold text-[#0B5335] dark:text-emerald-300 whitespace-nowrap">
                        {row.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

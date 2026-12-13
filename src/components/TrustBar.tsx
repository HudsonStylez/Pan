import { useEffect, useState } from 'react';
import { simNow } from '../lib/sim/config.ts';
import { Cycle, LegalIdentity, MonthlyCohortStatus } from '../types.ts';

interface TrustBarProps {
  legal: LegalIdentity;
  openCycle: Cycle | null;
  upcomingCycle?: Cycle | null;
  monthlyCohort?: MonthlyCohortStatus;
}

export function getCycleCountdown(closeAtIso: string | null) {
  if (!closeAtIso) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const rawDiff = new Date(closeAtIso).getTime() - simNow().getTime();
  const diff = Math.max(0, rawDiff);
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    expired: rawDiff <= 0,
  };
}

export const getSimCountdown = getCycleCountdown;

export function TrustBar({ legal, openCycle, upcomingCycle, monthlyCohort }: TrustBarProps) {
  const [countdown, setCountdown] = useState(() =>
    getCycleCountdown(openCycle?.closeAt || monthlyCohort?.nextMilestoneIso || null)
  );

  useEffect(() => {
    const targetIso = openCycle?.closeAt || monthlyCohort?.nextMilestoneIso || null;
    setCountdown(getCycleCountdown(targetIso));
    const id = window.setInterval(() => {
      setCountdown(getCycleCountdown(targetIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [openCycle?.closeAt, openCycle?.status, monthlyCohort?.nextMilestoneIso]);

  const isClosed = !openCycle || openCycle.status !== 'OPEN' || countdown.expired;

  return (
    <div className="no-print border-b border-emerald-950/15 dark:border-emerald-400/20 bg-[#E2EFEA]/92 dark:bg-[#081713]/92 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs text-[#2F4942] dark:text-stone-300">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold uppercase tracking-wide text-[#0D1B17] dark:text-white">{legal.programmeName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#0B5335] dark:text-emerald-300 tabular-nums font-semibold">{legal.rcNumber}</span>
          <span aria-hidden="true" className="hidden lg:inline">·</span>
          <span className="hidden lg:inline">{legal.registeredAddress}</span>
          <span aria-hidden="true">·</span>
          <span>{legal.supportEmail}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
          {monthlyCohort && (
            <span className="font-mono text-[#0B5335] dark:text-emerald-300 tabular-nums font-semibold">
              Pool {monthlyCohort.claimedSlots}/{monthlyCohort.maxContestants}
            </span>
          )}
          {!isClosed ? (
            <span className="font-mono text-[#92400E] dark:text-amber-300 tabular-nums font-semibold">
              Closes (21st): {String(countdown.days).padStart(2, '0')}d{' '}
              {String(countdown.hours).padStart(2, '0')}h{' '}
              {String(countdown.minutes).padStart(2, '0')}m{' '}
              {String(countdown.seconds).padStart(2, '0')}s
            </span>
          ) : (
            <span className="font-mono text-red-700 dark:text-red-300 tabular-nums font-semibold">
              {monthlyCohort?.phaseLabel || 'Cycle Closed'}
              {upcomingCycle ? ` · Next: ${upcomingCycle.name}` : ' · Opens 3rd'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

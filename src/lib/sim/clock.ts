let clockOffsetMs = 0;

export function getOffset(): number {
  return clockOffsetMs;
}

export function setOffset(ms: number): number {
  clockOffsetMs = Number.isFinite(ms) ? Math.trunc(ms) : 0;
  return clockOffsetMs;
}

export function advance(days = 0, hours = 0): number {
  const deltaMs =
    (Number(days) || 0) * 24 * 60 * 60 * 1000 +
    (Number(hours) || 0) * 60 * 60 * 1000;
  clockOffsetMs += Math.trunc(deltaMs);
  return clockOffsetMs;
}

export function reset(): number {
  clockOffsetMs = 0;
  return 0;
}

export function simNow(): Date {
  return new Date(Date.now() + clockOffsetMs);
}

export function getOffsetBreakdown(offsetMs = clockOffsetMs): {
  totalMs: number;
  days: number;
  hours: number;
  isNonZero: boolean;
} {
  const abs = Math.abs(offsetMs);
  const totalHours = Math.floor(abs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return {
    totalMs: offsetMs,
    days,
    hours,
    isNonZero: offsetMs !== 0,
  };
}

export function formatOffsetBanner(offsetMs = clockOffsetMs): string {
  if (offsetMs === 0) return '';
  const { days, hours } = getOffsetBreakdown(offsetMs);
  const sign = offsetMs >= 0 ? '+' : '-';
  return `Programme calendar offset: ${sign}${days} days ${hours} hours from UTC real time.`;
}

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface FeedbackMessage {
  id?: number;
  type: 'ok' | 'err' | 'info';
  text: string;
}

export function playSubmissionChime() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.11;
      const duration = idx === notes.length - 1 ? 0.55 : 0.24;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.04);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Web Audio may be blocked on muted contexts; fail silently.
  }
}

export function FeedbackToast({
  feedback,
  onDismiss,
  autoHideMs = 5500,
}: {
  feedback: FeedbackMessage | null;
  onDismiss: () => void;
  autoHideMs?: number;
}) {
  const [dragX, setDragX] = useState(0);
  const startXRef = useRef<number | null>(null);

  useEffect(() => {
    setDragX(0);
    startXRef.current = null;
    if (!feedback || autoHideMs <= 0) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, autoHideMs);
    return () => window.clearTimeout(timer);
  }, [feedback, autoHideMs, onDismiss]);

  if (!feedback || !feedback.text) return null;

  const isErr = feedback.type === 'err';
  const isInfo = feedback.type === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        startXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (startXRef.current === null) return;
        setDragX(e.clientX - startXRef.current);
      }}
      onPointerUp={() => {
        if (startXRef.current !== null && Math.abs(dragX) > 64) {
          onDismiss();
        } else {
          setDragX(0);
        }
        startXRef.current = null;
      }}
      onPointerCancel={() => {
        setDragX(0);
        startXRef.current = null;
      }}
      style={{
        transform: dragX !== 0 ? `translateX(${dragX}px)` : undefined,
        opacity: dragX !== 0 ? Math.max(0.25, 1 - Math.abs(dragX) / 160) : 1,
      }}
      className={`fixed bottom-20 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[420px] z-[60] touch-pan-y select-none rounded-2xl border shadow-2xl backdrop-blur-xl px-4 py-3.5 transition-all duration-150 ${
        isErr
          ? 'bg-red-50/95 border-red-400/70 text-red-950 dark:bg-red-950/95 dark:border-red-500/60 dark:text-red-50'
          : isInfo
            ? 'bg-amber-50/95 border-amber-400/70 text-amber-950 dark:bg-amber-950/95 dark:border-amber-500/60 dark:text-amber-50'
            : 'bg-emerald-50/95 border-emerald-600/50 text-[#0D1B17] dark:bg-emerald-950/95 dark:border-emerald-400/50 dark:text-emerald-50'
      }`}
    >
      <div className="flex items-start gap-3 text-xs sm:text-sm">
        <span className="mt-0.5 shrink-0">
          {isErr ? (
            <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-300" />
          ) : isInfo ? (
            <Info className="w-4 h-4 text-[#92400E] dark:text-amber-300" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#0B5335] dark:text-emerald-300" />
          )}
        </span>
        <div className="flex-1 space-y-1">
          <p className="font-medium leading-relaxed">{feedback.text}</p>
          <p className="text-[10px] font-mono opacity-65">Swipe left or right, or tap Cancel to close</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>
    </div>
  );
}

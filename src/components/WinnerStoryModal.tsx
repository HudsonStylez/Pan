import { ArrowLeft, Calendar, Globe2, HeartHandshake, Quote, Sparkles, X } from 'lucide-react';
import { Winner } from '../types.ts';

interface WinnerStoryModalProps {
  winner: Winner | null;
  onClose: () => void;
  onApplyClick: () => void;
}

export function WinnerStoryModal({ winner, onClose, onApplyClick }: WinnerStoryModalProps) {
  if (!winner) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${winner.publicName} Grant Recipient Profile`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-3xl bento-glass overflow-hidden my-auto shadow-2xl"
      >
        {/* Sticky Header with Back + Close */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-emerald-950/15 dark:border-white/12 bg-white/85 dark:bg-[#0D1614]/88">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary !min-h-9 !px-3.5 !py-1.5 !text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Stories
          </button>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
            Verified Grantee Profile · {winner.track} TRACK
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipient story"
            className="btn-secondary !min-h-9 !px-2.5 !py-1.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-8 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Portrait + Identity Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 aspect-[4/3] rounded-2xl overflow-hidden bg-emerald-950/10 dark:bg-stone-800 border border-emerald-950/15 dark:border-white/12">
              {winner.photoUrl ? (
                <img
                  src={winner.photoUrl}
                  alt={`${winner.publicName} — ${winner.businessName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-stone-500">
                  Portrait Verified
                </div>
              )}
            </div>

            <div className="md:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded-lg bg-[#0B5335]/12 dark:bg-emerald-500/20 text-[#0B5335] dark:text-emerald-300 font-semibold">
                  {winner.sector}
                </span>
                {winner.awardDate && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/12 text-[#92400E] dark:text-amber-300 font-semibold">
                    <Calendar className="w-3 h-3" />
                    Awarded {winner.awardDate}
                  </span>
                )}
              </div>

              <div>
                <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white leading-tight">
                  {winner.publicName}
                </h2>
                <div className="text-sm font-semibold text-[#0B5335] dark:text-emerald-300 mt-0.5">
                  {winner.businessName}
                </div>
                {winner.institutionName && (
                  <div className="text-xs text-[#2F4942] dark:text-stone-300 mt-0.5">
                    {winner.institutionName}
                    {winner.course ? ` · ${winner.course}` : ''}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#2F4942] dark:text-stone-300 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Globe2 className="w-3.5 h-3.5 text-[#0B5335] dark:text-emerald-300" />
                  {winner.country}
                </span>
                {winner.branchRegion && (
                  <span className="font-mono text-[11px]">{winner.branchRegion}</span>
                )}
              </div>
            </div>
          </div>

          {/* Quoted Highlight */}
          <div className="bento-glass-emerald rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300">
              <Quote className="w-3.5 h-3.5" />
              In Their Own Words
            </div>
            <p className="font-serif text-lg sm:text-xl italic leading-relaxed text-white">
              &ldquo;{winner.testimonial}&rdquo;
            </p>
          </div>

          {/* Journey Narrative Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bento-glass-subtle rounded-2xl p-5 space-y-2">
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                The Challenge Faced
              </div>
              <p className="text-xs sm:text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
                {winner.storyChallenge ||
                  'Like many founders and educators across Africa, reliable patient capital remained out of reach despite proven daily effort.'}
              </p>
            </div>

            <div className="bento-glass-subtle rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-[#0B5335] dark:text-emerald-300">
                <Sparkles className="w-3.5 h-3.5" />
                The Transformation
              </div>
              <p className="text-xs sm:text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
                {winner.storyTransformation || winner.testimonial}
              </p>
            </div>
          </div>

          {/* Advice to Future Builders */}
          <div className="bento-glass-subtle rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-[#0B5335] dark:text-emerald-300">
              <HeartHandshake className="w-4 h-4" />
              Words to Unseen Builders &amp; Next-Cycle Applicants
            </div>
            <p className="text-xs sm:text-sm text-[#0D1B17] dark:text-stone-100 leading-relaxed">
              {winner.storyAdvice ||
                'Verify your profile honestly, document real people served in your community, and stay persistent — your turn arrives when preparation meets fair opportunity.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-emerald-950/15 dark:border-white/12">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary !px-4 !py-2.5 !text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Stories
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onApplyClick();
              }}
              className="btn-primary !px-5 !py-2.5 !text-xs"
            >
              Start Your Own Free Application
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

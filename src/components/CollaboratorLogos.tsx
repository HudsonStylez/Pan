import { ArrowRight, Building2, Globe2, HeartHandshake, ShieldCheck } from 'lucide-react';
import { PublicRoutePath, Sponsor } from '../types.ts';

export function GooglePartnerLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-white/20 bg-white dark:bg-slate-950/95 shadow-xs ${
        compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className={compact ? 'w-5 h-5 shrink-0' : 'w-6 h-6 shrink-0'}
        aria-label="Google logo"
        role="img"
      >
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
        />
      </svg>
      <div className="leading-none">
        <div className="flex items-center gap-1">
          <span className="font-semibold tracking-tight text-slate-900 dark:text-white text-sm">Google</span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300">Africa</span>
        </div>
        {!compact && (
          <div className="text-[9px] font-mono uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-300 mt-0.5">
            Cloud · Ads · Startups
          </div>
        )}
      </div>
    </div>
  );
}

export function FederalGovernmentGrantLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 rounded-xl border border-emerald-700/25 dark:border-emerald-400/35 bg-emerald-950 text-white shadow-xs ${
        compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
      }`}
    >
      <svg
        viewBox="0 0 40 40"
        className={compact ? 'w-6 h-6 shrink-0' : 'w-7 h-7 shrink-0'}
        aria-label="Federal Government Grant Emblem"
        role="img"
      >
        <circle cx="20" cy="20" r="18" fill="#064E3B" stroke="#F59E0B" strokeWidth="1.6" />
        <path
          d="M12 15v9c0 5.2 8 9.2 8 9.2s8-4 8-9.2v-9H12z"
          fill="#0B5335"
          stroke="#FCD34D"
          strokeWidth="1.4"
        />
        <rect x="17" y="15" width="6" height="15.5" fill="#F8FAFC" opacity="0.92" />
        <path d="M20 7.5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#FBBF24" />
        <path
          d="M9.5 23.5c1.2 4.5 4.5 7.7 8.5 9.2M30.5 23.5c-1.2 4.5-4.5 7.7-8.5 9.2"
          stroke="#34D399"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <div className="leading-none">
        <div className="text-[11px] font-bold tracking-[0.06em] uppercase text-amber-300">
          Federal Grant
        </div>
        {!compact && (
          <div className="text-[9px] font-mono uppercase tracking-[0.12em] text-emerald-100/90 mt-0.5">
            Gov. Enterprise Charter
          </div>
        )}
      </div>
    </div>
  );
}

export function HumanAffairsServicesLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 rounded-xl border border-amber-500/35 dark:border-amber-400/35 bg-linear-to-r from-[#0F4D37] to-[#135D43] text-white shadow-xs ${
        compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
      }`}
    >
      <svg
        viewBox="0 0 40 40"
        className={compact ? 'w-6 h-6 shrink-0' : 'w-7 h-7 shrink-0'}
        aria-label="Human Affairs Services Emblem"
        role="img"
      >
        <circle cx="20" cy="20" r="18" fill="#0B3B2B" stroke="#FBBF24" strokeWidth="1.5" />
        <circle cx="20" cy="14" r="4" fill="#FCD34D" />
        <path
          d="M10.5 26.5c2.2-4.2 5.4-6 9.5-6s7.3 1.8 9.5 6"
          stroke="#34D399"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M13.5 30c2.1-2.6 4.3-3.6 6.5-3.6s4.4 1 6.5 3.6"
          stroke="#FBBF24"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M20 7v2.4M13.5 9.2l1.4 1.8M26.5 9.2l-1.4 1.8" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <div className="leading-none">
        <div className="text-[11px] font-bold tracking-[0.06em] uppercase text-white">
          Human Affairs
        </div>
        {!compact && (
          <div className="text-[9px] font-mono uppercase tracking-[0.12em] text-amber-200 mt-0.5">
            Welfare &amp; Social Relief
          </div>
        )}
      </div>
    </div>
  );
}

export function DangotePhilanthropyLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 rounded-xl border border-emerald-700/25 dark:border-amber-400/30 bg-[#0D3D2B] text-white shadow-xs ${
        compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
      }`}
    >
      <svg
        viewBox="0 0 36 36"
        className={compact ? 'w-5 h-5 shrink-0' : 'w-6 h-6 shrink-0'}
        aria-label="Philanthropic Endowment Emblem"
        role="img"
      >
        <polygon points="18,3 32,11 32,25 18,33 4,25 4,11" fill="#064E3B" stroke="#F59E0B" strokeWidth="1.8" />
        <path d="M12 24L18 11l6 13M14.5 19.5h7" stroke="#FCD34D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
      <div className="leading-none">
        <div className="text-[11px] font-bold tracking-[0.05em] uppercase text-amber-200">
          Dangote Foundation
        </div>
        {!compact && (
          <div className="text-[9px] font-mono uppercase tracking-[0.12em] text-emerald-100/85 mt-0.5">
            Endowment Patron
          </div>
        )}
      </div>
    </div>
  );
}

export function PartnerLogoRenderer({
  sponsor,
  compact = false,
  className = '',
}: {
  sponsor: Pick<Sponsor, 'name' | 'logoUrl'>;
  compact?: boolean;
  className?: string;
}) {
  const lower = (sponsor.name || '').toLowerCase();

  if (lower.includes('google')) {
    return (
      <div className={`inline-flex items-center ${className}`}>
        <GooglePartnerLogo compact={compact} />
      </div>
    );
  }
  if (lower.includes('humanitarian') || lower.includes('human affairs')) {
    return (
      <div className={`inline-flex items-center ${className}`}>
        <HumanAffairsServicesLogo compact={compact} />
      </div>
    );
  }
  if (lower.includes('federal government') || lower.includes('federal ministry of industry')) {
    return (
      <div className={`inline-flex items-center ${className}`}>
        <FederalGovernmentGrantLogo compact={compact} />
      </div>
    );
  }
  if (lower.includes('dangote')) {
    return (
      <div className={`inline-flex items-center ${className}`}>
        <DangotePhilanthropyLogo compact={compact} />
      </div>
    );
  }

  return (
    <img
      src={sponsor.logoUrl}
      alt={sponsor.name}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.dataset.fallbackApplied) {
          img.dataset.fallbackApplied = '1';
          img.src = '/src/assets/images/hero_pan_african_summit_1797464481179.jpg';
        }
      }}
      className={className || 'w-12 h-12 rounded-xl object-cover border border-emerald-700/20 dark:border-white/15 bg-white/90'}
    />
  );
}

export function CollaborationShowcaseStrip({
  onNavigate,
  variant = 'home',
}: {
  onNavigate: (route: PublicRoutePath) => void;
  variant?: 'home' | 'compact';
}) {
  return (
    <section className="rounded-3xl border border-emerald-700/25 dark:border-white/15 bg-linear-to-br from-white/95 via-emerald-50/70 to-amber-50/45 dark:from-slate-900/95 dark:via-emerald-950/75 dark:to-slate-900/95 p-6 sm:p-8 shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-emerald-700/15 dark:border-white/10">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#0B5335] dark:text-amber-300 font-bold">
            Official Institutional &amp; Technology Collaborations
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0D1B17] dark:text-white mt-1.5">
            In Collaboration with Federal Government Grant, Human Affairs Services &amp; Google
          </h2>
          <p className="text-sm text-[#355548] dark:text-emerald-100/85 mt-1.5 max-w-3xl leading-relaxed">
            Joint public-private oversight linking Federal enterprise &amp; education grant standards, Federal Ministry of Humanitarian Affairs social welfare priority desks, and Google digital empowerment &amp; advertising outreach across Africa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/sponsors')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold border border-emerald-700/25 dark:border-white/20 bg-white dark:bg-slate-900 text-[#0B5335] dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-white/10 transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            All Collaborators &amp; Logos <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/portal')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#0B5335] hover:bg-[#09432B] dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 shadow-sm transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Apply with Priority Desk <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        {/* 1. Federal Government Grant */}
        <div className="rounded-2xl border border-emerald-700/20 dark:border-emerald-400/25 bg-white/90 dark:bg-slate-950/75 p-5 flex flex-col justify-between gap-4 shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <FederalGovernmentGrantLogo />
              <Building2 className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0D1B17] dark:text-white">
                Federal Government Grant Initiative
              </h3>
              <p className="text-xs text-[#355548] dark:text-emerald-100/80 mt-1.5 leading-relaxed">
                Co-aligns national MSME industrialization, local cooperative cold-chain expansion, and accredited tertiary scholarship charters with transparent grant disbursement controls.
              </p>
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#0B5335] dark:text-amber-300 flex items-center gap-1.5 pt-2 border-t border-emerald-700/10 dark:border-white/10">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Enterprise &amp; Scholarship Charter Alignment
          </div>
        </div>

        {/* 2. Human Affairs Services */}
        <div className="rounded-2xl border border-amber-500/30 dark:border-amber-400/30 bg-white/90 dark:bg-slate-950/75 p-5 flex flex-col justify-between gap-4 shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <HumanAffairsServicesLogo />
              <HeartHandshake className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0D1B17] dark:text-white">
                Humanitarian &amp; Human Affairs Services
              </h3>
              <p className="text-xs text-[#355548] dark:text-emerald-100/80 mt-1.5 leading-relaxed">
                Operates dedicated Human Affairs social welfare verification so widows, elderly matriarchs, rural trade mothers, and vulnerable youth receive expedited shortlisting.
              </p>
            </div>
          </div>
          <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5 pt-2 border-t border-emerald-700/10 dark:border-white/10">
            <HeartHandshake className="w-3.5 h-3.5 shrink-0" /> Priority Human Affairs &amp; Family Protection
          </div>
        </div>

        {/* 3. Google Africa */}
        <div className="rounded-2xl border border-blue-500/25 dark:border-blue-400/30 bg-white/90 dark:bg-slate-950/75 p-5 flex flex-col justify-between gap-4 shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <GooglePartnerLogo />
              <Globe2 className="w-5 h-5 text-blue-600 dark:text-blue-300 shrink-0" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0D1B17] dark:text-white">
                Google — Official Tech &amp; Outreach Collaborator
              </h3>
              <p className="text-xs text-[#355548] dark:text-emerald-100/80 mt-1.5 leading-relaxed">
                Powers continental grant discovery via Google Search &amp; Ads, startup cloud credits, mobile-first outreach across 54 African nations, and STEM training tracks.
              </p>
            </div>
          </div>
          <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 flex items-center gap-1.5 pt-2 border-t border-emerald-700/10 dark:border-white/10">
            <Globe2 className="w-3.5 h-3.5 shrink-0" /> Digital Discovery, Cloud &amp; STEM Enablement
          </div>
        </div>
      </div>

      {variant === 'home' && (
        <div className="mt-5 rounded-2xl border border-emerald-700/15 dark:border-white/10 bg-white/75 dark:bg-white/5 p-3.5 flex flex-col sm:flex-row sm:items-center gap-4">
          <img
            src="/src/assets/images/human_affairs_community_grant_1797464485209.jpg"
            alt="Human Affairs community enterprise outreach"
            className="w-full sm:w-28 h-20 rounded-xl object-cover shrink-0 border border-emerald-700/15 dark:border-white/15"
          />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-[#0D1B17] dark:text-white">
              Direct Human Affairs Community Relief &amp; Federal Entrepreneurship Desk
            </div>
            <p className="text-xs text-[#355548] dark:text-emerald-100/80 mt-1 leading-relaxed">
              Applicants applying under family welfare, women-led cooperatives, widows, or rural agricultural trade can flag Human Affairs priority in Step 2 of their application for fast-track human review.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

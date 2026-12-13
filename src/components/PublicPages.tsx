import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Play,
  Quote,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  cycle as cycleDefaults,
  defaultFoundingSpeech,
  defaultPaymentClearingConfig,
  faqs,
  fees as feeDefaults,
  FOUNDERS_CONNECTION_TREE,
  howItWorksSteps,
  policy as policyDefaults,
  programme as foundationInfo,
  REGIONAL_BRANCHES,
  sectors,
  slots as slotDefaults,
  teamMembers,
  TOUR_COUNTRIES,
} from '../lib/sim/config.ts';
import {
  CarouselSlideItem,
  PaymentClearingConfig,
  PublicBootstrapData,
  PublicRoutePath,
  RegionalBranchItem,
  Sponsor,
  SponsorTier,
  Winner,
} from '../types.ts';
import { AnimatedProcessGuide } from './AnimatedProcessGuide.tsx';
import { CelebrationCarousel } from './CelebrationCarousel.tsx';
import { getCycleCountdown } from './TrustBar.tsx';
import { WinnerStoryModal } from './WinnerStoryModal.tsx';

interface PublicPagesProps {
  route: Exclude<PublicRoutePath, '/portal'>;
  data: PublicBootstrapData;
  onNavigate: (path: PublicRoutePath) => void;
}

const TIER_LABELS: Record<SponsorTier, string> = {
  LEAD_FEDERAL: 'Sovereign & Bilateral Partners',
  CO_FUNDER: 'Co-Funding Philanthropy & Banks',
  IN_KIND: 'Global Technology & Audit Partners',
  PATRON: 'Founding Individual Patrons',
};

const TIER_ORDER: SponsorTier[] = ['LEAD_FEDERAL', 'CO_FUNDER', 'IN_KIND', 'PATRON'];

function ReadMoreText({
  text,
  limit = 210,
  className = 'text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed',
}: {
  text: string;
  limit?: number;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const clean = text || '';
  if (clean.length <= limit) {
    return <p className={className}>{clean}</p>;
  }
  return (
    <div className="space-y-1.5">
      <p className={className}>{expanded ? clean : `${clean.slice(0, limit).trim()}...`}</p>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setExpanded((prev) => !prev);
        }}
        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border border-[#0B5335]/30 bg-emerald-950/5 text-[#0B5335] hover:bg-emerald-950/10 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300 dark:hover:bg-emerald-400/20 transition-colors cursor-pointer"
      >
        {expanded ? 'Show less' : 'Read more'}
      </button>
    </div>
  );
}

function GuidedStepCue({
  stepLabel,
  summary,
  actionLabel,
  onAction,
}: {
  stepLabel: string;
  summary: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="bento-glass-subtle rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
        <span className="font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
          What&apos;s Next · {stepLabel}
        </span>
        <span className="text-[#2F4942] dark:text-stone-300">{summary}</span>
      </div>
      <button
        type="button"
        onClick={onAction}
        className="btn-primary !min-h-9 !px-4 !py-1.5 !text-xs whitespace-nowrap shrink-0"
      >
        {actionLabel}
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function FoundersConnectionTreeBlock({
  compact = false,
  onNavigateAbout,
}: {
  compact?: boolean;
  onNavigateAbout?: () => void;
}) {
  const { root, executives, alliances, continentalArms } = FOUNDERS_CONNECTION_TREE;
  const [selectedArmId, setSelectedArmId] = useState<string>(executives[0]?.id || root.id);
  const allNodes = [root, ...executives, ...alliances, ...continentalArms];
  const focusedNode = allNodes.find((n) => n.id === selectedArmId) || root;

  return (
    <div className="bento-glass rounded-[2rem] p-6 sm:p-9 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#92400E] dark:text-amber-300 font-semibold">
            Institutional Lineage &amp; Governance Architecture
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0D1B17] dark:text-white tracking-wide">
            Founders, Alliance Partners &amp; Continental Connection Tree
          </h2>
          <p className="text-sm text-[#2F4942] dark:text-stone-300 max-w-2xl">
            Click any node in the Foundation hierarchy below to inspect their founding mandate, measurable contribution, and stewardship remarks.
          </p>
        </div>
        {compact && onNavigateAbout && (
          <button
            type="button"
            onClick={onNavigateAbout}
            className="btn-primary !px-4 !py-2.5 !text-xs whitespace-nowrap shrink-0"
          >
            Full Leadership Dossier
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Tier 1: Root Co-Founder Card */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => setSelectedArmId(root.id)}
          className={`w-full max-w-xl text-left rounded-3xl p-5 sm:p-6 transition-all cursor-pointer ${
            focusedNode.id === root.id
              ? 'bento-glass-emerald text-white ring-2 ring-amber-300/70'
              : 'bento-glass-emerald text-white opacity-95 hover:opacity-100'
          }`}
        >
          <div className="flex items-center gap-4">
            {root.imageUrl && (
              <img
                src={root.imageUrl}
                alt={root.name}
                className="w-16 h-16 rounded-2xl object-cover border border-white/25 shrink-0"
              />
            )}
            <div className="min-w-0 space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-widest text-amber-300">
                CO-FOUNDER &amp; CHARTER ARCHITECT
              </div>
              <div className="font-serif text-xl sm:text-2xl font-bold text-white truncate">
                {root.name}
              </div>
              <div className="text-xs text-emerald-100">{root.title} · {root.location}</div>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-emerald-50/95 italic mt-3 leading-relaxed">
            &ldquo;{root.remark}&rdquo;
          </p>
        </button>

        {/* Visual Connector Stem */}
        <div className="w-px h-7 bg-emerald-700/35 dark:bg-emerald-400/40" aria-hidden="true" />
        <div className="hidden md:block w-3/4 h-px bg-emerald-700/35 dark:bg-emerald-400/40" aria-hidden="true" />
      </div>

      {/* Tier 2 & 3: Secretariat Executives + Founding Alliance Partners */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {executives.map((node) => {
          const active = focusedNode.id === node.id;
          return (
            <div
              key={node.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedArmId(node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedArmId(node.id);
                }
              }}
              className={`text-left rounded-2xl p-4 sm:p-5 space-y-2.5 transition-all cursor-pointer ${
                active
                  ? 'bento-glass ring-2 ring-[#0B5335] dark:ring-emerald-400'
                  : 'bento-glass-subtle hover:border-[#0B5335]/50 dark:hover:border-emerald-400/45'
              }`}
            >
              <div className="flex items-center gap-3">
                {node.imageUrl && (
                  <img
                    src={node.imageUrl}
                    alt={node.name}
                    className="w-12 h-12 rounded-xl object-cover border border-emerald-950/15 dark:border-white/15 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-mono uppercase text-[#0B5335] dark:text-emerald-300 font-semibold">
                    Secretariat Branch
                  </div>
                  <div className="font-semibold text-sm text-[#0D1B17] dark:text-white truncate">
                    {node.name}
                  </div>
                  <div className="text-xs text-[#2F4942] dark:text-stone-400 truncate">
                    {node.title}
                  </div>
                </div>
              </div>
              <ReadMoreText
                text={node.contribution}
                limit={compact ? 110 : 180}
                className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed"
              />
            </div>
          );
        })}

        {!compact &&
          alliances.map((node) => {
            const active = focusedNode.id === node.id;
            return (
              <div
                key={node.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedArmId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedArmId(node.id);
                  }
                }}
                className={`text-left rounded-2xl p-4 sm:p-5 space-y-2.5 transition-all cursor-pointer ${
                  active
                    ? 'bento-glass ring-2 ring-[#92400E] dark:ring-amber-400'
                    : 'bento-glass-subtle hover:border-[#92400E]/50 dark:hover:border-amber-400/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  {node.imageUrl && (
                    <img
                      src={node.imageUrl}
                      alt={node.name}
                      className="w-12 h-12 rounded-xl object-cover border border-emerald-950/15 dark:border-white/15 bg-white shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono uppercase text-[#92400E] dark:text-amber-300 font-semibold">
                      Strategic Alliance
                    </div>
                    <div className="font-semibold text-sm text-[#0D1B17] dark:text-white truncate">
                      {node.name}
                    </div>
                    <div className="text-xs text-[#2F4942] dark:text-stone-400 truncate">
                      {node.location}
                    </div>
                  </div>
                </div>
                <ReadMoreText
                  text={node.contribution}
                  limit={160}
                  className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed"
                />
              </div>
            );
          })}
      </div>

      {/* Tier 4: Regional & Global Diaspora Arms */}
      {!compact && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {continentalArms.map((arm) => {
            const active = focusedNode.id === arm.id;
            return (
              <button
                key={arm.id}
                type="button"
                onClick={() => setSelectedArmId(arm.id)}
                className={`text-left rounded-2xl p-4 space-y-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bento-glass ring-2 ring-[#0B5335] dark:ring-emerald-400'
                    : 'bento-glass-subtle'
                }`}
              >
                <div className="text-[11px] font-mono text-[#0B5335] dark:text-emerald-300 font-semibold">
                  {arm.location}
                </div>
                <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">{arm.name}</div>
                <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                  {arm.contribution}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Focused Node Inspection Panel */}
      <div className="bento-glass-subtle rounded-2xl p-5 sm:p-6 space-y-2 border border-emerald-950/18 dark:border-emerald-500/25">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-[#0B5335] dark:text-emerald-300 font-semibold uppercase">
            Selected Node · {focusedNode.name} ({focusedNode.title})
          </span>
          <span className="text-[#92400E] dark:text-amber-300 font-semibold">{focusedNode.location}</span>
        </div>
        <p className="text-sm text-[#0D1B17] dark:text-stone-100 leading-relaxed">
          <strong className="font-semibold">Mandate &amp; Contribution: </strong>
          {focusedNode.contribution}
        </p>
        <p className="text-sm italic text-[#2F4942] dark:text-emerald-200 leading-relaxed">
          &ldquo;{focusedNode.remark}&rdquo;
        </p>
      </div>
    </div>
  );
}

function SponsorCard({
  sponsor,
  onSponsorInspect,
}: {
  sponsor: Sponsor;
  onSponsorInspect: (s: Sponsor) => void;
}) {
  const isAnchor = sponsor.linkUrl.startsWith('#');
  const isFeatured =
    sponsor.name.toLowerCase().includes('dangote') ||
    sponsor.name.toLowerCase().includes('google');

  return (
    <a
      href={sponsor.linkUrl}
      target={isAnchor ? undefined : '_blank'}
      rel={isAnchor ? undefined : 'noopener noreferrer'}
      onClick={(e) => {
        if (isAnchor) {
          e.preventDefault();
          onSponsorInspect(sponsor);
        }
      }}
      className={`group rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all ${
        isFeatured
          ? 'bento-glass-emerald hover:border-amber-300/70'
          : 'bento-glass hover:border-[#0B5335]/55 dark:hover:border-emerald-400/50'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="w-12 h-12 rounded-xl overflow-hidden border border-emerald-950/15 dark:border-white/20 bg-white/95 shrink-0">
            <img
              src={sponsor.logoUrl}
              alt={`${sponsor.name} emblem`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <ArrowUpRight
            className={`w-4 h-4 shrink-0 transition-colors ${
              isFeatured
                ? 'text-amber-300 group-hover:text-white'
                : 'text-[#2F4942] dark:text-stone-400 group-hover:text-[#0B5335] dark:group-hover:text-emerald-300'
            }`}
          />
        </div>
        <div>
          <div
            className={`text-xs font-mono font-semibold ${
              isFeatured
                ? 'text-amber-300'
                : 'text-[#92400E] dark:text-amber-300'
            }`}
          >
            {TIER_LABELS[sponsor.tier]}
          </div>
          <h3
            className={`font-semibold text-sm mt-1 leading-snug ${
              isFeatured ? 'text-white' : 'text-[#0D1B17] dark:text-white'
            }`}
          >
            {sponsor.name}
          </h3>
          <p
            className={`text-xs mt-1.5 leading-relaxed ${
              isFeatured ? 'text-emerald-100/95' : 'text-[#2F4942] dark:text-stone-300'
            }`}
          >
            {sponsor.roleDescription}
          </p>
        </div>
      </div>
      <div
        className={`text-xs font-mono font-medium truncate pt-2 border-t ${
          isFeatured
            ? 'text-amber-200 border-white/15'
            : 'text-[#0B5335] dark:text-emerald-300 border-emerald-950/12 dark:border-white/10'
        }`}
      >
        {sponsor.linkUrl}
      </div>
    </a>
  );
}

function WinnerCard({
  winner,
  onOpenStory,
  onPlayVideo,
}: {
  winner: Winner;
  onOpenStory: (winner: Winner) => void;
  onPlayVideo?: (winner: Winner) => void;
}) {
  const isAnonymizedPending =
    winner.publicPending === true || !winner.approvedAt || !winner.consentPublic;

  if (isAnonymizedPending) {
    return (
      <article className="bento-glass-subtle rounded-3xl overflow-hidden flex flex-col justify-between">
        <div>
          <div className="aspect-[4/3] bg-amber-950/6 dark:bg-amber-950/30 border-b border-emerald-950/12 dark:border-white/10 flex flex-col items-center justify-center p-6 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-[#92400E] dark:text-amber-300" />
            <div className="text-xs font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
              Pending Media &amp; Consent Approval
            </div>
          </div>
          <div className="p-6 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#2F4942] dark:text-stone-300">
              <span className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300">{winner.track}</span>
              <span aria-hidden="true">·</span>
              <span>{winner.sector}</span>
              {winner.cycleName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{winner.cycleName}</span>
                </>
              )}
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
              Award Slot Confirmed — Pending Story Release
            </h3>
            <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Grantee identity, portrait, and narrative await explicit public consent confirmation
              and moderator release.
            </p>
          </div>
        </div>
        <div className="px-6 pb-5 pt-3 text-xs font-mono text-[#78350F] dark:text-amber-300 border-t border-emerald-950/12 dark:border-white/10">
          Status: {winner.mediaStatus || 'PENDING_MEDIA'} · Identity Protected
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={() => onOpenStory(winner)}
      className="group bento-glass rounded-3xl overflow-hidden flex flex-col justify-between hover:border-[#0B5335]/60 dark:hover:border-emerald-400/60 transition-all cursor-pointer"
    >
      <div>
        <div className="aspect-[4/3] bg-emerald-950/8 dark:bg-white/5 overflow-hidden border-b border-emerald-950/12 dark:border-white/10 relative">
          <img
            src={winner.photoUrl}
            alt={`${winner.publicName} — ${winner.businessName}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-3 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-[10px] font-mono text-amber-200">
              {winner.awardDate || '2026 Cohort'}
            </span>
            {winner.videoUrl && onPlayVideo ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlayVideo(winner);
                }}
                className="btn-primary !min-h-8 !px-3 !py-1 !text-[11px]"
              >
                <Play className="w-3 h-3" />
                Film
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-950/90 border border-emerald-400/35 text-[10px] font-mono text-emerald-200">
                Read Journey →
              </span>
            )}
          </div>
        </div>
        <div className="p-5 sm:p-6 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#2F4942] dark:text-stone-300">
            <span className="font-mono text-[#0B5335] dark:text-emerald-300 font-semibold">
              {winner.track}
            </span>
            <span aria-hidden="true">·</span>
            <span>{winner.country}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[160px]">{winner.sector}</span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#0D1B17] dark:text-white group-hover:text-[#0B5335] dark:group-hover:text-emerald-300 transition-colors">
            {winner.businessName}
          </h3>
          {winner.branchRegion && (
            <div className="text-[11px] font-mono font-semibold text-[#92400E] dark:text-amber-300">
              {winner.branchRegion}
            </div>
          )}
          {winner.track === 'SCHOOL' && winner.institutionName && (
            <div className="text-xs text-[#0B5335] dark:text-emerald-200 bento-glass-subtle rounded-xl px-3 py-2 space-y-0.5">
              <div className="font-semibold">{winner.institutionName}</div>
              {winner.course && (
                <div className="text-[#2F4942] dark:text-stone-300">{winner.course}</div>
              )}
            </div>
          )}
          <p className="text-xs sm:text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed line-clamp-3 italic">
            &ldquo;{winner.testimonial}&rdquo;
          </p>
        </div>
      </div>
      <div className="px-6 pb-5 pt-3 flex items-center justify-between gap-2 text-xs font-semibold text-[#0D1B17] dark:text-stone-100 border-t border-emerald-950/12 dark:border-white/10">
        <span>{winner.publicName}</span>
        <span className="text-[#0B5335] dark:text-emerald-300 font-mono text-xs font-semibold">
          Full Profile →
        </span>
      </div>
    </article>
  );
}

function ClearingRailsMatrix({ clearing }: { clearing: PaymentClearingConfig }) {
  const activeOptions = (clearing.paymentOptions || []).filter((o) => o.active);
  const activeAccounts = (clearing.rotatingAccounts || []).filter((a) => a.active);

  return (
    <div className="bento-glass rounded-3xl p-6 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-white/12 pb-4">
        <div>
          <div className="text-xs font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
            Security Account Rotation ({clearing.rotationMode})
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white mt-0.5">
            Official Clearing Options &amp; Rotating Treasury Accounts
          </h2>
        </div>
        <span className="text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
          {activeOptions.length} Active Methods · {activeAccounts.length} Active Corridors
        </span>
      </div>

      <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
        {clearing.rotationNotice} {clearing.securityPolicyNote}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeOptions.map((opt) => (
          <div key={opt.id} className="bento-glass-subtle rounded-2xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#0D1B17] dark:text-white">{opt.label}</span>
              <span className="font-mono text-[11px] font-semibold text-[#0B5335] dark:text-emerald-300 shrink-0">
                {opt.currencies.join(' / ')}
              </span>
            </div>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">{opt.description}</p>
            <div className="text-[11px] font-mono text-[#92400E] dark:text-amber-300 pt-1 border-t border-emerald-950/12 dark:border-white/10">
              {opt.instructions}
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto bento-glass-subtle rounded-2xl">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-emerald-950/15 dark:border-white/12 text-[#2F4942] dark:text-stone-300">
            <tr>
              <th className="px-4 py-3">Corridor Label</th>
              <th className="px-4 py-3">Settlement Bank</th>
              <th className="px-4 py-3">Account Name</th>
              <th className="px-4 py-3">Account Number</th>
              <th className="px-4 py-3">Routing / SWIFT</th>
              <th className="px-4 py-3">Currency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-950/10 dark:divide-white/10 font-mono">
            {activeAccounts.map((acc) => (
              <tr key={acc.id}>
                <td className="px-4 py-3 font-sans font-semibold text-[#0D1B17] dark:text-white">
                  {acc.label}
                </td>
                <td className="px-4 py-3 font-sans text-[#2F4942] dark:text-stone-300">
                  {acc.bankName}
                </td>
                <td className="px-4 py-3 font-sans text-[#0D1B17] dark:text-stone-200">
                  {acc.accountName}
                </td>
                <td className="px-4 py-3 text-[#0B5335] dark:text-emerald-300 font-semibold tabular-nums">
                  {acc.accountNumber}
                </td>
                <td className="px-4 py-3 text-[#2F4942] dark:text-stone-400">
                  {acc.swiftOrRouting}
                </td>
                <td className="px-4 py-3 text-[#92400E] dark:text-amber-300 font-semibold">{acc.currency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PublicPages({ route, data, onNavigate }: PublicPagesProps) {
  const openCycle = data.cycles.find((c) => c.status === 'OPEN') || null;
  const displayCycle = openCycle || data.cycles[0] || null;
  const [countdown, setCountdown] = useState(() => getCycleCountdown(openCycle?.closeAt || null));
  const [selectedWinner, setSelectedWinner] = useState<Winner | null>(null);
  const [speechModalOpen, setSpeechModalOpen] = useState(false);
  const [winnerTrackFilter, setWinnerTrackFilter] = useState<'ALL' | 'BUSINESS' | 'SCHOOL'>('ALL');
  const [winnerSearch, setWinnerSearch] = useState('');
  const [videoModal, setVideoModal] = useState<{
    title: string;
    subtitle: string;
    poster: string;
    transcript: string;
  } | null>(null);
  const [sponsorModal, setSponsorModal] = useState<Sponsor | null>(null);

  useEffect(() => {
    setCountdown(getCycleCountdown(openCycle?.closeAt || null));
    const timer = window.setInterval(() => {
      setCountdown(getCycleCountdown(openCycle?.closeAt || null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [openCycle?.closeAt, openCycle?.status]);

  useEffect(() => {
    if (!speechModalOpen && !videoModal && !sponsorModal && !selectedWinner) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSpeechModalOpen(false);
        setVideoModal(null);
        setSponsorModal(null);
        setSelectedWinner(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [speechModalOpen, videoModal, sponsorModal, selectedWinner]);

  const isHeroClosed = !openCycle || openCycle.status !== 'OPEN' || countdown.expired;
  const approvedPublicWinners = useMemo(
    () => data.winners.filter((w) => !w.publicPending && w.approvedAt !== null && w.consentPublic),
    [data.winners]
  );
  const pendingAnonymizedWinners = useMemo(
    () => data.winners.filter((w) => w.publicPending || !w.approvedAt || !w.consentPublic),
    [data.winners]
  );
  const businessWinners = useMemo(
    () => approvedPublicWinners.filter((w) => w.track === 'BUSINESS'),
    [approvedPublicWinners]
  );
  const schoolWinners = useMemo(
    () => approvedPublicWinners.filter((w) => w.track === 'SCHOOL'),
    [approvedPublicWinners]
  );

  const filteredWinners = useMemo(() => {
    const q = winnerSearch.trim().toLowerCase();
    return approvedPublicWinners.filter((w) => {
      if (winnerTrackFilter !== 'ALL' && w.track !== winnerTrackFilter) return false;
      if (!q) return true;
      return (
        w.publicName.toLowerCase().includes(q) ||
        w.businessName.toLowerCase().includes(q) ||
        w.country.toLowerCase().includes(q) ||
        w.sector.toLowerCase().includes(q) ||
        (w.branchRegion || '').toLowerCase().includes(q)
      );
    });
  }, [approvedPublicWinners, winnerSearch, winnerTrackFilter]);

  const legal = data.settings.legal_identity;
  const clearingConfig =
    data.settings.payment_clearing_config || defaultPaymentClearingConfig;
  const foundingSpeech = data.settings.founding_speech || defaultFoundingSpeech;
  const carouselSlides = data.settings.carousel_slides?.items;
  const carouselTransition = data.settings.carousel_slides?.defaultTransition || 'cube';
  const regionalBranches: RegionalBranchItem[] =
    data.regionalBranches && data.regionalBranches.length > 0
      ? data.regionalBranches
      : [...REGIONAL_BRANCHES];

  const heroCopy = data.settings.home_hero || {
    kicker: `${foundationInfo.legalName} · Africa & Global Diaspora Arms`,
    motto: foundationInfo.motto,
    headline: 'Unlock Capital, Dignity & Global Recognition for Unseen Builders',
    subhead:
      'Get the opportunity to realize the rights the world never let you realize. Apply free across our African continental hubs and global diaspora arms.',
    primaryCta: 'Start Free Application',
    captionLabel: `${legal.rcNumber} · Co-Backed by Aliko Dangote Philanthropy & Google Africa`,
    captionText: 'Profile verification first, rotating treasury protection, and milestone awards.',
  };

  const liveFaqs =
    Array.isArray(data.settings.faq_entries?.items) && data.settings.faq_entries!.items.length > 0
      ? data.settings.faq_entries!.items
      : faqs;
  const bizFee = displayCycle?.feeAmount ?? feeDefaults.individual;
  const schoolFee = displayCycle?.schoolFeeAmount ?? feeDefaults.school;
  const feeCurrency = displayCycle?.feeCurrency ?? feeDefaults.currency;
  const bizSlots = displayCycle?.winnersBusiness ?? slotDefaults.business;
  const schoolSlots = displayCycle?.winnersSchool ?? slotDefaults.school;
  const cohort = data.monthlyCohort;
  const claimedSlots = cohort?.claimedSlots ?? 0;
  const maxPoolSlots = cohort?.maxContestants ?? slotDefaults.maxContestants;

  function handleExploreSlide(slide: CarouselSlideItem) {
    if (slide.id.includes('founder') || slide.title.toLowerCase().includes('lawson')) {
      setSpeechModalOpen(true);
      return;
    }
    const matched =
      approvedPublicWinners.find((w) =>
        slide.awardeeName.toLowerCase().includes(w.publicName.toLowerCase().split(' ')[0])
      ) || approvedPublicWinners[0];
    if (matched) {
      setSelectedWinner(matched);
    } else {
      onNavigate('/winners');
    }
  }

  return (
    <div className="space-y-16">
      {/* ------------------------------------------------------------------ */}
      {/* PAGE 1: HOME (EXPRESSIVE HERO + 3D CAROUSEL + TESTIMONIES + BENTO) */}
      {/* ------------------------------------------------------------------ */}
      {route === '/' && (
        <div className="space-y-12 sm:space-y-16 pt-5 sm:pt-7">
          {/* Atmospheric Luxury Grant Showcase Hero with Prominent Uppercase Grant Title */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
            <div className="bento-glass rounded-3xl px-5 py-4 sm:px-8 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#92400E] dark:text-amber-300 font-semibold">
                  OFFICIAL CONTINENTAL &amp; DIASPORA ENDOWMENT · {legal.rcNumber}
                </div>
                <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold uppercase tracking-[0.07em] text-[#0D1B17] dark:text-white leading-none">
                  {legal.programmeName}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('/eligibility')}
                  className="btn-secondary !px-4 !py-2.5 !text-xs"
                >
                  1. Check Eligibility
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/portal')}
                  className="btn-primary !px-4 !py-2.5 !text-xs"
                >
                  2. Apply &amp; Claim Slot (1–200)
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="relative rounded-[2rem] overflow-hidden border border-emerald-950/20 ring-1 ring-emerald-950/15 dark:border-emerald-400/25 dark:ring-emerald-400/20 bg-[#071913] text-white shadow-[0_24px_60px_-15px_rgba(7,56,35,0.28)] dark:shadow-2xl">
              {/* Atmospheric background photography layer */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-28 bg-cover bg-center"
                style={{
                  backgroundImage: "url('/sim-media/hero-enterprise.jpg')",
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-[#061812]/95 via-[#09291E]/90 to-[#0B1D26]/92"
              />

              <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Left Editorial Narrative & Live Cycle Countdown */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-semibold uppercase tracking-[0.2em] text-amber-300">
                      {heroCopy.kicker || `${legal.programmeName} · ${legal.rcNumber}`}
                    </div>
                    <div className="text-sm sm:text-base font-medium italic text-emerald-200/95">
                      &ldquo;{heroCopy.motto || foundationInfo.motto}&rdquo;
                    </div>
                    <h1 className="font-serif text-3xl sm:text-5xl font-bold text-white leading-[1.08] tracking-wide">
                      {heroCopy.headline}
                    </h1>
                    <p className="text-sm sm:text-base text-stone-200 leading-relaxed max-w-xl">
                      {heroCopy.subhead ||
                        `50 winners awarded every month out of a 200-contestant pool (${claimedSlots}/${maxPoolSlots} claimed). Individual entry is ₦${feeDefaults.individual.toLocaleString()} toward a ₦5,000,000 grant, and Teams (4–10 members) enter for ₦${feeDefaults.team.toLocaleString()} — with 100% fee refund + a 1-week international entrepreneurship tour for every winner.`}
                    </p>
                  </div>

                  {/* Live Countdown & Monthly Cycle Tracker */}
                  <div className="rounded-2xl border border-emerald-400/30 bg-black/40 backdrop-blur-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                      <span className="text-xs font-mono uppercase tracking-wider text-emerald-300 font-semibold">
                        {cohort?.phaseLabel ||
                          (isHeroClosed
                            ? 'Intake Closed — Reopens 3rd Next Month'
                            : `${displayCycle?.name || 'Monthly Cycle'} · Open 3rd–21st`)}
                      </span>
                      <span className="text-xs font-mono text-amber-200 tabular-nums">
                        {claimedSlots}/{maxPoolSlots} Contestants · {bizSlots + schoolSlots} Winners · 50-Ref Auto-Spot
                      </span>
                    </div>

                    {!isHeroClosed ? (
                      <div className="grid grid-cols-4 gap-2.5">
                        {[
                          { label: 'Days', value: countdown.days },
                          { label: 'Hours', value: countdown.hours },
                          { label: 'Mins', value: countdown.minutes },
                          { label: 'Secs', value: countdown.seconds },
                        ].map((unit) => (
                          <div
                            key={unit.label}
                            className="rounded-xl border border-white/20 bg-white/12 px-2 py-2.5 text-center"
                          >
                            <div className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums">
                              {String(unit.value).padStart(2, '0')}
                            </div>
                            <div className="text-[11px] uppercase tracking-wider text-stone-200 mt-0.5">
                              {unit.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-amber-400/35 bg-amber-950/40 p-3.5 text-xs sm:text-sm text-stone-100 leading-relaxed">
                        <span className="font-semibold text-amber-200">
                          {cohort?.phaseLabel || `${displayCycle?.name || 'Current cohort'} in winner review.`}
                        </span>{' '}
                        Winners are contacted 22nd–24th via Gmail, Phone &amp; WhatsApp, and announced &amp; toured 25th–31st. New registration opens on the 3rd (₦{feeDefaults.reroll.toLocaleString()} monthly reroll).
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('/portal')}
                        className="btn-amber !px-5 !py-3 !text-sm"
                      >
                        {heroCopy.primaryCta || 'Apply & Claim Contestant #'}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('/eligibility')}
                        className="min-h-10 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold border border-white/40 bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                      >
                        Free Eligibility Check
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('/winners')}
                        className="min-h-10 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold border border-emerald-300/45 bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-100 transition-colors cursor-pointer"
                      >
                        Meet {approvedPublicWinners.length} Verified Winners →
                      </button>
                    </div>
                  </div>

                  {/* Official Endorsement Caption Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-200 pt-1">
                    <span className="font-mono text-amber-200 font-medium">
                      {heroCopy.captionLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('/how-it-works')}
                      className="px-3 py-1.5 rounded-lg border border-emerald-300/40 bg-emerald-950/60 hover:bg-emerald-900/75 text-emerald-200 font-semibold transition-colors cursor-pointer"
                    >
                      Monthly Loop (3rd–21st / 25th) &amp; 15-Min Box Rules →
                    </button>
                  </div>
                </div>

                {/* Right: 3D Multi-Transition Celebration Carousel (Cube / Slide / Rotate / Scale Flip) */}
                <div className="lg:col-span-6">
                  <CelebrationCarousel
                    slides={carouselSlides}
                    defaultTransition={carouselTransition}
                    onExploreSlide={handleExploreSlide}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Reward Vault & Global Summit Art Section */}
          <section className="section-fade-ice py-10 sm:py-12 border-y border-emerald-950/15 dark:border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#92400E] dark:text-amber-300 font-semibold">
                    Monthly Merit Package · 50 Winners Selected on the 25th
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0D1B17] dark:text-white tracking-wide">
                    Every Winner&apos;s Reward Vault &amp; International Tour
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/portal')}
                  className="btn-primary !px-4 !py-2.5 !text-xs whitespace-nowrap shrink-0"
                >
                  Start Entry in Portal
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Art Featured Card 1: Reward Vault */}
                <div className="lg:col-span-6 bento-glass rounded-3xl overflow-hidden flex flex-col justify-between">
                  <div className="aspect-[16/9] relative overflow-hidden border-b border-emerald-950/15 dark:border-white/10">
                    <img
                      src="/sim-media/reward-vault-art.jpg"
                      alt="Pan-African Grant Foundation Capital Reward Vault"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-end p-5">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-widest text-amber-300">
                          NON-DILUTIVE CAPITAL + 100% ENTRY FEE RETURN
                        </div>
                        <div className="font-serif text-2xl sm:text-3xl font-bold text-white">
                          ₦5,000,000 Individual · Up to ₦25M Teams
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bento-glass-subtle rounded-2xl p-4 space-y-1.5">
                      <div className="text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                        INDIVIDUAL TIER · ₦5,000 ENTRY
                      </div>
                      <div className="text-xl font-bold font-mono text-[#0D1B17] dark:text-white tabular-nums">
                        ₦5,000,000 Award
                      </div>
                      <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                        Plus full ₦5,000 entry fee refunded on selection and 1 conference tour seat.
                      </p>
                    </div>
                    <div className="bento-glass-subtle rounded-2xl p-4 space-y-1.5">
                      <div className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
                        TEAM (4–10) TIER · ₦20,000 ENTRY
                      </div>
                      <div className="text-xl font-bold font-mono text-[#0D1B17] dark:text-white tabular-nums">
                        ₦10M – ₦25M Scaled
                      </div>
                      <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                        Register 4–10 co-builders transparently with scaled capital &amp; shared tour seats.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Art Featured Card 2: Global Entrepreneurship Tour */}
                <div className="lg:col-span-6 bento-glass rounded-3xl overflow-hidden flex flex-col justify-between">
                  <div className="aspect-[16/9] relative overflow-hidden border-b border-emerald-950/15 dark:border-white/10">
                    <img
                      src="/sim-media/global-summit-tour.jpg"
                      alt="1-Week International Entrepreneurship Conference Tour"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-end p-5">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-300">
                          ALL-EXPENSES-PAID 1-WEEK SUMMIT DELEGATION
                        </div>
                        <div className="font-serif text-2xl sm:text-3xl font-bold text-white">
                          6 Host Cities · Monthly Tour Schedule
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {TOUR_COUNTRIES.slice(0, 6).map((city) => (
                        <div
                          key={city}
                          className="bento-glass-subtle rounded-xl px-3 py-2 font-semibold text-[#0D1B17] dark:text-stone-100 flex items-center gap-2"
                        >
                          <Compass className="w-3.5 h-3.5 text-[#0B5335] dark:text-emerald-300 shrink-0" />
                          <span className="truncate">{city}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2F4942] dark:text-stone-300 pt-1">
                      <span>Outreach: 22nd–24th · Disbursement &amp; Tour: 25th–31st</span>
                      <span className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                        50 Referrals = Auto-Spot
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <GuidedStepCue
                stepLabel="Stage 1 of 3"
                summary="Verify your eligibility free in 30 seconds before opening your registration account."
                actionLabel="Run Eligibility Check"
                onAction={() => onNavigate('/eligibility')}
              />
            </div>
          </section>

          {/* Continuous Live Testimony Marquee Ribbon */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                Voices Across Africa &amp; The Diaspora · Click Any Story Card To Inspect Full Profile
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/winners')}
                className="btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs"
              >
                Browse All {approvedPublicWinners.length} Profiles →
              </button>
            </div>

            <div className="testimony-marquee-shell py-2">
              <div className="testimony-marquee-track flex gap-4 w-max">
                {[...approvedPublicWinners.slice(0, 12), ...approvedPublicWinners.slice(0, 12)].map(
                  (w, idx) => (
                    <button
                      key={`${w.id}-${idx}`}
                      type="button"
                      onClick={() => setSelectedWinner(w)}
                      className="w-80 shrink-0 text-left bento-glass rounded-2xl p-4 space-y-2.5 hover:border-[#0B5335] dark:hover:border-emerald-400 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={w.photoUrl}
                          alt={w.publicName}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-emerald-950/15 dark:border-white/15"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0D1B17] dark:text-white truncate">
                            {w.publicName}
                          </div>
                          <div className="text-[11px] font-mono font-semibold text-[#0B5335] dark:text-emerald-300 truncate">
                            {w.country} · {w.awardDate || '2026 Grantee'}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#2F4942] dark:text-stone-300 line-clamp-2 italic leading-relaxed">
                        &ldquo;{w.testimonial}&rdquo;
                      </p>
                    </button>
                  )
                )}
              </div>
            </div>
          </section>

          {/* Founding Speech Showcase — Hendrick Lawson */}
          <section className="section-fade-warm py-10 sm:py-12 border-y border-emerald-950/15 dark:border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
              <div className="bento-glass rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-4 space-y-4">
                  <div className="aspect-[4/5] rounded-2xl overflow-hidden border border-emerald-950/15 dark:border-white/15 bg-emerald-950/10 dark:bg-stone-900">
                    <img
                      src={foundingSpeech.photoUrl || defaultFoundingSpeech.photoUrl}
                      alt={`${foundingSpeech.founderName} — Founding Address`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      {foundingSpeech.founderName}
                    </div>
                    <div className="text-xs text-[#92400E] dark:text-amber-300 font-semibold">
                      {foundingSpeech.founderTitle}
                    </div>
                    <div className="text-xs font-mono text-[#2F4942] dark:text-stone-400">
                      {foundingSpeech.deliveredLocation}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-5">
                  <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#0B5335] dark:text-emerald-300 font-semibold">
                    <Quote className="w-4 h-4 text-[#92400E] dark:text-amber-300" />
                    Founding Convocation Speech
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0D1B17] dark:text-white leading-tight">
                    {foundingSpeech.addressTitle}
                  </h2>
                  <blockquote className="bento-glass-emerald rounded-2xl p-5 sm:p-6 font-serif text-lg sm:text-xl italic text-white leading-relaxed">
                    &ldquo;{foundingSpeech.openingQuote}&rdquo;
                  </blockquote>
                  <ReadMoreText text={foundingSpeech.paragraphs.join(' ')} limit={240} />
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setSpeechModalOpen(true)}
                      className="btn-primary !px-5 !py-2.5 !text-xs"
                    >
                      Open Full Convocation Transcript
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-mono text-[#2F4942] dark:text-stone-400">
                      {foundingSpeech.closingSignature}
                    </span>
                  </div>
                </div>
              </div>

              <FoundersConnectionTreeBlock
                compact
                onNavigateAbout={() => onNavigate('/about')}
              />
            </div>
          </section>

          {/* African Continental & Global Diaspora Branches */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-4">
              <div>
                <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                  Pan-African &amp; Global Presence ({regionalBranches.length} Arms)
                </div>
                <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
                  Continental African Hubs &amp; Diaspora Arms
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs shrink-0"
              >
                Secretariat &amp; Support Contacts
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {regionalBranches.map((branch) => (
                <div key={branch.id} className="bento-glass rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span
                      className={
                        branch.armType === 'CONTINENTAL_AFRICA'
                          ? 'text-[#0B5335] dark:text-emerald-300 font-semibold'
                          : 'text-[#92400E] dark:text-amber-300 font-semibold'
                      }
                    >
                      {branch.armType === 'CONTINENTAL_AFRICA'
                        ? 'AFRICA CONTINENTAL ARM'
                        : 'GLOBAL DIASPORA ARM'}
                    </span>
                    <Globe2 className="w-4 h-4 text-[#2F4942] dark:text-stone-400" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                    {branch.name}
                  </h3>
                  <div className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300">
                    {branch.cityCountry}
                  </div>
                  <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                    {branch.deskFocus}
                  </p>
                  <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400 pt-2 border-t border-emerald-950/12 dark:border-white/10">
                    {branch.address}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Animated Guided 8-Stage Walkthrough & Clickable Result Spreadsheet */}
          <section className="section-fade-emerald py-10 sm:py-12 border-y border-emerald-950/15 dark:border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-4">
                <div>
                  <div className="text-xs font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300 font-semibold">
                    Streamlined Eight-Stage Journey · Verification Priority
                  </div>
                  <h2 className="font-serif text-3xl font-bold text-[#0D1B17] dark:text-white mt-1">
                    Interactive Process Recording &amp; Live Cohort Ledger
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/how-it-works')}
                  className="btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs shrink-0"
                >
                  See Full 8-Stage Breakdown
                </button>
              </div>
              <AnimatedProcessGuide onApplyClick={() => onNavigate('/portal')} />
              <GuidedStepCue
                stepLabel="Stage 2 of 3"
                summary="Sign in or register your applicant account to select Individual or Team (4–10 members) and complete KYC."
                actionLabel="Open Portal & Begin"
                onAction={() => onNavigate('/portal')}
              />
            </div>
          </section>

          {/* Inclusive Opportunity, 50-Referral Federal Spot & Monthly Reroll Encouragement */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 bento-glass-emerald rounded-3xl p-6 sm:p-8 space-y-4 text-white">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-amber-300">
                  <HeartHandshake className="w-4 h-4" />
                  Priority Inclusion &amp; 50-Referral Federal Pathway
                </div>
                <h2 className="font-serif text-3xl font-semibold leading-tight">
                  Space for Elderly Matriarchs, Widows, Unsupported Families &amp; Unseen Geniuses
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                  Inside Section 1 of our portal, elders, widows, vulnerable households, and overlooked
                  technical builders share their authentic story directly with review officers. You
                  can also nominate deserving builders you believe in — reaching{' '}
                  <strong className="text-amber-300">50 verified referrals unlocks 1 guaranteed Federal Cohort spot</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/portal')}
                  className="btn-amber !px-5 !py-2.5 !text-xs"
                >
                  Open Portal &amp; 50-Referral Counter
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="lg:col-span-6 bento-glass rounded-3xl p-6 sm:p-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                  <Sparkles className="w-4 h-4" />
                  Monthly Loop: Open 3rd–21st · 25th Announcement &amp; Tour
                </div>
                <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white leading-tight">
                  Winning Probability Coaching &amp; ₦{feeDefaults.reroll.toLocaleString()} Monthly Reroll
                </h2>
                <p className="text-xs sm:text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
                  50 winners out of 200 contestants monthly receive full grants (₦5,000,000 Individual or scaled Team), 100% registration fee refund, and a 1-week entrepreneurship tour. Unselected contestants can reroll next month for ₦{feeDefaults.reroll.toLocaleString()} with bespoke section-by-section winning tips unlocked on resubmission.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="bento-glass-subtle rounded-xl p-3 text-xs">
                    <div className="font-semibold text-[#0B5335] dark:text-emerald-300">
                      50 Monthly Winners
                    </div>
                    <div className="text-[#2F4942] dark:text-stone-300 mt-0.5">
                      Refund + 1-week conference tour
                    </div>
                  </div>
                  <div className="bento-glass-subtle rounded-xl p-3 text-xs">
                    <div className="font-semibold text-[#0B5335] dark:text-emerald-300">
                      Resubmission Tips
                    </div>
                    <div className="text-[#2F4942] dark:text-stone-300 mt-0.5">
                      Guided coaching on second try
                    </div>
                  </div>
                  <div className="bento-glass-subtle rounded-xl p-3 text-xs">
                    <div className="font-semibold text-[#0B5335] dark:text-emerald-300">
                      22nd–24th Outreach
                    </div>
                    <div className="text-[#2F4942] dark:text-stone-300 mt-0.5">
                      Gmail, Call &amp; WhatsApp alerts
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Sponsor Lockup Preview */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-4">
                <div>
                  <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                    Sponsored by Aliko Dangote Philanthropy, Google Africa &amp; {data.sponsors.length} Sovereign Partners
                  </div>
                  <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
                    Programme Sponsors &amp; International Oversight
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/sponsors')}
                  className="btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs shrink-0"
                >
                  View Full Sponsor Directory
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {data.sponsors.slice(0, 6).map((sp) => (
                  <SponsorCard key={sp.id} sponsor={sp} onSponsorInspect={setSponsorModal} />
                ))}
              </div>
            </div>
          </section>

          {/* Winner Gallery Preview (6 Featured Stories of 22+) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-4">
              <div>
                <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                  {approvedPublicWinners.length} Consent-Verified Grantee Profiles
                </div>
                <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
                  Real Winners, Dates &amp; Transformation Stories
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/winners')}
                className="btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs shrink-0"
              >
                Explore All {approvedPublicWinners.length} Winners &amp; Filter →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {approvedPublicWinners.slice(0, 6).map((w) => (
                <WinnerCard
                  key={w.id}
                  winner={w}
                  onOpenStory={setSelectedWinner}
                  onPlayVideo={(item) =>
                    setVideoModal({
                      title: `${item.businessName} — Grantee Film`,
                      subtitle: `${item.publicName} · ${item.country} · ${item.sector}`,
                      poster: item.photoUrl,
                      transcript: item.testimonial,
                    })
                  }
                />
              ))}
            </div>
          </section>

          {/* 8-Sector Grid */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-4">
              <div>
                <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                  Priority Economic &amp; Education Tracks
                </div>
                <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
                  Eight Eligible Grant Sectors
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/sectors')}
                className="btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs shrink-0"
              >
                Explore All 8 Sectors
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {sectors.map((sec, idx) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onNavigate('/sectors')}
                  className="text-left bento-glass rounded-2xl p-5 space-y-2 hover:border-[#0B5335]/55 dark:hover:border-emerald-400/50 transition-all cursor-pointer"
                >
                  <div className="font-mono text-xs font-semibold text-[#0B5335] dark:text-emerald-300">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                  <h3 className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                    {sec.name}
                  </h3>
                  <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                    {sec.description}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* FAQ Preview */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-4">
              <div>
                <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                  Plain-English Answers
                </div>
                <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white mt-1">
                  Frequently Asked Questions
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/faq')}
                className="btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs shrink-0"
              >
                Read All {liveFaqs.length} FAQs
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {liveFaqs.slice(0, 4).map((item) => (
                <div key={item.question} className="bento-glass rounded-2xl p-6 space-y-2">
                  <h3 className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                    {item.question}
                  </h3>
                  <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 2: ABOUT                                                      */}
      {/* ------------------------------------------------------------------ */}
      {route === '/about' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bento-glass rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                About the {legal.programmeName}
              </div>
              <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
                Get the Opportunity to Realize the Rights the World Never Let You Realize
              </h1>
              <p className="text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed max-w-prose">
                The {legal.programmeName} unites continental African chambers, diaspora leaders,
                sovereign agencies, and private philanthropists to deploy transparent non-dilutive
                grants to verifiable enterprises, accredited schools, matriarchs, widows, and
                overlooked innovators.
              </p>
              <p className="text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed max-w-prose">
                With four African hubs (Abuja, Nairobi, Accra, Johannesburg) and global diaspora
                arms in London, Toronto, and Atlanta, every cohort separates independent screening,
                rotating treasury fee settlement, and winner moderation.
              </p>
              <button
                type="button"
                onClick={() => setSpeechModalOpen(true)}
                className="btn-primary !px-5 !py-2.5 !text-xs"
              >
                Read Co-Founder Hendrick Lawson&apos;s Founding Speech
              </button>
            </div>

            <div className="lg:col-span-5 bento-glass-emerald rounded-3xl p-6 sm:p-8 space-y-3 text-white">
              <div className="text-xs font-mono uppercase tracking-wider text-amber-300">
                Registered Legal Identity
              </div>
              <dl className="space-y-2.5 text-xs">
                <div className="pb-2 border-b border-white/15">
                  <dt className="text-emerald-200">Legal Name</dt>
                  <dd className="font-semibold text-white mt-0.5">{legal.programmeName}</dd>
                </div>
                <div className="pb-2 border-b border-white/15">
                  <dt className="text-emerald-200">Registration Number</dt>
                  <dd className="font-mono text-amber-300 mt-0.5">{legal.rcNumber}</dd>
                </div>
                <div className="pb-2 border-b border-white/15">
                  <dt className="text-emerald-200">Official Payment Account Name</dt>
                  <dd className="font-semibold text-white mt-0.5">
                    {legal.paymentAccountName || foundationInfo.paymentAccountName}
                  </dd>
                </div>
                <div>
                  <dt className="text-emerald-200">Registered Headquarters</dt>
                  <dd className="text-stone-100 mt-0.5">{legal.registeredAddress}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="space-y-6">
            <div className="border-b border-emerald-950/15 dark:border-white/12 pb-3">
              <h2 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white">
                Founding &amp; Secretariat Leadership
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {teamMembers.map((member) => (
                <div key={member.name} className="bento-glass rounded-3xl overflow-hidden">
                  <div className="aspect-square border-b border-emerald-950/15 dark:border-white/10">
                    <img
                      src={member.photoUrl}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-1.5">
                    <div className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
                      {member.role}
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      {member.name}
                    </h3>
                    <ReadMoreText
                      text={member.bio}
                      limit={140}
                      className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <FoundersConnectionTreeBlock />
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 3: SPONSORS                                                   */}
      {/* ------------------------------------------------------------------ */}
      {route === '/sponsors' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2">
              <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                Continental Philanthropy, Google Africa &amp; Sovereign Lockup
              </div>
              <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
                Programme Sponsors &amp; Global Partners
              </h1>
              <p className="text-sm text-[#2F4942] dark:text-stone-300 max-w-2xl leading-relaxed">
                Co-sponsored by African industrial philanthropy led by Aliko Dangote Philanthropy,
                officially promoted with Google Africa outreach and cloud clinics, and co-governed
                alongside sovereign African &amp; bilateral ministries.
              </p>
            </div>
            <div className="lg:col-span-5 aspect-[16/9] rounded-2xl overflow-hidden border border-emerald-950/15 dark:border-white/15">
              <img
                src="/sim-media/partner-summit-banner.jpg"
                alt="Pan-African Grant Foundation Institutional Partner Summit"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {TIER_ORDER.map((tier) => {
            const tierRows = data.sponsors.filter((s) => s.tier === tier);
            return (
              <div key={tier} className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white border-b border-emerald-950/15 dark:border-white/12 pb-2">
                  {TIER_LABELS[tier]}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {tierRows.map((sp) => (
                    <SponsorCard key={sp.id} sponsor={sp} onSponsorInspect={setSponsorModal} />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 4: SECTORS                                                    */}
      {/* ------------------------------------------------------------------ */}
      {route === '/sectors' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-2">
            <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
              Eight Priority Sectors
            </div>
            <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
              Eligible Business &amp; School Tracks
            </h1>
            <p className="text-sm text-[#2F4942] dark:text-stone-300 max-w-2xl">
              Applicants select the sector matching their registered corporate, cooperative, or
              accredited school mission. Priority windows also support widows, matriarchs, and
              unseen technical builders across every sector.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sectors.map((sec, idx) => (
              <div key={sec.id} className="bento-glass rounded-3xl p-6 space-y-3">
                <div className="text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                  SECTOR {String(idx + 1).padStart(2, '0')}
                </div>
                <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
                  {sec.name}
                </h2>
                <p className="text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
                  {sec.description}
                </p>
                <div className="pt-3 border-t border-emerald-950/15 dark:border-white/10 text-xs text-[#0D1B17] dark:text-stone-200">
                  <span className="font-semibold">Example eligible entities: </span>
                  {sec.examples[0]} · {sec.examples[1]}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 5: BUSINESS GRANT                                             */}
      {/* ------------------------------------------------------------------ */}
      {route === '/business-grant' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                Enterprise Track · {bizSlots} Winner Slots Per Cycle
              </div>
              <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
                Business Grant Track
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/portal')}
              className="btn-primary !px-5 !py-2.5 !text-xs shrink-0"
            >
              Apply Free for Business Grant
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bento-glass rounded-3xl p-6 space-y-2">
              <Briefcase className="w-5 h-5 text-[#0B5335] dark:text-emerald-300" />
              <h2 className="font-semibold text-base text-[#0D1B17] dark:text-white">
                Eligibility &amp; Priority Inclusion
              </h2>
              <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                Majority-owned by African Union citizens or diaspora partners operating continental
                impact, with verified corporate KYC and priority inclusion for matriarchs, widows,
                and vulnerable households.
              </p>
            </div>
            <div className="bento-glass rounded-3xl p-6 space-y-2">
              <CheckCircle2 className="w-5 h-5 text-[#0B5335] dark:text-emerald-300" />
              <h2 className="font-semibold text-base text-[#0D1B17] dark:text-white">
                What {bizSlots} Winners Receive
              </h2>
              <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                Non-dilutive capital disbursed straight into your verified settlement account with
                Processing → Verified → Completed tracking.
              </p>
            </div>
            <div className="bento-glass-emerald rounded-3xl p-6 space-y-2 text-white">
              <ShieldCheck className="w-5 h-5 text-amber-300" />
              <h2 className="font-semibold text-base text-white">
                Individual ({feeCurrency} {bizFee.toLocaleString()}) &amp; Team ({feeCurrency} {feeDefaults.team.toLocaleString()})
              </h2>
              <p className="text-xs text-emerald-100 leading-relaxed">
                Settled via the 15-minute rotating payment box after completing Section 7. Individual winners receive ₦5,000,000 + full ₦5,000 refund + 1-week entrepreneurship tour. Teams (4–10 members) receive scaled grants. Rerolls cost ₦{feeDefaults.reroll.toLocaleString()}/month.
              </p>
            </div>
          </div>

          <ClearingRailsMatrix clearing={clearingConfig} />
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 6: SCHOOL GRANT                                               */}
      {/* ------------------------------------------------------------------ */}
      {route === '/school-grant' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                Education Track · {schoolSlots} Award Slots Per Cycle
              </div>
              <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
                School &amp; Student STEM Grant Track
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/portal')}
              className="btn-primary !px-5 !py-2.5 !text-xs shrink-0"
            >
              Apply Free for School Grant
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bento-glass rounded-3xl p-6 space-y-2">
              <GraduationCap className="w-5 h-5 text-[#0B5335] dark:text-emerald-300" />
              <h2 className="font-semibold text-base text-[#0D1B17] dark:text-white">
                Student &amp; School Eligibility
              </h2>
              <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                Open to accredited African primary, secondary, and technical schools empowering young
                inventors and underserved student labs.
              </p>
            </div>
            <div className="bento-glass rounded-3xl p-6 space-y-2">
              <CheckCircle2 className="w-5 h-5 text-[#0B5335] dark:text-emerald-300" />
              <h2 className="font-semibold text-base text-[#0D1B17] dark:text-white">
                Profile Verification Priority
              </h2>
              <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                Ministry of Education accreditation, school registry number, and verified
                institutional bank account must match prior to panel acceptance.
              </p>
            </div>
            <div className="bento-glass-emerald rounded-3xl p-6 space-y-2 text-white">
              <ShieldCheck className="w-5 h-5 text-amber-300" />
              <h2 className="font-semibold text-base text-white">
                School Entry Fee ({feeCurrency} {schoolFee.toLocaleString()}) &amp; Refund Guarantee
              </h2>
              <p className="text-xs text-emerald-100 leading-relaxed">
                Settled inside the 15-minute payment instruction box (200 monthly slots max). Winning schools receive full fee reimbursement, laboratory/STEM funding disbursed 25th–31st, and conference representation. Rerolls are ₦{feeDefaults.reroll.toLocaleString()}/month.
              </p>
            </div>
          </div>

          <ClearingRailsMatrix clearing={clearingConfig} />
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 7: HOW IT WORKS (STREAMLINED 8-STAGE PROCESS & LEDGER)        */}
      {/* ------------------------------------------------------------------ */}
      {route === '/how-it-works' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-2">
            <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
              Monthly Loop (Open 3rd–21st · Winners 25th) · 200 Slots Max
            </div>
            <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
              How the Grant Process Works
            </h1>
            <p className="text-sm text-[#2F4942] dark:text-stone-300 max-w-2xl">
              Every applicant progresses cleanly from Gmail verification &amp; KYC through our gated 8-section wizard, 15-minute payment instruction box, and auto-publication — alongside 50-referral federal nominations.
            </p>
          </div>

          <AnimatedProcessGuide onApplyClick={() => onNavigate('/portal')} />

          <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {howItWorksSteps.map((s) => (
              <li
                key={s.step}
                className="bento-glass rounded-2xl p-6 flex gap-4 items-start"
              >
                <div className="font-mono text-sm font-semibold text-[#0B5335] dark:text-emerald-300 bento-glass-subtle rounded-xl px-3.5 py-2 shrink-0 tabular-nums">
                  Stage 0{s.step}
                </div>
                <div className="space-y-1">
                  <h2 className="font-semibold text-base text-[#0D1B17] dark:text-white">
                    {s.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
                    {s.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 8: WINNERS & TESTIMONIALS (22+ STORIES + PROFILES)            */}
      {/* ------------------------------------------------------------------ */}
      {route === '/winners' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                  Verified Grantee Archive · {businessWinners.length} Business &amp;{' '}
                  {schoolWinners.length} School Profiles
                </div>
                <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white mt-1">
                  Approved Winners, Dates &amp; Transformation Stories
                </h1>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/portal')}
                className="btn-primary !px-5 !py-2.5 !text-xs"
              >
                Submit Your Application →
              </button>
            </div>
            <p className="text-sm text-[#2F4942] dark:text-stone-300 max-w-3xl">
              Click any winner card below to read their full personal identity story — the obstacle
              they overcame, how grant capital transformed their household or school, and their direct
              advice to fellow applicants.
            </p>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {(['ALL', 'BUSINESS', 'SCHOOL'] as const).map((trk) => (
                <button
                  key={trk}
                  type="button"
                  onClick={() => setWinnerTrackFilter(trk)}
                  className={
                    winnerTrackFilter === trk
                      ? 'btn-primary !min-h-9 !px-4 !py-1.5 !text-xs'
                      : 'btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs'
                  }
                >
                  {trk === 'ALL'
                    ? `All Tracks (${approvedPublicWinners.length})`
                    : trk === 'BUSINESS'
                      ? `Business (${businessWinners.length})`
                      : `School (${schoolWinners.length})`}
                </button>
              ))}
              <input
                type="search"
                value={winnerSearch}
                onChange={(e) => setWinnerSearch(e.target.value)}
                placeholder="Filter by name, country, sector, or branch..."
                className="flex-1 min-w-[220px] glass-input rounded-xl px-3.5 py-2 text-xs"
              />
            </div>
          </div>

          {pendingAnonymizedWinners.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-emerald-950/15 dark:border-white/12 pb-2">
                <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
                  Newly Published Slots — Pending Story Release
                </h2>
                <span className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300 tabular-nums">
                  {pendingAnonymizedWinners.length} Slot(s) Protected
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {pendingAnonymizedWinners.map((w) => (
                  <WinnerCard key={w.id} winner={w} onOpenStory={setSelectedWinner} />
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredWinners.map((w) => (
              <WinnerCard
                key={w.id}
                winner={w}
                onOpenStory={setSelectedWinner}
                onPlayVideo={(item) =>
                  setVideoModal({
                    title: `${item.businessName} — Grantee Impact Film`,
                    subtitle: `${item.publicName} · ${item.country} · ${item.sector}`,
                    poster: item.photoUrl,
                    transcript: item.testimonial,
                  })
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 9: FAQ                                                        */}
      {/* ------------------------------------------------------------------ */}
      {route === '/faq' && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-2">
            <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
              Official Guidance Index ({liveFaqs.length} Entries)
            </div>
            <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
              Frequently Asked Questions
            </h1>
            <p className="text-sm text-[#2F4942] dark:text-stone-300">
              Clear answers on Individual (₦5,000 → ₦5M) vs Team (₦20,000 · 4–10 members) tiers, 15-minute payment box protection, 50-referral federal spots, and ₦1,500 monthly rerolls.
            </p>
          </div>

          <div className="space-y-4">
            {liveFaqs.map((item, idx) => (
              <div key={`${item.question}-${idx}`} className="bento-glass rounded-2xl p-6 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
                  Q{String(idx + 1).padStart(2, '0')}
                </div>
                <h2 className="font-semibold text-base text-[#0D1B17] dark:text-white">
                  {item.question}
                </h2>
                <p className="text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>

          <ClearingRailsMatrix clearing={clearingConfig} />
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 10: CONTACT                                                   */}
      {/* ------------------------------------------------------------------ */}
      {route === '/contact' && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
          <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-2">
            <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
              Official Applicant &amp; Diaspora Support Desk
            </div>
            <h1 className="font-serif text-4xl font-semibold text-[#0D1B17] dark:text-white">
              Contact the Grant Secretariat
            </h1>
          </div>

          <div className="bento-glass rounded-3xl p-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                <Mail className="w-3.5 h-3.5" /> Official Support Email
              </div>
              <div className="font-semibold text-[#0D1B17] dark:text-white">
                {legal.supportEmail}
              </div>
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(legal.supportEmail)}&su=${encodeURIComponent('Pan-African Grant Foundation Inquiry')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !min-h-9 !px-4 !py-1.5 !text-xs inline-flex"
              >
                Open Inquiry in Gmail →
              </a>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                <Phone className="w-3.5 h-3.5" /> Official Phone
              </div>
              <div className="font-mono font-semibold text-[#0D1B17] dark:text-white">
                {legal.supportPhone}
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                <MapPin className="w-3.5 h-3.5" /> Continental Headquarters
              </div>
              <div className="text-[#0D1B17] dark:text-stone-200">{legal.registeredAddress}</div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                <Landmark className="w-3.5 h-3.5" /> Named Contact Person
              </div>
              <div className="font-semibold text-[#0D1B17] dark:text-white">
                {legal.contactPerson || foundationInfo.contactPerson}
              </div>
            </div>
            <div className="sm:col-span-2 pt-4 border-t border-emerald-950/15 dark:border-white/10 text-xs text-[#2F4942] dark:text-stone-300">
              <span className="font-semibold text-[#0D1B17] dark:text-white">
                Stated Response Window:{' '}
              </span>
              {legal.responseWindow || foundationInfo.responseWindow}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {regionalBranches.map((b) => (
              <div key={b.id} className="bento-glass-subtle rounded-2xl p-5 space-y-1 text-xs">
                <div className="font-mono font-semibold text-[#92400E] dark:text-amber-300">
                  {b.cityCountry}
                </div>
                <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                  {b.name}
                </div>
                <div className="text-[#2F4942] dark:text-stone-300">{b.address}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* PAGE 11: LEGAL                                                     */}
      {/* ------------------------------------------------------------------ */}
      {(route === '/legal/terms' ||
        route === '/legal/privacy' ||
        route === '/legal/refund-policy' ||
        route === '/legal/grant-rules') && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bento-glass-subtle">
            {(
              [
                ['/legal/terms', 'Terms'],
                ['/legal/privacy', 'Privacy'],
                ['/legal/refund-policy', 'Refund & Rotation Policy'],
                ['/legal/grant-rules', 'Grant Rules'],
              ] as const
            ).map(([path, label]) => (
              <button
                key={path}
                type="button"
                onClick={() => onNavigate(path)}
                className={
                  route === path
                    ? 'btn-primary !min-h-9 !px-4 !py-1.5 !text-xs'
                    : 'btn-secondary !min-h-9 !px-4 !py-1.5 !text-xs'
                }
              >
                {label}
              </button>
            ))}
          </div>

          {(() => {
            const policyObj =
              route === '/legal/terms'
                ? data.settings.terms_of_service
                : route === '/legal/privacy'
                  ? data.settings.privacy_policy
                  : route === '/legal/refund-policy'
                    ? data.settings.refund_policy
                    : data.settings.grant_rules || {
                        title: 'Grant Rules & Eight-Stage Governance',
                        fullText: policyDefaults.grantRulesText,
                      };
            return (
              <article className="bento-glass rounded-3xl p-8 space-y-4">
                <div className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
                  {legal.programmeName} · {legal.rcNumber}
                </div>
                <h1 className="font-serif text-3xl font-semibold text-[#0D1B17] dark:text-white">
                  {policyObj.title}
                </h1>
                <ReadMoreText
                  text={policyObj.fullText}
                  limit={520}
                  className="text-sm text-[#2F4942] dark:text-stone-300 whitespace-pre-line leading-relaxed max-w-prose"
                />
              </article>
            );
          })()}

          {(route === '/legal/refund-policy' || route === '/legal/grant-rules') && (
            <ClearingRailsMatrix clearing={clearingConfig} />
          )}
        </section>
      )}

      {/* Site-Wide Unified Emerald-Frost Footer */}
      <footer className="border-t border-emerald-950/15 dark:border-emerald-400/20 bg-[#E2EFEA]/88 dark:bg-[#07110E]/88 backdrop-blur-xl py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center gap-2 text-[#0B5335] dark:text-emerald-300">
              <Landmark className="w-4 h-4 shrink-0" />
              <span className="font-display text-lg sm:text-xl font-bold uppercase tracking-[0.06em] text-[#0D1B17] dark:text-white">
                {legal.programmeName}
              </span>
            </div>
            <div className="text-xs font-medium italic text-[#0B5335] dark:text-emerald-300">
              &ldquo;{foundationInfo.motto}&rdquo;
            </div>
            <div className="text-xs font-mono text-[#2F4942] dark:text-stone-400 tabular-nums">
              {legal.rcNumber} · {legal.jurisdiction}
            </div>
            <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
              {legal.registeredAddress} · {legal.supportEmail} · {legal.supportPhone}
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {(
              [
                ['/', 'Home'],
                ['/eligibility', 'Eligibility Check (Free)'],
                ['/about', 'About'],
                ['/sponsors', 'Sponsors'],
                ['/sectors', 'Sectors'],
                ['/business-grant', 'Business Grant'],
                ['/school-grant', 'School Grant'],
                ['/how-it-works', 'How It Works (8 Stages)'],
                ['/winners', `Winners (${approvedPublicWinners.length})`],
                ['/faq', 'FAQ'],
                ['/contact', 'Contact & Branches'],
                ['/legal/terms', 'Terms'],
                ['/legal/privacy', 'Privacy'],
                ['/legal/refund-policy', 'Refund & Rotation'],
                ['/legal/grant-rules', 'Grant Rules'],
              ] as const
            ).map(([path, label]) => (
              <button
                key={path}
                type="button"
                onClick={() => onNavigate(path)}
                className="text-left px-2.5 py-1.5 rounded-lg font-medium text-[#0D1B17] dark:text-stone-200 hover:text-[#0B5335] hover:bg-emerald-950/6 dark:hover:text-emerald-300 dark:hover:bg-white/8 hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {/* Winner Story Profile Modal (with Back & Close) */}
      <WinnerStoryModal
        winner={selectedWinner}
        onClose={() => setSelectedWinner(null)}
        onApplyClick={() => onNavigate('/portal')}
      />

      {/* Full Hendrick Lawson Founding Speech Modal (with Back & Close) */}
      {speechModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Hendrick Lawson Founding Address"
          onClick={() => setSpeechModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bento-glass rounded-3xl overflow-hidden my-auto shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-emerald-950/15 dark:border-white/12 bg-white/85 dark:bg-[#0D1614]/88">
              <button
                type="button"
                onClick={() => setSpeechModalOpen(false)}
                className="btn-secondary !min-h-9 !px-3.5 !py-1.5 !text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                Founding Charter Convocation Address
              </span>
              <button
                type="button"
                onClick={() => setSpeechModalOpen(false)}
                aria-label="Close founding speech"
                className="btn-secondary !min-h-9 !px-2.5 !py-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center gap-4">
                <img
                  src={foundingSpeech.photoUrl || defaultFoundingSpeech.photoUrl}
                  alt={foundingSpeech.founderName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover border border-emerald-950/15 dark:border-white/15 shrink-0"
                />
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
                    {foundingSpeech.addressTitle}
                  </h2>
                  <div className="text-xs text-[#0B5335] dark:text-emerald-300 font-semibold mt-0.5">
                    {foundingSpeech.founderName} · {foundingSpeech.founderTitle}
                  </div>
                </div>
              </div>

              <blockquote className="bento-glass-emerald rounded-2xl p-5 font-serif text-lg italic text-white leading-relaxed">
                &ldquo;{foundingSpeech.openingQuote}&rdquo;
              </blockquote>

              <div className="space-y-4 text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
                {foundingSpeech.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              <div className="pt-4 border-t border-emerald-950/15 dark:border-white/12 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
                  {foundingSpeech.closingSignature}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSpeechModalOpen(false);
                    onNavigate('/portal');
                  }}
                  className="btn-primary !px-5 !py-2.5 !text-xs"
                >
                  Apply Free Now →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video Briefing Preview Modal */}
      {videoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setVideoModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bento-glass rounded-3xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-950/15 dark:border-white/12 bg-white/85 dark:bg-[#0D1614]/88">
              <button
                type="button"
                onClick={() => setVideoModal(null)}
                className="btn-secondary !min-h-9 !px-3.5 !py-1.5 !text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="text-xs font-mono text-[#0D1B17] dark:text-stone-100 truncate px-3">
                {videoModal.subtitle}
              </span>
              <button
                type="button"
                onClick={() => setVideoModal(null)}
                aria-label="Close video briefing"
                className="btn-secondary !min-h-9 !px-2.5 !py-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-[#1C1917] relative">
              <img
                src={videoModal.poster}
                alt={videoModal.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-6 text-white space-y-1">
                <div className="text-xs font-mono text-[#FDE68A]">Programme Story Briefing</div>
                <div className="font-serif text-xl font-semibold">{videoModal.title}</div>
                <p className="text-xs text-stone-200 leading-relaxed">{videoModal.transcript}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Sponsor Registry Sheet */}
      {sponsorModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSponsorModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-glass rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-emerald-950/15 dark:border-white/12 pb-3">
              <div>
                <div className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
                  {TIER_LABELS[sponsorModal.tier]}
                </div>
                <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white mt-1">
                  {sponsorModal.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSponsorModal(null)}
                aria-label="Close sponsor details"
                className="btn-secondary !min-h-9 !px-2.5 !py-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
              {sponsorModal.roleDescription}
            </p>
            <div className="text-xs font-mono text-[#0B5335] dark:text-emerald-300 bento-glass-subtle rounded-xl p-3 break-all">
              Registry Link: {sponsorModal.linkUrl}
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSponsorModal(null)}
                className="btn-secondary !px-4 !py-2 !text-xs"
              >
                ← Back
              </button>
              <a
                href={sponsorModal.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !px-4 !py-2 !text-xs"
              >
                Visit Partner Site ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

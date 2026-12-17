import { Fragment, useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileCheck2,
  FileText,
  Filter,
  Globe,
  Hash,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Play,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, getAuthToken } from '../api.ts';
import { setOffset } from '../lib/sim/clock.ts';
import {
  defaultCarouselSlides,
  defaultFoundingSpeech,
  defaultPaymentClearingConfig,
  NEW_YEAR_PREDRAFTS,
  rubricCriteria,
  schoolRubricCriteria,
  sectors as allSectors,
  simNow,
  virtualBank,
} from '../lib/sim/config.ts';
import {
  AuditLogRow,
  AuthUser,
  CarouselSlideItem,
  CarouselTransitionMode,
  Cycle,
  CycleStatus,
  DemoStepResult,
  EmailTemplateItem,
  FaqSettingItem,
  FinanceAlert,
  FormRulesSetting,
  FoundingSpeechSetting,
  HomeHeroSetting,
  OfficialReceipt,
  OutboxMessage,
  PaymentClearingConfig,
  QaChecklistItem,
  SecondChanceRecord,
  SimulationResetReport,
  Sponsor,
  SponsorTier,
  TrackType,
  UserRole,
  Winner,
} from '../types.ts';
import {
  AdminPaymentConfigPanel,
  CreatePaymentModal,
  EditPaymentModal,
} from './AdminPaymentControls.tsx';
import { PartnerLogoRenderer } from './CollaboratorLogos.tsx';
import { FeedbackMessage, FeedbackToast } from './FeedbackToast.tsx';
import { ReceiptModal } from './ReceiptModal.tsx';
import { ResilientImage } from './ResilientImage.tsx';
import { getSimCountdown } from './TrustBar.tsx';

export type AdminModuleKey =
  | 'overview'
  | 'cycles'
  | 'contestants'
  | 'applications'
  | 'screening'
  | 'payments'
  | 'winners'
  | 'moderation'
  | 'sponsors'
  | 'content'
  | 'users'
  | 'support-chat'
  | 'outbox'
  | 'system-control'
  | 'qa-checklist';

interface NavGroup {
  group: string;
  items: Array<{ key: AdminModuleKey; label: string; icon: any }>;
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    group: 'Operations',
    items: [
      { key: 'overview', label: 'Overview', icon: BarChart3 },
      { key: 'cycles', label: 'Cycle Manager', icon: Calendar },
      { key: 'contestants', label: '200-Slot Pool', icon: Hash },
      { key: 'applications', label: 'Applications', icon: FileText },
      { key: 'screening', label: 'Screening', icon: FileCheck2 },
      { key: 'payments', label: 'Payments', icon: Receipt },
    ],
  },
  {
    group: 'Awards & Growth',
    items: [
      { key: 'winners', label: 'Winners', icon: Award },
      { key: 'moderation', label: 'Media Moderation', icon: ImageIcon },
      { key: 'sponsors', label: 'Sponsors', icon: Globe },
      { key: 'content', label: 'Content', icon: Layers },
    ],
  },
  {
    group: 'Communications & Access',
    items: [
      { key: 'users', label: 'Users & Security', icon: Users },
      { key: 'support-chat', label: 'Support Chat & Alerts', icon: MessageSquare },
      { key: 'outbox', label: 'Outbox', icon: Mail },
    ],
  },
  {
    group: 'Governance & QA',
    items: [
      { key: 'system-control', label: 'System Control', icon: Sliders },
      { key: 'qa-checklist', label: 'QA Checklist', icon: ListChecks },
    ],
  },
];

interface ReviewerRow {
  id: number;
  userId: number;
  sectorTrack: string;
  active: boolean;
}

const ALL_STATUS_ORDER = [
  'DRAFT',
  'PAYMENT_PENDING',
  'SUBMITTED',
  'PASSED_SCREENING',
  'SHORTLISTED',
  'PAID',
  'SELECTED',
  'SECOND_CHANCE',
  'ELIGIBILITY_FAILED',
  'EXPIRED',
  'REFUNDED',
];

const CLIENT_DEFAULT_FORM_RULES: FormRulesSetting = {
  minStoryWords: 50,
  maxContestants: 200,
  allowSkipOptional: true,
  waitBannerTitle: 'Payment Submitted — Please Wait While Your Payment Is Reviewed',
  waitBannerMessage:
    'We heard your submission! Our team is confirming your transfer now. Meanwhile, you can share your referral link toward the 50-referral auto-spot promise or return to any optional items you skipped.',
};

const CLIENT_DEFAULT_EMAIL_TEMPLATES: Record<string, EmailTemplateItem> = {
  email_verification: {
    subject: 'Verify your {{programmeName}} email address',
    body: 'Welcome to {{programmeName}}. Use verification token {{token}} or click the confirmation link to activate your email address and unlock instant entry.',
  },
  welcome_registered: {
    subject: 'Welcome to {{programmeName}} — Referral Code {{referralCode}} Ready',
    body: 'Hello {{applicantName}}, your account is active! Complete your 5-step application at your own pace and share code {{referralCode}} to start building toward your 50-referral auto-spot.',
  },
  draft_saved: {
    subject: 'Application progress saved — {{cycleName}}',
    body: 'Hi {{applicantName}}, your application draft #{{applicationId}} ({{completenessScore}}% complete) is safely saved. Any skipped optional fields stay highlighted so you can finish them anytime.',
  },
  application_submitted: {
    subject: 'Application #{{applicationId}} received — {{cycleName}} ({{track}})',
    body: 'Hello {{applicantName}}, your {{track}} application for {{entityName}} has been submitted smoothly in {{cycleName}}. Thank you for sharing your work with {{programmeName}}.',
  },
  payment_submitted_wait: {
    subject: 'Payment proof received — Please wait while your payment is reviewed (APP-{{applicationId}})',
    body: 'Hi {{applicantName}}, we have received your transfer remark and receipt for Contestant #{{contestantNumber}} (Ref: {{referenceId}}). Please wait while our team reviews your payment. While waiting, you have {{referralsRemaining}} referrals remaining toward the 50-referral auto-spot promise!',
  },
  payment_approved: {
    subject: 'Payment confirmed & entry published — Contestant #{{contestantNumber}}',
    body: 'Great news {{applicantName}}! Your payment (Ref: {{referenceId}}) has been confirmed and your Contestant #{{contestantNumber}} slot is now officially published in {{cycleName}}.',
  },
  payment_receipt: {
    subject: 'Official Payment Receipt {{receiptNumber}} — {{programmeName}}',
    body: 'Payment of {{currency}} {{amount}} confirmed via {{gateway}} (Ref: {{gatewayReference}}) for APP-{{applicationId}}. Receipt Number: {{receiptNumber}}.',
  },
  screening_passed: {
    subject: 'Screening passed — APP-{{applicationId}} moving to monthly review',
    body: 'Congratulations {{applicantName}}, {{entityName}} passed initial review for {{cycleName}}. Please watch your dashboard and Messages & Receipts for your next update.',
  },
  screening_failed: {
    subject: 'Review update for APP-{{applicationId}} — How to refine & re-enter',
    body: 'Hello {{applicantName}}, your entry APP-{{applicationId}} requires a quick update ({{reason}}). You can edit your draft or re-enter the next monthly round with step-by-step tips unlocked.',
  },
  referral_milestone: {
    subject: '50-Referral Milestone Reached — Priority Spot Unlocked!',
    body: 'Congratulations {{applicantName}}! You reached {{target}} verified referrals and unlocked a guaranteed priority spot in {{programmeName}}.',
  },
  reroll_activated: {
    subject: 'Next-Month Re-Entry active — Winning tips unlocked for APP-{{applicationId}}',
    body: 'Hi {{applicantName}}, your next-month re-entry into {{cycleName}} is active (Fee: {{currency}} {{rerollFee}}). Helpful starter and continuation tips are now visible across your 5-step application.',
  },
  second_chance: {
    subject: 'Free second-chance re-entry invitation — {{cycleName}}',
    body: 'Hello {{applicantName}}, we carried your previous work forward with a free re-entry invitation in {{cycleName}}. Confirm in one tap from your dashboard.',
  },
  award_selection: {
    subject: 'Monthly Selection Notice — {{cycleName}}',
    body: 'Update regarding your application APP-{{applicationId}} in {{cycleName}}. Please log into your portal to view your selection status, refund/disbursement schedule, and next steps.',
  },
  support_reply: {
    subject: 'Support desk reply from {{programmeName}}',
    body: 'Hello {{applicantName}}, our support team replied to your message: "{{replyExcerpt}}". Open the support chatbox anytime to continue the conversation.',
  },
};

const EMAIL_TEMPLATE_LABELS: Record<string, string> = {
  email_verification: '1. Email Verification',
  welcome_registered: '2. Welcome & Referral Code',
  draft_saved: '3. Application Draft Saved',
  application_submitted: '4. Application Submitted',
  payment_submitted_wait: '5. Payment Submitted (Please Wait)',
  payment_approved: '6. Payment Approved & Auto-Published',
  payment_receipt: '7. Official Payment Receipt',
  screening_passed: '8. Initial Review Passed',
  screening_failed: '9. Review Update & Refinement',
  referral_milestone: '10. 50-Referral Auto-Spot Unlocked',
  reroll_activated: '11. Next-Month Re-Entry & Tips Unlocked',
  second_chance: '12. Free Second-Chance Invitation',
  award_selection: '13. Final Round Selection Notice',
  support_reply: '14. Support Chat Reply Alert',
};

interface AdminUserPromptItem {
  key: string;
  label: string;
  category: 'ADMIN_NOTICE' | 'FINANCE' | 'SCREENING' | 'WINNER';
  subject: string;
  body: string;
}

function buildAdminUserPrompts(
  u: AuthUser,
  settingsMap: Record<string, any>
): AdminUserPromptItem[] {
  const legal = (settingsMap?.legal_identity || {}) as Record<string, string>;
  const programmeName = legal.programmeName || 'Pan-African Grant Foundation';
  const supportEmail = legal.supportEmail || 'grants@paeegf.org';
  const displayName =
    u.fullName?.trim() || (u.email ? u.email.split('@')[0] : 'Applicant');
  const appRef = u.latestAppId ? `APP-${u.latestAppId}` : 'your application';
  const spotLabel = u.latestContestantNumber
    ? `Contestant #${u.latestContestantNumber}`
    : 'your monthly spot';
  const refCode = u.referralCode || `PAEEGF-${u.id}79`;
  const refCount = u.referralsCount ?? 0;
  const refRemaining = u.referralsRemaining ?? Math.max(0, 50 - refCount);
  const bankSummary = u.bankName
    ? `${u.bankName} (${u.bankAccountNumber || 'account pending'})`
    : 'your registered payout bank account';

  return [
    {
      key: 'welcome_continue',
      label: '1. Welcome & Continue Application',
      category: 'ADMIN_NOTICE',
      subject: `Welcome to ${programmeName} — Complete ${appRef}`,
      body: `Hello ${displayName},\n\nThank you for joining the ${programmeName}. Your portal account (${u.email}) and personal referral code (${refCode}) are active.\n\nPlease sign in to complete your 5-step application and unlock your designated payment details on Step 5. You currently have ${refCount} of 50 verified referrals toward a guaranteed priority spot.\n\nNeed assistance? Reply to ${supportEmail} or message us in the portal Support Chatbox.\n\nWarm regards,\n${programmeName} Support Desk`,
    },
    {
      key: 'payment_under_review',
      label: '2. Payment Proof Under Review',
      category: 'FINANCE',
      subject: `Payment Proof Received for ${appRef} — Under Review`,
      body: `Hello ${displayName},\n\nWe have received your payment transfer details for ${appRef} (${spotLabel}). Please wait while our finance desk confirms your transfer.\n\nWhile we verify, you can share your referral link/code (${refCode}) — you have ${refRemaining} referrals remaining toward the 50-referral auto-spot promise — or return to fill in any optional questions you skipped.\n\nWarm regards,\n${programmeName} Finance Desk\n${supportEmail}`,
    },
    {
      key: 'payment_confirmed',
      label: '3. Payment Confirmed & Spot Active',
      category: 'FINANCE',
      subject: `Confirmed: ${spotLabel} is Active in This Month's 200-Spot Round`,
      body: `Congratulations ${displayName},\n\nYour payment for ${appRef} has been confirmed and ${spotLabel} is now officially active inside this month's 200-spot round!\n\nKey upcoming dates:\n- Registration closes on the 21st\n- Winner outreach & verification: 22nd–24th\n- Public announcement & disbursement (${bankSummary}): 25th–31st\n\nWarm regards,\n${programmeName} Administration\n${supportEmail}`,
    },
    {
      key: 'winner_outreach',
      label: '4. Winner Outreach (22nd–24th)',
      category: 'WINNER',
      subject: `URGENT Winner Outreach: ${appRef} Selected for Verification (${programmeName})`,
      body: `Congratulations ${displayName}!\n\nFollowing independent evaluation, ${appRef}${u.entityName ? ` (${u.entityName})` : ''} has been selected among this month's top 50 recipients.\n\nPlease confirm your payout account (${bankSummary}) and contact details (${u.phone || u.whatsappNumber || u.email}) by replying to ${supportEmail} or confirming inside your portal before the 25th public announcement so your grant, 100% fee refund, and 1-week entrepreneurship tour schedule can be finalized.\n\nWarm regards,\n${programmeName} Award Board`,
    },
    {
      key: 'complete_optional',
      label: '5. Complete Optional / Skipped Items',
      category: 'SCREENING',
      subject: `Quick Tip to Strengthen ${appRef} (${programmeName})`,
      body: `Hello ${displayName},\n\nYour application ${appRef} is safely stored in our system. To boost your review score before the 21st close, you can sign in anytime and add any optional details you skipped earlier (such as your organization story, bank account details, or supporting file).\n\nIf you need a hand, message us directly in Support Chat or reply to ${supportEmail}.\n\nBest regards,\n${programmeName} Screening Desk`,
    },
    {
      key: 'referral_progress',
      label: '6. 50-Referral Progress Update',
      category: 'ADMIN_NOTICE',
      subject: `Referral Progress: ${refCount}/50 Verified (${refRemaining} Remaining) — ${refCode}`,
      body: `Hello ${displayName},\n\nYou currently have ${refCount} verified referrals recorded on code ${refCode} (${refRemaining} remaining to reach the 50-referral auto-spot milestone).\n\nShare your referral code with founders, schools, and community builders so every new registration helps your progress.\n\nWarm regards,\n${programmeName} Community Desk\n${supportEmail}`,
    },
    {
      key: 'next_month_reentry',
      label: '7. Next-Month Re-Entry (₦1,500)',
      category: 'ADMIN_NOTICE',
      subject: `Continue Your Journey: Next-Month Re-Entry (₦1,500) + Winning Tips for ${appRef}`,
      body: `Hello ${displayName},\n\nYour work in ${appRef} does not stop here. You can carry your details forward into the next monthly round for just ₦1,500 — and section-by-section winning tips will unlock automatically inside your 5-step workspace.\n\nSign in and click "Re-Enter Next Month" on your portal overview to resume immediately.\n\nWarm regards,\n${programmeName} Support Desk\n${supportEmail}`,
    },
  ];
}

function formatFullUserDossierText(u: AuthUser): string {
  const lines = [
    `=== APPLICANT & ACCOUNT DOSSIER (#${u.id}) ===`,
    `Full Name: ${u.fullName || 'Not set'}`,
    `Pronoun / Preference: ${u.pronoun || 'Not specified'}`,
    `Email: ${u.email}`,
    `Phone: ${u.phone || 'Not provided'}`,
    `WhatsApp: ${u.whatsappNumber || 'Not provided'}`,
    `Preferred Contact: ${u.preferredContact || 'Not specified'}`,
    `Location: ${[u.city, u.state, u.country].filter(Boolean).join(', ') || 'Not provided'}`,
    `Role & Status: ${u.role} | ${u.active === false ? 'DEACTIVATED' : 'ACTIVE'}`,
    `Referral Code: ${u.referralCode || `PAEEGF-${u.id}79`} (${u.referralsCount ?? 0}/50 referrals · ${u.referralsRemaining ?? 50} remaining)`,
    `Application Count: ${u.applicationsCount ?? 0}`,
    `Latest Application: ${u.latestAppId ? `APP-${u.latestAppId}` : 'None yet'}`,
    `Track / Tier: ${u.latestTrack || 'N/A'} / ${u.latestEntryTier || 'INDIVIDUAL'}`,
    `Monthly Spot #: ${u.latestContestantNumber ? `#${u.latestContestantNumber}` : 'Unassigned'}`,
    `Application Status: ${u.latestStatus || 'N/A'} (Payment: ${u.latestPaymentStatus || 'N/A'})`,
    `Project / Goal Title: ${u.latestProjectTitle || 'Not filled'}`,
    `Venture / School Name: ${u.entityName || 'Not filled'}`,
    `Payout Bank: ${u.bankName || 'N/A'} | Acc No: ${u.bankAccountNumber || 'N/A'} | Acc Name: ${u.bankAccountName || 'N/A'}`,
    `Registered At: ${u.createdAt ? new Date(u.createdAt).toLocaleString() : 'N/A'}`,
  ];
  return lines.join('\n');
}

function computePreviewScore(track: string, rubric: Record<string, number>): number {
  const criteria = track === 'SCHOOL' ? schoolRubricCriteria : rubricCriteria;
  const total = criteria.reduce((acc, c) => acc + (Number(rubric[c.key]) || 0), 0);
  return Math.round((total / (criteria.length * 5)) * 100);
}

export function AdminDashboard({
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
  const [activeModule, setActiveModule] = useState<AdminModuleKey>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [userScopeFilter, setUserScopeFilter] = useState<'ALL' | 'SEEDED' | 'REGISTERED'>('ALL');
  const [userSearchQuery, setUserSearchQuery] = useState('');

  // Core overview datasets
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [settingsMap, setSettingsMap] = useState<Record<string, any>>({});
  const [usersList, setUsersList] = useState<AuthUser[]>([]);
  const [reviewersList, setReviewersList] = useState<ReviewerRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [outboxList, setOutboxList] = useState<OutboxMessage[]>([]);
  const [outboxUnreadCount, setOutboxUnreadCount] = useState(0);
  const [rawApps, setRawApps] = useState<any[]>([]);
  const [adminApps, setAdminApps] = useState<any[]>([]);
  const [screeningApps, setScreeningApps] = useState<any[]>([]);
  const [paymentsList, setPaymentsList] = useState<any[]>([]);
  const [financeAlerts, setFinanceAlerts] = useState<FinanceAlert[]>([]);
  const [winnersList, setWinnersList] = useState<Winner[]>([]);
  const [secondChancesList, setSecondChancesList] = useState<SecondChanceRecord[]>([]);

  const [simClockState, setSimClockState] = useState({
    simTime: simNow().toISOString(),
    clockOffsetMs: 0,
    offsetBanner: '',
  });
  const [countdownTick, setCountdownTick] = useState(0);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<OfficialReceipt | null>(null);

  const toastMsg: FeedbackMessage | null = error
    ? { type: 'err', text: error }
    : feedback
      ? { type: 'ok', text: feedback }
      : null;

  // Confirmation modal state for critical actions
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    requireReason?: boolean;
    onConfirm: (reason: string) => Promise<void>;
  } | null>(null);
  const [confirmReason, setConfirmReason] = useState('');
  const [confirmBusy, setConfirmBusy] = useState(false);

  // ---------------------------------------------------------------------------
  // Module-Specific States
  // ---------------------------------------------------------------------------

  // Cycle Manager
  const [newCycleName, setNewCycleName] = useState('2026 Q4 Monthly Grant Cycle');
  const [newCycleTrack, setNewCycleTrack] = useState<'BOTH' | 'BUSINESS' | 'SCHOOL'>('BOTH');
  const [newCycleStatus, setNewCycleStatus] = useState<'OPEN' | 'DRAFT'>('OPEN');
  const [newCycleDays, setNewCycleDays] = useState(19);
  const [newCycleScreenDays, setNewCycleScreenDays] = useState(3);
  const [newCyclePayDays, setNewCyclePayDays] = useState(1);
  const [newCycleFeeBiz, setNewCycleFeeBiz] = useState(5000);
  const [newCycleFeeSchool, setNewCycleFeeSchool] = useState(5000);
  const [newCycleTeamFee, setNewCycleTeamFee] = useState(20000);
  const [newCycleRerollFee, setNewCycleRerollFee] = useState(1500);
  const [newCycleMaxContestants, setNewCycleMaxContestants] = useState(200);
  const [newCycleSlotsBiz, setNewCycleSlotsBiz] = useState(35);
  const [newCycleSlotsSchool, setNewCycleSlotsSchool] = useState(15);
  const [newCycleSecondChance, setNewCycleSecondChance] = useState(true);
  const [editingCycleId, setEditingCycleId] = useState<number | null>(null);
  const [cycleEditDraft, setCycleEditDraft] = useState<Record<string, any>>({});

  // Applications filters & expand
  const [appFilterQ, setAppFilterQ] = useState('');
  const [appFilterTrack, setAppFilterTrack] = useState('');
  const [appFilterSector, setAppFilterSector] = useState('');
  const [appFilterCountry, setAppFilterCountry] = useState('');
  const [appFilterStatus, setAppFilterStatus] = useState('');
  const [appFilterPayStatus, setAppFilterPayStatus] = useState('');
  const [appFilterMinScore, setAppFilterMinScore] = useState('');
  const [appFilterMaxScore, setAppFilterMaxScore] = useState('');
  const [appFilterFrom, setAppFilterFrom] = useState('');
  const [appFilterTo, setAppFilterTo] = useState('');
  const [expandedAppId, setExpandedAppId] = useState<number | null>(null);
  const [forceStatusMap, setForceStatusMap] = useState<Record<number, string>>({});
  const [assignMethodDrafts, setAssignMethodDrafts] = useState<Record<number, string>>({});
  const [assignAccountDrafts, setAssignAccountDrafts] = useState<Record<number, string>>({});
  const [assignCustomAcctDrafts, setAssignCustomAcctDrafts] = useState<Record<number, string>>({});
  const [assignCustomBankDrafts, setAssignCustomBankDrafts] = useState<Record<number, string>>({});
  const [assignDeadlineDrafts, setAssignDeadlineDrafts] = useState<Record<number, number>>({});
  const [assignNotifyDrafts, setAssignNotifyDrafts] = useState<Record<number, boolean>>({});
  const [assignBusyId, setAssignBusyId] = useState<number | null>(null);

  // Screening queue state
  const [screeningTrack, setScreeningTrack] = useState<TrackType>('BUSINESS');
  const [shortlistMinScore, setShortlistMinScore] = useState(70);
  const [reviewerAssignDrafts, setReviewerAssignDrafts] = useState<Record<number, number[]>>({});
  const [rubricDrafts, setRubricDrafts] = useState<Record<number, Record<string, number>>>({});
  const [rubricNoteDrafts, setRubricNoteDrafts] = useState<Record<number, string>>({});
  const [rubricRecDrafts, setRubricRecDrafts] = useState<Record<number, string>>({});

  // Payments subview + reconcile + unrestricted admin payment editor
  const [paymentSubTab, setPaymentSubTab] = useState<
    'ALL' | 'UNDERPAID' | 'PAID_OVERPAID' | 'ORPHAN_PAYMENT' | 'LATE_PAYMENT' | 'REFUNDED' | 'PENDING'
  >('ALL');
  const [orphanAcct, setOrphanAcct] = useState<string>(virtualBank.orphanTestAccountNumber);
  const [orphanAmt, setOrphanAmt] = useState(15000);
  const [reconcileTarget, setReconcileTarget] = useState<{
    id: number;
    status: 'PAID' | 'REFUNDED' | 'FAILED';
    label: string;
  } | null>(null);
  const [reconcileNote, setReconcileNote] = useState('');
  const [editingPayment, setEditingPayment] = useState<any | null>(null);
  const [creatingPayment, setCreatingPayment] = useState(false);

  // Winners selection + management preview
  const [selectionCycleId, setSelectionCycleId] = useState<number>(0);
  const [selectionTrack, setSelectionTrack] = useState<TrackType>('BUSINESS');
  const [selectionSlotLimit, setSelectionSlotLimit] = useState(10);
  const [selectionCandidates, setSelectionCandidates] = useState<any[]>([]);
  const [selectedWinnerIds, setSelectedWinnerIds] = useState<number[]>([]);
  const [winnerMediaDrafts, setWinnerMediaDrafts] = useState<
    Record<number, { photoUrl: string; testimonial: string; consentPublic: boolean }>
  >({});
  const [previewWinner, setPreviewWinner] = useState<Winner | null>(null);

  // Moderation drafts (extended with story profiles, dates, and regional arms)
  const [modDrafts, setModDrafts] = useState<
    Record<
      number,
      {
        publicName: string;
        businessName: string;
        awardDate: string;
        branchRegion: string;
        photoUrl: string;
        testimonial: string;
        storyChallenge: string;
        storyTransformation: string;
        storyAdvice: string;
        consentPublic: boolean;
        moderatorNotes: string;
      }
    >
  >({});

  // Sponsors CRUD
  const [sponsorDraft, setSponsorDraft] = useState<{
    id: number | null;
    tier: SponsorTier;
    name: string;
    logoUrl: string;
    linkUrl: string;
    roleDescription: string;
    active: boolean;
  }>({
    id: null,
    tier: 'CO_FUNDER',
    name: '',
    logoUrl: '/src/assets/images/partner_google_africa_1795358415176.jpg',
    linkUrl: '',
    roleDescription: '',
    active: true,
  });
  const [sponsorLinkError, setSponsorLinkError] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Content CMS
  const [cmsTab, setCmsTab] = useState<
    | 'home_hero'
    | 'founding_speech'
    | 'carousel_slides'
    | 'faq_entries'
    | 'legal_identity'
    | 'form_rules'
    | 'email_templates'
    | 'refund_policy'
    | 'terms_of_service'
    | 'privacy_policy'
    | 'grant_rules'
  >('home_hero');
  const [heroForm, setHeroForm] = useState<HomeHeroSetting>({
    kicker: '',
    headline: '',
    subhead: '',
    motto: '',
    primaryCta: '',
    captionLabel: '',
    captionText: '',
  });
  const [speechForm, setSpeechForm] = useState<FoundingSpeechSetting>({
    ...defaultFoundingSpeech,
  });
  const [carouselDraft, setCarouselDraft] = useState<{
    items: CarouselSlideItem[];
    defaultTransition: CarouselTransitionMode;
  }>({
    items: [...defaultCarouselSlides],
    defaultTransition: 'cube',
  });
  const [faqItemsDraft, setFaqItemsDraft] = useState<FaqSettingItem[]>([]);
  const [legalIdDraft, setLegalIdDraft] = useState<Record<string, string>>({});
  const [formRulesDraft, setFormRulesDraft] = useState<FormRulesSetting>({
    ...CLIENT_DEFAULT_FORM_RULES,
  });
  const [emailTemplatesDraft, setEmailTemplatesDraft] = useState<Record<string, EmailTemplateItem>>({
    ...CLIENT_DEFAULT_EMAIL_TEMPLATES,
  });
  const [docTitleDraft, setDocTitleDraft] = useState('');
  const [docBodyDraft, setDocBodyDraft] = useState('');

  // Users & Roles + Full Profile / Route Access Editor
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('REVIEWER');
  const [inviteSectors, setInviteSectors] = useState(
    'Agribusiness & Cold-Chain, Clean Energy & Microgrids'
  );
  const [roleDrafts, setRoleDrafts] = useState<Record<number, UserRole>>({});
  const [sectorDrafts, setSectorDrafts] = useState<Record<number, string>>({});
  const [expandedUserAuditId, setExpandedUserAuditId] = useState<number | null>(null);
  const [userAuditLogs, setUserAuditLogs] = useState<AuditLogRow[]>([]);
  const [editingUserProfile, setEditingUserProfile] = useState<AuthUser | null>(null);
  const [userProfileDraft, setUserProfileDraft] = useState<{
    email: string;
    phone: string;
    role: UserRole;
    sectorTrack: string;
    active: boolean;
    emailVerified: boolean;
    phoneVerified: boolean;
    allowedRoutes: string[];
  }>({
    email: '',
    phone: '',
    role: 'APPLICANT',
    sectorTrack: '',
    active: true,
    emailVerified: false,
    phoneVerified: false,
    allowedRoutes: [],
  });
  const [savingUserProfile, setSavingUserProfile] = useState(false);
  const [crmUser, setCrmUser] = useState<AuthUser | null>(null);
  const [crmPromptKey, setCrmPromptKey] = useState('welcome_continue');
  const [crmSubject, setCrmSubject] = useState('');
  const [crmBody, setCrmBody] = useState('');
  const [crmActionBusy, setCrmActionBusy] = useState(false);
  const [supportPromptKey, setSupportPromptKey] = useState('');

  // Outbox module
  const [composeTo, setComposeTo] = useState('');
  const [composeCat, setComposeCat] = useState('ADMIN_NOTICE');
  const [composeTemplateKey, setComposeTemplateKey] = useState('');
  const [composeSubj, setComposeSubj] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [editOutboxId, setEditOutboxId] = useState<number | null>(null);
  const [editOutboxSubj, setEditOutboxSubj] = useState('');
  const [editOutboxBody, setEditOutboxBody] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Contestant Pool, Support Chat, Broadcast Alerts & 4-Digit PIN Rotation
  const [contestantPool, setContestantPool] = useState<{
    cycle: Cycle | null;
    maxContestants: number;
    claimedCount: number;
    entries: Array<{
      applicationId: number;
      contestantNumber: number;
      track: TrackType;
      entryTier: string;
      teamMemberCount: number;
      status: string;
      paymentStatus: string;
      applicantEmail: string;
      paymentRemark: string | null;
      paymentReceiptUrl: string | null;
      submittedAt: string | null;
    }>;
  } | null>(null);
  const [chatThreads, setChatThreads] = useState<
    Array<{
      threadKey: string;
      userId: number | null;
      senderLabel: string;
      unreadCount: number;
      collapsed: boolean;
      lastMessageAt: string;
      messages: any[];
    }>
  >([]);
  const [selectedThreadKey, setSelectedThreadKey] = useState<string>('');
  const [adminReplyText, setAdminReplyText] = useState('');
  const [collapseAfterReply, setCollapseAfterReply] = useState(false);
  const [notifForm, setNotifForm] = useState({
    category: 'DEADLINE',
    title: '',
    body: '',
    targetRoute: '/portal',
    targetSection: 'wizard',
  });
  const [pinForm, setPinForm] = useState({ currentPin: '', newPin: '' });
  const [pinBusy, setPinBusy] = useState(false);

  // System Control & QA Checklist
  const [clockBusy, setClockBusy] = useState(false);
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoResult, setDemoResult] = useState<{
    completed: boolean;
    steps: DemoStepResult[];
    applicantEmail?: string;
    applicationId?: number;
    winnerId?: number;
    cycleId?: number;
  } | null>(null);
  const [resetReport, setResetReport] = useState<SimulationResetReport | null>(null);

  const [qaChecks, setQaChecks] = useState<QaChecklistItem[]>([]);
  const [qaSummary, setQaSummary] = useState({
    passCount: 0,
    totalCount: 11,
    allPassed: false,
    evaluatedAt: '',
  });
  const [manualQaNote, setManualQaNote] = useState('');

  // ---------------------------------------------------------------------------
  // Data Loading
  // ---------------------------------------------------------------------------

  const loadSelectionPool = useCallback(async (cycleIdParam?: number, trackParam?: TrackType) => {
    const t = trackParam || selectionTrack;
    const cId = cycleIdParam || selectionCycleId;
    const qs = new URLSearchParams({ track: t });
    if (cId > 0) qs.set('cycleId', String(cId));
    const sel = await apiFetch<{
      cycle: Cycle | null;
      slotLimit: number;
      candidates: any[];
    }>(`/api/admin/winners/selection?${qs.toString()}`);
    if (sel.cycle && !cycleIdParam) {
      setSelectionCycleId(sel.cycle.id);
    }
    setSelectionSlotLimit(sel.slotLimit || (t === 'SCHOOL' ? 5 : 10));
    setSelectionCandidates(sel.candidates || []);
    setSelectedWinnerIds((prev) =>
      prev.filter((id) => (sel.candidates || []).some((c) => c.id === id))
    );
  }, [selectionCycleId, selectionTrack]);

  const loadFilteredApplications = useCallback(async () => {
    const qs = new URLSearchParams();
    if (appFilterQ.trim()) qs.set('q', appFilterQ.trim());
    if (appFilterTrack) qs.set('track', appFilterTrack);
    if (appFilterSector) qs.set('sector', appFilterSector);
    if (appFilterCountry.trim()) qs.set('country', appFilterCountry.trim());
    if (appFilterStatus) qs.set('status', appFilterStatus);
    if (appFilterPayStatus) qs.set('paymentStatus', appFilterPayStatus);
    if (appFilterMinScore) qs.set('minScore', appFilterMinScore);
    if (appFilterMaxScore) qs.set('maxScore', appFilterMaxScore);
    if (appFilterFrom) qs.set('dateFrom', appFilterFrom);
    if (appFilterTo) qs.set('dateTo', appFilterTo);

    const res = await apiFetch<{ applications: any[] }>(
      `/api/admin/applications?${qs.toString()}`
    );
    setAdminApps(res.applications || []);
    setreviewerAssignmentsFromApps(res.applications || []);
  }, [
    appFilterCountry,
    appFilterFrom,
    appFilterMaxScore,
    appFilterMinScore,
    appFilterPayStatus,
    appFilterQ,
    appFilterSector,
    appFilterStatus,
    appFilterTo,
    appFilterTrack,
  ]);

  function setreviewerAssignmentsFromApps(apps: any[]) {
    setReviewerAssignDrafts((prev) => {
      const next = { ...prev };
      for (const a of apps) {
        if (next[a.id] === undefined) {
          next[a.id] = Array.isArray(a.assignedReviewerIds) ? a.assignedReviewerIds : [];
        }
      }
      return next;
    });
  }

  const loadQaChecklist = useCallback(async () => {
    const qa = await apiFetch<{
      checks: QaChecklistItem[];
      passCount: number;
      totalCount: number;
      allPassed: boolean;
      evaluatedAt: string;
    }>('/api/admin/qa-checklist');
    setQaChecks(qa.checks || []);
    setQaSummary({
      passCount: qa.passCount || 0,
      totalCount: qa.totalCount || 11,
      allPassed: Boolean(qa.allPassed),
      evaluatedAt: qa.evaluatedAt || '',
    });
    const manualItem = (qa.checks || []).find((c) => c.key === 'responsive_no_overflow');
    if (manualItem && manualItem.note) {
      setManualQaNote(manualItem.note);
    }
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [ov, scr, fin, poolRes, chatRes] = await Promise.all([
        apiFetch<{
          simTime: string;
          clockOffsetMs: number;
          offsetBanner: string;
          cycles: Cycle[];
          sponsors: Sponsor[];
          settings: Record<string, any>;
          users: AuthUser[];
          reviewers: ReviewerRow[];
          auditLogs: AuditLogRow[];
          outboxMessages: OutboxMessage[];
          outboxUnreadCount: number;
          financeAlerts: FinanceAlert[];
          secondChances: SecondChanceRecord[];
          winners: Winner[];
          applications: any[];
          payments: any[];
        }>('/api/admin/overview'),
        apiFetch<{ applications: any[] }>(`/api/screening/applications?track=${screeningTrack}`),
        apiFetch<{ payments: any[]; alerts: FinanceAlert[] }>('/api/finance/payments'),
        apiFetch<any>('/api/admin/contestants').catch(() => null),
        apiFetch<{ threads: any[] }>('/api/admin/chat/threads').catch(() => ({ threads: [] })),
      ]);

      setOffset(Number(ov.clockOffsetMs) || 0);
      setSimClockState({
        simTime: ov.simTime,
        clockOffsetMs: Number(ov.clockOffsetMs) || 0,
        offsetBanner: ov.offsetBanner || '',
      });
      setCycles(ov.cycles || []);
      setSponsors(ov.sponsors || []);
      setSettingsMap(ov.settings || {});
      setUsersList(ov.users || []);
      setReviewersList(ov.reviewers || []);
      setAuditLogs(ov.auditLogs || []);
      setOutboxList(ov.outboxMessages || []);
      setOutboxUnreadCount(ov.outboxUnreadCount || 0);
      setRawApps(ov.applications || []);
      setSecondChancesList(ov.secondChances || []);
      setWinnersList(ov.winners || []);
      setScreeningApps(scr.applications || []);
      setPaymentsList(fin.payments || ov.payments || []);
      setFinanceAlerts(fin.alerts || ov.financeAlerts || []);
      if (poolRes) setContestantPool(poolRes);
      if (chatRes?.threads) {
        setChatThreads(chatRes.threads);
        setSelectedThreadKey((prev) =>
          prev && chatRes.threads.some((t: any) => t.threadKey === prev)
            ? prev
            : chatRes.threads[0]?.threadKey || ''
        );
      }

      // Seed role & sector drafts
      const rDrafts: Record<number, UserRole> = {};
      const sDrafts: Record<number, string> = {};
      for (const u of ov.users || []) {
        rDrafts[u.id] = u.role;
        const rev = (ov.reviewers || []).find((r) => r.userId === u.id);
        sDrafts[u.id] = rev?.sectorTrack || '';
      }
      setRoleDrafts(rDrafts);
      setSectorDrafts(sDrafts);

      // Seed moderation drafts
      setModDrafts((prev) => {
        const next = { ...prev };
        for (const w of ov.winners || []) {
          next[w.id] = {
            publicName: w.publicName || '',
            businessName: w.businessName || '',
            awardDate: w.awardDate || '',
            branchRegion: w.branchRegion || '',
            photoUrl: w.photoUrl || '',
            testimonial: w.testimonial || '',
            storyChallenge: w.storyChallenge || '',
            storyTransformation: w.storyTransformation || '',
            storyAdvice: w.storyAdvice || '',
            consentPublic: Boolean(w.consentPublic),
            moderatorNotes: w.moderatorNotes || '',
          };
        }
        return next;
      });

      // Seed reviewer assign drafts from screening apps
      setReviewerAssignDrafts((prev) => {
        const next = { ...prev };
        for (const a of scr.applications || []) {
          next[a.id] = Array.isArray(a.assignedReviewerIds) ? a.assignedReviewerIds : [];
        }
        return next;
      });

      // Hydrate CMS forms if not currently editing
      if (ov.settings?.home_hero) {
        setHeroForm((prev) =>
          prev.headline ? prev : { ...ov.settings.home_hero }
        );
      }
      if (ov.settings?.founding_speech) {
        setSpeechForm((prev) =>
          prev.openingQuote ? prev : { ...defaultFoundingSpeech, ...ov.settings.founding_speech }
        );
      }
      if (ov.settings?.carousel_slides) {
        setCarouselDraft((prev) =>
          prev.items.length > 0 && prev.items !== defaultCarouselSlides
            ? prev
            : {
                items: ov.settings.carousel_slides.items || defaultCarouselSlides,
                defaultTransition: ov.settings.carousel_slides.defaultTransition || 'cube',
              }
        );
      }
      if (ov.settings?.faq_entries?.items) {
        setFaqItemsDraft((prev) =>
          prev.length > 0 ? prev : ov.settings.faq_entries.items
        );
      }
      if (ov.settings?.legal_identity) {
        setLegalIdDraft((prev) =>
          prev.programmeName ? prev : { ...ov.settings.legal_identity }
        );
      }

      const defaultCycle =
        ov.cycles.find((c) => c.status !== 'AWARDED' && c.status !== 'DRAFT') ||
        ov.cycles[0];
      const targetSelCycleId = selectionCycleId || defaultCycle?.id;
      await Promise.all([
        loadFilteredApplications(),
        loadSelectionPool(targetSelCycleId, selectionTrack),
        loadQaChecklist(),
      ]);
    } catch (err: any) {
      setError(err.message || 'Unable to load administration console.');
    } finally {
      setLoading(false);
    }
  }, [loadFilteredApplications, loadQaChecklist, loadSelectionPool, screeningTrack, selectionCycleId, selectionTrack]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Multi-device real-time SSE listener inside Admin Console
  useEffect(() => {
    const es = new EventSource('/api/events/stream');
    const events = [
      'settings:updated',
      'content:updated',
      'winners:updated',
      'cycle:updated',
      'sponsors:updated',
      'payment:updated',
      'users:updated',
      'chat:updated',
      'application:updated',
      'notifications:updated',
    ];
    const refreshHandler = () => {
      loadAll();
    };
    for (const evt of events) {
      es.addEventListener(evt, refreshHandler);
    }
    return () => {
      for (const evt of events) {
        es.removeEventListener(evt, refreshHandler);
      }
      es.close();
    };
  }, [loadAll]);

  useEffect(() => {
    const timer = window.setInterval(() => setCountdownTick((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmModal && !confirmBusy) {
        setConfirmModal(null);
      } else if (reconcileTarget) {
        setReconcileTarget(null);
        setReconcileNote('');
      } else if (previewWinner) {
        setPreviewWinner(null);
      } else if (crmUser && !crmActionBusy) {
        setCrmUser(null);
      } else if (editingUserProfile && !savingUserProfile) {
        setEditingUserProfile(null);
      } else if (mobileNavOpen) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmBusy, confirmModal, crmActionBusy, crmUser, editingUserProfile, mobileNavOpen, previewWinner, reconcileTarget, savingUserProfile]);

  // Auto-navigate when an Admin notification points to a specific Admin module
  useEffect(() => {
    if (!targetSection) return;
    const validModules: AdminModuleKey[] = [
      'overview',
      'cycles',
      'contestants',
      'applications',
      'screening',
      'payments',
      'winners',
      'moderation',
      'sponsors',
      'content',
      'users',
      'support-chat',
      'outbox',
      'system-control',
      'qa-checklist',
    ];
    if (validModules.includes(targetSection as AdminModuleKey)) {
      setActiveModule(targetSection as AdminModuleKey);
      setMobileNavOpen(false);
    } else if (targetSection === 'chat') {
      setActiveModule('support-chat');
      setMobileNavOpen(false);
    }
    onConsumeTargetSection?.();
  }, [targetSection, onConsumeTargetSection]);

  // Re-sync CMS editor fields whenever cmsTab changes
  useEffect(() => {
    if (cmsTab === 'home_hero' && settingsMap.home_hero) {
      setHeroForm({ ...settingsMap.home_hero });
    } else if (cmsTab === 'founding_speech') {
      setSpeechForm({ ...defaultFoundingSpeech, ...(settingsMap.founding_speech || {}) });
    } else if (cmsTab === 'carousel_slides') {
      const cs = settingsMap.carousel_slides || {};
      setCarouselDraft({
        items: Array.isArray(cs.items) && cs.items.length > 0 ? cs.items : [...defaultCarouselSlides],
        defaultTransition: cs.defaultTransition || 'cube',
      });
    } else if (cmsTab === 'faq_entries' && settingsMap.faq_entries?.items) {
      setFaqItemsDraft(
        settingsMap.faq_entries.items.map((x: any) => ({
          question: x.question || '',
          answer: x.answer || '',
        }))
      );
    } else if (cmsTab === 'legal_identity' && settingsMap.legal_identity) {
      setLegalIdDraft({ ...settingsMap.legal_identity });
    } else if (cmsTab === 'form_rules') {
      setFormRulesDraft({
        ...CLIENT_DEFAULT_FORM_RULES,
        ...(settingsMap.form_rules || {}),
      });
    } else if (cmsTab === 'email_templates') {
      const savedMap = (settingsMap.email_templates || {}) as Record<string, EmailTemplateItem>;
      const merged: Record<string, EmailTemplateItem> = {};
      const allKeys = Array.from(
        new Set([...Object.keys(CLIENT_DEFAULT_EMAIL_TEMPLATES), ...Object.keys(savedMap)])
      );
      for (const k of allKeys) {
        merged[k] = {
          subject: savedMap[k]?.subject || CLIENT_DEFAULT_EMAIL_TEMPLATES[k]?.subject || '',
          body: savedMap[k]?.body || CLIENT_DEFAULT_EMAIL_TEMPLATES[k]?.body || '',
        };
      }
      setEmailTemplatesDraft(merged);
    } else if (
      cmsTab === 'refund_policy' ||
      cmsTab === 'terms_of_service' ||
      cmsTab === 'privacy_policy' ||
      cmsTab === 'grant_rules'
    ) {
      const obj = settingsMap[cmsTab] || {};
      setDocTitleDraft(String(obj.title || ''));
      setDocBodyDraft(String(obj.fullText || ''));
    }
  }, [cmsTab, settingsMap]);

  function openConfirm(opts: {
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    requireReason?: boolean;
    onConfirm: (reason: string) => Promise<void>;
  }) {
    setConfirmReason('');
    setConfirmModal(opts);
  }

  async function executeConfirm() {
    if (!confirmModal) return;
    if (confirmModal.requireReason && !confirmReason.trim()) {
      setError('A mandatory reason note is required for this governance action.');
      return;
    }
    setConfirmBusy(true);
    setError(null);
    try {
      await confirmModal.onConfirm(confirmReason.trim());
      setConfirmModal(null);
    } catch (err: any) {
      setError(err.message || 'Action failed.');
    } finally {
      setConfirmBusy(false);
    }
  }

  function openCrmModalForUser(u: AuthUser, initialPromptKey?: string) {
    const prompts = buildAdminUserPrompts(u, settingsMap);
    const chosen =
      (initialPromptKey && prompts.find((p) => p.key === initialPromptKey)) ||
      (u.latestPaymentStatus === 'SUBMITTED_PROOF'
        ? prompts.find((p) => p.key === 'payment_under_review')
        : u.latestPaymentStatus === 'CONFIRMED'
          ? prompts.find((p) => p.key === 'payment_confirmed')
          : u.latestStatus === 'SELECTED'
            ? prompts.find((p) => p.key === 'winner_outreach')
            : prompts[0]) ||
      prompts[0];
    setCrmUser(u);
    setCrmPromptKey(chosen.key);
    setCrmSubject(chosen.subject);
    setCrmBody(chosen.body);
  }

  async function copyAdminText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(`Copied ${label} to clipboard.`);
    } catch {
      setError('Clipboard access was blocked by the browser. Please select and copy manually.');
    }
  }

  function openGmailComposeWindow(toEmail: string, subject: string, body: string) {
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      toEmail
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    setFeedback(`Opened Gmail compose pre-filled for ${toEmail}.`);
  }

  async function handleDownloadCsv(
    dataset: 'applications' | 'payments' | 'winners' | 'second-chances' | 'audit-logs'
  ) {
    setError(null);
    try {
      const token = getAuthToken();
      const resp = await fetch(`/api/admin/export/${dataset}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) throw new Error('CSV export failed.');
      const text = await resp.text();
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `paeegf-${dataset}-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setFeedback(`Downloaded timestamped ${dataset}.csv export.`);
    } catch (err: any) {
      setError(err.message || 'Unable to download CSV export.');
    }
  }

  // ---------------------------------------------------------------------------
  // Action Handlers Across Modules
  // ---------------------------------------------------------------------------

  async function handleCreateCycle(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiFetch<{ cycle: Cycle }>('/api/admin/cycles', {
        method: 'POST',
        body: JSON.stringify({
          name: newCycleName,
          track: newCycleTrack,
          status: newCycleStatus,
          countdownDays: newCycleDays,
          screeningDays: newCycleScreenDays,
          paymentWindowDays: newCyclePayDays,
          feeAmount: newCycleFeeBiz,
          schoolFeeAmount: newCycleFeeSchool,
          teamFeeAmount: newCycleTeamFee,
          rerollFeeAmount: newCycleRerollFee,
          maxContestants: newCycleMaxContestants,
          winnersBusiness: newCycleSlotsBiz,
          winnersSchool: newCycleSlotsSchool,
          secondChanceEnabled: newCycleSecondChance,
        }),
      });
      setFeedback(`Cycle "${res.cycle.name}" created (audit logged).`);
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleSaveCycleEdit(id: number) {
    setError(null);
    try {
      const res = await apiFetch<{ cycle: Cycle; propagatedPanels: number }>(
        `/api/admin/cycles/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(cycleEditDraft),
        }
      );
      setEditingCycleId(null);
      setFeedback(
        `Cycle #${id} updated. Propagated fee structure to ${res.propagatedPanels} unpaid payment panels.`
      );
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleToggleSecondChance(c: Cycle) {
    setError(null);
    try {
      await apiFetch(`/api/admin/cycles/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ secondChanceEnabled: !c.secondChanceEnabled }),
      });
      setFeedback(`Cycle "${c.name}" secondChanceEnabled set to ${!c.secondChanceEnabled}.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleDeleteCycle(c: Cycle) {
    openConfirm({
      title: `Delete Cycle "${c.name}"`,
      description:
        'Removes an unused cycle permanently. Cycles with attached applications or winners cannot be deleted.',
      confirmLabel: 'Confirm Delete Cycle',
      danger: true,
      onConfirm: async () => {
        await apiFetch(`/api/admin/cycles/${c.id}`, { method: 'DELETE' });
        setFeedback(`Cycle #${c.id} deleted.`);
        await loadAll();
        onPublicRefresh();
      },
    });
  }

  async function handleAppGovAction(
    appId: number,
    action:
      | 'PASS_SCREENING'
      | 'FAIL_SCREENING'
      | 'PROVISION_ACCOUNT'
      | 'WAIVE_FEE'
      | 'REFUND'
      | 'FORCE_STATUS',
    forceStatusVal?: string
  ) {
    const labels: Record<string, { title: string; desc: string; requireReason?: boolean; danger?: boolean }> = {
      PASS_SCREENING: {
        title: `Pass Screening for APP-${appId}`,
        desc: 'Moves application to PASSED_SCREENING, unlocks the virtual clearing account, and dispatches fee settlement notice.',
      },
      FAIL_SCREENING: {
        title: `Fail Screening for APP-${appId}`,
        desc: 'Moves application to ELIGIBILITY_FAILED and sends an official decline letter with your mandatory reason.',
        requireReason: true,
        danger: true,
      },
      PROVISION_ACCOUNT: {
        title: `Provision Virtual Account for APP-${appId}`,
        desc: 'Generates deterministic 10-digit clearing account number and payment window deadline.',
      },
      WAIVE_FEE: {
        title: `Waive Assessment Fee for APP-${appId}`,
        desc: 'Records zero-amount fee waiver ledger row and marks paymentStatus=PAID with full audit log.',
      },
      REFUND: {
        title: `Issue Refund for APP-${appId}`,
        desc: 'Inserts a dedicated REFUNDED ledger row preserving original payment history and sets application status=REFUNDED.',
        danger: true,
      },
      FORCE_STATUS: {
        title: `Force Status Override to ${forceStatusVal} (APP-${appId})`,
        desc: 'Administrative override recording prior and target state in immutable audit logs.',
        danger: true,
      },
    };
    const cfg = labels[action];
    openConfirm({
      title: cfg.title,
      description: cfg.desc,
      confirmLabel: `Confirm ${action.replace(/_/g, ' ')}`,
      danger: cfg.danger,
      requireReason: cfg.requireReason,
      onConfirm: async (reason) => {
        await apiFetch(`/api/admin/applications/${appId}/action`, {
          method: 'POST',
          body: JSON.stringify({
            action,
            reason: reason || undefined,
            forceStatus: forceStatusVal,
          }),
        });
        setFeedback(`Executed ${action} on APP-${appId} (audit logged).`);
        await loadAll();
      },
    });
  }

  async function handleAssignPaymentCorridor(appItem: any) {
    setError(null);
    setAssignBusyId(appItem.id);
    const activeClearing: PaymentClearingConfig =
      settingsMap.payment_clearing_config || defaultPaymentClearingConfig;
    const methodCode =
      assignMethodDrafts[appItem.id] ||
      appItem.assignedPaymentMethod ||
      activeClearing.paymentOptions[0]?.code ||
      'CORPORATE_BANK_TRANSFER';
    const accountId = assignAccountDrafts[appItem.id] || '';
    const customAccountNumber = assignCustomAcctDrafts[appItem.id]?.trim() || '';
    const customBankName = assignCustomBankDrafts[appItem.id]?.trim() || '';
    const deadlineDays = assignDeadlineDrafts[appItem.id] || 7;
    const notifyApplicant = Boolean(assignNotifyDrafts[appItem.id]);
    try {
      await apiFetch(`/api/admin/applications/${appItem.id}/assign-payment`, {
        method: 'POST',
        body: JSON.stringify({
          methodCode,
          accountId: accountId || undefined,
          customAccountNumber: customAccountNumber || undefined,
          customBankName: customBankName || undefined,
          deadlineDays,
          notifyApplicant,
        }),
      });
      setFeedback(
        `Assigned clearing method (${methodCode}) and rotated security treasury account for APP-${appItem.id}.`
      );
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message || 'Unable to assign payment method and corridor.');
    } finally {
      setAssignBusyId(null);
    }
  }

  async function handleAssignReviewers(appId: number) {
    setError(null);
    const chosen = reviewerAssignDrafts[appId] || [];
    try {
      await apiFetch(`/api/admin/applications/${appId}/assign-reviewers`, {
        method: 'PATCH',
        body: JSON.stringify({ reviewerIds: chosen }),
      });
      setFeedback(`Assigned ${chosen.length} reviewer(s) to APP-${appId}.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleBuildShortlist() {
    setError(null);
    try {
      const res = await apiFetch<{ shortlistedCount: number; threshold: number }>(
        '/api/admin/screening/shortlist',
        {
          method: 'POST',
          body: JSON.stringify({
            track: screeningTrack,
            minScore: shortlistMinScore,
          }),
        }
      );
      setFeedback(
        `Shortlist builder promoted ${res.shortlistedCount} ${screeningTrack} application(s) scoring >= ${res.threshold}/100.`
      );
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleSubmitInlineRubric(appItem: any) {
    setError(null);
    const critList = appItem.track === 'SCHOOL' ? schoolRubricCriteria : rubricCriteria;
    const baseRubric = rubricDrafts[appItem.id] || Object.fromEntries(critList.map((c) => [c.key, 4]));
    const noteText = rubricNoteDrafts[appItem.id] || '';
    const recText = rubricRecDrafts[appItem.id] || 'RECOMMEND_SELECT';
    try {
      const res = await apiFetch<{ disagreementFlag: boolean }>(
        `/api/screening/applications/${appItem.id}/score`,
        {
          method: 'POST',
          body: JSON.stringify({
            rubricJson: baseRubric,
            recommendation: recText,
            notes: noteText,
          }),
        }
      );
      setFeedback(
        `Rubric score recorded for APP-${appItem.id}.${
          res.disagreementFlag ? ' Variance >25% detected and flagged at top of queue.' : ''
        }`
      );
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleFinalDecision(appId: number, decision: 'SELECTED' | 'REJECTED') {
    openConfirm({
      title: `Final Panel Decision: ${decision} (APP-${appId})`,
      description:
        decision === 'SELECTED'
          ? 'Marks applicant as SELECTED for grant award and dispatches approval notice.'
          : 'Marks applicant REJECTED. If assessment fee was PAID, grants free Second-Chance re-entry.',
      confirmLabel: `Sign Off ${decision}`,
      requireReason: decision === 'REJECTED',
      danger: decision === 'REJECTED',
      onConfirm: async (reason) => {
        await apiFetch(`/api/admin/applications/${appId}/decision`, {
          method: 'POST',
          body: JSON.stringify({ decision, decisionNote: reason }),
        });
        setFeedback(`Final governance sign-off ${decision} saved for APP-${appId}.`);
        await loadAll();
      },
    });
  }

  async function handleSubmitReconcile() {
    if (!reconcileTarget) return;
    setError(null);
    try {
      await apiFetch(`/api/finance/payments/${reconcileTarget.id}/reconcile`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: reconcileTarget.status,
          note: reconcileNote.trim() || undefined,
        }),
      });
      setFeedback(
        reconcileTarget.status === 'REFUNDED'
          ? `Refund ledger row created for Payment #${reconcileTarget.id} & audit logged.`
          : `Payment #${reconcileTarget.id} reconciled as ${reconcileTarget.status}.`
      );
      setReconcileTarget(null);
      setReconcileNote('');
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleResolveAlert(alertId: number) {
    setError(null);
    try {
      await apiFetch(`/api/finance/alerts/${alertId}/resolve`, { method: 'PATCH' });
      setFeedback(`Finance alert #${alertId} resolved.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleUnmatchedTransfer() {
    setError(null);
    try {
      await apiFetch('/api/admin/payments/simulate-orphan', {
        method: 'POST',
        body: JSON.stringify({ accountNumber: orphanAcct, amount: orphanAmt }),
      });
      setFeedback(`Unmatched transfer to account ${orphanAcct} logged to Finance Alerts.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function openReceiptModal(paymentId: number) {
    setError(null);
    try {
      const res = await apiFetch<{ receipt: OfficialReceipt }>(`/api/payments/${paymentId}/receipt`);
      setActiveReceipt(res.receipt);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handlePublishSelectedWinners() {
    if (selectedWinnerIds.length === 0) return;
    setError(null);
    try {
      const res = await apiFetch<{ winners: Winner[]; movedToSecondChance: number }>(
        '/api/admin/winners/publish',
        {
          method: 'POST',
          body: JSON.stringify({
            cycleId: selectionCycleId,
            track: selectionTrack,
            selected: selectedWinnerIds.map((appId) => {
              const d = winnerMediaDrafts[appId];
              return {
                applicationId: appId,
                photoUrl: d?.photoUrl || '',
                testimonial: d?.testimonial || '',
                consentPublic: Boolean(d?.consentPublic),
              };
            }),
          }),
        }
      );
      setFeedback(
        `Published ${res.winners.length} ${selectionTrack} winner(s). Unselected PAID applications moved to Second-Chance: ${res.movedToSecondChance}.`
      );
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleExpireSecondChance(scId: number) {
    openConfirm({
      title: `Expire Second-Chance Entry #${scId}`,
      description: 'Marks this applicant re-entry invitation as EXPIRED and logs the action.',
      confirmLabel: 'Confirm Manual Expiry',
      danger: true,
      onConfirm: async () => {
        await apiFetch(`/api/admin/second-chances/${scId}/expire`, { method: 'PATCH' });
        setFeedback(`Second-Chance #${scId} manually expired.`);
        await loadAll();
      },
    });
  }

  async function handleModerateWinner(wId: number, action: 'APPROVE' | 'RETURN_FOR_REVISION') {
    setError(null);
    const d = modDrafts[wId];
    if (action === 'RETURN_FOR_REVISION' && !d?.moderatorNotes?.trim()) {
      setError('A clear rejection reason is required before returning grantee media for revision.');
      return;
    }
    try {
      await apiFetch(`/api/moderator/winners/${wId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action,
          publicName: d?.publicName,
          businessName: d?.businessName,
          awardDate: d?.awardDate,
          branchRegion: d?.branchRegion,
          photoUrl: d?.photoUrl,
          testimonial: d?.testimonial,
          storyChallenge: d?.storyChallenge,
          storyTransformation: d?.storyTransformation,
          storyAdvice: d?.storyAdvice,
          consentPublic: d?.consentPublic,
          moderatorNotes: d?.moderatorNotes,
        }),
      });
      setFeedback(
        action === 'APPROVE'
          ? `Winner #${wId} story & media published live across all connected devices.`
          : `Winner #${wId} returned for revision with moderator reason.`
      );
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleSponsorLogoUpload(file: File) {
    setUploadingLogo(true);
    setError(null);
    try {
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('File read failed'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ logoUrl: string }>('/api/admin/sponsors/upload-logo', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });
      setSponsorDraft((p) => ({ ...p, logoUrl: res.logoUrl }));
      setFeedback(`Uploaded sponsor emblem: ${res.logoUrl}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSaveSponsor(e: React.FormEvent) {
    e.preventDefault();
    setSponsorLinkError(null);
    setError(null);
    if (!sponsorDraft.linkUrl.trim()) {
      setSponsorLinkError('Official Partner Link URL is required and cannot be blank.');
      return;
    }
    try {
      if (sponsorDraft.id) {
        await apiFetch(`/api/admin/sponsors/${sponsorDraft.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            tier: sponsorDraft.tier,
            name: sponsorDraft.name,
            logoUrl: sponsorDraft.logoUrl,
            linkUrl: sponsorDraft.linkUrl,
            roleDescription: sponsorDraft.roleDescription,
            active: sponsorDraft.active,
          }),
        });
        setFeedback(`Sponsor "${sponsorDraft.name}" updated.`);
      } else {
        await apiFetch('/api/admin/sponsors', {
          method: 'POST',
          body: JSON.stringify({
            tier: sponsorDraft.tier,
            name: sponsorDraft.name,
            logoUrl: sponsorDraft.logoUrl,
            linkUrl: sponsorDraft.linkUrl,
            roleDescription: sponsorDraft.roleDescription,
            active: sponsorDraft.active,
          }),
        });
        setFeedback(`Sponsor "${sponsorDraft.name}" added to partner directory.`);
      }
      setSponsorDraft({
        id: null,
        tier: 'CO_FUNDER',
        name: '',
        logoUrl: '/src/assets/images/partner_google_africa_1795358415176.jpg',
        linkUrl: '',
        roleDescription: '',
        active: true,
      });
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function handleLoadNewYearCmsDraft() {
    if (cmsTab === 'home_hero') {
      setHeroForm({ ...NEW_YEAR_PREDRAFTS.home_hero });
    } else if (cmsTab === 'founding_speech') {
      setSpeechForm({
        ...defaultFoundingSpeech,
        ...NEW_YEAR_PREDRAFTS.founding_speech,
      });
    } else if (cmsTab === 'carousel_slides') {
      setCarouselDraft((p) => ({
        ...p,
        items: [...NEW_YEAR_PREDRAFTS.carousel_slides],
      }));
    } else if (cmsTab === 'faq_entries') {
      setFaqItemsDraft([...NEW_YEAR_PREDRAFTS.faq_entries]);
    } else if (cmsTab === 'legal_identity') {
      setLegalIdDraft({ ...NEW_YEAR_PREDRAFTS.policies.legal_identity });
    } else if (cmsTab === 'form_rules') {
      setFormRulesDraft({ ...CLIENT_DEFAULT_FORM_RULES });
    } else if (cmsTab === 'email_templates') {
      setEmailTemplatesDraft({ ...CLIENT_DEFAULT_EMAIL_TEMPLATES });
    } else {
      const doc = NEW_YEAR_PREDRAFTS.policies[cmsTab];
      if (doc && 'title' in doc) {
        setDocTitleDraft(doc.title);
        setDocBodyDraft(doc.fullText);
      }
    }
    setFeedback(
      cmsTab === 'form_rules' || cmsTab === 'email_templates'
        ? `Restored recommended defaults into "${cmsTab}" editor (STAGED ONLY — click Publish to push live).`
        : `Loaded New Year 2027 pre-draft into "${cmsTab}" editor (STAGED ONLY — public site stays unchanged until you click Publish).`
    );
  }

  async function handleSaveCmsContent() {
    setError(null);
    try {
      let valueJson: Record<string, any> = {};
      if (cmsTab === 'home_hero') {
        valueJson = { ...heroForm };
      } else if (cmsTab === 'founding_speech') {
        valueJson = { ...speechForm };
      } else if (cmsTab === 'carousel_slides') {
        valueJson = { ...carouselDraft };
      } else if (cmsTab === 'faq_entries') {
        valueJson = { items: faqItemsDraft };
      } else if (cmsTab === 'legal_identity') {
        valueJson = { ...legalIdDraft };
      } else if (cmsTab === 'form_rules') {
        valueJson = {
          ...formRulesDraft,
          minStoryWords: Math.max(20, Math.min(300, Number(formRulesDraft.minStoryWords) || 50)),
          maxContestants: Math.max(10, Math.min(2000, Number(formRulesDraft.maxContestants) || 200)),
        };
      } else if (cmsTab === 'email_templates') {
        valueJson = { ...emailTemplatesDraft };
      } else {
        valueJson = { title: docTitleDraft, fullText: docBodyDraft };
      }
      await apiFetch(`/api/admin/settings/${cmsTab}`, {
        method: 'PUT',
        body: JSON.stringify({ valueJson }),
      });
      setFeedback(`Published CMS section "${cmsTab}" across all open devices & audit log.`);
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleInviteStaff(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail,
          phone: invitePhone || undefined,
          role: inviteRole,
          sectorTrack: inviteSectors,
        }),
      });
      setFeedback(
        `Officer ${inviteEmail} invited (${inviteRole}) — activated immediately with onboarding credentials dispatched to Programme Outbox.`
      );
      setInviteEmail('');
      setInvitePhone('');
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleToggleUserActive(u: AuthUser) {
    openConfirm({
      title: `${u.active === false ? 'Reactivate' : 'Deactivate'} User ${u.email}`,
      description:
        u.active === false
          ? 'Restores portal sign-in access for this account.'
          : 'Immediately blocks session authentication and login for this account.',
      confirmLabel: u.active === false ? 'Activate Account' : 'Deactivate Account',
      danger: u.active !== false,
      onConfirm: async () => {
        await apiFetch(`/api/admin/users/${u.id}/active`, {
          method: 'PATCH',
          body: JSON.stringify({ active: u.active === false }),
        });
        setFeedback(`User ${u.email} ${u.active === false ? 'activated' : 'deactivated'}.`);
        await loadAll();
      },
    });
  }

  async function loadUserAudit(uId: number) {
    if (expandedUserAuditId === uId) {
      setExpandedUserAuditId(null);
      return;
    }
    setError(null);
    try {
      const res = await apiFetch<{ logs: AuditLogRow[] }>(`/api/admin/users/${uId}/audit`);
      setUserAuditLogs(res.logs || []);
      setExpandedUserAuditId(uId);
    } catch (err: any) {
      setError(err?.message || 'Unable to load user audit activity.');
    }
  }

  async function handleUpdateAdminPin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPinBusy(true);
    try {
      await apiFetch('/api/admin/security/pin', {
        method: 'PUT',
        body: JSON.stringify({
          currentPin: pinForm.currentPin.trim() || undefined,
          newPin: pinForm.newPin.trim(),
        }),
      });
      setPinForm({ currentPin: '', newPin: '' });
      setFeedback('Super Admin 5-tap logo passcode updated immediately across all devices.');
    } catch (err: any) {
      setError(err.message || 'Unable to update 4-digit Super Admin PIN.');
    } finally {
      setPinBusy(false);
    }
  }

  async function handleAdminChatReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedThreadKey || !adminReplyText.trim()) return;
    setError(null);
    try {
      await apiFetch('/api/admin/chat/reply', {
        method: 'POST',
        body: JSON.stringify({
          threadKey: selectedThreadKey,
          messageText: adminReplyText.trim(),
          collapseAfter: collapseAfterReply,
        }),
      });
      setAdminReplyText('');
      setFeedback(
        collapseAfterReply
          ? `Replied to ${selectedThreadKey} and collapsed thread to floating cloud icon.`
          : `Sent live support reply to ${selectedThreadKey}.`
      );
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to send support reply.');
    }
  }

  async function handleAdminCollapseThread(threadKey: string, collapsed: boolean) {
    setError(null);
    try {
      await apiFetch('/api/chat/collapse', {
        method: 'PATCH',
        body: JSON.stringify({ threadKey, collapsed, markRead: true }),
      });
      setFeedback(
        collapsed
          ? `Collapsed support thread ${threadKey} to cloud icon.`
          : `Reopened support thread ${threadKey} for active support.`
      );
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to update chatbox state.');
    }
  }

  async function handlePublishNotification(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify(notifForm),
      });
      setFeedback(`Published live notification "${notifForm.title}" across connected devices.`);
      setNotifForm((p) => ({ ...p, title: '', body: '' }));
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message || 'Unable to publish notification.');
    }
  }

  async function handleClockAction(
    endpoint: string,
    body?: Record<string, any>,
    label?: string
  ) {
    setClockBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{
        simTime: string;
        clockOffsetMs: number;
        offsetBanner: string;
      }>(endpoint, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      });
      setOffset(Number(res.clockOffsetMs) || 0);
      setSimClockState({
        simTime: res.simTime,
        clockOffsetMs: Number(res.clockOffsetMs) || 0,
        offsetBanner: res.offsetBanner || '',
      });
      setFeedback(`${label || 'Calendar updated'}: ${new Date(res.simTime).toUTCString()}`);
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setClockBusy(false);
    }
  }

  async function handleRunDemoSequence() {
    setDemoRunning(true);
    setError(null);
    setResetReport(null);
    try {
      const res = await apiFetch<{
        completed: boolean;
        steps: DemoStepResult[];
        applicantEmail?: string;
        applicationId?: number;
        winnerId?: number;
        cycleId?: number;
        error?: string;
      }>('/api/admin/demo/run-sequence', { method: 'POST' });
      setDemoResult(res);
      setFeedback(
        'All 11 verification steps passed. Verification grantee card & outbox remain visible until confirmed reset.'
      );
      await loadAll();
      onPublicRefresh();
    } catch (err: any) {
      setError(err.message || 'Verification sequence halted.');
    } finally {
      setDemoRunning(false);
    }
  }

  async function handleResetBaseline() {
    openConfirm({
      title: 'Confirm Baseline Seed Restore',
      description:
        'Resets the system clock to real time and restores exact seeded baseline counts across users, cycles, sponsors, winners, applications, payments, and outbox. All temporary verification records (such as applicant4) are cleanly purged.',
      confirmLabel: 'Restore Baseline Seed',
      danger: true,
      onConfirm: async () => {
        const report = await apiFetch<SimulationResetReport>('/api/admin/demo/reset', {
          method: 'POST',
        });
        setOffset(0);
        setDemoResult(null);
        setResetReport(report);
        setFeedback(
          report.exactMatch
            ? 'Baseline seed restored with 100% exact table count match.'
            : 'Baseline seed restored.'
        );
        await loadAll();
        onPublicRefresh();
      },
    });
  }

  async function handleManualQaSignOff(passed: boolean) {
    setError(null);
    try {
      await apiFetch('/api/admin/qa-checklist', {
        method: 'PATCH',
        body: JSON.stringify({
          key: 'responsive_no_overflow',
          passed,
          note:
            manualQaNote.trim() ||
            (passed
              ? 'Verified 375px mobile drawer and 1280px desktop views with zero horizontal overflow.'
              : 'Pending layout verification sign-off.'),
        }),
      });
      setFeedback(`Manual responsive QA sign-off saved (${passed ? 'PASS' : 'FAIL'}).`);
      await loadQaChecklist();
    } catch (err: any) {
      setError(err.message);
    }
  }

  // ---------------------------------------------------------------------------
  // Derived Overview Metrics
  // ---------------------------------------------------------------------------

  const openCycle = cycles.find((c) => c.status === 'OPEN') || cycles[0] || null;
  const liveCountdown = getSimCountdown(openCycle?.closeAt || null);
  void countdownTick;

  const statusCounts = ALL_STATUS_ORDER.map((st) => ({
    status: st,
    count: rawApps.filter((a) => a.status === st).length,
  })).filter((x) => x.count > 0 || ['DRAFT', 'SUBMITTED', 'PASSED_SCREENING', 'PAID', 'SELECTED'].includes(x.status));
  const maxStatusCount = Math.max(1, ...statusCounts.map((s) => s.count));

  const paidRevenue = paymentsList
    .filter((p) => p.status === 'PAID' || p.status === 'PAID_OVERPAID')
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const underpaidCount = paymentsList.filter((p) => p.status === 'UNDERPAID').length;
  const overpaidCount = paymentsList.filter((p) => p.status === 'PAID_OVERPAID').length;
  const orphanCount = paymentsList.filter((p) => p.status === 'ORPHAN_PAYMENT').length;

  const activeModuleMeta =
    ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group }))).find(
      (i) => i.key === activeModule
    ) || ADMIN_NAV_GROUPS[0].items.map((i) => ({ ...i, group: 'Operations' }))[0];

  const activeClearingConfig: PaymentClearingConfig =
    settingsMap.payment_clearing_config || defaultPaymentClearingConfig;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-16 text-xs font-mono text-[#2F4942] dark:text-stone-300">
        Loading Executive Governance Dashboard &amp; Live Programme Metrics...
      </div>
    );
  }

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        <div className="px-4 py-4 border-b border-emerald-950/15 dark:border-emerald-400/20 flex items-center justify-between gap-2">
          {!sidebarCollapsed && (
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300">
                Super Admin Desk
              </div>
              <div className="font-serif text-base font-semibold text-[#0D1B17] dark:text-white">
                Governance Suite
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex btn-secondary !min-h-8 !p-1.5"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="space-y-5 px-2">
          {ADMIN_NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-3 text-[10px] font-mono uppercase tracking-widest text-[#2F4942] dark:text-stone-400">
                  {grp.group}
                </div>
              )}
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.key);
                      setMobileNavOpen(false);
                    }}
                    title={item.label}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300 font-semibold shadow-sm'
                        : 'text-[#0D1B17] dark:text-stone-200 border-transparent hover:bg-emerald-950/5 hover:border-emerald-950/15 dark:hover:bg-white/10 dark:hover:border-emerald-400/20 font-medium'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {!sidebarCollapsed && (
        <div className="p-4 border-t border-emerald-950/15 dark:border-emerald-400/20 space-y-2 text-[11px]">
          <div className="font-mono text-[#2F4942] dark:text-stone-300">
            Live QA Score:{' '}
            <span className="font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
              {qaSummary.passCount}/{qaSummary.totalCount} PASS
            </span>
          </div>
          {onOpenOutbox && (
            <button
              type="button"
              onClick={onOpenOutbox}
              className="w-full btn-secondary !min-h-9 !py-2 !px-3 text-xs"
            >
              <Mail className="w-3.5 h-3.5" />
              Programme Outbox ({outboxUnreadCount})
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-120px)] flex bg-transparent">
      {/* Persistent Collapsible Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bento-glass border-r border-emerald-950/15 dark:border-emerald-400/20 transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Collapsible Slide-Out Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-black/60 backdrop-blur-sm">
          <div className="w-72 bento-glass h-full border-r border-emerald-950/15 dark:border-emerald-400/20 flex flex-col">
            <div className="px-4 py-3 border-b border-emerald-950/15 dark:border-emerald-400/20 flex items-center justify-between">
              <span className="font-serif text-base font-semibold text-[#0D1B17] dark:text-white">
                Admin Navigation
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="btn-secondary !min-h-8 !p-1.5"
                aria-label="Close Navigation Drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{SidebarContent}</div>
          </div>
          <div className="flex-1" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Content Area + Contextual Breadcrumb Header */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Breadcrumb & Quick Actions Bar */}
        <div className="bento-glass border-b border-emerald-950/15 dark:border-emerald-400/20 px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden btn-secondary !min-h-9 !p-2"
              aria-label="Open Navigation Drawer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                <span>{activeModuleMeta.group}</span>
                <span>/</span>
                <span className="text-[#0B5335] dark:text-emerald-300 font-semibold">
                  {activeModuleMeta.label}
                </span>
              </div>
              <h1 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
                {activeModuleMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="bento-glass-subtle rounded-xl px-3 py-1.5 font-mono tabular-nums text-[#2F4942] dark:text-stone-300">
              {openCycle ? `${openCycle.name} (${openCycle.status})` : 'No Open Cycle'}
              {openCycle?.status === 'OPEN' && !liveCountdown.expired
                ? ` · ${liveCountdown.days}d ${liveCountdown.hours}h remaining`
                : ''}
            </div>
            <button
              type="button"
              onClick={loadAll}
              className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-8 space-y-6 max-w-7xl w-full mx-auto">
          <FeedbackToast
            feedback={toastMsg}
            onDismiss={() => {
              setFeedback(null);
              setError(null);
            }}
          />

          {/* =============================================================== */}
          {/* MODULE 1: OVERVIEW                                              */}
          {/* =============================================================== */}
          {activeModule === 'overview' && (
            <div className="space-y-8">
              {/* Clickable Governance KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                <button
                  type="button"
                  onClick={() => setActiveModule('cycles')}
                  className="text-left bento-glass rounded-3xl p-5 hover:border-[#0B5335] dark:hover:border-emerald-400/50 transition-all cursor-pointer space-y-2"
                >
                  <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                    Active Grant Cycle
                  </div>
                  <div className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                    {openCycle?.name || 'All Cycles Finalized'}
                  </div>
                  <div className="text-xs font-mono text-[#0B5335] dark:text-emerald-300 tabular-nums">
                    {openCycle?.status === 'OPEN' && !liveCountdown.expired
                      ? `Closes in ${liveCountdown.days}d ${liveCountdown.hours}h ${liveCountdown.minutes}m ${liveCountdown.seconds}s`
                      : `Cycle Status: ${openCycle?.status || 'NONE'} → Manage Cycles`}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('payments')}
                  className="text-left bento-glass-emerald rounded-3xl p-5 hover:border-amber-300/60 transition-all cursor-pointer space-y-2 text-white"
                >
                  <div className="text-xs font-mono uppercase tracking-wider text-emerald-200">
                    Treasury &amp; Exception Ledger
                  </div>
                  <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                    NGN {paidRevenue.toLocaleString()}
                  </div>
                  <div className="text-xs font-mono text-emerald-100 tabular-nums">
                    {underpaidCount} Underpaid · {overpaidCount} Overpaid · {orphanCount} Orphan
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('applications')}
                  className="text-left bento-glass rounded-3xl p-5 hover:border-[#0B5335] dark:hover:border-emerald-400/50 transition-all cursor-pointer space-y-2"
                >
                  <div className="text-xs font-mono uppercase tracking-wider text-[#2F4942] dark:text-stone-300">
                    Applications Registry
                  </div>
                  <div className="font-mono text-2xl font-semibold text-[#0D1B17] dark:text-white tabular-nums">
                    {rawApps.length} Total Entries
                  </div>
                  <div className="text-xs text-[#0B5335] dark:text-emerald-300 font-mono">
                    {rawApps.filter((a) => a.status === 'SUBMITTED').length} awaiting screening ·
                    Inspect →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('winners')}
                  className="text-left bento-glass rounded-3xl p-5 hover:border-[#0B5335] dark:hover:border-emerald-400/50 transition-all cursor-pointer space-y-2"
                >
                  <div className="text-xs font-mono uppercase tracking-wider text-[#2F4942] dark:text-stone-300">
                    Published Winners &amp; Consent
                  </div>
                  <div className="font-mono text-2xl font-semibold text-[#0D1B17] dark:text-white tabular-nums">
                    {winnersList.length} Winners
                  </div>
                  <div className="text-xs font-mono text-[#92400E] dark:text-amber-300 tabular-nums">
                    {winnersList.filter((w) => w.approvedAt !== null).length} Publicly Approved ·
                    Manage Awards →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('winners')}
                  className="text-left bento-glass rounded-3xl p-5 hover:border-[#0B5335] dark:hover:border-emerald-400/50 transition-all cursor-pointer space-y-2"
                >
                  <div className="text-xs font-mono uppercase tracking-wider text-[#2F4942] dark:text-stone-300">
                    Second-Chance Pool
                  </div>
                  <div className="font-mono text-2xl font-semibold text-[#0D1B17] dark:text-white tabular-nums">
                    {secondChancesList.length} Records
                  </div>
                  <div className="text-xs font-mono text-[#2F4942] dark:text-stone-300 tabular-nums">
                    {secondChancesList.filter((s) => s.reentryStatus === 'PENDING_CONFIRMATION').length}{' '}
                    Pending Re-Entry Confirmation →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveModule('outbox')}
                  className="text-left bento-glass rounded-3xl p-5 hover:border-[#0B5335] dark:hover:border-emerald-400/50 transition-all cursor-pointer space-y-2"
                >
                  <div className="text-xs font-mono uppercase tracking-wider text-[#2F4942] dark:text-stone-300">
                    Programme Outbox Queue
                  </div>
                  <div className="font-mono text-2xl font-semibold text-[#0D1B17] dark:text-white tabular-nums">
                    {outboxUnreadCount} Undispatched
                  </div>
                  <div className="text-xs font-mono text-[#0B5335] dark:text-emerald-300 tabular-nums">
                    {outboxList.length} Total Messages Logged → Inspect Outbox
                  </div>
                </button>
              </div>

              {/* Applications by Status Bar Chart */}
              <div className="bento-glass rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Applications Distribution by Lifecycle Status
                    </h2>
                    <p className="text-xs text-[#2F4942] dark:text-stone-300">
                      Click any bar to inspect filtered applications in the Applications Explorer.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#2F4942] dark:text-stone-300 tabular-nums">
                    Total Applications: {rawApps.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {statusCounts.map((row) => {
                    const pct = Math.round((row.count / maxStatusCount) * 100);
                    return (
                      <button
                        key={row.status}
                        type="button"
                        onClick={() => {
                          setAppFilterStatus(row.status);
                          setActiveModule('applications');
                        }}
                        className="w-full text-left grid grid-cols-12 items-center gap-3 group cursor-pointer"
                      >
                        <div className="col-span-4 sm:col-span-3 font-mono text-xs text-[#0D1B17] dark:text-stone-200 group-hover:text-[#0B5335] dark:group-hover:text-emerald-300 truncate">
                          {row.status}
                        </div>
                        <div className="col-span-6 sm:col-span-8 bg-black/5 dark:bg-white/10 h-5 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0B5335] dark:bg-emerald-400 group-hover:bg-[#073B25] dark:group-hover:bg-emerald-300 rounded-full transition-all"
                            style={{ width: `${Math.max(row.count > 0 ? 4 : 0, pct)}%` }}
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1 text-right font-mono text-xs font-semibold tabular-nums text-[#0D1B17] dark:text-white">
                          {row.count}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5 Timestamped CSV Exports Strip */}
              <div className="bento-glass rounded-3xl p-6 space-y-4">
                <div className="border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                    Official Governance CSV Exports (Timestamped)
                  </h2>
                  <p className="text-xs text-[#2F4942] dark:text-stone-300">
                    Downloads RFC-4180 CSV snapshots stamped with ISO UTC export time from the active programme clock.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {(
                    [
                      ['applications', 'Export Applications CSV'],
                      ['payments', 'Export Payments CSV'],
                      ['winners', 'Export Winners CSV'],
                      ['second-chances', 'Export Second-Chances CSV'],
                      ['audit-logs', 'Export Audit Logs CSV'],
                    ] as const
                  ).map(([ds, label]) => (
                    <button
                      key={ds}
                      type="button"
                      onClick={() => handleDownloadCsv(ds)}
                      className="btn-secondary !min-h-9 !py-2 !px-4 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 2: CYCLE MANAGER                                         */}
          {/* =============================================================== */}
          {activeModule === 'cycles' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateCycle}
                className="bento-glass rounded-3xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Create New Grant Cycle
                    </h2>
                    <p className="text-xs text-[#2F4942] dark:text-stone-300">
                      Defaults to a 20-day submission countdown window with independent Business and School fee/slot caps.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const p = NEW_YEAR_PREDRAFTS.cycle_preset;
                      setNewCycleName(p.name);
                      setNewCycleTrack(p.track);
                      setNewCycleStatus(p.status);
                      setNewCycleDays(p.openDays);
                      setNewCycleScreenDays(p.screeningDays);
                      setNewCyclePayDays(p.paymentDays);
                      setNewCycleFeeBiz(p.feeAmount);
                      setNewCycleFeeSchool(p.schoolFeeAmount);
                      setNewCycleTeamFee(p.teamFeeAmount);
                      setNewCycleRerollFee(p.rerollFeeAmount);
                      setNewCycleMaxContestants(p.maxContestants);
                      setNewCycleSlotsBiz(p.winnersBusiness);
                      setNewCycleSlotsSchool(p.winnersSchool);
                      setNewCycleSecondChance(p.secondChanceEnabled);
                      setFeedback(
                        'Loaded staged New Year 2027 Grace Cycle pre-draft in DRAFT status (hidden from public until set OPEN).'
                      );
                    }}
                    className="btn-amber !min-h-9 !py-1.5 !px-3 text-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load 2027 New Year Pre-Draft
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-medium mb-1">Cycle Name</label>
                    <input
                      required
                      value={newCycleName}
                      onChange={(e) => setNewCycleName(e.target.value)}
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Eligible Tracks</label>
                    <select
                      value={newCycleTrack}
                      onChange={(e) => setNewCycleTrack(e.target.value as any)}
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    >
                      <option value="BOTH">BOTH</option>
                      <option value="BUSINESS">BUSINESS</option>
                      <option value="SCHOOL">SCHOOL</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Initial Status</label>
                    <select
                      value={newCycleStatus}
                      onChange={(e) => setNewCycleStatus(e.target.value as any)}
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="DRAFT">DRAFT</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Open Window (Days)</label>
                    <input
                      type="number"
                      min={1}
                      value={newCycleDays}
                      onChange={(e) => setNewCycleDays(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Screening Window (Days)</label>
                    <input
                      type="number"
                      min={1}
                      value={newCycleScreenDays}
                      onChange={(e) => setNewCycleScreenDays(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Payment Window (Days)</label>
                    <input
                      type="number"
                      min={1}
                      value={newCyclePayDays}
                      onChange={(e) => setNewCyclePayDays(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Individual Fee (NGN)</label>
                    <input
                      type="number"
                      min={0}
                      value={newCycleFeeBiz}
                      onChange={(e) => setNewCycleFeeBiz(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">School Track Fee (NGN)</label>
                    <input
                      type="number"
                      min={0}
                      value={newCycleFeeSchool}
                      onChange={(e) => setNewCycleFeeSchool(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Team Entry Fee (4–10 Members)</label>
                    <input
                      type="number"
                      min={0}
                      value={newCycleTeamFee}
                      onChange={(e) => setNewCycleTeamFee(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Monthly Reroll Fee (NGN)</label>
                    <input
                      type="number"
                      min={0}
                      value={newCycleRerollFee}
                      onChange={(e) => setNewCycleRerollFee(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Pool Cap (Contestant Slots)</label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={newCycleMaxContestants}
                      onChange={(e) => setNewCycleMaxContestants(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Business Winner Slots</label>
                    <input
                      type="number"
                      min={1}
                      value={newCycleSlotsBiz}
                      onChange={(e) => setNewCycleSlotsBiz(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">School Winner Slots</label>
                    <input
                      type="number"
                      min={1}
                      value={newCycleSlotsSchool}
                      onChange={(e) => setNewCycleSlotsSchool(Number(e.target.value))}
                      className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newCycleSecondChance}
                        onChange={(e) => setNewCycleSecondChance(e.target.checked)}
                        className="accent-[#0B5335]"
                      />
                      <span>Enable Monthly Reroll / Second-Chance</span>
                    </label>
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn-primary text-xs"
                >
                  Create Cycle &amp; Log Audit
                </button>
              </form>

              <div className="space-y-4">
                {cycles.map((c) => {
                  const isEditing = editingCycleId === c.id;
                  return (
                    <div key={c.id} className="bento-glass rounded-3xl p-5 space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                        <div>
                          <div className="font-mono text-[#92400E] dark:text-amber-300">
                            CYCLE #{c.id} · {c.status} · {c.track}
                          </div>
                          <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                            {c.name}
                          </h3>
                          <div className="font-mono text-[11px] text-[#2F4942] dark:text-stone-300">
                            Open: {new Date(c.openAt).toDateString()} → Close:{' '}
                            {new Date(c.closeAt).toDateString()}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSecondChance(c)}
                            className={`!min-h-8 !py-1.5 !px-3 font-mono text-xs ${
                              c.secondChanceEnabled ? 'btn-primary' : 'btn-secondary'
                            }`}
                          >
                            SecondChance: {c.secondChanceEnabled ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingCycleId(null);
                              } else {
                                setEditingCycleId(c.id);
                                setCycleEditDraft({
                                  name: c.name,
                                  status: c.status,
                                  feeAmount: c.feeAmount,
                                  schoolFeeAmount: c.schoolFeeAmount,
                                  teamFeeAmount: c.teamFeeAmount ?? 20000,
                                  rerollFeeAmount: c.rerollFeeAmount ?? 1500,
                                  maxContestants: c.maxContestants ?? 200,
                                  winnersBusiness: c.winnersBusiness,
                                  winnersSchool: c.winnersSchool,
                                  screeningDays: c.screeningDays,
                                  paymentWindowDays: c.paymentWindowDays,
                                });
                              }
                            }}
                            className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                          >
                            {isEditing ? 'Cancel Edit' : 'Edit Fees & Slots'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCycle(c)}
                            className="btn-danger !min-h-8 !py-1.5 !px-3 text-xs"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      {!isEditing ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono tabular-nums">
                          <div>
                            <div className="text-[#2F4942] dark:text-stone-400">Business Fee</div>
                            <div className="font-semibold text-[#0D1B17] dark:text-white">
                              {c.feeCurrency} {c.feeAmount.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#2F4942] dark:text-stone-400">School Fee</div>
                            <div className="font-semibold text-[#0D1B17] dark:text-white">
                              {c.feeCurrency} {c.schoolFeeAmount.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#2F4942] dark:text-stone-400">Winner Slots</div>
                            <div className="font-semibold text-[#0B5335] dark:text-emerald-300">
                              {c.winnersBusiness} Biz / {c.winnersSchool} Sch
                            </div>
                          </div>
                          <div>
                            <div className="text-[#2F4942] dark:text-stone-400">Windows</div>
                            <div className="font-semibold text-[#0D1B17] dark:text-white">
                              {c.screeningDays}d Screen / {c.paymentWindowDays}d Pay
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bento-glass-subtle rounded-2xl p-4">
                          <div>
                            <label className="block font-medium mb-1">Cycle Name</label>
                            <input
                              value={cycleEditDraft.name || ''}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({ ...p, name: e.target.value }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">Cycle Status</label>
                            <select
                              value={cycleEditDraft.status || c.status}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  status: e.target.value as CycleStatus,
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            >
                              {[
                                'DRAFT',
                                'OPEN',
                                'CLOSED',
                                'SCREENING',
                                'PAYMENT',
                                'SELECTION',
                                'AWARDED',
                                'ARCHIVED',
                              ].map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block font-medium mb-1">
                              Business Fee ({c.feeCurrency})
                            </label>
                            <input
                              type="number"
                              value={cycleEditDraft.feeAmount ?? c.feeAmount}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  feeAmount: Number(e.target.value),
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">
                              School Fee ({c.feeCurrency})
                            </label>
                            <input
                              type="number"
                              value={cycleEditDraft.schoolFeeAmount ?? c.schoolFeeAmount}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  schoolFeeAmount: Number(e.target.value),
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">Business Slots</label>
                            <input
                              type="number"
                              value={cycleEditDraft.winnersBusiness ?? c.winnersBusiness}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  winnersBusiness: Number(e.target.value),
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">School Slots</label>
                            <input
                              type="number"
                              value={cycleEditDraft.winnersSchool ?? c.winnersSchool}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  winnersSchool: Number(e.target.value),
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">
                              Team Fee (4–10)
                            </label>
                            <input
                              type="number"
                              value={cycleEditDraft.teamFeeAmount ?? c.teamFeeAmount ?? 20000}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  teamFeeAmount: Number(e.target.value),
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">
                              Reroll Fee
                            </label>
                            <input
                              type="number"
                              value={cycleEditDraft.rerollFeeAmount ?? c.rerollFeeAmount ?? 1500}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  rerollFeeAmount: Number(e.target.value),
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">Pool Cap (Max Contestants)</label>
                            <input
                              type="number"
                              value={cycleEditDraft.maxContestants ?? c.maxContestants ?? 200}
                              onChange={(e) =>
                                setCycleEditDraft((p) => ({
                                  ...p,
                                  maxContestants: Number(e.target.value),
                                }))
                              }
                              className="glass-input w-full px-2.5 py-1.5 font-mono rounded-xl"
                            />
                          </div>
                          <div className="sm:col-span-4 flex items-end justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveCycleEdit(c.id)}
                              className="btn-primary text-xs"
                            >
                              Save &amp; Propagate to Unpaid Panels
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 2B: NUMBERED CONTESTANT POOL (1–200)                     */}
          {/* =============================================================== */}
          {activeModule === 'contestants' && (
            <div className="space-y-6 text-xs">
              <div className="bento-glass rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <div>
                    <div className="font-mono text-[#92400E] dark:text-amber-300 uppercase">
                      Random Slot Allocation Engine · 1 to {contestantPool?.maxContestants || 200}
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Monthly Contestant Pool ({contestantPool?.claimedCount || 0} /{' '}
                      {contestantPool?.maxContestants || 200} Claimed)
                    </h2>
                    <p className="text-[#2F4942] dark:text-stone-300">
                      Cycle: {contestantPool?.cycle?.name || 'Active Monthly Cohort'} · Automatically locks once 200 slots are taken and resets on the 3rd of the next month.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadAll()}
                    className="btn-secondary !min-h-9 !py-2 !px-3.5 text-xs font-mono"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh Pool
                  </button>
                </div>

                {/* Compact 1-200 visual slot matrix */}
                <div className="grid grid-cols-10 sm:grid-cols-20 gap-1.5">
                  {Array.from(
                    { length: contestantPool?.maxContestants || 200 },
                    (_, i) => i + 1
                  ).map((slotNum) => {
                    const holder = contestantPool?.entries.find(
                      (e) => e.contestantNumber === slotNum
                    );
                    const isPaid = holder?.paymentStatus === 'PAID' || holder?.paymentStatus === 'PAID_OVERPAID';
                    return (
                      <div
                        key={slotNum}
                        title={
                          holder
                            ? `#${slotNum} — ${holder.applicantEmail} (${holder.entryTier}, ${holder.paymentStatus})`
                            : `#${slotNum} — Available`
                        }
                        className={`text-center py-1 rounded font-mono text-[10px] border ${
                          isPaid
                            ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300'
                            : holder
                              ? 'bg-amber-500/20 text-[#92400E] dark:text-amber-200 border-amber-500/50'
                              : 'bg-black/5 dark:bg-white/5 text-[#2F4942] dark:text-stone-400 border-transparent'
                        }`}
                      >
                        {String(slotNum).padStart(3, '0')}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bento-glass rounded-3xl overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-300">
                    <tr>
                      <th className="px-4 py-3">Slot #</th>
                      <th className="px-4 py-3">Contestant</th>
                      <th className="px-4 py-3">Tier &amp; Track</th>
                      <th className="px-4 py-3">Payment &amp; Status</th>
                      <th className="px-4 py-3">Remark / Proof</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-400/15">
                    {(!contestantPool || contestantPool.entries.length === 0) ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-[#2F4942] dark:text-stone-400">
                          No numbered contestant slots (1–200) claimed in the active cycle yet.
                        </td>
                      </tr>
                    ) : (
                      contestantPool.entries.map((entry) => (
                        <tr key={entry.applicationId} className="hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="px-4 py-3 font-mono font-bold text-[#0B5335] dark:text-emerald-300">
                            #{String(entry.contestantNumber).padStart(3, '0')}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-mono font-semibold text-[#0D1B17] dark:text-white">
                              APP-{entry.applicationId}
                            </div>
                            <div className="text-[11px] text-[#2F4942] dark:text-stone-300">
                              {entry.applicantEmail}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {entry.entryTier}
                            {entry.entryTier === 'TEAM' ? ` (${entry.teamMemberCount} members)` : ''} · {entry.track}
                          </td>
                          <td className="px-4 py-3 font-mono">
                            <div>{entry.status}</div>
                            <div className="text-[11px] text-[#92400E] dark:text-amber-300">
                              {entry.paymentStatus}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {entry.paymentRemark && (
                              <div className="text-[#2F4942] dark:text-stone-300">
                                {entry.paymentRemark}
                              </div>
                            )}
                            {entry.paymentReceiptUrl && (
                              <a
                                href={entry.paymentReceiptUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-secondary !min-h-7 !py-0.5 !px-2 text-[11px] font-mono mt-1"
                              >
                                <ExternalLink className="w-3 h-3" /> Receipt Proof
                              </a>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedAppId(entry.applicationId);
                                setActiveModule('applications');
                              }}
                              className="btn-secondary !min-h-8 !py-1 !px-2.5 text-[11px]"
                            >
                              Inspect App
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveModule('payments')}
                              className="btn-primary !min-h-8 !py-1 !px-2.5 text-[11px]"
                            >
                              Verify Payment
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 3: APPLICATIONS EXPLORER                                 */}
          {/* =============================================================== */}
          {activeModule === 'applications' && (
            <div className="space-y-5">
              {/* Filter Bar */}
              <div className="bento-glass rounded-3xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-2">
                  <span className="font-semibold flex items-center gap-2 text-[#0D1B17] dark:text-white">
                    <Filter className="w-3.5 h-3.5 text-[#0B5335] dark:text-emerald-300" />
                    Filter Applications ({adminApps.length} matches)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppFilterQ('');
                      setAppFilterTrack('');
                      setAppFilterSector('');
                      setAppFilterCountry('');
                      setAppFilterStatus('');
                      setAppFilterPayStatus('');
                      setAppFilterMinScore('');
                      setAppFilterMaxScore('');
                      setAppFilterFrom('');
                      setAppFilterTo('');
                    }}
                    className="btn-secondary !min-h-8 !py-1 !px-3 text-xs font-mono"
                  >
                    Clear All Filters
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <input
                    value={appFilterQ}
                    onChange={(e) => setAppFilterQ(e.target.value)}
                    placeholder="Search email, name, ID..."
                    className="glass-input px-3 py-1.5 rounded-xl"
                  />
                  <select
                    value={appFilterTrack}
                    onChange={(e) => setAppFilterTrack(e.target.value)}
                    className="glass-input px-3 py-1.5 rounded-xl"
                  >
                    <option value="">All Tracks</option>
                    <option value="BUSINESS">BUSINESS</option>
                    <option value="SCHOOL">SCHOOL</option>
                  </select>
                  <select
                    value={appFilterSector}
                    onChange={(e) => setAppFilterSector(e.target.value)}
                    className="glass-input px-3 py-1.5 rounded-xl"
                  >
                    <option value="">All Sectors</option>
                    {allSectors.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    value={appFilterCountry}
                    onChange={(e) => setAppFilterCountry(e.target.value)}
                    placeholder="Country (e.g. Nigeria)"
                    className="glass-input px-3 py-1.5 rounded-xl"
                  />
                  <select
                    value={appFilterStatus}
                    onChange={(e) => setAppFilterStatus(e.target.value)}
                    className="glass-input px-3 py-1.5 font-mono rounded-xl"
                  >
                    <option value="">All Statuses</option>
                    {ALL_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <select
                    value={appFilterPayStatus}
                    onChange={(e) => setAppFilterPayStatus(e.target.value)}
                    className="glass-input px-3 py-1.5 font-mono rounded-xl"
                  >
                    <option value="">All Payment Statuses</option>
                    {['UNPAID', 'PENDING', 'PAID', 'UNDERPAID', 'PAID_OVERPAID', 'REFUNDED', 'EXPIRED'].map(
                      (ps) => (
                        <option key={ps} value={ps}>
                          {ps}
                        </option>
                      )
                    )}
                  </select>
                  <input
                    type="number"
                    value={appFilterMinScore}
                    onChange={(e) => setAppFilterMinScore(e.target.value)}
                    placeholder="Min Score (0-100)"
                    className="glass-input px-3 py-1.5 font-mono rounded-xl"
                  />
                  <input
                    type="number"
                    value={appFilterMaxScore}
                    onChange={(e) => setAppFilterMaxScore(e.target.value)}
                    placeholder="Max Score (0-100)"
                    className="glass-input px-3 py-1.5 font-mono rounded-xl"
                  />
                  <input
                    type="date"
                    value={appFilterFrom}
                    onChange={(e) => setAppFilterFrom(e.target.value)}
                    className="glass-input px-3 py-1.5 font-mono rounded-xl"
                  />
                  <input
                    type="date"
                    value={appFilterTo}
                    onChange={(e) => setAppFilterTo(e.target.value)}
                    className="glass-input px-3 py-1.5 font-mono rounded-xl"
                  />
                </div>
              </div>

              <div className="bento-glass rounded-3xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-300">
                    <tr>
                      <th className="px-4 py-3">ID &amp; Track</th>
                      <th className="px-4 py-3">Applicant / Entity</th>
                      <th className="px-4 py-3">Country &amp; Sector</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Score</th>
                      <th className="px-4 py-3 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-400/15">
                    {adminApps.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-[#2F4942] dark:text-stone-300"
                        >
                          No applications match the active filters.
                        </td>
                      </tr>
                    ) : (
                      adminApps.map((a) => {
                        const isOpen = expandedAppId === a.id;
                        const ans = (a.answersJson || {}) as Record<string, any>;
                        const chosenMethod =
                          assignMethodDrafts[a.id] ??
                          a.assignedPaymentMethod ??
                          activeClearingConfig.paymentOptions[0]?.code ??
                          'CORPORATE_BANK_TRANSFER';
                        const chosenAccountId = assignAccountDrafts[a.id] ?? '';

                        return (
                          <>
                            <tr
                              key={a.id}
                              className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                            >
                              <td className="px-4 py-3 font-mono font-semibold text-[#0D1B17] dark:text-white">
                                APP-{a.id} · {a.track}
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-semibold text-[#0D1B17] dark:text-white">
                                  {a.displayName}
                                </div>
                                <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-300">
                                  {a.applicantEmail}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div>{a.country || 'N/A'}</div>
                                <div className="text-[11px] text-[#2F4942] dark:text-stone-300">
                                  {a.sector}
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono text-[#0B5335] dark:text-emerald-300 font-semibold">
                                {a.status}
                              </td>
                              <td className="px-4 py-3 font-mono text-[#92400E] dark:text-amber-300">
                                {a.paymentStatus}
                              </td>
                              <td className="px-4 py-3 font-mono text-right tabular-nums">
                                {a.screeningScore ?? a.completenessScore ?? '—'}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setExpandedAppId(isOpen ? null : a.id)}
                                  className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                                >
                                  {isOpen ? 'Collapse' : 'Inspect 8 Sections'}
                                </button>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr key={`exp-${a.id}`} className="bg-black/[0.02] dark:bg-white/[0.02]">
                                <td colSpan={7} className="p-6 space-y-6">
                                  {/* Confirmed Governance Actions */}
                                  <div className="bento-glass-subtle rounded-2xl p-4 space-y-3">
                                    <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                                      Confirmed Governance Actions (Audit Logged)
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleAppGovAction(a.id, 'PASS_SCREENING')}
                                        className="btn-primary !min-h-8 !py-1.5 !px-3 text-xs"
                                      >
                                        Pass Screening
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleAppGovAction(a.id, 'FAIL_SCREENING')}
                                        className="btn-danger !min-h-8 !py-1.5 !px-3 text-xs"
                                      >
                                        Fail Screening
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleAppGovAction(a.id, 'PROVISION_ACCOUNT')}
                                        className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                                      >
                                        Rotate &amp; Provision Account
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleAppGovAction(a.id, 'WAIVE_FEE')}
                                        className="btn-amber !min-h-8 !py-1.5 !px-3 text-xs"
                                      >
                                        Waive Fee
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleAppGovAction(a.id, 'REFUND')}
                                        className="btn-danger !min-h-8 !py-1.5 !px-3 text-xs"
                                      >
                                        Issue Refund
                                      </button>
                                      <div className="flex items-center gap-1.5 ml-auto">
                                        <select
                                          value={forceStatusMap[a.id] || a.status}
                                          onChange={(e) =>
                                            setForceStatusMap((p) => ({
                                              ...p,
                                              [a.id]: e.target.value,
                                            }))
                                          }
                                          className="glass-input px-2.5 py-1.5 font-mono rounded-xl"
                                        >
                                          {ALL_STATUS_ORDER.map((st) => (
                                            <option key={st} value={st}>
                                              {st}
                                            </option>
                                          ))}
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAppGovAction(
                                              a.id,
                                              'FORCE_STATUS',
                                              forceStatusMap[a.id] || a.status
                                            )
                                          }
                                          className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs shrink-0"
                                        >
                                          Force Status
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Assign / Rotate Payment Method & Security Treasury Account */}
                                  <div className="bento-glass-emerald rounded-2xl p-4 space-y-3 text-white">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="text-xs font-mono uppercase tracking-wider text-amber-300 font-semibold">
                                        Assign / Rotate Payment Method &amp; Security Treasury Account
                                      </div>
                                      <div className="font-mono text-[11px] text-emerald-100">
                                        Current: {a.virtualAccountNumber || 'Unassigned'} (
                                        {a.assignedPaymentMethod || 'Auto-Rotation'})
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                      <select
                                        value={chosenMethod}
                                        onChange={(e) =>
                                          setAssignMethodDrafts((p) => ({
                                            ...p,
                                            [a.id]: e.target.value,
                                          }))
                                        }
                                        className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                                      >
                                        {activeClearingConfig.paymentOptions.map((opt) => (
                                          <option key={opt.id} value={opt.code}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={chosenAccountId}
                                        onChange={(e) =>
                                          setAssignAccountDrafts((p) => ({
                                            ...p,
                                            [a.id]: e.target.value,
                                          }))
                                        }
                                        className="glass-input px-2.5 py-1.5 rounded-xl"
                                      >
                                        <option value="">Auto-Select Rotated Corridor</option>
                                        {activeClearingConfig.rotatingAccounts.map((acc) => (
                                          <option key={acc.id} value={acc.id}>
                                            {acc.label} ({acc.accountNumber})
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        value={assignCustomAcctDrafts[a.id] || ''}
                                        onChange={(e) =>
                                          setAssignCustomAcctDrafts((p) => ({
                                            ...p,
                                            [a.id]: e.target.value,
                                          }))
                                        }
                                        placeholder="Override Acct # (optional)"
                                        className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                                      />
                                      <input
                                        value={assignCustomBankDrafts[a.id] || ''}
                                        onChange={(e) =>
                                          setAssignCustomBankDrafts((p) => ({
                                            ...p,
                                            [a.id]: e.target.value,
                                          }))
                                        }
                                        placeholder="Override Bank (optional)"
                                        className="glass-input px-2.5 py-1.5 rounded-xl"
                                      />
                                      <div className="flex items-center gap-2">
                                        <input
                                          type="number"
                                          min={1}
                                          value={assignDeadlineDrafts[a.id] ?? 7}
                                          onChange={(e) =>
                                            setAssignDeadlineDrafts((p) => ({
                                              ...p,
                                              [a.id]: Number(e.target.value),
                                            }))
                                          }
                                          className="!w-16 glass-input px-2 py-1.5 rounded-xl font-mono"
                                          title="Deadline Days"
                                        />
                                        <button
                                          type="button"
                                          disabled={assignBusyId === a.id}
                                          onClick={() => handleAssignPaymentCorridor(a)}
                                          className="flex-1 btn-amber !min-h-9 !py-1.5 !px-3 text-xs"
                                        >
                                          {assignBusyId === a.id ? 'Updating...' : 'Apply & Rotate'}
                                        </button>
                                      </div>
                                    </div>
                                    <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] text-emerald-100">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(assignNotifyDrafts[a.id])}
                                        onChange={(e) =>
                                          setAssignNotifyDrafts((p) => ({
                                            ...p,
                                            [a.id]: e.target.checked,
                                          }))
                                        }
                                        className="accent-amber-400"
                                      />
                                      <span>
                                        Notify applicant in Programme Outbox with updated payment method &amp; rotated treasury account
                                      </span>
                                    </label>
                                  </div>

                                  {/* All 8 Sections Read-Only */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {[
                                      ['1. Identity & Eligibility', ans.identity],
                                      ['2. Entity / School Registration', ans.entity || ans.schoolRegistration],
                                      ['3. Business / Project Ask', ans.businessAsk || { projectTitle: ans.projectTitle, sector: ans.sector }],
                                      ['4. Traction & Evidence', ans.traction],
                                      ['5. Team & Governance', ans.team],
                                      ['6. Risk, Compliance & Integrity', ans.riskCompliance],
                                      ['7. Declarations & Legal Signatory', ans.declarations],
                                      ['8. Clearing Account & Timeline', { virtualBank: a.virtualBankName, virtualAccountNumber: a.virtualAccountNumber, assignedPaymentMethod: a.assignedPaymentMethod, paymentDeadlineAt: a.paymentDeadlineAt, submittedAt: a.submittedAt }],
                                    ].map(([title, secObj]) => (
                                      <div
                                        key={String(title)}
                                        className="bento-glass-subtle rounded-2xl p-4 space-y-2"
                                      >
                                        <div className="font-mono text-[11px] font-semibold uppercase text-[#0B5335] dark:text-emerald-300 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-1">
                                          {String(title)}
                                        </div>
                                        <pre className="whitespace-pre-wrap font-mono text-[11px] text-[#2F4942] dark:text-stone-300 max-h-48 overflow-y-auto">
                                          {JSON.stringify(secObj || {}, null, 2)}
                                        </pre>
                                      </div>
                                    ))}
                                  </div>

                                  {/* Documents, Reviewer Scores & Audit History */}
                                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                    <div className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                                      <div className="font-mono text-[11px] font-semibold uppercase text-[#92400E] dark:text-amber-300">
                                        Uploaded Documents ({a.documents?.length || 0})
                                      </div>
                                      {(a.documents || []).map((doc: any) => (
                                        <div
                                          key={doc.id}
                                          className="flex items-center justify-between gap-2 border-b border-emerald-950/10 dark:border-emerald-400/15 pb-1.5"
                                        >
                                          <span className="truncate font-mono text-[11px]">
                                            {doc.type}: {doc.fileName}
                                          </span>
                                          <a
                                            href={doc.fileUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="btn-secondary !min-h-7 !py-0.5 !px-2 text-[11px] shrink-0"
                                          >
                                            View <ExternalLink className="w-3 h-3" />
                                          </a>
                                        </div>
                                      ))}
                                    </div>

                                    <div className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                                      <div className="font-mono text-[11px] font-semibold uppercase text-[#0B5335] dark:text-emerald-300">
                                        Reviewer Scores ({a.scores?.length || 0})
                                      </div>
                                      {(a.scores || []).map((sc: any) => (
                                        <div
                                          key={sc.id}
                                          className="border-b border-emerald-950/10 dark:border-emerald-400/15 pb-1.5 space-y-0.5"
                                        >
                                          <div className="font-mono font-semibold">
                                            {sc.reviewerEmail}: {sc.totalScore}/100 ({sc.recommendation})
                                          </div>
                                          {sc.notes && (
                                            <div className="text-[#2F4942] dark:text-stone-300">
                                              {sc.notes}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>

                                    <div className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                                      <div className="font-mono text-[11px] font-semibold uppercase text-[#2F4942] dark:text-stone-300">
                                        Application Audit History ({a.auditHistory?.length || 0})
                                      </div>
                                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                        {(a.auditHistory || []).map((h: AuditLogRow) => (
                                          <div
                                            key={h.id}
                                            className="font-mono text-[11px] border-b border-emerald-950/10 dark:border-emerald-400/15 pb-1"
                                          >
                                            <span className="text-[#0B5335] dark:text-emerald-300">
                                              {h.action}
                                            </span>{' '}
                                            · {new Date(h.createdAt).toLocaleString()}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 4: SCREENING, REVIEWER ASSIGNMENT & SHORTLIST BUILDER    */}
          {/* =============================================================== */}
          {activeModule === 'screening' && (
            <div className="space-y-6">
              <div className="bento-glass rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex gap-1 p-1 bento-glass-subtle rounded-xl">
                  {(['BUSINESS', 'SCHOOL'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setScreeningTrack(t)}
                      className={`px-3 py-1.5 font-semibold rounded-lg border transition-colors cursor-pointer ${
                        screeningTrack === t
                          ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300'
                          : 'border-transparent text-[#0D1B17] dark:text-stone-200 hover:bg-emerald-950/5 dark:hover:bg-white/10'
                      }`}
                    >
                      {t} Screening Queue
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="font-medium text-[#0D1B17] dark:text-white">
                    Shortlist Threshold Score:
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={shortlistMinScore}
                    onChange={(e) => setShortlistMinScore(Number(e.target.value))}
                    className="!w-20 glass-input px-2.5 py-1.5 font-mono tabular-nums rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleBuildShortlist}
                    className="btn-amber !min-h-9 !py-1.5 !px-4 text-xs"
                  >
                    Build Shortlist (&ge; {shortlistMinScore}/100)
                  </button>
                </div>
              </div>

              {screeningApps.length === 0 ? (
                <div className="bento-glass rounded-3xl p-8 text-xs text-[#2F4942] dark:text-stone-300">
                  No {screeningTrack} track applications currently in the screening queue.
                </div>
              ) : (
                <div className="space-y-5">
                  {screeningApps.map((appItem) => {
                    const criteria =
                      appItem.track === 'SCHOOL' ? schoolRubricCriteria : rubricCriteria;
                    const rDraft =
                      rubricDrafts[appItem.id] ||
                      Object.fromEntries(criteria.map((c) => [c.key, 4]));
                    const previewTotal = computePreviewScore(appItem.track, rDraft);
                    const assignedIds = reviewerAssignDrafts[appItem.id] || [];

                    return (
                      <div
                        key={appItem.id}
                        className="bento-glass rounded-3xl p-6 space-y-5 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 font-mono">
                              <span className="font-semibold text-[#0B5335] dark:text-emerald-300">
                                APP-{appItem.id}
                              </span>
                              <span>· {appItem.track}</span>
                              <span>· Status: {appItem.status}</span>
                              {appItem.disagreementFlag && (
                                <span className="px-2 py-0.5 bg-red-500/10 border border-red-400/50 text-red-900 dark:text-red-200 font-semibold rounded-lg">
                                  DISAGREEMENT &gt;25% ({appItem.disagreementSpreadPercent}%)
                                </span>
                              )}
                            </div>
                            <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                              {appItem.entityLegalName || appItem.applicantName || appItem.applicantEmail}
                            </h3>
                            <div className="text-[#2F4942] dark:text-stone-300">
                              Sector: {appItem.sector} · Country: {appItem.country} · Completeness:{' '}
                              <span className="font-mono font-semibold text-[#0D1B17] dark:text-white">
                                {appItem.completenessScore}%
                              </span>{' '}
                              · Average Rubric Score:{' '}
                              <span className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                                {appItem.screeningScore ?? 'Unscored'}/100
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleAppGovAction(appItem.id, 'PASS_SCREENING')}
                              className="btn-primary !min-h-8 !py-1.5 !px-3 text-xs"
                            >
                              Pass Screening
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAppGovAction(appItem.id, 'FAIL_SCREENING')}
                              className="btn-danger !min-h-8 !py-1.5 !px-3 text-xs"
                            >
                              Fail Screening
                            </button>
                          </div>
                        </div>

                        {/* Two-Reviewer Assignment Control */}
                        <div className="bento-glass-subtle rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="font-mono font-semibold text-[#0D1B17] dark:text-white">
                              Two-Reviewer Assignment (Up to 2 Independent Scorers)
                            </div>
                            <div className="flex flex-wrap gap-3">
                              {reviewersList.map((rev) => {
                                const revUser = usersList.find((u) => u.id === rev.userId);
                                const checked = assignedIds.includes(rev.id);
                                return (
                                  <label
                                    key={rev.id}
                                    className="inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        setReviewerAssignDrafts((prev) => {
                                          const cur = prev[appItem.id] || [];
                                          const next = e.target.checked
                                            ? Array.from(new Set([...cur, rev.id])).slice(0, 2)
                                            : cur.filter((x) => x !== rev.id);
                                          return { ...prev, [appItem.id]: next };
                                        });
                                      }}
                                      className="accent-[#0B5335]"
                                    />
                                    <span className="font-mono">
                                      #{rev.id} ({revUser?.email || rev.sectorTrack})
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAssignReviewers(appItem.id)}
                            className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                          >
                            Save Reviewer Assignment
                          </button>
                        </div>

                        {/* Inline 5-Criterion Rubric Form */}
                        <div className="bento-glass-subtle rounded-2xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#0D1B17] dark:text-white">
                              5-Criterion Weighted Rubric Scoring (Preview: {previewTotal}/100)
                            </span>
                            <select
                              value={rubricRecDrafts[appItem.id] || 'RECOMMEND_SELECT'}
                              onChange={(e) =>
                                setRubricRecDrafts((p) => ({ ...p, [appItem.id]: e.target.value }))
                              }
                              className="!w-auto glass-input px-2.5 py-1 font-mono rounded-xl"
                            >
                              <option value="RECOMMEND_SELECT">RECOMMEND_SELECT</option>
                              <option value="RESERVE">RESERVE</option>
                              <option value="DO_NOT_SELECT">DO_NOT_SELECT</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                            {criteria.map((c) => (
                              <div key={c.key} className="bento-glass rounded-xl p-2.5 space-y-1">
                                <div className="font-medium leading-tight">{c.label}</div>
                                <select
                                  value={rDraft[c.key] ?? 4}
                                  onChange={(e) =>
                                    setRubricDrafts((prev) => ({
                                      ...prev,
                                      [appItem.id]: {
                                        ...rDraft,
                                        [c.key]: Number(e.target.value),
                                      },
                                    }))
                                  }
                                  className="glass-input w-full px-2 py-1 font-mono rounded-lg"
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <option key={n} value={n}>
                                      {n}/5
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-3">
                            <input
                              value={rubricNoteDrafts[appItem.id] || ''}
                              onChange={(e) =>
                                setRubricNoteDrafts((p) => ({
                                  ...p,
                                  [appItem.id]: e.target.value,
                                }))
                              }
                              placeholder="Reviewer rubric justification (mandatory if any criterion <= 2)"
                              className="flex-1 min-w-[260px] glass-input px-3 py-1.5 rounded-xl"
                            />
                            <button
                              type="button"
                              onClick={() => handleSubmitInlineRubric(appItem)}
                              className="btn-primary !min-h-9 !py-1.5 !px-4 text-xs"
                            >
                              Record Rubric Score
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFinalDecision(appItem.id, 'SELECTED')}
                              className="btn-secondary !min-h-9 !py-1.5 !px-3 text-xs"
                            >
                              Final Sign-Off: SELECT
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFinalDecision(appItem.id, 'REJECTED')}
                              className="btn-danger !min-h-9 !py-1.5 !px-3 text-xs"
                            >
                              Final Sign-Off: REJECT
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 5: PAYMENTS, ROTATING TREASURY CONFIG & FULL LEDGER CRUD */}
          {/* =============================================================== */}
          {activeModule === 'payments' && (
            <div className="space-y-6">
              {/* Site-Wide Payment Options & Rotating Security Treasury Accounts Configurator */}
              <AdminPaymentConfigPanel
                initialConfig={activeClearingConfig}
                onSaved={async (msg) => {
                  setFeedback(msg);
                  await loadAll();
                  onPublicRefresh();
                }}
                onError={(msg) => setError(msg)}
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bento-glass rounded-3xl p-5 space-y-3 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#0D1B17] dark:text-white">
                    <ShieldAlert className="w-4 h-4 text-[#92400E] dark:text-amber-300" />
                    Log Unmatched / Orphan Clearing Transfer
                  </div>
                  <p className="text-[#2F4942] dark:text-stone-300">
                    Records an incoming bank clearing transfer for an unrecognized treasury account without auto-matching any application.
                  </p>
                  <input
                    value={orphanAcct}
                    onChange={(e) => setOrphanAcct(e.target.value)}
                    className="glass-input w-full px-3 py-1.5 font-mono rounded-xl"
                  />
                  <input
                    type="number"
                    value={orphanAmt}
                    onChange={(e) => setOrphanAmt(Number(e.target.value))}
                    className="glass-input w-full px-3 py-1.5 font-mono tabular-nums rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleUnmatchedTransfer}
                    className="w-full btn-amber text-xs"
                  >
                    Record Unmatched Account Alert
                  </button>
                </div>

                <div className="lg:col-span-2 bento-glass rounded-3xl p-5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-2">
                    <h2 className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                      Finance Exception Alerts ({financeAlerts.filter((a) => !a.resolved).length} Open)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setCreatingPayment(true)}
                      className="btn-primary !min-h-9 !py-1.5 !px-3.5 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Record Manual Payment
                    </button>
                  </div>
                  {financeAlerts.length === 0 ? (
                    <div className="text-[#2F4942] dark:text-stone-300">
                      No finance exception alerts recorded.
                    </div>
                  ) : (
                    <div className="divide-y divide-emerald-950/10 dark:divide-emerald-400/15 max-h-56 overflow-y-auto">
                      {financeAlerts.map((al) => (
                        <div key={al.id} className="py-2 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-mono font-semibold text-[#92400E] dark:text-amber-300">
                              {al.alertType} · Acct {al.accountNumber}{' '}
                              {al.applicationId ? `(APP-${al.applicationId})` : '(ORPHAN)'}
                            </div>
                            <div className="text-[#2F4942] dark:text-stone-300">{al.notes}</div>
                          </div>
                          {al.resolved ? (
                            <span className="font-mono text-[#0B5335] dark:text-emerald-300 shrink-0">
                              RESOLVED
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleResolveAlert(al.id)}
                              className="btn-primary !min-h-8 !py-1 !px-2.5 text-xs shrink-0"
                            >
                              Resolve Alert
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Payment Sub-Views */}
              <div className="flex flex-wrap gap-1.5 p-1.5 bento-glass-subtle rounded-2xl">
                {(
                  [
                    ['ALL', 'All Payments'],
                    ['UNDERPAID', 'Underpaid'],
                    ['PAID_OVERPAID', 'Overpaid'],
                    ['ORPHAN_PAYMENT', 'Orphan'],
                    ['LATE_PAYMENT', 'Late'],
                    ['REFUNDED', 'Refunded'],
                    ['PENDING', 'Pending'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPaymentSubTab(k)}
                    className={`px-3 py-1.5 text-xs font-mono rounded-xl border transition-colors cursor-pointer ${
                      paymentSubTab === k
                        ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300 font-semibold'
                        : 'border-transparent text-[#2F4942] dark:text-stone-300 hover:bg-emerald-950/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="bento-glass rounded-3xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-300">
                    <tr>
                      <th className="px-4 py-3">Reference &amp; Method</th>
                      <th className="px-4 py-3">Applicant / Corridor</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-right">Expected</th>
                      <th className="px-4 py-3 text-right">Delta</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-400/15">
                    {paymentsList
                      .filter((p) => paymentSubTab === 'ALL' || p.status === paymentSubTab)
                      .map((p) => {
                        const expected = Number(p.expectedAmount || 0);
                        const delta = Number(p.delta ?? Number(p.amount) - expected);
                        return (
                          <tr
                            key={p.id}
                            className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                          >
                            <td className="px-4 py-3 font-mono">
                              <div className="font-semibold text-[#0D1B17] dark:text-white">
                                {p.gatewayReference}
                              </div>
                              <div className="text-[11px] text-[#2F4942] dark:text-stone-400">
                                {p.gateway}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {p.applicationId ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAppFilterQ(String(p.applicationId));
                                    setActiveModule('applications');
                                  }}
                                  className="btn-secondary !min-h-7 !py-0.5 !px-2 text-left text-[11px]"
                                >
                                  <span className="font-mono font-semibold">
                                    APP-{p.applicationId}
                                  </span>{' '}
                                  · {p.entityLegalName || p.applicantEmail || 'Applicant'}
                                </button>
                              ) : (
                                <span className="font-mono text-[#92400E] dark:text-amber-300">
                                  UNMATCHED ORPHAN
                                </span>
                              )}
                              {(p.targetAccountNumber || p.targetAccountLabel) && (
                                <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400 mt-1">
                                  Acct: {p.targetAccountNumber || '—'}{' '}
                                  {p.targetAccountLabel ? `· ${p.targetAccountLabel}` : ''}
                                </div>
                              )}
                              {p.notes && (
                                <div className="text-[11px] text-[#2F4942] dark:text-stone-300">
                                  Remark: {p.notes}
                                </div>
                              )}
                              {p.receiptUrl && p.status !== 'PAID' && p.status !== 'REFUNDED' && (
                                <a
                                  href={p.receiptUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn-secondary !min-h-7 !py-0.5 !px-2 text-[11px] font-mono mt-1"
                                >
                                  <ExternalLink className="w-3 h-3" /> View Uploaded Receipt Proof
                                </a>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono text-right tabular-nums">
                              {p.currency} {Number(p.amount).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 font-mono text-right tabular-nums text-[#2F4942] dark:text-stone-400">
                              {p.applicationId ? `${p.currency} ${expected.toLocaleString()}` : '—'}
                            </td>
                            <td
                              className={`px-4 py-3 font-mono text-right tabular-nums ${
                                delta < 0
                                  ? 'text-red-800 dark:text-red-300'
                                  : delta > 0
                                    ? 'text-[#92400E] dark:text-amber-300'
                                    : 'text-[#0B5335] dark:text-emerald-300'
                              }`}
                            >
                              {p.applicationId
                                ? delta > 0
                                  ? `+${delta.toLocaleString()}`
                                  : delta.toLocaleString()
                                : '—'}
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold">{p.status}</td>
                            <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setEditingPayment(p)}
                                className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs"
                              >
                                <Edit3 className="w-3 h-3" /> Edit
                              </button>
                              {p.applicationId && p.status !== 'PAID' && p.status !== 'REFUNDED' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReconcileTarget({
                                      id: p.id,
                                      status: 'PAID',
                                      label: `Approve Payment #${p.id} & Auto-Publish Application`,
                                    })
                                  }
                                  className="btn-primary !min-h-8 !py-1 !px-2.5 text-xs"
                                >
                                  Approve &amp; Auto-Publish
                                </button>
                              )}
                              {p.applicationId && (p.status === 'PAID' || p.status === 'PAID_OVERPAID') && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openReceiptModal(p.id)}
                                    className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs"
                                  >
                                    Receipt
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReconcileTarget({
                                        id: p.id,
                                        status: 'REFUNDED',
                                        label: `Issue Refund Row for Payment #${p.id}`,
                                      })
                                    }
                                    className="btn-danger !min-h-8 !py-1 !px-2.5 text-xs"
                                  >
                                    Issue Refund
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 6: WINNERS PUBLISH FLOW & SECOND-CHANCE REGISTRY         */}
          {/* =============================================================== */}
          {activeModule === 'winners' && (
            <div className="space-y-8">
              {/* Publish Flow */}
              <div className="bento-glass rounded-3xl p-6 space-y-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Publish Cohort Winners (Slot-Capped Selection Pool)
                    </h2>
                    <p className="text-[#2F4942] dark:text-stone-300">
                      Selects winning PAID entries (up to {selectionSlotLimit} slots); remaining PAID applicants automatically enter the Second-Chance pool.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectionCycleId}
                      onChange={(e) => {
                        const id = Number(e.target.value);
                        setSelectionCycleId(id);
                        loadSelectionPool(id, selectionTrack);
                      }}
                      className="!w-auto glass-input px-3 py-1.5 rounded-xl"
                    >
                      {cycles.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.status})
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectionTrack}
                      onChange={(e) => {
                        const t = e.target.value as TrackType;
                        setSelectionTrack(t);
                        loadSelectionPool(selectionCycleId, t);
                      }}
                      className="!w-auto glass-input px-3 py-1.5 font-mono rounded-xl"
                    >
                      <option value="BUSINESS">BUSINESS</option>
                      <option value="SCHOOL">SCHOOL</option>
                    </select>
                    <button
                      type="button"
                      disabled={selectedWinnerIds.length === 0}
                      onClick={handlePublishSelectedWinners}
                      className="btn-primary !min-h-9 !py-2 !px-4 text-xs"
                    >
                      Publish {selectedWinnerIds.length}/{selectionSlotLimit} Selected
                    </button>
                  </div>
                </div>

                {selectionCandidates.length === 0 ? (
                  <div className="text-[#2F4942] dark:text-stone-300">
                    No PAID candidates ready for selection in this cycle &amp; track.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectionCandidates.map((cand) => {
                      const isSel = selectedWinnerIds.includes(cand.id);
                      const d = winnerMediaDrafts[cand.id] || {
                        photoUrl: '',
                        testimonial: '',
                        consentPublic: false,
                      };
                      return (
                        <div key={cand.id} className="bento-glass-subtle rounded-2xl p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <label className="flex items-center gap-2.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isSel}
                                onChange={(e) =>
                                  setSelectedWinnerIds((prev) =>
                                    e.target.checked
                                      ? [...prev, cand.id].slice(0, selectionSlotLimit)
                                      : prev.filter((x) => x !== cand.id)
                                  )
                                }
                                className="accent-[#0B5335]"
                              />
                              <span className="font-semibold text-[#0D1B17] dark:text-white">
                                APP-{cand.id} · {cand.displayName} ({cand.country || 'Africa'})
                              </span>
                            </label>
                            <span className="font-mono text-[#0B5335] dark:text-emerald-300">
                              Score: {cand.screeningScore ?? '—'} · {cand.paymentStatus}
                            </span>
                          </div>
                          {isSel && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bento-glass rounded-2xl p-3">
                              <input
                                value={d.photoUrl}
                                onChange={(e) =>
                                  setWinnerMediaDrafts((p) => ({
                                    ...p,
                                    [cand.id]: { ...d, photoUrl: e.target.value },
                                  }))
                                }
                                placeholder="/src/assets/images/business_award_woman_1797129968364.jpg (optional until moderation)"
                                className="glass-input px-2.5 py-1.5 font-mono rounded-xl"
                              />
                              <input
                                value={d.testimonial}
                                onChange={(e) =>
                                  setWinnerMediaDrafts((p) => ({
                                    ...p,
                                    [cand.id]: { ...d, testimonial: e.target.value },
                                  }))
                                }
                                placeholder="Grantee quote (withheld until consent & approval)"
                                className="glass-input px-2.5 py-1.5 rounded-xl"
                              />
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={d.consentPublic}
                                  onChange={(e) =>
                                    setWinnerMediaDrafts((p) => ({
                                      ...p,
                                      [cand.id]: { ...d, consentPublic: e.target.checked },
                                    }))
                                  }
                                  className="accent-[#0B5335]"
                                />
                                <span>Public Consent Confirmed</span>
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Published Winner Registry Table */}
              <div className="bento-glass rounded-3xl overflow-x-auto">
                <div className="px-5 py-4 border-b border-emerald-950/15 dark:border-emerald-400/20 font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                  Winner Management Registry ({winnersList.length})
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-300">
                    <tr>
                      <th className="px-4 py-3">Winner &amp; Track</th>
                      <th className="px-4 py-3">Country &amp; Sector</th>
                      <th className="px-4 py-3">Media Completeness</th>
                      <th className="px-4 py-3">Consent</th>
                      <th className="px-4 py-3">Moderation State</th>
                      <th className="px-4 py-3 text-right">Preview</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-400/15">
                    {winnersList.map((w) => {
                      const hasPhoto = Boolean(w.photoUrl?.trim());
                      const hasQuote = Boolean(w.testimonial?.trim());
                      return (
                        <tr key={w.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0D1B17] dark:text-white">
                              {w.businessName}
                            </div>
                            <div className="font-mono text-[11px] text-[#2F4942] dark:text-stone-400">
                              #{w.id} · {w.publicName} · {w.track}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {w.country} · {w.sector}
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {hasPhoto && hasQuote
                              ? 'COMPLETE (2/2)'
                              : `${Number(hasPhoto) + Number(hasQuote)}/2 ASSETS`}
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {w.consentPublic ? 'CONSENTED' : 'WITHHELD'}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#0B5335] dark:text-emerald-300">
                            {w.approvedAt ? 'APPROVED & PUBLIC' : w.mediaStatus || 'Awaiting Media Release'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setPreviewWinner(w)}
                              className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                            >
                              Preview Public Card
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Second-Chance Pool Registry */}
              <div className="bento-glass rounded-3xl overflow-x-auto">
                <div className="px-5 py-4 border-b border-emerald-950/15 dark:border-emerald-400/20 font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                  Second-Chance Free Re-Entry Pool ({secondChancesList.length})
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-300">
                    <tr>
                      <th className="px-4 py-3">Record / App</th>
                      <th className="px-4 py-3">Applicant</th>
                      <th className="px-4 py-3">Source → Target Cycle</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-400/15">
                    {secondChancesList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-[#2F4942] dark:text-stone-400">
                          No second-chance records generated yet.
                        </td>
                      </tr>
                    ) : (
                      secondChancesList.map((sc) => (
                        <tr key={sc.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3 font-mono">
                            #{sc.id} · APP-{sc.applicationId} ({sc.track})
                          </td>
                          <td className="px-4 py-3 font-mono">{sc.applicantEmail}</td>
                          <td className="px-4 py-3">
                            {sc.sourceCycleName} → {sc.targetCycleName}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#92400E] dark:text-amber-300">
                            {sc.reentryStatus}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {sc.reentryStatus !== 'EXPIRED' && (
                              <button
                                type="button"
                                onClick={() => handleExpireSecondChance(sc.id)}
                                className="btn-danger !min-h-8 !py-1 !px-2.5 text-xs"
                              >
                                Manual Expire
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 7: MEDIA MODERATION & STORY PROFILES                     */}
          {/* =============================================================== */}
          {activeModule === 'moderation' && (
            <div className="space-y-6">
              {winnersList.map((w) => {
                const d = modDrafts[w.id] || {
                  publicName: w.publicName || '',
                  businessName: w.businessName || '',
                  awardDate: w.awardDate || '',
                  branchRegion: w.branchRegion || '',
                  photoUrl: w.photoUrl || '',
                  testimonial: w.testimonial || '',
                  storyChallenge: w.storyChallenge || '',
                  storyTransformation: w.storyTransformation || '',
                  storyAdvice: w.storyAdvice || '',
                  consentPublic: Boolean(w.consentPublic),
                  moderatorNotes: w.moderatorNotes || '',
                };
                return (
                  <div
                    key={w.id}
                    className="bento-glass rounded-3xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
                  >
                    <div className="lg:col-span-4 aspect-[4/3] lg:aspect-auto bg-black/5 dark:bg-white/5 border-b lg:border-b-0 lg:border-r border-emerald-950/15 dark:border-emerald-400/20 flex items-center justify-center">
                      {d.photoUrl ? (
                        <ResilientImage
                          src={d.photoUrl}
                          alt={d.publicName || w.publicName}
                          fallbackLabel={d.publicName || w.businessName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-mono text-[#2F4942] dark:text-stone-400 px-4 text-center">
                          Awaiting Winner Portrait (Protected Until Consent)
                        </span>
                      )}
                    </div>
                    <div className="lg:col-span-8 p-6 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-2">
                        <span className="font-mono text-[#92400E] dark:text-amber-300">
                          WINNER #{w.id} · {w.track} · {w.country}
                        </span>
                        <span className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                          {w.approvedAt ? 'PUBLISHED' : w.mediaStatus || 'Awaiting Media Release'}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                        {d.businessName || w.businessName} ({d.publicName || w.publicName})
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block font-medium mb-1">Recipient Name</label>
                          <input
                            value={d.publicName}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, publicName: e.target.value },
                              }))
                            }
                            className="glass-input w-full px-3 py-1.5 rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block font-medium mb-1">Enterprise / School</label>
                          <input
                            value={d.businessName}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, businessName: e.target.value },
                              }))
                            }
                            className="glass-input w-full px-3 py-1.5 rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block font-medium mb-1">Award Date</label>
                          <input
                            value={d.awardDate}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, awardDate: e.target.value },
                              }))
                            }
                            placeholder="e.g. 14 November 2026"
                            className="glass-input w-full px-3 py-1.5 rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block font-medium mb-1">Regional / Diaspora Arm</label>
                          <input
                            value={d.branchRegion}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, branchRegion: e.target.value },
                              }))
                            }
                            placeholder="e.g. West Africa Hub (Abuja)"
                            className="glass-input w-full px-3 py-1.5 rounded-xl"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-medium mb-1">Grantee Portrait URL</label>
                        <input
                          value={d.photoUrl}
                          onChange={(e) =>
                            setModDrafts((p) => ({
                              ...p,
                              [w.id]: { ...d, photoUrl: e.target.value },
                            }))
                          }
                          className="glass-input w-full px-3 py-1.5 font-mono rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block font-medium mb-1">Public Testimonial Quote</label>
                        <textarea
                          rows={2}
                          value={d.testimonial}
                          onChange={(e) =>
                            setModDrafts((p) => ({
                              ...p,
                              [w.id]: { ...d, testimonial: e.target.value },
                            }))
                          }
                          className="glass-input w-full px-3 py-1.5 rounded-xl"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-medium mb-1">Personal Challenge</label>
                          <textarea
                            rows={2}
                            value={d.storyChallenge}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, storyChallenge: e.target.value },
                              }))
                            }
                            className="glass-input w-full px-3 py-1.5 rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block font-medium mb-1">Grant Transformation</label>
                          <textarea
                            rows={2}
                            value={d.storyTransformation}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, storyTransformation: e.target.value },
                              }))
                            }
                            className="glass-input w-full px-3 py-1.5 rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block font-medium mb-1">Word to Others</label>
                          <textarea
                            rows={2}
                            value={d.storyAdvice}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, storyAdvice: e.target.value },
                              }))
                            }
                            className="glass-input w-full px-3 py-1.5 rounded-xl"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-medium mb-1">
                          Rejection / Revision Reason (Required when returning)
                        </label>
                        <input
                          value={d.moderatorNotes}
                          onChange={(e) =>
                            setModDrafts((p) => ({
                              ...p,
                              [w.id]: { ...d, moderatorNotes: e.target.value },
                            }))
                          }
                          placeholder="State clear revision reason when returning media"
                          className="glass-input w-full px-3 py-1.5 rounded-xl"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={d.consentPublic}
                            onChange={(e) =>
                              setModDrafts((p) => ({
                                ...p,
                                [w.id]: { ...d, consentPublic: e.target.checked },
                              }))
                            }
                            className="accent-[#0B5335]"
                          />
                          <span>Grantee Public Consent Confirmed</span>
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleModerateWinner(w.id, 'APPROVE')}
                            className="btn-primary !min-h-9 !py-2 !px-4 text-xs"
                          >
                            Approve &amp; Publish
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModerateWinner(w.id, 'RETURN_FOR_REVISION')}
                            className="btn-amber !min-h-9 !py-2 !px-4 text-xs"
                          >
                            Return for Revision
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 8: SPONSORS & OFFICIAL PARTNERS CRUD                     */}
          {/* =============================================================== */}
          {activeModule === 'sponsors' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveSponsor}
                className="bento-glass rounded-3xl p-6 space-y-4 text-xs"
              >
                <div className="flex items-center justify-between border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                    {sponsorDraft.id ? `Edit Partner #${sponsorDraft.id}` : 'Add Official Partner / Sponsor'}
                  </h2>
                  {sponsorDraft.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setSponsorDraft({
                          id: null,
                          tier: 'CO_FUNDER',
                          name: '',
                          logoUrl: '/src/assets/images/partner_google_africa_1795358415176.jpg',
                          linkUrl: '',
                          roleDescription: '',
                          active: true,
                        })
                      }
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      Reset to Create New
                    </button>
                  )}
                </div>

                {/* Official Collaborator Quick Presets */}
                <div className="flex flex-wrap items-center gap-2 bento-glass-subtle rounded-2xl p-3">
                  <span className="font-mono text-[11px] font-semibold text-[#92400E] dark:text-amber-300 mr-1">
                    Collaborator Presets:
                  </span>
                  {(
                    [
                      {
                        label: 'Federal Gov Grant',
                        tier: 'LEAD_FEDERAL' as SponsorTier,
                        name: 'Federal Government Grant & Ministry of Industry, Trade & Investment',
                        logoUrl: '/src/assets/images/partner_sovereign_ministries_1795358415252.jpg',
                        linkUrl: 'https://fmiti.gov.ng/',
                        roleDescription:
                          'Official Federal Government Grant collaborator providing national enterprise recognition, MSME charter coordination, and sovereign programme alignment.',
                      },
                      {
                        label: 'Human Affairs Services',
                        tier: 'LEAD_FEDERAL' as SponsorTier,
                        name: 'Federal Ministry of Humanitarian Affairs & Human Affairs Services',
                        logoUrl: '/src/assets/images/human_affairs_community_grant_1797464485209.jpg',
                        linkUrl: 'https://fmhds.gov.ng/',
                        roleDescription:
                          'Official Human Affairs collaborator guiding community welfare outreach, youth social protection, and underserved household inclusion across monthly cohorts.',
                      },
                      {
                        label: 'Google Africa',
                        tier: 'IN_KIND' as SponsorTier,
                        name: 'Google — Official Technology, Search & Google Africa Collaborator',
                        logoUrl: '/src/assets/images/partner_google_africa_1795358415176.jpg',
                        linkUrl: 'https://about.google/intl/ALL_africa/',
                        roleDescription:
                          'Official Google collaborator powering cloud infrastructure, developer readiness mentorship, workspace tooling, and digital growth resources for grant winners.',
                      },
                      {
                        label: 'Dangote Philanthropy',
                        tier: 'PATRON' as SponsorTier,
                        name: 'Aliko Dangote Philanthropy',
                        logoUrl: '/src/assets/images/capital_endowment_vault_1797464484902.jpg',
                        linkUrl: 'https://www.alikodangotefoundation.org/',
                        roleDescription:
                          'Lead Humanitarian & Industrial Endowment Patron strengthening youth health, agro-processing, and community capital awards.',
                      },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setSponsorLinkError(null);
                        setSponsorDraft((p) => ({
                          ...p,
                          tier: preset.tier,
                          name: preset.name,
                          logoUrl: preset.logoUrl,
                          linkUrl: preset.linkUrl,
                          roleDescription: preset.roleDescription,
                          active: true,
                        }));
                      }}
                      className="btn-secondary !min-h-7 !py-1 !px-2.5 text-[11px]"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium mb-1">Organisation / Patron Name</label>
                    <input
                      required
                      value={sponsorDraft.name}
                      onChange={(e) => setSponsorDraft((p) => ({ ...p, name: e.target.value }))}
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Sponsor Tier</label>
                    <select
                      value={sponsorDraft.tier}
                      onChange={(e) =>
                        setSponsorDraft((p) => ({ ...p, tier: e.target.value as SponsorTier }))
                      }
                      className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                    >
                      <option value="LEAD_FEDERAL">LEAD_FEDERAL</option>
                      <option value="CO_FUNDER">CO_FUNDER</option>
                      <option value="IN_KIND">IN_KIND</option>
                      <option value="PATRON">PATRON</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Official Partner Link URL (Required)</label>
                    <input
                      value={sponsorDraft.linkUrl}
                      onChange={(e) => {
                        setSponsorLinkError(null);
                        setSponsorDraft((p) => ({ ...p, linkUrl: e.target.value }));
                      }}
                      placeholder="https://about.google/intl/ALL_africa/"
                      className={`glass-input w-full px-3 py-2 font-mono rounded-xl ${
                        sponsorLinkError ? 'border-red-500' : ''
                      }`}
                    />
                    {sponsorLinkError && (
                      <div className="text-red-800 dark:text-red-300 font-semibold mt-1">
                        {sponsorLinkError}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Logo URL or Upload Image</label>
                    <div className="flex gap-2">
                      <input
                        value={sponsorDraft.logoUrl}
                        onChange={(e) => setSponsorDraft((p) => ({ ...p, logoUrl: e.target.value }))}
                        className="glass-input flex-1 px-3 py-2 font-mono rounded-xl"
                      />
                      <label className="btn-secondary !min-h-9 !py-2 !px-3 text-xs shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingLogo ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleSponsorLogoUpload(f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-medium mb-1">Official Role Description</label>
                    <input
                      required
                      value={sponsorDraft.roleDescription}
                      onChange={(e) =>
                        setSponsorDraft((p) => ({ ...p, roleDescription: e.target.value }))
                      }
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sponsorDraft.active}
                      onChange={(e) =>
                        setSponsorDraft((p) => ({ ...p, active: e.target.checked }))
                      }
                      className="accent-[#0B5335]"
                    />
                    <span>Partner Active on Public Directory</span>
                  </label>
                  <button
                    type="submit"
                    className="btn-primary !min-h-9 !py-2 !px-5 text-xs"
                  >
                    {sponsorDraft.id ? 'Update Partner' : 'Save Partner'}
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {sponsors.map((sp) => (
                  <div
                    key={sp.id}
                    className="bento-glass rounded-3xl p-5 flex flex-col justify-between gap-4 text-xs"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <PartnerLogoRenderer sponsor={sp} compact />
                        <span
                          className={`font-mono px-2.5 py-0.5 rounded-lg border ${
                            sp.active
                              ? 'border-[#0B5335]/40 text-[#0B5335] dark:text-emerald-300 bg-emerald-500/10'
                              : 'border-emerald-950/15 dark:border-white/15 text-[#2F4942] dark:text-stone-400'
                          }`}
                        >
                          {sp.active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                      <div>
                        <div className="font-mono text-[#92400E] dark:text-amber-300">{sp.tier}</div>
                        <h3 className="font-semibold text-sm text-[#0D1B17] dark:text-white mt-0.5">
                          {sp.name}
                        </h3>
                        <p className="text-[#2F4942] dark:text-stone-300 mt-1">{sp.roleDescription}</p>
                        <div className="font-mono text-[11px] text-[#0B5335] dark:text-emerald-300 mt-1 truncate">
                          {sp.linkUrl}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-emerald-950/15 dark:border-emerald-400/20">
                      <button
                        type="button"
                        onClick={() =>
                          setSponsorDraft({
                            id: sp.id,
                            tier: sp.tier,
                            name: sp.name,
                            logoUrl: sp.logoUrl,
                            linkUrl: sp.linkUrl,
                            roleDescription: sp.roleDescription,
                            active: sp.active,
                          })
                        }
                        className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: `Remove Partner "${sp.name}"`,
                            description: 'Deletes this partner from the public sponsor directory.',
                            confirmLabel: 'Confirm Remove',
                            danger: true,
                            onConfirm: async () => {
                              await apiFetch(`/api/admin/sponsors/${sp.id}`, {
                                method: 'DELETE',
                              });
                              setFeedback(`Removed sponsor "${sp.name}".`);
                              await loadAll();
                              onPublicRefresh();
                            },
                          })
                        }
                        className="btn-danger !min-h-8 !py-1 !px-3 text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 9: CONTENT MANAGEMENT SYSTEM (HERO, SPEECH, CAROUSEL)    */}
          {/* =============================================================== */}
          {activeModule === 'content' && (
            <div className="space-y-5">
              <div className="bento-glass-emerald rounded-2xl px-4 py-3 text-xs text-white flex flex-wrap items-center justify-between gap-2">
                <span>
                  Live Multi-Device Sync: Publishing any CMS section pushes instantaneously to all open browsers &amp; devices via Server-Sent Events.
                </span>
                <span className="font-mono font-semibold text-amber-300">SSE REAL-TIME ACTIVE</span>
              </div>

              <div className="bento-glass-subtle rounded-2xl px-4 py-3 border border-amber-500/35 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    Staged New Year 2027 Grace Pre-Draft Vault (Unpublished Until Saved)
                  </div>
                  <p className="text-[#2F4942] dark:text-stone-300">
                    Preview or populate New Year 2027 updates for Hero, Lawson Speech, Carousel, FAQs, or Charters privately here. Public visitors will not see 2027 updates until you click Publish below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLoadNewYearCmsDraft}
                  className="btn-amber !min-h-9 !py-2 !px-3.5 text-xs shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Load 2027 Pre-Draft Into “{cmsTab}”
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 p-1.5 bento-glass-subtle rounded-2xl">
                {(
                  [
                    ['home_hero', 'Home Hero & Motto'],
                    ['founding_speech', 'Founding Speech (Lawson)'],
                    ['carousel_slides', '3D Celebration Carousel'],
                    ['faq_entries', 'FAQ Manager'],
                    ['legal_identity', 'Trust Bar & Support Email'],
                    ['form_rules', '5-Step Rules & Wait Screen'],
                    ['email_templates', 'Pre-Drafted Emails (14)'],
                    ['refund_policy', 'Refund & Rotation Policy'],
                    ['terms_of_service', 'Terms'],
                    ['privacy_policy', 'Privacy Charter'],
                    ['grant_rules', 'Grant Rules'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCmsTab(k)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                      cmsTab === k
                        ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300'
                        : 'border-transparent text-[#2F4942] dark:text-stone-300 hover:bg-emerald-950/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="bento-glass rounded-3xl p-6 space-y-4 text-xs">
                {cmsTab === 'home_hero' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium mb-1">Hero Kicker</label>
                      <input
                        value={heroForm.kicker || ''}
                        onChange={(e) => setHeroForm((p) => ({ ...p, kicker: e.target.value }))}
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Primary CTA Label</label>
                      <input
                        value={heroForm.primaryCta}
                        onChange={(e) =>
                          setHeroForm((p) => ({ ...p, primaryCta: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-medium mb-1">Foundation Motto</label>
                      <input
                        value={heroForm.motto || ''}
                        onChange={(e) => setHeroForm((p) => ({ ...p, motto: e.target.value }))}
                        placeholder="Get the opportunity to realize the rights the world never let you realize."
                        className="glass-input w-full px-3 py-2 font-serif rounded-xl"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-medium mb-1">Hero Headline</label>
                      <input
                        value={heroForm.headline}
                        onChange={(e) =>
                          setHeroForm((p) => ({ ...p, headline: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 font-serif text-base rounded-xl"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-medium mb-1">Hero Subheadline</label>
                      <textarea
                        rows={3}
                        value={heroForm.subhead}
                        onChange={(e) => setHeroForm((p) => ({ ...p, subhead: e.target.value }))}
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Banner Caption Label</label>
                      <input
                        value={heroForm.captionLabel || ''}
                        onChange={(e) =>
                          setHeroForm((p) => ({ ...p, captionLabel: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Banner Caption Text</label>
                      <input
                        value={heroForm.captionText || ''}
                        onChange={(e) =>
                          setHeroForm((p) => ({ ...p, captionText: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {cmsTab === 'founding_speech' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium mb-1">Founder Name</label>
                      <input
                        value={speechForm.founderName}
                        onChange={(e) =>
                          setSpeechForm((p) => ({ ...p, founderName: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Founder Title</label>
                      <input
                        value={speechForm.founderTitle}
                        onChange={(e) =>
                          setSpeechForm((p) => ({ ...p, founderTitle: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-medium mb-1">Address Headline</label>
                      <input
                        value={speechForm.addressTitle}
                        onChange={(e) =>
                          setSpeechForm((p) => ({ ...p, addressTitle: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 font-serif text-base rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Delivered Location</label>
                      <input
                        value={speechForm.deliveredLocation}
                        onChange={(e) =>
                          setSpeechForm((p) => ({ ...p, deliveredLocation: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Portrait Photo URL</label>
                      <input
                        value={speechForm.photoUrl}
                        onChange={(e) =>
                          setSpeechForm((p) => ({ ...p, photoUrl: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-medium mb-1">Opening Quote</label>
                      <textarea
                        rows={3}
                        value={speechForm.openingQuote}
                        onChange={(e) =>
                          setSpeechForm((p) => ({ ...p, openingQuote: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-medium mb-1">
                        Full Speech Paragraphs (Separate paragraphs with a blank line)
                      </label>
                      <textarea
                        rows={6}
                        value={speechForm.paragraphs.join('\n\n')}
                        onChange={(e) =>
                          setSpeechForm((p) => ({
                            ...p,
                            paragraphs: e.target.value
                              .split(/\n\s*\n/)
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }))
                        }
                        className="glass-input w-full px-3 py-2 leading-relaxed rounded-xl"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-medium mb-1">Closing Signature</label>
                      <input
                        value={speechForm.closingSignature}
                        onChange={(e) =>
                          setSpeechForm((p) => ({ ...p, closingSignature: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {cmsTab === 'carousel_slides' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 bento-glass-subtle rounded-2xl p-4">
                      <div>
                        <label className="block font-medium mb-1">
                          Default Home 3D Celebration Transition Mode
                        </label>
                        <select
                          value={carouselDraft.defaultTransition}
                          onChange={(e) =>
                            setCarouselDraft((p) => ({
                              ...p,
                              defaultTransition: e.target.value as CarouselTransitionMode,
                            }))
                          }
                          className="glass-input px-3 py-1.5 font-mono rounded-xl"
                        >
                          <option value="cube">Cube Flip (3D)</option>
                          <option value="slide">Slide</option>
                          <option value="rotate">Rotate</option>
                          <option value="scale-flip">Scale Flip</option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCarouselDraft((p) => ({
                            ...p,
                            items: [
                              ...p.items,
                              {
                                id: `slide-${Date.now()}`,
                                title: 'New Winner Celebration Showcase',
                                subtitle: 'Authentic laureate award ceremony milestone.',
                                awardeeName: 'Featured Cohort Laureate',
                                countryBranch: 'Pan-African Registry',
                                awardDate: 'Current Cohort',
                                awardBadge: 'Verified Grantee',
                                imageUrl: '/src/assets/images/celebration_gala_hero_1797129967618.jpg',
                                ctaLabel: 'Explore Winner Story',
                              },
                            ],
                          }))
                        }
                        className="btn-secondary !min-h-9 !py-2 !px-3 text-xs"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Carousel Slide
                      </button>
                    </div>

                    {carouselDraft.items.map((sl, idx) => (
                      <div key={sl.id || idx} className="bento-glass-subtle rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#92400E] dark:text-amber-300">
                            SLIDE {String(idx + 1).padStart(2, '0')}
                          </span>
                          {carouselDraft.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCarouselDraft((p) => ({
                                  ...p,
                                  items: p.items.filter((_, i) => i !== idx),
                                }))
                              }
                              className="btn-danger !min-h-7 !py-0.5 !px-2.5 text-xs"
                            >
                              Remove Slide
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            value={sl.title}
                            onChange={(e) =>
                              setCarouselDraft((p) => ({
                                ...p,
                                items: p.items.map((x, i) =>
                                  i === idx ? { ...x, title: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Slide Title"
                            className="glass-input px-3 py-1.5 font-semibold rounded-xl"
                          />
                          <input
                            value={sl.awardeeName}
                            onChange={(e) =>
                              setCarouselDraft((p) => ({
                                ...p,
                                items: p.items.map((x, i) =>
                                  i === idx ? { ...x, awardeeName: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Awardee Name"
                            className="glass-input px-3 py-1.5 rounded-xl"
                          />
                          <input
                            value={sl.countryBranch}
                            onChange={(e) =>
                              setCarouselDraft((p) => ({
                                ...p,
                                items: p.items.map((x, i) =>
                                  i === idx ? { ...x, countryBranch: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Country / Branch"
                            className="glass-input px-3 py-1.5 rounded-xl"
                          />
                          <input
                            value={sl.awardDate}
                            onChange={(e) =>
                              setCarouselDraft((p) => ({
                                ...p,
                                items: p.items.map((x, i) =>
                                  i === idx ? { ...x, awardDate: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Award Date"
                            className="glass-input px-3 py-1.5 rounded-xl"
                          />
                          <input
                            value={sl.imageUrl}
                            onChange={(e) =>
                              setCarouselDraft((p) => ({
                                ...p,
                                items: p.items.map((x, i) =>
                                  i === idx ? { ...x, imageUrl: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Image URL"
                            className="glass-input md:col-span-2 px-3 py-1.5 font-mono rounded-xl"
                          />
                          <input
                            value={sl.subtitle}
                            onChange={(e) =>
                              setCarouselDraft((p) => ({
                                ...p,
                                items: p.items.map((x, i) =>
                                  i === idx ? { ...x, subtitle: e.target.value } : x
                                ),
                              }))
                            }
                            placeholder="Subtitle"
                            className="glass-input md:col-span-2 px-3 py-1.5 rounded-xl"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {cmsTab === 'faq_entries' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0D1B17] dark:text-white">
                        Published FAQ Entries ({faqItemsDraft.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFaqItemsDraft((p) => [
                            ...p,
                            { question: 'New Frequently Asked Question', answer: 'Official answer.' },
                          ])
                        }
                        className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add FAQ
                      </button>
                    </div>
                    {faqItemsDraft.map((item, idx) => (
                      <div key={idx} className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[#92400E] dark:text-amber-300">
                            Q{String(idx + 1).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setFaqItemsDraft((p) => p.filter((_, i) => i !== idx))
                            }
                            className="btn-danger !min-h-7 !py-0.5 !px-2.5 text-xs"
                          >
                            Remove
                          </button>
                        </div>
                        <input
                          value={item.question}
                          onChange={(e) =>
                            setFaqItemsDraft((p) =>
                              p.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x))
                            )
                          }
                          className="glass-input w-full px-3 py-1.5 font-semibold rounded-xl"
                        />
                        <textarea
                          rows={2}
                          value={item.answer}
                          onChange={(e) =>
                            setFaqItemsDraft((p) =>
                              p.map((x, i) => (i === idx ? { ...x, answer: e.target.value } : x))
                            )
                          }
                          className="glass-input w-full px-3 py-1.5 rounded-xl"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {cmsTab === 'legal_identity' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(
                      [
                        ['programmeName', 'Programme Legal Name'],
                        ['motto', 'Official Motto'],
                        ['rcNumber', 'Corporate RC Number'],
                        ['jurisdiction', 'Jurisdiction'],
                        ['paymentAccountName', 'Official Clearing Account Name'],
                        ['registeredAddress', 'Registered Street Address'],
                        ['supportEmail', 'Official Support Email (Syncs Gmail Forward Everywhere)'],
                        ['supportPhone', 'Official Support Phone'],
                        ['contactPerson', 'Named Contact Person'],
                        ['responseWindow', 'Response Window'],
                      ] as const
                    ).map(([fieldKey, label]) => (
                      <div key={fieldKey}>
                        <label className="block font-medium mb-1">{label}</label>
                        <input
                          value={legalIdDraft[fieldKey] || ''}
                          onChange={(e) =>
                            setLegalIdDraft((p) => ({ ...p, [fieldKey]: e.target.value }))
                          }
                          className="glass-input w-full px-3 py-2 rounded-xl"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {cmsTab === 'form_rules' && (
                  <div className="space-y-4">
                    <div className="bento-glass-subtle rounded-2xl p-4 space-y-1">
                      <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                        Streamlined 5-Step Application Rules &amp; Post-Payment Wait Screen
                      </div>
                      <p className="text-[#2F4942] dark:text-stone-300">
                        Adjust the minimum story length (default 50 words), cohort pool size, optional field skip behavior, and the live waiting banner shown immediately after payment submission across all devices.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block font-medium mb-1">
                          Minimum Main Story Words
                        </label>
                        <input
                          type="number"
                          min={20}
                          max={300}
                          value={formRulesDraft.minStoryWords}
                          onChange={(e) =>
                            setFormRulesDraft((p) => ({
                              ...p,
                              minStoryWords: Number(e.target.value) || 50,
                            }))
                          }
                          className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">
                          Monthly Cohort Contestant Pool Limit
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={2000}
                          value={formRulesDraft.maxContestants}
                          onChange={(e) =>
                            setFormRulesDraft((p) => ({
                              ...p,
                              maxContestants: Number(e.target.value) || 200,
                            }))
                          }
                          className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                        />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="flex items-center gap-2 cursor-pointer font-medium">
                          <input
                            type="checkbox"
                            checked={formRulesDraft.allowSkipOptional}
                            onChange={(e) =>
                              setFormRulesDraft((p) => ({
                                ...p,
                                allowSkipOptional: e.target.checked,
                              }))
                            }
                            className="accent-[#0B5335]"
                          />
                          <span>Allow skipping optional steps &amp; backtracking later</span>
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">
                        Post-Payment Wait Banner Headline
                      </label>
                      <input
                        value={formRulesDraft.waitBannerTitle}
                        onChange={(e) =>
                          setFormRulesDraft((p) => ({
                            ...p,
                            waitBannerTitle: e.target.value,
                          }))
                        }
                        className="glass-input w-full px-3 py-2 font-semibold rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">
                        Post-Payment Wait Banner Message
                      </label>
                      <textarea
                        rows={3}
                        value={formRulesDraft.waitBannerMessage}
                        onChange={(e) =>
                          setFormRulesDraft((p) => ({
                            ...p,
                            waitBannerMessage: e.target.value,
                          }))
                        }
                        className="glass-input w-full px-3 py-2 rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {cmsTab === 'email_templates' && (
                  <div className="space-y-4">
                    <div className="bento-glass-subtle rounded-2xl p-4 space-y-1">
                      <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                        Pre-Drafted Email Updates (Synced Across Portal &amp; Outbox)
                      </div>
                      <p className="text-[#2F4942] dark:text-stone-300">
                        Edit the subject and message text sent automatically at each milestone. Merge placeholders like{' '}
                        <span className="font-mono">{'{{applicantName}}'}</span>,{' '}
                        <span className="font-mono">{'{{cycleName}}'}</span>,{' '}
                        <span className="font-mono">{'{{contestantNumber}}'}</span>, and{' '}
                        <span className="font-mono">{'{{referralsRemaining}}'}</span> stay active when preserved.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {Object.entries(emailTemplatesDraft).map(([key, tpl]) => (
                        <div key={key} className="bento-glass-subtle rounded-2xl p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#0B5335] dark:text-emerald-300">
                              {EMAIL_TEMPLATE_LABELS[key] || key.replace(/_/g, ' ')}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const def = CLIENT_DEFAULT_EMAIL_TEMPLATES[key];
                                if (!def) return;
                                setEmailTemplatesDraft((p) => ({
                                  ...p,
                                  [key]: { ...def },
                                }));
                              }}
                              className="btn-secondary !min-h-7 !py-0.5 !px-2 text-[11px]"
                            >
                              Reset Default
                            </button>
                          </div>
                          <div>
                            <label className="block font-medium mb-1">Email Subject</label>
                            <input
                              value={tpl.subject}
                              onChange={(e) =>
                                setEmailTemplatesDraft((p) => ({
                                  ...p,
                                  [key]: { ...p[key], subject: e.target.value },
                                }))
                              }
                              className="glass-input w-full px-3 py-1.5 font-semibold rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-medium mb-1">Email Body</label>
                            <textarea
                              rows={3}
                              value={tpl.body}
                              onChange={(e) =>
                                setEmailTemplatesDraft((p) => ({
                                  ...p,
                                  [key]: { ...p[key], body: e.target.value },
                                }))
                              }
                              className="glass-input w-full px-3 py-1.5 leading-relaxed rounded-xl"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(cmsTab === 'refund_policy' ||
                  cmsTab === 'terms_of_service' ||
                  cmsTab === 'privacy_policy' ||
                  cmsTab === 'grant_rules') && (
                  <div className="space-y-3">
                    <div>
                      <label className="block font-medium mb-1">Document Title</label>
                      <input
                        value={docTitleDraft}
                        onChange={(e) => setDocTitleDraft(e.target.value)}
                        className="glass-input w-full px-3 py-2 font-semibold rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Full Plain-English Charter</label>
                      <textarea
                        rows={10}
                        value={docBodyDraft}
                        onChange={(e) => setDocBodyDraft(e.target.value)}
                        className="glass-input w-full px-3 py-2 leading-relaxed rounded-xl"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-emerald-950/15 dark:border-emerald-400/20 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveCmsContent}
                    className="btn-primary text-xs"
                  >
                    Publish Content Across All Devices &amp; Audit Log
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 10: USERS & ROLES                                        */}
          {/* =============================================================== */}
          {activeModule === 'users' && (
            <div className="space-y-6">
              {/* Super Admin 5-Tap Logo 4-Digit PIN Security Rotation */}
              <form
                onSubmit={handleUpdateAdminPin}
                className="bento-glass rounded-3xl p-6 space-y-4 text-xs"
              >
                <div className="flex items-center gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <Lock className="w-4 h-4 text-[#92400E] dark:text-amber-300" />
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Super Admin 5-Tap Logo PIN Security
                    </h2>
                    <p className="text-[#2F4942] dark:text-stone-300">
                      Update the 4-digit passcode triggered by clicking the Foundation crest 5 times. Takes effect immediately across all devices.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block font-medium mb-1">Current 4-Digit PIN (Optional Check)</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pinForm.currentPin}
                      onChange={(e) =>
                        setPinForm((p) => ({
                          ...p,
                          currentPin: e.target.value.replace(/\D/g, '').slice(0, 4),
                        }))
                      }
                      placeholder="••••"
                      className="glass-input w-full px-3 py-2 font-mono tracking-widest rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">New 4-Digit PIN (0–9)</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={pinForm.newPin}
                      onChange={(e) =>
                        setPinForm((p) => ({
                          ...p,
                          newPin: e.target.value.replace(/\D/g, '').slice(0, 4),
                        }))
                      }
                      placeholder="4 numeric digits"
                      className="glass-input w-full px-3 py-2 font-mono tracking-widest rounded-xl"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pinBusy || pinForm.newPin.length !== 4}
                    className="btn-amber text-xs"
                  >
                    {pinBusy ? 'Updating PIN...' : 'Rotate Logo PIN Immediately'}
                  </button>
                </div>
              </form>
              <form
                onSubmit={handleInviteStaff}
                className="bento-glass rounded-3xl p-6 space-y-4 text-xs"
              >
                <div className="flex items-center gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <UserPlus className="w-4 h-4 text-[#0B5335] dark:text-emerald-300" />
                  <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                    Invite Staff Officer (Immediate Portal Activation &amp; Outbox Dispatch)
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-medium mb-1">Officer Email</label>
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="officer@paeegf.org"
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Phone (Optional)</label>
                    <input
                      value={invitePhone}
                      onChange={(e) => setInvitePhone(e.target.value)}
                      placeholder="+2348000001122"
                      className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Role</label>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as UserRole)}
                      className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                    >
                      <option value="REVIEWER">REVIEWER</option>
                      <option value="SCREENING_OFFICER">SCREENING_OFFICER</option>
                      <option value="FINANCE_OFFICER">FINANCE_OFFICER</option>
                      <option value="CONTENT_MODERATOR">CONTENT_MODERATOR</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Assigned Sector Tracks</label>
                    <input
                      value={inviteSectors}
                      onChange={(e) => setInviteSectors(e.target.value)}
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn-primary text-xs"
                >
                  Invite Officer &amp; Write Outbox Dispatch
                </button>
              </form>

              <div className="bento-glass rounded-3xl p-4 sm:p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                      Complete User Registry, Stored Details &amp; Pre-Drafted Prompts
                    </div>
                    <p className="text-[#2F4942] dark:text-stone-300">
                      All registered user profiles, contacts, locations, bank payout details, and referral counts are stored here with 1-click Copy &amp; Gmail / Support pre-drafted prompts.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['ALL', `All (${usersList.length})`],
                        [
                          'SEEDED',
                          `Seeded Accounts (${
                            usersList.filter(
                              (x) =>
                                x.email.endsWith('@sim.local') || x.email.endsWith('@paeegf.org')
                            ).length
                          })`,
                        ],
                        [
                          'REGISTERED',
                          `Registered Applicants (${
                            usersList.filter(
                              (x) =>
                                !x.email.endsWith('@sim.local') && !x.email.endsWith('@paeegf.org')
                            ).length
                          })`,
                        ],
                      ] as const
                    ).map(([scopeKey, label]) => (
                      <button
                        key={scopeKey}
                        type="button"
                        onClick={() => setUserScopeFilter(scopeKey)}
                        className={`px-3 py-1.5 rounded-xl font-mono font-semibold border transition-colors cursor-pointer ${
                          userScopeFilter === scopeKey
                            ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300'
                            : 'bento-glass-subtle border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-300 hover:border-[#0B5335]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search by full name, email, phone, country, venture/school, or referral code..."
                    className="glass-input flex-1 min-w-[220px] px-3 py-2 rounded-xl"
                  />
                  {userSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setUserSearchQuery('')}
                      className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              </div>

              <div className="bento-glass rounded-3xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-300">
                    <tr>
                      <th className="px-4 py-3">User &amp; Contact Info</th>
                      <th className="px-4 py-3">Location, Venture &amp; Payout Bank</th>
                      <th className="px-4 py-3">Application, Spot &amp; Referrals</th>
                      <th className="px-4 py-3">Role &amp; Assigned Sectors</th>
                      <th className="px-4 py-3 text-right">CRM Prompts &amp; Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-400/15">
                    {usersList
                      .filter((u) => {
                        const isSeeded =
                          u.email.endsWith('@sim.local') || u.email.endsWith('@paeegf.org');
                        if (userScopeFilter === 'SEEDED' && !isSeeded) return false;
                        if (userScopeFilter === 'REGISTERED' && isSeeded) return false;
                        const q = userSearchQuery.trim().toLowerCase();
                        if (!q) return true;
                        const hay = [
                          u.fullName,
                          u.email,
                          u.phone,
                          u.whatsappNumber,
                          u.country,
                          u.state,
                          u.city,
                          u.entityName,
                          u.referralCode,
                          u.role,
                          u.latestStatus,
                        ]
                          .filter(Boolean)
                          .join(' ')
                          .toLowerCase();
                        return hay.includes(q);
                      })
                      .map((u) => {
                      const isAuditOpen = expandedUserAuditId === u.id;
                      const isSeeded =
                        u.email.endsWith('@sim.local') || u.email.endsWith('@paeegf.org');
                      const locationLabel = [u.city, u.state, u.country].filter(Boolean).join(', ');
                      return (
                        <Fragment key={u.id}>
                          <tr className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors align-top">
                            <td className="px-4 py-3 space-y-1">
                              <div className="font-semibold text-[#0D1B17] dark:text-white flex flex-wrap items-center gap-1.5">
                                <span>{u.fullName || u.email.split('@')[0]}</span>
                                {u.pronoun && (
                                  <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-black/5 dark:bg-white/10 text-[#2F4942] dark:text-stone-300">
                                    {u.pronoun}
                                  </span>
                                )}
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                                    isSeeded
                                      ? 'bg-amber-500/15 text-[#92400E] dark:text-amber-300'
                                      : 'bg-emerald-500/15 text-[#0B5335] dark:text-emerald-300'
                                  }`}
                                >
                                  {isSeeded ? 'SEEDED' : 'REGISTERED'}
                                </span>
                              </div>
                              <div className="font-mono text-[11px] text-[#0B5335] dark:text-emerald-300">
                                #{u.id} · {u.email}
                              </div>
                              <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                                Phone: {u.phone || 'None'}
                                {u.whatsappNumber ? ` · WhatsApp: ${u.whatsappNumber}` : ''}
                              </div>
                              {u.createdAt && (
                                <div className="text-[10px] text-[#2F4942] dark:text-stone-400">
                                  Joined {new Date(u.createdAt).toLocaleDateString()}
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-3 space-y-1">
                              <div className="font-medium text-[#0D1B17] dark:text-white">
                                {locationLabel || 'Location pending'}
                              </div>
                              <div className="text-[11px] text-[#2F4942] dark:text-stone-300">
                                {u.entityName || 'No business / school entered yet'}
                              </div>
                              {u.bankName ? (
                                <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                                  Bank: {u.bankName} · {u.bankAccountNumber || 'N/A'}
                                </div>
                              ) : (
                                <div className="text-[11px] text-[#2F4942] dark:text-stone-400">
                                  Payout bank not set yet
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-3 space-y-1">
                              <div className="font-mono font-semibold text-[#0D1B17] dark:text-white">
                                {u.latestAppId
                                  ? `APP-${u.latestAppId} · ${u.latestTrack || 'BUSINESS'}${
                                      u.latestContestantNumber ? ` · #${u.latestContestantNumber}` : ''
                                    }`
                                  : 'No application started'}
                              </div>
                              {u.latestStatus && (
                                <div className="text-[11px] font-mono text-[#92400E] dark:text-amber-300">
                                  {u.latestStatus} · Pay: {u.latestPaymentStatus || 'UNPAID'}
                                </div>
                              )}
                              <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                                Code: {u.referralCode || `PAEEGF-${u.id}79`} · Refs: {u.referralsCount ?? 0}/50
                              </div>
                              {(u.unreadSupportCount || 0) > 0 && (
                                <span className="inline-block px-1.5 py-0.5 rounded bg-red-600 text-white font-mono text-[10px]">
                                  {u.unreadSupportCount} Unread Chat
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3 space-y-1.5 min-w-[175px]">
                              <select
                                value={roleDrafts[u.id] || u.role}
                                onChange={(e) =>
                                  setRoleDrafts((p) => ({
                                    ...p,
                                    [u.id]: e.target.value as UserRole,
                                  }))
                                }
                                className="glass-input w-full px-2 py-1 font-mono rounded-xl"
                              >
                                {[
                                  'APPLICANT',
                                  'REVIEWER',
                                  'SCREENING_OFFICER',
                                  'FINANCE_OFFICER',
                                  'CONTENT_MODERATOR',
                                  'SUPER_ADMIN',
                                ].map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                              <input
                                value={sectorDrafts[u.id] ?? ''}
                                onChange={(e) =>
                                  setSectorDrafts((p) => ({ ...p, [u.id]: e.target.value }))
                                }
                                placeholder="Sectors (e.g. Agribusiness)"
                                className="glass-input w-full px-2 py-1 rounded-xl"
                              />
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <span
                                  className={
                                    u.active === false
                                      ? 'text-red-800 dark:text-red-300 font-semibold'
                                      : 'text-[#0B5335] dark:text-emerald-300 font-semibold'
                                  }
                                >
                                  {u.active === false ? 'DEACTIVATED' : 'ACTIVE'}
                                </span>
                                <span className="text-[#2F4942] dark:text-stone-400">
                                  {Array.isArray(u.allowedRoutes) && u.allowedRoutes.length > 0
                                    ? `${u.allowedRoutes.length} routes`
                                    : 'All routes'}
                                </span>
                              </div>
                            </td>

                            <td className="px-4 py-3 text-right">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openCrmModalForUser(u)}
                                  className="btn-amber !min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                  Info &amp; Prompts
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyAdminText(
                                      formatFullUserDossierText(u),
                                      `full info for ${u.fullName || u.email}`
                                    )
                                  }
                                  className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  Copy Info
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const rev = reviewersList.find((r) => r.userId === u.id);
                                    setEditingUserProfile(u);
                                    setUserProfileDraft({
                                      email: u.email,
                                      phone: u.phone || '',
                                      role: u.role,
                                      sectorTrack: rev?.sectorTrack || sectorDrafts[u.id] || '',
                                      active: u.active !== false,
                                      emailVerified: Boolean(u.emailVerified),
                                      phoneVerified: Boolean(u.phoneVerified),
                                      allowedRoutes: Array.isArray(u.allowedRoutes)
                                        ? u.allowedRoutes
                                        : [],
                                    });
                                  }}
                                  className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap"
                                >
                                  Edit Profile &amp; Routes
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setError(null);
                                    try {
                                      await apiFetch(`/api/admin/users/${u.id}/role`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({
                                          role: roleDrafts[u.id] || u.role,
                                          sectorTrack: sectorDrafts[u.id] || undefined,
                                        }),
                                      });
                                      setFeedback(`Saved role & sector tracks for ${u.email}.`);
                                      await loadAll();
                                    } catch (err: any) {
                                      setError(err?.message || 'Unable to update user role.');
                                    }
                                  }}
                                  className="btn-primary !min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap"
                                >
                                  Save Role
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserActive(u)}
                                  className={`!min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap ${
                                    u.active === false ? 'btn-secondary' : 'btn-danger'
                                  }`}
                                >
                                  {u.active === false ? 'Activate' : 'Deactivate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => loadUserAudit(u.id)}
                                  className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap"
                                >
                                  {isAuditOpen ? 'Hide Audit' : 'Audit Log'}
                                </button>
                              </div>
                            </td>
                          </tr>
                          {isAuditOpen && (
                            <tr className="bg-black/5 dark:bg-white/5">
                              <td colSpan={5} className="p-4 space-y-2">
                                <div className="font-mono font-semibold text-[#92400E] dark:text-amber-300">
                                  Recent Audit Activity for {u.email}
                                </div>
                                {userAuditLogs.length === 0 ? (
                                  <div className="text-[#2F4942] dark:text-stone-400">
                                    No recent audit actions by this user.
                                  </div>
                                ) : (
                                  userAuditLogs.map((al) => (
                                    <div key={al.id} className="font-mono text-[11px] text-[#2F4942] dark:text-stone-300">
                                      {new Date(al.createdAt).toLocaleString()} ·{' '}
                                      <span className="text-[#0B5335] dark:text-emerald-300">{al.action}</span> ·{' '}
                                      {al.entityType}:{al.entityId}
                                    </div>
                                  ))
                                )}
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 10B: SUPPORT CHATBOX THREADS & LIVE NOTIFICATION ALERTS   */}
          {/* =============================================================== */}
          {activeModule === 'support-chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
              {/* Broadcast Notification Publisher */}
              <div className="lg:col-span-5 bento-glass rounded-3xl p-6 space-y-4 h-fit">
                <div className="flex items-center gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <Bell className="w-4 h-4 text-[#92400E] dark:text-amber-300" />
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Broadcast Portal Notification
                    </h2>
                    <p className="text-[#2F4942] dark:text-stone-300">
                      Sends real-time clickable alerts that auto-navigate applicants to deadlines, winners, grants, or payment steps.
                    </p>
                  </div>
                </div>
                <form onSubmit={handlePublishNotification} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium mb-1">Category</label>
                      <select
                        value={notifForm.category}
                        onChange={(e) =>
                          setNotifForm((p) => ({ ...p, category: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                      >
                        <option value="DEADLINE">DEADLINE (21st Close)</option>
                        <option value="WINNER">WINNER (25th Announcement)</option>
                        <option value="GRANT">GRANT (New Cycle / Pool)</option>
                        <option value="NEWS">NEWS (Programme Update)</option>
                        <option value="PAYMENT">PAYMENT (Treasury Box)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Auto-Navigate Route</label>
                      <select
                        value={notifForm.targetRoute}
                        onChange={(e) =>
                          setNotifForm((p) => ({ ...p, targetRoute: e.target.value }))
                        }
                        className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                      >
                        <option value="/portal">/portal (Applicant Workspace)</option>
                        <option value="/winners">/winners (Winners Gallery)</option>
                        <option value="/how-it-works">/how-it-works</option>
                        <option value="/eligibility">/eligibility</option>
                        <option value="/">/ (Home)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Target Portal Section</label>
                    <select
                      value={notifForm.targetSection}
                      onChange={(e) =>
                        setNotifForm((p) => ({ ...p, targetSection: e.target.value }))
                      }
                      className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                    >
                      <option value="wizard">wizard (Proposal &amp; Payment Box)</option>
                      <option value="referrals">referrals (50-Referral Auto-Spot)</option>
                      <option value="overview">overview (Applications Ledger)</option>
                      <option value="chat">chat (Support Chatbox)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Alert Headline</label>
                    <input
                      required
                      value={notifForm.title}
                      onChange={(e) =>
                        setNotifForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="e.g. Monthly Registration Closes on the 21st"
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Alert Message</label>
                    <textarea
                      required
                      rows={3}
                      value={notifForm.body}
                      onChange={(e) =>
                        setNotifForm((p) => ({ ...p, body: e.target.value }))
                      }
                      placeholder="Share deadlines, remaining 200-slot counts, 22nd–24th outreach reminders, or new grant releases..."
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifForm({ ...NEW_YEAR_PREDRAFTS.broadcast_notification });
                        setFeedback(
                          'Loaded New Year 2027 notification pre-draft (staged locally until you click Publish).'
                        );
                      }}
                      className="btn-amber !min-h-9 !py-2 !px-3 text-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Load 2027 Alert Pre-Draft
                    </button>
                    <button
                      type="submit"
                      className="flex-1 btn-primary text-xs"
                    >
                      Publish Real-Time Notification
                    </button>
                  </div>
                </form>
              </div>

              {/* Support Chatbox Thread Manager */}
              <div className="lg:col-span-7 bento-glass rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Applicant Support Chatbox Monitor ({chatThreads.length} Threads)
                    </h2>
                    <p className="text-[#2F4942] dark:text-stone-300">
                      Reply directly to users and collapse resolved threads back to the floating cloud icon.
                    </p>
                  </div>
                </div>

                {chatThreads.length === 0 ? (
                  <div className="p-6 bento-glass-subtle rounded-2xl text-center text-[#2F4942] dark:text-stone-300">
                    No support conversations initiated yet. Incoming applicant messages appear here live.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-5 space-y-2 max-h-96 overflow-y-auto pr-1">
                      {chatThreads.map((th) => (
                        <button
                          key={th.threadKey}
                          type="button"
                          onClick={() => setSelectedThreadKey(th.threadKey)}
                          className={`w-full text-left p-3 rounded-2xl border transition-colors cursor-pointer ${
                            selectedThreadKey === th.threadKey
                              ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300 font-semibold'
                              : 'bento-glass-subtle border-emerald-950/15 dark:border-emerald-400/20 hover:border-[#0B5335]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold truncate">{th.senderLabel}</span>
                            {th.unreadCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-mono text-[10px]">
                                {th.unreadCount} NEW
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono opacity-80 mt-0.5">
                            {th.threadKey} · {th.collapsed ? 'Collapsed' : 'Active'}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="md:col-span-7 flex flex-col justify-between bento-glass-subtle rounded-2xl p-4 space-y-3">
                      {(() => {
                        const activeTh = chatThreads.find(
                          (t) => t.threadKey === selectedThreadKey
                        );
                        if (!activeTh) {
                          return (
                            <div className="text-[#2F4942] dark:text-stone-400">
                              Select a support thread to view messages and reply.
                            </div>
                          );
                        }
                        const threadUser =
                          activeTh.userId != null
                            ? usersList.find((x) => x.id === activeTh.userId) || null
                            : null;
                        const threadPrompts = threadUser
                          ? buildAdminUserPrompts(threadUser, settingsMap)
                          : buildAdminUserPrompts(
                              {
                                id: 0,
                                email: activeTh.senderLabel.includes('@')
                                  ? activeTh.senderLabel
                                  : 'applicant@paeegf.org',
                                phone: null,
                                fullName: activeTh.senderLabel,
                                role: 'APPLICANT',
                                emailVerified: true,
                                phoneVerified: false,
                              },
                              settingsMap
                            );
                        return (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-2">
                              <div>
                                <div className="font-semibold text-[#0D1B17] dark:text-white">
                                  {threadUser?.fullName
                                    ? `${threadUser.fullName} (${threadUser.email})`
                                    : activeTh.senderLabel}
                                </div>
                                <div className="font-mono text-[11px] text-[#2F4942] dark:text-stone-400">
                                  {activeTh.threadKey} · {threadUser?.phone || 'No phone'} ·{' '}
                                  {threadUser?.latestContestantNumber
                                    ? `Spot #${threadUser.latestContestantNumber}`
                                    : threadUser?.latestStatus || 'Visitor'}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {threadUser && (
                                  <button
                                    type="button"
                                    onClick={() => openCrmModalForUser(threadUser)}
                                    className="btn-amber !min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap"
                                  >
                                    <Mail className="w-3.5 h-3.5" /> User Info &amp; Gmail Prompts
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAdminCollapseThread(
                                      activeTh.threadKey,
                                      !activeTh.collapsed
                                    )
                                  }
                                  className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs font-mono whitespace-nowrap"
                                >
                                  {activeTh.collapsed ? 'Expand User Chat' : 'Collapse to Cloud'}
                                </button>
                              </div>
                            </div>

                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                              {activeTh.messages.map((m: any) => (
                                <div
                                  key={m.id}
                                  className={`p-2.5 rounded-xl ${
                                    m.senderRole === 'SUPER_ADMIN'
                                      ? 'bg-[#0B5335]/15 dark:bg-emerald-900/30 ml-6'
                                      : 'bg-white/70 dark:bg-white/5 mr-6'
                                  }`}
                                >
                                  <div className="font-mono text-[10px] text-[#2F4942] dark:text-stone-400 flex justify-between">
                                    <span>{m.senderLabel}</span>
                                    <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                                  </div>
                                  <div className="mt-1 text-[#0D1B17] dark:text-stone-100">
                                    {m.messageText}
                                  </div>
                                  {m.attachmentUrl && (
                                    <a
                                      href={m.attachmentUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="btn-secondary !min-h-7 !py-0.5 !px-2 text-[11px] font-mono mt-1.5"
                                    >
                                      <ExternalLink className="w-3 h-3" /> View Attached Screenshot
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>

                            <form onSubmit={handleAdminChatReply} className="space-y-2 pt-2 border-t border-emerald-950/15 dark:border-emerald-400/20">
                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  value={supportPromptKey}
                                  onChange={(e) => {
                                    const k = e.target.value;
                                    setSupportPromptKey(k);
                                    const chosen = threadPrompts.find((p) => p.key === k);
                                    if (chosen) setAdminReplyText(chosen.body);
                                  }}
                                  className="glass-input flex-1 min-w-[200px] px-2.5 py-1.5 rounded-xl"
                                >
                                  <option value="">-- Load pre-drafted prompt into reply --</option>
                                  {threadPrompts.map((p) => (
                                    <option key={p.key} value={p.key}>
                                      {p.label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={!adminReplyText.trim()}
                                  onClick={() => copyAdminText(adminReplyText, 'support reply draft')}
                                  className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs whitespace-nowrap"
                                >
                                  <Copy className="w-3.5 h-3.5" /> Copy Reply
                                </button>
                              </div>
                              <textarea
                                required
                                rows={3}
                                value={adminReplyText}
                                onChange={(e) => setAdminReplyText(e.target.value)}
                                placeholder="Write or customize your official support response..."
                                className="glass-input w-full px-3 py-2 rounded-xl"
                              />
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={collapseAfterReply}
                                    onChange={(e) => setCollapseAfterReply(e.target.checked)}
                                    className="accent-[#0B5335]"
                                  />
                                  <span>Collapse to cloud icon after sending</span>
                                </label>
                                <button
                                  type="submit"
                                  className="btn-primary !min-h-9 !py-2 !px-4 text-xs"
                                >
                                  <Send className="w-3.5 h-3.5" /> Send Reply
                                </button>
                              </div>
                            </form>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 11: OUTBOX (CHRONOLOGICAL, RESEND, EDIT, MANUAL COMPOSE) */}
          {/* =============================================================== */}
          {activeModule === 'outbox' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 bento-glass rounded-3xl p-5 space-y-3 text-xs h-fit">
                <h2 className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white border-b border-emerald-950/15 dark:border-emerald-400/20 pb-2">
                  Compose Direct Programme Notice
                </h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setError(null);
                    try {
                      await apiFetch('/api/admin/outbox/compose', {
                        method: 'POST',
                        body: JSON.stringify({
                          recipientEmail: composeTo,
                          category: composeCat,
                          subject: composeSubj,
                          bodyText: composeBody,
                        }),
                      });
                      setFeedback(`Dispatched outbox notice to ${composeTo}.`);
                      setComposeTo('');
                      setComposeTemplateKey('');
                      setComposeSubj('');
                      setComposeBody('');
                      await loadAll();
                    } catch (err: any) {
                      setError(err.message || 'Unable to send outbox message.');
                    }
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block font-medium mb-1">Load Pre-Drafted Email Template</label>
                    <select
                      value={composeTemplateKey}
                      onChange={(e) => {
                        const k = e.target.value;
                        setComposeTemplateKey(k);
                        if (!k) return;
                        const activeMap = {
                          ...CLIENT_DEFAULT_EMAIL_TEMPLATES,
                          ...((settingsMap.email_templates || {}) as Record<string, EmailTemplateItem>),
                        };
                        const chosen = activeMap[k];
                        if (chosen) {
                          setComposeSubj(chosen.subject);
                          setComposeBody(chosen.body);
                          if (k.includes('payment')) setComposeCat('FINANCE');
                          else if (k.includes('screening')) setComposeCat('SCREENING');
                          else if (k.includes('award') || k.includes('referral')) setComposeCat('WINNER');
                          else setComposeCat('ADMIN_NOTICE');
                        }
                      }}
                      className="glass-input w-full px-3 py-1.5 rounded-xl"
                    >
                      <option value="">-- Choose a pre-drafted message --</option>
                      {Object.keys(CLIENT_DEFAULT_EMAIL_TEMPLATES).map((k) => (
                        <option key={k} value={k}>
                          {EMAIL_TEMPLATE_LABELS[k] || k}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    type="email"
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    placeholder="Recipient email"
                    className="glass-input w-full px-3 py-1.5 rounded-xl"
                  />
                  <select
                    value={composeCat}
                    onChange={(e) => setComposeCat(e.target.value)}
                    className="glass-input w-full px-3 py-1.5 font-mono rounded-xl"
                  >
                    <option value="ADMIN_NOTICE">ADMIN_NOTICE</option>
                    <option value="SCREENING">SCREENING</option>
                    <option value="FINANCE">FINANCE</option>
                    <option value="WINNER">WINNER</option>
                  </select>
                  <input
                    required
                    value={composeSubj}
                    onChange={(e) => setComposeSubj(e.target.value)}
                    placeholder="Subject line"
                    className="glass-input w-full px-3 py-1.5 rounded-xl"
                  />
                  <textarea
                    required
                    rows={5}
                    value={composeBody}
                    onChange={(e) => setComposeBody(e.target.value)}
                    placeholder="Full body text..."
                    className="glass-input w-full px-3 py-2 rounded-xl"
                  />
                  <button
                    type="submit"
                    className="w-full btn-primary text-xs"
                  >
                    Send Official Notice
                  </button>
                </form>
              </div>

              <div className="lg:col-span-8 space-y-4">
                {outboxList.map((msg) => {
                  const isEd = editOutboxId === msg.id;
                  return (
                    <div key={msg.id} className="bento-glass rounded-3xl p-5 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[#2F4942] dark:text-stone-400 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-2">
                        <span>
                          #{msg.id} · {msg.category} · {msg.recipientEmail}
                        </span>
                        <span
                          className={
                            msg.status === 'DISPATCHED'
                              ? 'text-[#0B5335] dark:text-emerald-300'
                              : 'text-[#92400E] dark:text-amber-300'
                          }
                        >
                          {msg.status} · {new Date(msg.createdAt).toLocaleString()}
                        </span>
                      </div>

                      {isEd ? (
                        <div className="space-y-2">
                          <input
                            value={editOutboxSubj}
                            onChange={(e) => setEditOutboxSubj(e.target.value)}
                            className="glass-input w-full px-3 py-1.5 font-semibold rounded-xl"
                          />
                          <textarea
                            rows={4}
                            value={editOutboxBody}
                            onChange={(e) => setEditOutboxBody(e.target.value)}
                            className="glass-input w-full px-3 py-2 rounded-xl"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                setError(null);
                                try {
                                  await apiFetch(`/api/admin/outbox/${msg.id}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({
                                      subject: editOutboxSubj,
                                      bodyText: editOutboxBody,
                                    }),
                                  });
                                  setEditOutboxId(null);
                                  setFeedback(`Outbox #${msg.id} updated.`);
                                  await loadAll();
                                } catch (err: any) {
                                  setError(err?.message || 'Unable to update outbox message.');
                                }
                              }}
                              className="btn-primary !min-h-8 !py-1.5 !px-3 text-xs"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditOutboxId(null)}
                              className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                            {msg.subject}
                          </div>
                          <pre className="whitespace-pre-wrap font-sans text-[#2F4942] dark:text-stone-300 bento-glass-subtle rounded-2xl p-3">
                            {msg.bodyText}
                          </pre>
                        </>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(`${msg.subject}\n\n${msg.bodyText}`);
                            setCopiedId(msg.id);
                            window.setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3 h-3 text-[#0B5335] dark:text-emerald-300" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          {copiedId === msg.id ? 'Copied' : 'Copy Body'}
                        </button>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditOutboxId(msg.id);
                              setEditOutboxSubj(msg.subject);
                              setEditOutboxBody(msg.bodyText);
                            }}
                            className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              setError(null);
                              try {
                                await apiFetch(`/api/admin/outbox/${msg.id}/resend`, {
                                  method: 'POST',
                                });
                                setFeedback(`Resent Outbox #${msg.id} (wrote duplicate audit-logged dispatch row).`);
                                await loadAll();
                              } catch (err: any) {
                                setError(err?.message || 'Unable to resend outbox message.');
                              }
                            }}
                            className="btn-amber !min-h-8 !py-1.5 !px-3 text-xs"
                          >
                            <Send className="w-3 h-3" /> Resend Duplicate Row
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 12: SYSTEM CONTROL, 11-STEP VERIFICATION & BASELINE RESET */}
          {/* =============================================================== */}
          {activeModule === 'system-control' && (
            <div className="space-y-6">
              {/* Calendar Time-Travel Controls */}
              <div className="bento-glass rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                      Programme Calendar Engine
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      System Clock &amp; Cycle Phase Advancement
                    </h2>
                  </div>
                  <div className="font-mono text-xs text-[#0B5335] dark:text-emerald-300 tabular-nums">
                    Current Time: {new Date(simClockState.simTime).toUTCString()}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5 text-xs">
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction('/api/admin/sim-clock/advance', { days: 0, hours: 1 }, 'Advance 1 hour')}
                    className="btn-secondary !min-h-9 !py-2 !px-3.5 text-xs font-mono"
                  >
                    Advance 1 hour
                  </button>
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction('/api/admin/sim-clock/advance', { days: 1, hours: 0 }, 'Advance 1 day')}
                    className="btn-secondary !min-h-9 !py-2 !px-3.5 text-xs font-mono"
                  >
                    Advance 1 day
                  </button>
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction('/api/admin/sim-clock/advance', { days: 5, hours: 0 }, 'Advance 5 days')}
                    className="btn-secondary !min-h-9 !py-2 !px-3.5 text-xs font-mono"
                  >
                    Advance 5 days
                  </button>
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction('/api/admin/sim-clock/advance-to-close', undefined, 'Advance to cycle close')}
                    className="btn-primary !min-h-9 !py-2 !px-3.5 text-xs"
                  >
                    Advance to cycle close
                  </button>
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() =>
                      handleClockAction(
                        '/api/admin/sim-clock/advance-past-payment-deadline',
                        undefined,
                        'Advance past payment deadline'
                      )
                    }
                    className="btn-amber !min-h-9 !py-2 !px-3.5 text-xs"
                  >
                    Advance past payment deadline
                  </button>
                  <button
                    type="button"
                    disabled={clockBusy || simClockState.clockOffsetMs === 0}
                    onClick={() => handleClockAction('/api/admin/sim-clock/reset', undefined, 'Reset clock to real time')}
                    className="btn-danger !min-h-9 !py-2 !px-3.5 text-xs"
                  >
                    Reset clock to real time
                  </button>
                </div>
              </div>

              {/* Full 11-Step End-to-End Verification & Baseline Reset */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bento-glass rounded-3xl p-6 space-y-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#0B5335] dark:text-emerald-300">
                      Full Stack Integration Runner
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Run Full 11-Step Verification Sequence
                    </h3>
                    <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                      Executes every cycle transition, applicant4 registration, screening triage, dual scoring, exact NGN 5,000 settlement clearing, media moderation, public gallery verification, and all 5 outbox notices cleanly. Keeps records live until confirmed reset.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={demoRunning}
                    onClick={handleRunDemoSequence}
                    className="w-full btn-primary text-xs"
                  >
                    <Play className="w-4 h-4" />
                    {demoRunning
                      ? 'Executing 11 Verification Steps...'
                      : 'Run 11-Step E2E Verification Sequence'}
                  </button>
                </div>

                <div className="bento-glass rounded-3xl p-6 space-y-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                      Database Governance Reset
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      Restore Exact Seeded Baseline State
                    </h3>
                    <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                      Resets clock offset to zero and restores exact seeded baseline counts (8 users, 2 cycles, 13 partners, 15 winners, 3 applications) after admin confirmation, displaying before/after table row verification.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetBaseline}
                    className="w-full btn-danger text-xs"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset to Clean Baseline Seed
                  </button>
                </div>
              </div>

              {/* 11-Step Timeline Output */}
              {demoResult && (
                <div className="bento-glass rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-emerald-400/20 pb-3">
                    <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                      11-Step End-to-End Verification Log
                    </h3>
                    <span
                      className={`font-mono text-xs px-2.5 py-1 rounded-xl border ${
                        demoResult.completed
                          ? 'border-[#0B5335]/40 text-[#0B5335] dark:text-emerald-300 bg-emerald-500/10'
                          : 'border-red-400/50 text-red-900 dark:text-red-200 bg-red-500/10'
                      }`}
                    >
                      {demoResult.completed ? 'ALL 11 STEPS PASSED' : 'EXECUTION HALTED'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {demoResult.steps.map((st) => (
                      <div
                        key={st.step}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bento-glass-subtle rounded-2xl px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-mono font-semibold px-2 py-0.5 rounded-lg ${
                              st.passed ? 'bg-[#0B5335] text-white' : 'bg-red-800 text-white'
                            }`}
                          >
                            {st.passed ? 'PASS' : 'FAIL'} · STEP {st.step}
                          </span>
                          <span className="font-semibold text-[#0D1B17] dark:text-white">{st.title}</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#2F4942] dark:text-stone-300">
                          {st.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Before / After Baseline Reset Verification Table */}
              {resetReport && (
                <div className="bento-glass-emerald rounded-3xl p-6 space-y-4 text-xs text-white">
                  <div className="flex items-center justify-between border-b border-white/15 pb-3">
                    <h3 className="font-serif text-xl font-semibold text-white">
                      Baseline Restore Verification Report
                    </h3>
                    <span className="font-mono font-semibold text-amber-300">
                      {resetReport.exactMatch ? 'EXACT SEED MATCH CONFIRMED' : 'PARTIAL MATCH'}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-white/10 border-b border-white/15 text-emerald-100">
                        <tr>
                          <th className="px-4 py-2">Table</th>
                          <th className="px-4 py-2 text-right">Before Reset</th>
                          <th className="px-4 py-2 text-right">After Reset</th>
                          <th className="px-4 py-2 text-right">Baseline Spec</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10 font-mono tabular-nums text-white">
                        {Object.keys(resetReport.baselineCounts).map((tbl) => (
                          <tr key={tbl}>
                            <td className="px-4 py-2 font-semibold">{tbl}</td>
                            <td className="px-4 py-2 text-right">{resetReport.beforeCounts[tbl]}</td>
                            <td className="px-4 py-2 text-right text-amber-300 font-semibold">
                              {resetReport.afterCounts[tbl]}
                            </td>
                            <td className="px-4 py-2 text-right">{resetReport.baselineCounts[tbl]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* MODULE 13: INTERACTIVE LIVE LAUNCH-READINESS QA CHECKLIST       */}
          {/* =============================================================== */}
          {activeModule === 'qa-checklist' && (
            <div className="space-y-6">
              <div className="bento-glass rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300">
                    Live Database &amp; Build Verification Matrix
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
                    Launch-Readiness QA Checklist
                  </h2>
                  <div className="text-xs text-[#2F4942] dark:text-stone-300 mt-0.5">
                    10 checks evaluate automatically against PostgreSQL records &amp; runtime bundles; 1 manual responsive check is persisted with audit sign-off.
                  </div>
                </div>
                <div className="text-right space-y-2">
                  <div className="font-mono text-2xl font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
                    {qaSummary.passCount}/{qaSummary.totalCount} PASS
                  </div>
                  <button
                    type="button"
                    onClick={loadQaChecklist}
                    className="btn-secondary !min-h-8 !py-1 !px-3 text-xs font-mono"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Re-evaluate All Live Checks
                  </button>
                </div>
              </div>

              <div className="bento-glass rounded-3xl divide-y divide-emerald-950/10 dark:divide-emerald-400/15">
                {qaChecks.map((item, idx) => (
                  <div key={item.key} className="p-5 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[#2F4942] dark:text-stone-400">
                            QA-{String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-mono text-[10px] px-2 py-0.5 bento-glass-subtle rounded-lg">
                            {item.category}
                          </span>
                          <span className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                            {item.label}
                          </span>
                        </div>
                        <p className="text-[#2F4942] dark:text-stone-300">{item.detail}</p>
                      </div>

                      <span
                        className={`font-mono font-semibold px-3 py-1 rounded-xl border shrink-0 ${
                          item.status === 'PASS'
                            ? 'border-[#0B5335]/40 bg-emerald-500/10 text-[#0B5335] dark:text-emerald-300'
                            : 'border-red-400/50 bg-red-500/10 text-red-900 dark:text-red-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    {item.category === 'MANUAL' && (
                      <div className="bento-glass-subtle rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <input
                          value={manualQaNote}
                          onChange={(e) => setManualQaNote(e.target.value)}
                          placeholder="Enter responsive viewport sign-off verification note (375px & 1280px)"
                          className="glass-input flex-1 px-3 py-1.5 rounded-xl"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleManualQaSignOff(true)}
                            className="btn-primary !min-h-9 !py-1.5 !px-4 text-xs"
                          >
                            Sign Off PASS
                          </button>
                          <button
                            type="button"
                            onClick={() => handleManualQaSignOff(false)}
                            className="btn-danger !min-h-9 !py-1.5 !px-3 text-xs"
                          >
                            Mark FAIL
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal (Mandatory before destructive/status governance actions) */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
          onClick={() => {
            if (!confirmBusy) setConfirmModal(null);
          }}
        >
          <div
            className="w-full max-w-md bento-glass rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
              {confirmModal.title}
            </h3>
            <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
              {confirmModal.description}
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">
                {confirmModal.requireReason ? 'Governance Reason (Required)' : 'Governance Note (Optional)'}
              </label>
              <textarea
                rows={3}
                value={confirmReason}
                onChange={(e) => setConfirmReason(e.target.value)}
                placeholder="Enter official audit trail note..."
                className="glass-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmModal(null)}
                className="btn-secondary !min-h-9 !py-2 !px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={executeConfirm}
                className={`!min-h-9 !py-2 !px-4 text-xs ${
                  confirmModal.danger ? 'btn-danger' : 'btn-primary'
                }`}
              >
                {confirmBusy ? 'Processing...' : confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Reconciliation / Refund Modal */}
      {reconcileTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
          onClick={() => {
            setReconcileTarget(null);
            setReconcileNote('');
          }}
        >
          <div
            className="w-full max-w-md bento-glass rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
              {reconcileTarget.label}
            </h3>
            <p className="text-xs text-[#2F4942] dark:text-stone-300">
              {reconcileTarget.status === 'REFUNDED'
                ? 'Inserts a new REFUNDED ledger row preserving original settlement history and creates an audit log entry.'
                : 'Updates payment status with reconciliation notes recorded in PostgreSQL.'}
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">Reconciliation Note</label>
              <textarea
                rows={3}
                value={reconcileNote}
                onChange={(e) => setReconcileNote(e.target.value)}
                placeholder="Enter bank clearing or refund authorization note..."
                className="glass-input w-full px-3 py-2 text-xs rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReconcileTarget(null);
                  setReconcileNote('');
                }}
                className="btn-secondary !min-h-9 !py-2 !px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitReconcile}
                className={`!min-h-9 !py-2 !px-4 text-xs ${
                  reconcileTarget.status === 'REFUNDED' ? 'btn-danger' : 'btn-primary'
                }`}
              >
                Confirm {reconcileTarget.status}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Winner Public Card Preview Modal */}
      {previewWinner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
          onClick={() => setPreviewWinner(null)}
        >
          <div
            className="w-full max-w-lg bento-glass rounded-3xl overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 flex items-center justify-between text-xs font-mono">
              <button
                type="button"
                onClick={() => setPreviewWinner(null)}
                className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span>PUBLIC WINNER CARD PREVIEW</span>
              <button
                type="button"
                onClick={() => setPreviewWinner(null)}
                className="btn-secondary !min-h-8 !p-1.5"
                aria-label="Close Winner Card Preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewWinner.approvedAt && previewWinner.consentPublic ? (
              <div>
                <div className="aspect-[4/3] bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20">
                  <ResilientImage
                    src={previewWinner.photoUrl}
                    alt={previewWinner.publicName}
                    fallbackLabel={previewWinner.publicName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2.5 text-xs">
                  <div className="font-mono text-[#0B5335] dark:text-emerald-300">
                    {previewWinner.track} · {previewWinner.country} · {previewWinner.sector}
                    {previewWinner.awardDate ? ` · ${previewWinner.awardDate}` : ''}
                  </div>
                  <h4 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
                    {previewWinner.businessName}
                  </h4>
                  <p className="text-[#2F4942] dark:text-stone-300 italic">
                    &ldquo;{previewWinner.testimonial}&rdquo;
                  </p>
                  {previewWinner.storyChallenge && (
                    <div className="bento-glass-subtle rounded-xl p-3 space-y-1">
                      <div className="font-mono text-[10px] uppercase text-[#92400E] dark:text-amber-300">
                        Challenge &amp; Transformation
                      </div>
                      <p className="text-[#2F4942] dark:text-stone-300">{previewWinner.storyChallenge}</p>
                      {previewWinner.storyTransformation && (
                        <p className="text-[#0D1B17] dark:text-white font-medium">
                          {previewWinner.storyTransformation}
                        </p>
                      )}
                    </div>
                  )}
                  <div className="font-semibold pt-2 border-t border-emerald-950/15 dark:border-emerald-400/20 flex items-center justify-between">
                    <span>
                      {previewWinner.publicName} · {previewWinner.branchRegion || 'Pan-African Registry'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewWinner(null)}
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-3 text-xs">
                <div className="font-mono text-[#92400E] dark:text-amber-300 uppercase">
                  Anonymized Pending Card (Publicly Masked Until Approved)
                </div>
                <div className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                  Award Slot Confirmed — Pending Media Approval
                </div>
                <p className="text-[#2F4942] dark:text-stone-300">
                  Identity and portrait are masked on the public Winners Gallery until both explicit public winner consent and Content Moderator sign-off are complete.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* User Profile & Route Access Editor Modal */}
      {editingUserProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
          onClick={() => {
            if (!savingUserProfile) setEditingUserProfile(null);
          }}
        >
          <div
            className="w-full max-w-2xl bento-glass rounded-3xl overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-black/5 dark:bg-white/5 border-b border-emerald-950/15 dark:border-emerald-400/20 flex items-center justify-between text-xs font-mono">
              <button
                type="button"
                onClick={() => setEditingUserProfile(null)}
                className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span>EDIT PROFILE &amp; ROUTE PERMISSIONS · USER #{editingUserProfile.id}</span>
              <button
                type="button"
                onClick={() => setEditingUserProfile(null)}
                aria-label="Close User Profile Modal"
                className="btn-secondary !min-h-8 !p-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingUserProfile(true);
                setError(null);
                try {
                  await apiFetch(`/api/admin/users/${editingUserProfile.id}/profile`, {
                    method: 'PATCH',
                    body: JSON.stringify({
                      email: userProfileDraft.email,
                      phone: userProfileDraft.phone,
                      role: userProfileDraft.role,
                      sectorTrack: userProfileDraft.sectorTrack || undefined,
                      active: userProfileDraft.active,
                      emailVerified: userProfileDraft.emailVerified,
                      phoneVerified: userProfileDraft.phoneVerified,
                      allowedRoutes: userProfileDraft.allowedRoutes,
                    }),
                  });
                  setFeedback(
                    `Updated profile, verification flags & route access for ${userProfileDraft.email} (synced live across devices).`
                  );
                  setEditingUserProfile(null);
                  await loadAll();
                  onPublicRefresh();
                } catch (err: any) {
                  setError(err.message || 'Unable to update user profile.');
                } finally {
                  setSavingUserProfile(false);
                }
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">Account Email</label>
                  <input
                    required
                    type="email"
                    value={userProfileDraft.email}
                    onChange={(e) =>
                      setUserProfileDraft((p) => ({ ...p, email: e.target.value }))
                    }
                    className="glass-input w-full px-3 py-2 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Phone Number</label>
                  <input
                    value={userProfileDraft.phone}
                    onChange={(e) =>
                      setUserProfileDraft((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Role</label>
                  <select
                    value={userProfileDraft.role}
                    onChange={(e) =>
                      setUserProfileDraft((p) => ({ ...p, role: e.target.value as UserRole }))
                    }
                    className="glass-input w-full px-3 py-2 font-mono rounded-xl"
                  >
                    {[
                      'APPLICANT',
                      'REVIEWER',
                      'SCREENING_OFFICER',
                      'FINANCE_OFFICER',
                      'CONTENT_MODERATOR',
                      'SUPER_ADMIN',
                    ].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Assigned Sector Track</label>
                  <input
                    value={userProfileDraft.sectorTrack}
                    onChange={(e) =>
                      setUserProfileDraft((p) => ({ ...p, sectorTrack: e.target.value }))
                    }
                    placeholder="e.g. Agribusiness & Cold-Chain"
                    className="glass-input w-full px-3 py-2 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 bento-glass-subtle rounded-2xl p-3.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userProfileDraft.active}
                    onChange={(e) =>
                      setUserProfileDraft((p) => ({ ...p, active: e.target.checked }))
                    }
                    className="accent-[#0B5335]"
                  />
                  <span>Active Account</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userProfileDraft.emailVerified}
                    onChange={(e) =>
                      setUserProfileDraft((p) => ({ ...p, emailVerified: e.target.checked }))
                    }
                    className="accent-[#0B5335]"
                  />
                  <span>Email Verified</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userProfileDraft.phoneVerified}
                    onChange={(e) =>
                      setUserProfileDraft((p) => ({ ...p, phoneVerified: e.target.checked }))
                    }
                    className="accent-[#0B5335]"
                  />
                  <span>Phone Verified</span>
                </label>
              </div>

              <div className="bento-glass-subtle rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#0D1B17] dark:text-white">
                      Permitted Routes Access
                    </div>
                    <div className="text-[11px] text-[#2F4942] dark:text-stone-400">
                      Leave all unchecked for unrestricted access, or select exact permitted routes.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUserProfileDraft((p) => ({ ...p, allowedRoutes: [] }))}
                    className="btn-secondary !min-h-7 !py-1 !px-2.5 text-[11px] font-mono"
                  >
                    Allow All Routes (Reset)
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  {[
                    '/',
                    '/portal',
                    '/eligibility',
                    '/winners',
                    '/how-it-works',
                    '/business-grant',
                    '/school-grant',
                    '/sponsors',
                    '/sectors',
                    '/faq',
                    '/contact',
                  ].map((rt) => {
                    const checked = userProfileDraft.allowedRoutes.includes(rt);
                    return (
                      <label key={rt} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setUserProfileDraft((p) => ({
                              ...p,
                              allowedRoutes: e.target.checked
                                ? [...p.allowedRoutes, rt]
                                : p.allowedRoutes.filter((x) => x !== rt),
                            }))
                          }
                          className="accent-[#0B5335]"
                        />
                        <span>{rt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUserProfile(null)}
                  className="btn-secondary !min-h-9 !py-2 !px-4 text-xs"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingUserProfile}
                  className="btn-primary !min-h-9 !py-2 !px-5 text-xs"
                >
                  {savingUserProfile ? 'Saving...' : 'Save Profile & Push Live'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {crmUser && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bento-glass border border-[#0B5335]/30 dark:border-emerald-400/30 rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="p-5 border-b border-emerald-950/15 dark:border-emerald-400/20 flex flex-wrap items-center justify-between gap-3 sticky top-0 bento-glass z-10">
              <div>
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#0D1B17] dark:text-white">
                  User Info Dossier &amp; Pre-Drafted Gmail / Support Prompts
                </h3>
                <p className="text-xs font-mono text-[#0B5335] dark:text-emerald-300">
                  #{crmUser.id} · {crmUser.fullName || crmUser.email.split('@')[0]} · {crmUser.email}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyAdminText(
                      formatFullUserDossierText(crmUser),
                      `full dossier for ${crmUser.fullName || crmUser.email}`
                    )
                  }
                  className="btn-secondary !min-h-8 !py-1 !px-3 text-xs whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Full Info
                </button>
                <button
                  type="button"
                  onClick={() => copyAdminText(crmUser.email, 'email address')}
                  className="btn-secondary !min-h-8 !py-1 !px-3 text-xs whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Email
                </button>
                <button
                  type="button"
                  onClick={() => setCrmUser(null)}
                  className="btn-secondary !min-h-8 !py-1 !px-2.5 text-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 text-xs">
              {/* Stored Profile, Location, Application & Bank Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bento-glass-subtle rounded-2xl p-4 space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#92400E] dark:text-amber-300 font-semibold">
                    Identity &amp; Contact
                  </div>
                  <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                    {crmUser.fullName || 'Not provided'}
                    {crmUser.pronoun ? ` (${crmUser.pronoun})` : ''}
                  </div>
                  <div className="font-mono text-[#0B5335] dark:text-emerald-300 break-all">
                    {crmUser.email}
                  </div>
                  <div>Phone: <span className="font-mono">{crmUser.phone || 'None'}</span></div>
                  <div>WhatsApp: <span className="font-mono">{crmUser.whatsappNumber || 'None'}</span></div>
                  <div>Preferred: {crmUser.preferredContact || 'Email / Support'}</div>
                  <div>
                    Location:{' '}
                    {[crmUser.city, crmUser.state, crmUser.country].filter(Boolean).join(', ') ||
                      'Not specified'}
                  </div>
                </div>

                <div className="bento-glass-subtle rounded-2xl p-4 space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#92400E] dark:text-amber-300 font-semibold">
                    Application &amp; Monthly Spot
                  </div>
                  <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                    {crmUser.latestAppId
                      ? `APP-${crmUser.latestAppId} (${crmUser.latestTrack || 'BUSINESS'})`
                      : 'No application started'}
                  </div>
                  <div>
                    Monthly Spot:{' '}
                    <span className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                      {crmUser.latestContestantNumber
                        ? `#${crmUser.latestContestantNumber}`
                        : 'Pending'}
                    </span>{' '}
                    · Tier: {crmUser.latestEntryTier || 'INDIVIDUAL'}
                  </div>
                  <div>Status: <span className="font-mono">{crmUser.latestStatus || 'DRAFT'}</span></div>
                  <div>Payment: <span className="font-mono">{crmUser.latestPaymentStatus || 'UNPAID'}</span></div>
                  <div>Project: {crmUser.latestProjectTitle || 'Not filled yet'}</div>
                  <div>
                    Referrals:{' '}
                    <span className="font-mono font-semibold">
                      {crmUser.referralsCount ?? 0}/50
                    </span>{' '}
                    ({crmUser.referralsRemaining ?? 50} left) · Code:{' '}
                    <span className="font-mono">{crmUser.referralCode || `PAEEGF-${crmUser.id}79`}</span>
                  </div>
                </div>

                <div className="bento-glass-subtle rounded-2xl p-4 space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#92400E] dark:text-amber-300 font-semibold">
                    Venture / School &amp; Payout Bank
                  </div>
                  <div className="font-semibold text-sm text-[#0D1B17] dark:text-white">
                    {crmUser.entityName || 'Not entered yet'}
                  </div>
                  <div>Bank: {crmUser.bankName || 'Not entered'}</div>
                  <div>Account No: <span className="font-mono">{crmUser.bankAccountNumber || 'N/A'}</span></div>
                  <div>Account Name: {crmUser.bankAccountName || 'N/A'}</div>
                  <div>
                    Expected Grant:{' '}
                    <span className="font-mono">
                      {crmUser.latestExpectedGrantAmount
                        ? `₦${crmUser.latestExpectedGrantAmount.toLocaleString()}`
                        : 'Standard scaled grant'}
                    </span>
                  </div>
                  <div>
                    Joined:{' '}
                    {crmUser.createdAt
                      ? new Date(crmUser.createdAt).toLocaleString()
                      : 'Seeded record'}
                  </div>
                </div>
              </div>

              {/* Pre-Drafted Prompts Selector + Copy / Gmail / Support Actions */}
              <div className="bento-glass-subtle rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-serif text-base font-semibold text-[#0D1B17] dark:text-white">
                      Pre-Drafted Prompts for Gmail &amp; Support
                    </div>
                    <p className="text-[11px] text-[#2F4942] dark:text-stone-300">
                      Choose a situation below to auto-fill this applicant&apos;s details, then copy/paste into Gmail, open Gmail directly, or post straight to their Support Chat or Portal Messages.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {buildAdminUserPrompts(crmUser, settingsMap).map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        setCrmPromptKey(p.key);
                        setCrmSubject(p.subject);
                        setCrmBody(p.body);
                      }}
                      className={`px-3 py-1.5 rounded-xl font-medium border transition-colors cursor-pointer ${
                        crmPromptKey === p.key
                          ? 'bg-[#0B5335] text-white border-[#073B25] dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300'
                          : 'bg-white/60 dark:bg-white/5 border-emerald-950/15 dark:border-emerald-400/20 text-[#2F4942] dark:text-stone-200 hover:border-[#0B5335]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block font-medium mb-1">Email / Notice Subject</label>
                    <input
                      value={crmSubject}
                      onChange={(e) => setCrmSubject(e.target.value)}
                      className="glass-input w-full px-3 py-2 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Pre-Drafted Message (Editable)</label>
                    <textarea
                      rows={7}
                      value={crmBody}
                      onChange={(e) => setCrmBody(e.target.value)}
                      className="glass-input w-full px-3 py-2 rounded-xl leading-relaxed"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyAdminText(crmBody, 'pre-drafted message body')}
                    className="btn-secondary !min-h-9 !py-2 !px-3.5 text-xs whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Message
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyAdminText(
                        `To: ${crmUser.email}\nSubject: ${crmSubject}\n\n${crmBody}`,
                        'subject + message'
                      )
                    }
                    className="btn-secondary !min-h-9 !py-2 !px-3.5 text-xs whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Subject &amp; Message
                  </button>
                  <button
                    type="button"
                    onClick={() => openGmailComposeWindow(crmUser.email, crmSubject, crmBody)}
                    className="btn-amber !min-h-9 !py-2 !px-4 text-xs whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open in Gmail
                  </button>
                  <button
                    type="button"
                    disabled={crmActionBusy || !crmBody.trim()}
                    onClick={async () => {
                      setCrmActionBusy(true);
                      setError(null);
                      try {
                        await apiFetch('/api/admin/chat/reply', {
                          method: 'POST',
                          body: JSON.stringify({
                            threadKey: `user:${crmUser.id}`,
                            messageText: crmBody.trim(),
                            collapseAfter: false,
                          }),
                        });
                        setFeedback(
                          `Posted pre-drafted message directly to Support Chat for ${crmUser.email}.`
                        );
                        await loadAll();
                      } catch (err: any) {
                        setError(err?.message || 'Unable to post message to support chat.');
                      } finally {
                        setCrmActionBusy(false);
                      }
                    }}
                    className="btn-primary !min-h-9 !py-2 !px-4 text-xs whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Send to User Support Chat
                  </button>
                  <button
                    type="button"
                    disabled={crmActionBusy || !crmSubject.trim() || !crmBody.trim()}
                    onClick={async () => {
                      setCrmActionBusy(true);
                      setError(null);
                      try {
                        const chosenPrompt = buildAdminUserPrompts(crmUser, settingsMap).find(
                          (p) => p.key === crmPromptKey
                        );
                        await apiFetch('/api/admin/outbox/compose', {
                          method: 'POST',
                          body: JSON.stringify({
                            recipientEmail: crmUser.email,
                            category: chosenPrompt?.category || 'ADMIN_NOTICE',
                            subject: crmSubject.trim(),
                            bodyText: crmBody.trim(),
                          }),
                        });
                        setFeedback(
                          `Sent official portal message & email record to ${crmUser.email}.`
                        );
                        await loadAll();
                      } catch (err: any) {
                        setError(err?.message || 'Unable to send portal message.');
                      } finally {
                        setCrmActionBusy(false);
                      }
                    }}
                    className="btn-secondary !min-h-9 !py-2 !px-4 text-xs whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" /> Send to Portal Messages
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingPayment && (
        <EditPaymentModal
          payment={editingPayment}
          clearingConfig={activeClearingConfig}
          onClose={() => setEditingPayment(null)}
          onSaved={async (msg) => {
            setFeedback(msg);
            await loadAll();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      {creatingPayment && (
        <CreatePaymentModal
          applications={rawApps}
          clearingConfig={activeClearingConfig}
          onClose={() => setCreatingPayment(false)}
          onCreated={async (msg) => {
            setFeedback(msg);
            await loadAll();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}


import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  HeartHandshake,
  Lightbulb,
  Lock,
  Mail,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api.ts';
import {
  calculateTeamGrantAllocation,
  defaultPaymentClearingConfig,
  fees as feeDefaults,
  generateDeterministicAccountNumber,
  policy as policyDefaults,
  programme as foundationInfo,
  sectors,
  simNow,
  slots as slotDefaults,
  TeamScopeKey,
  virtualBank,
} from '../lib/sim/config.ts';
import {
  ApplicantProfile,
  ApplicationRecord,
  AuthUser,
  CorporateEntity,
  Cycle,
  EligibilitySeedData,
  EntryTier,
  FormRulesSetting,
  MonthlyCohortStatus,
  OfficialReceipt,
  PaymentClearingConfig,
  PriorityCategory,
  ReferralSummary,
  SecondChanceRecord,
  TrackType,
} from '../types.ts';
import { FeedbackMessage, FeedbackToast, playSubmissionChime } from './FeedbackToast.tsx';
import { ReceiptModal } from './ReceiptModal.tsx';
import { ResilientImage } from './ResilientImage.tsx';
import { getCycleCountdown } from './TrustBar.tsx';

function formatAppStatus(s?: string | null) {
  switch (s) {
    case 'DRAFT':
      return 'Saved Draft';
    case 'SUBMITTED':
      return 'Submitted';
    case 'PAYMENT_PENDING':
      return 'Payment Under Review';
    case 'PASSED_SCREENING':
      return 'Approved for Next Stage';
    case 'SHORTLISTED':
      return 'Shortlisted';
    case 'PAID':
      return 'Published & Confirmed';
    case 'SELECTED':
      return 'Selected Winner';
    case 'SECOND_CHANCE':
      return 'Second-Chance Eligible';
    case 'ELIGIBILITY_FAILED':
      return 'Needs Update';
    case 'PAYMENT_EXPIRED':
      return 'Window Expired';
    default:
      return s ? s.replace(/_/g, ' ') : 'In Progress';
  }
}

function formatPayStatus(s?: string | null) {
  switch (s) {
    case 'UNPAID':
      return 'Not Yet Paid';
    case 'PENDING':
      return 'Under Review';
    case 'PAID':
    case 'PAID_OVERPAID':
      return 'Confirmed';
    case 'UNDERPAID':
      return 'Partial Amount';
    case 'REFUNDED':
      return 'Refunded';
    default:
      return s ? s.replace(/_/g, ' ') : 'Pending';
  }
}

function formatPayoutStage(s?: string | null) {
  switch (s) {
    case 'COMPLETED':
      return 'Completed';
    case 'VERIFIED':
      return 'Verified';
    case 'PROCESSING':
      return 'Processing';
    case 'NOT_STARTED':
    default:
      return 'Awaiting Verification';
  }
}

function formatDocType(t?: string | null) {
  switch (t) {
    case 'CAC_CERTIFICATE':
      return 'Registration Document';
    case 'TAX_CLEARANCE':
      return 'Tax Document';
    case 'PROOF_OF_ENROLMENT':
      return 'School Letter / ID';
    case 'FINANCIAL_STATEMENT':
      return 'Supporting Summary';
    default:
      return t ? t.replace(/_/g, ' ') : 'Document';
  }
}

function formatEntryTier(tier?: string | null) {
  return tier === 'TEAM' ? 'Team (4–10 Members)' : 'Individual Entry';
}

function formatMethodLabel(code?: string | null) {
  return code ? code.replace(/_/g, ' ') : 'Bank Transfer';
}

interface ApplicantWorkspaceProps {
  user: AuthUser;
  cycles: Cycle[];
  africanCountries: string[];
  paymentConfig?: PaymentClearingConfig;
  formRules?: FormRulesSetting;
  supportEmail?: string;
  initialVerificationToken?: string;
  eligibilitySeed?: EligibilitySeedData | null;
  monthlyCohort?: MonthlyCohortStatus;
  targetSection?: string | null;
  onConsumeTargetSection?: () => void;
  realtimeTick?: number;
  onUserUpdated: (user: AuthUser) => void;
  onOpenOutbox: () => void;
}

interface BudgetRow {
  category: string;
  description: string;
  amount: number;
}

interface PriorFundingRow {
  amount: number;
  source: string;
  year: string;
}

interface TeamMemberRow {
  name: string;
  role: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACTOR';
}

interface DisclosureField {
  answer: 'NO' | 'YES';
  explanation: string;
}

interface WizardAnswers {
  sector: string;
  projectTitle: string;
  priorityCategory: PriorityCategory;
  priorityStory: string;
  acceptedTermsStep1: boolean;
  expectedGrantAmount: number;
  entryTier: EntryTier;
  skippedItems: string[];
  teamEntry: {
    memberCount: number;
    scopeMode: TeamScopeKey;
    members: Array<{ name: string; role: string; email?: string; phone?: string }>;
  };
  identity: {
    fullName: string;
    pronoun: 'He / Him' | 'She / Her' | 'Rather not say' | '';
    dob: string;
    nationality: string;
    country: string;
    state: string;
    city: string;
    phone: string;
    email: string;
    idType: string;
    idNumber: string;
    applicantType: TrackType;
  };
  entity: {
    legalName: string;
    rcNumber: string;
    smedanNumber: string;
    tin: string;
    registrationDate: string;
    registeredAddress: string;
    operationalAddress: string;
    bankName: string;
    bankAccountName: string;
    bankAccountNumber: string;
    accountNameMatchesEntity: boolean;
  };
  businessAsk: {
    sector: string;
    description100: string;
    problemAndEvidence: string;
    differentiation: string;
    fundingAmountRequested: number;
    budgetItems: BudgetRow[];
    whatFundsUnlock: string;
    milestonePlan12Months: string;
    impactIndicators: [string, string, string];
    revenueModel: string;
    last12MonthsRevenue: number;
  };
  schoolRegistration: {
    institutionName: string;
    studentId: string;
    level: string;
    course: string;
    expectedGraduation: string;
    refereeName: string;
    refereeContact: string;
    projectSummary: string;
    budgetItems: BudgetRow[];
  };
  traction: {
    activeCustomers90Days: number;
    lastFinancialYearRevenue: number;
    monthlyBurn: number;
    runwayMonths: number;
    priorFunding: PriorFundingRow[];
  };
  team: {
    founderName: string;
    founderRole: string;
    founderExperience100: string;
    members: TeamMemberRow[];
    fullTimeCount: number;
    partTimeCount: number;
    contractorCount: number;
    statedSkillGap: string;
    legalSignatory: string;
  };
  riskCompliance: {
    disclosures: {
      sanctionsOrLitigation: DisclosureField;
      insolvencyOrBankruptcy: DisclosureField;
      relatedPartyOverlap: DisclosureField;
      taxArrears: DisclosureField;
    };
    consentChecks: {
      auditInspection: boolean;
      duplicateCheckConsent: boolean;
      privacyCharterConsent: boolean;
    };
  };
  declarations: {
    truthfulInformation: boolean;
    corporateAccountOnly: boolean;
    oneEntryPerCycle: boolean;
    postScreeningFeeRule: boolean;
    typedSignature: string;
    declarationDate: string;
  };
}

function createInitialAnswers(
  user: AuthUser,
  seed?: EligibilitySeedData | null
): WizardAnswers {
  const defaultCountry = seed?.country || 'Nigeria';
  const defaultTrack: TrackType = seed?.track || 'BUSINESS';
  const defaultDob = seed?.dob || '1992-05-15';
  const todayStr = simNow().toISOString().slice(0, 10);

  return {
    sector: sectors[0].name,
    projectTitle: '',
    priorityCategory: 'STANDARD',
    priorityStory: '',
    acceptedTermsStep1: false,
    expectedGrantAmount: feeDefaults.individualReward,
    entryTier: 'INDIVIDUAL',
    skippedItems: [],
    teamEntry: {
      memberCount: 4,
      scopeMode: 'PER_MEMBER_STEP',
      members: [
        { name: '', role: 'Team Lead / Signatory', email: user.email, phone: user.phone || '' },
        { name: '', role: 'Co-Founder / Operations', email: '', phone: '' },
        { name: '', role: 'Technical / Finance Member', email: '', phone: '' },
        { name: '', role: 'Field / Growth Member', email: '', phone: '' },
      ],
    },
    identity: {
      fullName: user.fullName || '',
      pronoun: '',
      dob: defaultDob,
      nationality: defaultCountry,
      country: defaultCountry,
      state: '',
      city: '',
      phone: user.phone || '',
      email: user.email,
      idType: 'NIN',
      idNumber: '',
      applicantType: defaultTrack,
    },
    entity: {
      legalName: '',
      rcNumber: '',
      smedanNumber: '',
      tin: '',
      registrationDate: '2022-01-15',
      registeredAddress: '',
      operationalAddress: '',
      bankName: '',
      bankAccountName: '',
      bankAccountNumber: '',
      accountNameMatchesEntity: false,
    },
    businessAsk: {
      sector: sectors[0].name,
      description100: '',
      problemAndEvidence: '',
      differentiation: '',
      fundingAmountRequested: 5000000,
      budgetItems: [{ category: 'Equipment', description: '', amount: 0 }],
      whatFundsUnlock: '',
      milestonePlan12Months: '',
      impactIndicators: ['', '', ''],
      revenueModel: '',
      last12MonthsRevenue: 0,
    },
    schoolRegistration: {
      institutionName: '',
      studentId: '',
      level: 'Undergraduate Year 3',
      course: '',
      expectedGraduation: '2027-07-01',
      refereeName: '',
      refereeContact: '',
      projectSummary: '',
      budgetItems: [{ category: 'Lab Equipment', description: '', amount: 0 }],
    },
    traction: {
      activeCustomers90Days: 0,
      lastFinancialYearRevenue: 0,
      monthlyBurn: 0,
      runwayMonths: 6,
      priorFunding: [{ amount: 0, source: '', year: '2025' }],
    },
    team: {
      founderName: '',
      founderRole: defaultTrack === 'SCHOOL' ? 'Student Lead' : 'Founder / CEO',
      founderExperience100: '',
      members: [{ name: '', role: '', employmentType: 'FULL_TIME' }],
      fullTimeCount: 1,
      partTimeCount: 0,
      contractorCount: 0,
      statedSkillGap: '',
      legalSignatory: '',
    },
    riskCompliance: {
      disclosures: {
        sanctionsOrLitigation: { answer: 'NO', explanation: '' },
        insolvencyOrBankruptcy: { answer: 'NO', explanation: '' },
        relatedPartyOverlap: { answer: 'NO', explanation: '' },
        taxArrears: { answer: 'NO', explanation: '' },
      },
      consentChecks: {
        auditInspection: false,
        duplicateCheckConsent: false,
        privacyCharterConsent: false,
      },
    },
    declarations: {
      truthfulInformation: false,
      corporateAccountOnly: false,
      oneEntryPerCycle: false,
      postScreeningFeeRule: false,
      typedSignature: '',
      declarationDate: todayStr,
    },
  };
}

function mergeAnswers(base: WizardAnswers, saved: Record<string, any> | undefined): WizardAnswers {
  if (!saved || typeof saved !== 'object') return base;
  const mergedMembers = Array.isArray(saved.teamEntry?.members) && saved.teamEntry.members.length > 0
    ? saved.teamEntry.members
    : base.teamEntry.members;
  return {
    ...base,
    sector: saved.sector || saved.businessAsk?.sector || base.sector,
    projectTitle: saved.projectTitle || base.projectTitle,
    priorityCategory: saved.priorityCategory || base.priorityCategory,
    priorityStory: saved.priorityStory || base.priorityStory,
    acceptedTermsStep1: Boolean(saved.acceptedTermsStep1 ?? saved.declarations?.truthfulInformation),
    expectedGrantAmount: Number(saved.expectedGrantAmount) || base.expectedGrantAmount,
    entryTier: saved.entryTier === 'TEAM' ? 'TEAM' : base.entryTier,
    skippedItems: Array.isArray(saved.skippedItems) ? saved.skippedItems : base.skippedItems,
    teamEntry: {
      memberCount: Math.min(10, Math.max(4, Number(saved.teamEntry?.memberCount || base.teamEntry.memberCount))),
      scopeMode: (['PER_MEMBER_STEP', 'SHARED_POOL', 'REGIONAL_SCALE'].includes(String(saved.teamEntry?.scopeMode))
        ? saved.teamEntry.scopeMode
        : base.teamEntry.scopeMode) as TeamScopeKey,
      members: mergedMembers,
    },
    identity: { ...base.identity, ...(saved.identity || {}) },
    entity: { ...base.entity, ...(saved.entity || {}) },
    businessAsk: {
      ...base.businessAsk,
      ...(saved.businessAsk || {}),
      budgetItems:
        Array.isArray(saved.businessAsk?.budgetItems) && saved.businessAsk.budgetItems.length > 0
          ? saved.businessAsk.budgetItems
          : base.businessAsk.budgetItems,
      impactIndicators:
        Array.isArray(saved.businessAsk?.impactIndicators) &&
        saved.businessAsk.impactIndicators.length === 3
          ? saved.businessAsk.impactIndicators
          : base.businessAsk.impactIndicators,
    },
    schoolRegistration: {
      ...base.schoolRegistration,
      ...(saved.schoolRegistration || {}),
      budgetItems:
        Array.isArray(saved.schoolRegistration?.budgetItems) &&
        saved.schoolRegistration.budgetItems.length > 0
          ? saved.schoolRegistration.budgetItems
          : base.schoolRegistration.budgetItems,
    },
    traction: {
      ...base.traction,
      ...(saved.traction || {}),
      priorFunding:
        Array.isArray(saved.traction?.priorFunding) && saved.traction.priorFunding.length > 0
          ? saved.traction.priorFunding
          : base.traction.priorFunding,
    },
    team: {
      ...base.team,
      ...(saved.team || {}),
      members:
        Array.isArray(saved.team?.members) && saved.team.members.length > 0
          ? saved.team.members
          : base.team.members,
    },
    riskCompliance: {
      disclosures: {
        sanctionsOrLitigation: {
          ...base.riskCompliance.disclosures.sanctionsOrLitigation,
          ...(saved.riskCompliance?.disclosures?.sanctionsOrLitigation || {}),
        },
        insolvencyOrBankruptcy: {
          ...base.riskCompliance.disclosures.insolvencyOrBankruptcy,
          ...(saved.riskCompliance?.disclosures?.insolvencyOrBankruptcy || {}),
        },
        relatedPartyOverlap: {
          ...base.riskCompliance.disclosures.relatedPartyOverlap,
          ...(saved.riskCompliance?.disclosures?.relatedPartyOverlap || {}),
        },
        taxArrears: {
          ...base.riskCompliance.disclosures.taxArrears,
          ...(saved.riskCompliance?.disclosures?.taxArrears || {}),
        },
      },
      consentChecks: {
        ...base.riskCompliance.consentChecks,
        ...(saved.riskCompliance?.consentChecks || {}),
      },
    },
    declarations: { ...base.declarations, ...(saved.declarations || {}) },
  };
}

function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function FifteenMinTimer({
  expiresAtIso,
  onExpire,
}: {
  expiresAtIso: string | null | undefined;
  onExpire?: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    expiresAtIso ? Math.max(0, new Date(expiresAtIso).getTime() - simNow().getTime()) : 0
  );

  useEffect(() => {
    if (!expiresAtIso) {
      setRemainingMs(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, new Date(expiresAtIso).getTime() - simNow().getTime());
      setRemainingMs(diff);
      if (diff === 0 && onExpire) onExpire();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAtIso, onExpire]);

  if (!expiresAtIso) return null;
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return (
    <span
      className={`font-mono text-sm font-bold tabular-nums ${
        remainingMs === 0 ? 'text-red-700 dark:text-red-300' : 'text-[#0B5335] dark:text-emerald-300'
      }`}
    >
      {remainingMs === 0
        ? '00:00 EXPIRED'
        : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} remaining`}
    </span>
  );
}

function PaymentDeadlineTimer({ deadlineIso }: { deadlineIso: string | null | undefined }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!deadlineIso) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [deadlineIso]);
  if (!deadlineIso) return <span className="font-mono text-xs">Active Window</span>;
  const cd = getCycleCountdown(deadlineIso);
  return (
    <span
      className={`font-mono text-xs font-semibold tabular-nums ${
        cd.expired ? 'text-red-700 dark:text-red-300' : 'text-[#0B5335] dark:text-emerald-300'
      }`}
    >
      {cd.expired
        ? 'Window Elapsed'
        : `${cd.days}d ${cd.hours}h ${cd.minutes}m ${cd.seconds}s left`}
    </span>
  );
}

const RESUBMISSION_TIPS: Record<number, { start: string; continue: string }> = {
  1: {
    start: 'Confirm your full name, how you wish to be called, and a quick personal or community resilience note if you qualify for Priority Inclusion.',
    continue: 'If entering as a Team (4–10 members), assign distinct operational roles so reviewers see balanced execution capacity.',
  },
  2: {
    start: 'Verify your venture or school name and bank payout digits have zero typos before proceeding.',
    continue: 'Optional RC/TIN or student ID numbers can be added anytime inside the collapsible extra-details panel.',
  },
  3: {
    start: 'Open your 50+ word story with a measurable outcome: "[Venture/Project] delivers [Product/Skill] to [Target Group], solving [Challenge]."',
    continue: 'Mention how the grant award expands capacity or equips learners in clear, plain everyday language.',
  },
  4: {
    start: 'Confirm your lead contact details and optionally attach any clear PDF/JPG certificate, ID, or school enrolment slip.',
    continue: 'No worries if a document is not handy right now—skipping keeps it noted cleanly so you can upload later.',
  },
  5: {
    start: 'Verify your typed signature matches your Step 1 Full Name and review any skipped optional items before payment.',
    continue: 'Once confirmed, advance to Step 6 to draw your random Contestant # (1–200) inside the 15-minute payment instruction box.',
  },
};

export function ApplicantWorkspace({
  user,
  cycles,
  africanCountries,
  paymentConfig,
  formRules,
  supportEmail,
  initialVerificationToken,
  eligibilitySeed,
  monthlyCohort,
  targetSection,
  onConsumeTargetSection,
  realtimeTick,
  onUserUpdated,
  onOpenOutbox,
}: ApplicantWorkspaceProps) {
  const [profile, setProfile] = useState<ApplicantProfile | null>(null);
  const [entities, setEntities] = useState<CorporateEntity[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [secondChances, setSecondChances] = useState<SecondChanceRecord[]>([]);
  const [confirmingScId, setConfirmingScId] = useState<number | null>(null);
  const [refreshNotes, setRefreshNotes] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  // Email Verification & Dashboard Avatar
  const [verificationToken, setVerificationToken] = useState(initialVerificationToken || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Referrals & 50-Nomination Cohort Hub
  const [referralSummary, setReferralSummary] = useState<ReferralSummary | null>(null);
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeEmail, setNomineeEmail] = useState('');
  const [nomineeNote, setNomineeNote] = useState('');
  const [sendingReferral, setSendingReferral] = useState(false);

  // Editable Payout Bank Modal / Inline Editor
  const [editingBankAppId, setEditingBankAppId] = useState<number | null>(null);
  const [bankForm, setBankForm] = useState({
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    expectedGrantAmount: 5000000,
  });
  const [savingBank, setSavingBank] = useState(false);

  // Section Scroll Refs for Notification Deep-Linking
  const wizardSectionRef = useRef<HTMLElement | null>(null);
  const referralSectionRef = useRef<HTMLElement | null>(null);
  const ledgerSectionRef = useRef<HTMLElement | null>(null);

  // Congratulatory Post-Submission & Payment-Wait Banner
  const [submittedCongratsApp, setSubmittedCongratsApp] = useState<ApplicationRecord | null>(null);
  const [paymentWaitNotice, setPaymentWaitNotice] = useState<{
    title: string;
    message: string;
    appId: number;
    referralsRemaining: number;
  } | null>(null);

  // Wizard State (8 sections + 20s Autosave)
  const openCycles = useMemo(() => cycles.filter((c) => c.status === 'OPEN'), [cycles]);
  const [selectedCycleId, setSelectedCycleId] = useState<number>(openCycles[0]?.id || cycles[0]?.id || 0);
  const [track, setTrack] = useState<TrackType>(eligibilitySeed?.track || 'BUSINESS');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [answers, setAnswers] = useState<WizardAnswers>(() =>
    createInitialAnswers(user, eligibilitySeed)
  );
  const [savingDraft, setSavingDraft] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [submittingApp, setSubmittingApp] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docTypeSelect, setDocTypeSelect] = useState('CAC_CERTIFICATE');

  // 15-Minute Pre-Submission Payment Box, Proof Upload & Reroll State
  const [paymentBoxState, setPaymentBoxState] = useState<{
    applicationId: number;
    contestantNumber: number;
    referenceId: string;
    expiresAt: string;
    expectedAmount: number;
    currency: string;
    bankName: string;
    accountName: string;
    accountNumber: string;
    swiftOrRouting?: string;
    methodCode: string;
    expired: boolean;
  } | null>(null);
  const [openingPayBox, setOpeningPayBox] = useState(false);
  const [paymentRemark, setPaymentRemark] = useState('');
  const [paymentReceiptFile, setPaymentReceiptFile] = useState<{
    fileName: string;
    mimeType: string;
    base64Data: string;
  } | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [rerollingAppId, setRerollingAppId] = useState<number | null>(null);

  // Direct Treasury Clearing & Receipt State
  const [settlingPay, setSettlingPay] = useState(false);
  const [selectedMethodByApp, setSelectedMethodByApp] = useState<Record<number, string>>({});
  const [activeReceipt, setActiveReceipt] = useState<OfficialReceipt | null>(null);

  const liveSupportEmail = supportEmail || foundationInfo.officialEmail;
  const clearingConfig = paymentConfig || defaultPaymentClearingConfig;
  const activePaymentOptions = useMemo(
    () => clearingConfig.paymentOptions.filter((opt) => opt.active),
    [clearingConfig]
  );
  const activeRotatingAccounts = useMemo(
    () => clearingConfig.rotatingAccounts.filter((acc) => acc.active),
    [clearingConfig]
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const activeCycle = useMemo(
    () => cycles.find((c) => c.id === selectedCycleId) || openCycles[0] || cycles[0] || null,
    [openCycles, cycles, selectedCycleId]
  );

  const isSelectedCycleClosed = Boolean(
    activeCycle &&
      (activeCycle.status !== 'OPEN' || simNow().getTime() > new Date(activeCycle.closeAt).getTime())
  );

  const currentApp = useMemo(
    () => applications.find((a) => a.cycleId === selectedCycleId && a.track === track) || null,
    [applications, selectedCycleId, track]
  );

  const isStatusLocked = Boolean(currentApp && currentApp.status !== 'DRAFT');
  const isLocked = isStatusLocked || isSelectedCycleClosed;

  const loadOverview = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [data, refData] = await Promise.all([
        apiFetch<{
          profile: ApplicantProfile | null;
          entities: CorporateEntity[];
          applications: ApplicationRecord[];
          secondChances?: SecondChanceRecord[];
        }>('/api/applicant/overview'),
        apiFetch<ReferralSummary>('/api/referrals/my').catch(() => null),
      ]);

      setProfile(data.profile);
      setEntities(data.entities);
      setApplications(data.applications);
      setSecondChances(data.secondChances || []);
      if (refData) setReferralSummary(refData);

      const firstNonDraft = data.applications[0];
      const existingDraft =
        data.applications.find((a) => a.status === 'DRAFT') ||
        data.applications.find((a) => a.track === track) ||
        firstNonDraft;

      if (existingDraft) {
        setSelectedCycleId(existingDraft.cycleId);
        setTrack(existingDraft.track);
        setAnswers((prev) =>
          mergeAnswers(prev, {
            ...existingDraft.answersJson,
            entryTier: existingDraft.entryTier || existingDraft.answersJson?.entryTier,
            teamEntry: {
              ...(existingDraft.answersJson?.teamEntry || {}),
              memberCount: existingDraft.teamMemberCount || existingDraft.answersJson?.teamEntry?.memberCount,
              members:
                Array.isArray(existingDraft.teamMembersJson) && existingDraft.teamMembersJson.length > 0
                  ? existingDraft.teamMembersJson
                  : existingDraft.answersJson?.teamEntry?.members,
            },
            priorityCategory:
              existingDraft.priorityCategory || existingDraft.answersJson?.priorityCategory,
            priorityStory:
              existingDraft.priorityStory || existingDraft.answersJson?.priorityStory,
            expectedGrantAmount:
              existingDraft.expectedGrantAmount ||
              existingDraft.answersJson?.expectedGrantAmount,
          })
        );
        if (
          existingDraft.contestantNumber &&
          existingDraft.paymentBoxExpiresAt &&
          existingDraft.paymentStatus !== 'PAID'
        ) {
          const pendingPay = existingDraft.payments?.find((p) => p.status === 'PENDING');
          const matchedAcct =
            activeRotatingAccounts.find(
              (a) => a.accountNumber === existingDraft.virtualAccountNumber
            ) || activeRotatingAccounts[0];
          const isExpired =
            simNow().getTime() > new Date(existingDraft.paymentBoxExpiresAt).getTime();
          setPaymentBoxState({
            applicationId: existingDraft.id,
            contestantNumber: existingDraft.contestantNumber,
            referenceId:
              pendingPay?.gatewayReference ||
              `PAEEGF-C${existingDraft.cycleId}-N${String(existingDraft.contestantNumber).padStart(3, '0')}`,
            expiresAt: existingDraft.paymentBoxExpiresAt,
            expectedAmount:
              pendingPay?.expectedAmount ||
              (existingDraft.entryTier === 'TEAM' ? feeDefaults.team : feeDefaults.individual),
            currency: pendingPay?.currency || feeDefaults.currency,
            bankName: existingDraft.virtualBankName || matchedAcct?.bankName || virtualBank.name,
            accountName: matchedAcct?.accountName || foundationInfo.paymentAccountName,
            accountNumber:
              existingDraft.virtualAccountNumber ||
              matchedAcct?.accountNumber ||
              generateDeterministicAccountNumber(existingDraft.id),
            swiftOrRouting: matchedAcct?.swiftOrRouting,
            methodCode:
              existingDraft.assignedPaymentMethod ||
              matchedAcct?.methodCode ||
              'CORPORATE_BANK_TRANSFER',
            expired: isExpired,
          });
        }
      } else if (data.profile) {
        setAnswers((prev) => ({
          ...prev,
          identity: {
            ...prev.identity,
            fullName: data.profile!.fullName,
            dob: data.profile!.dob,
            nationality: data.profile!.nationality,
            country: data.profile!.country,
            state: data.profile!.state,
            city: data.profile!.city,
            idType: data.profile!.idType,
            idNumber: data.profile!.idNumber,
            applicantType: data.profile!.applicantType,
          },
        }));
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [activeRotatingAccounts, track]);

  useEffect(() => {
    loadOverview(true);
  }, [loadOverview]);

  useEffect(() => {
    if (realtimeTick && realtimeTick > 0) {
      loadOverview(false);
    }
  }, [realtimeTick, loadOverview]);

  useEffect(() => {
    if (!targetSection) return;
    if (targetSection === 'kyc') {
      setActiveStep(1);
      wizardSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (targetSection === 'wizard') {
      wizardSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (targetSection === 'payment') {
      setActiveStep(6);
      wizardSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (targetSection === 'referrals') {
      referralSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (targetSection === 'overview') {
      ledgerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    onConsumeTargetSection?.();
  }, [targetSection, onConsumeTargetSection]);

  useEffect(() => {
    if (!selectedCycleId && (openCycles[0]?.id || cycles[0]?.id)) {
      setSelectedCycleId(openCycles[0]?.id || cycles[0]?.id || 0);
    }
  }, [openCycles, cycles, selectedCycleId]);

  useEffect(() => {
    setDocTypeSelect(track === 'SCHOOL' ? 'PROOF_OF_ENROLMENT' : 'CAC_CERTIFICATE');
  }, [track]);

  useEffect(() => {
    if (!editingBankAppId) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingBankAppId(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [editingBankAppId]);

  const saveDraftNow = useCallback(
    async (silent = true) => {
      if (!selectedCycleId || isLocked) return null;
      if (!silent) setSavingDraft(true);
      try {
        const cur = answersRef.current;
        const computedTeamAlloc =
          cur.entryTier === 'TEAM'
            ? calculateTeamGrantAllocation(cur.teamEntry.memberCount, cur.teamEntry.scopeMode)
            : null;
        const effectiveExpectedGrant =
          cur.entryTier === 'TEAM' && computedTeamAlloc
            ? computedTeamAlloc.totalGrantAmount
            : cur.expectedGrantAmount || feeDefaults.individualReward;

        const res = await apiFetch<{
          application: ApplicationRecord;
          completenessScore: number;
          savedAt: string;
        }>('/api/applications/draft', {
          method: 'PUT',
          body: JSON.stringify({
            cycleId: selectedCycleId,
            track,
            entryTier: cur.entryTier,
            teamMemberCount: cur.entryTier === 'TEAM' ? cur.teamEntry.memberCount : 1,
            teamMembersJson: cur.entryTier === 'TEAM' ? cur.teamEntry.members : [],
            teamScopeMode: cur.teamEntry.scopeMode,
            priorityCategory: cur.priorityCategory,
            priorityStory: cur.priorityStory,
            expectedGrantAmount: effectiveExpectedGrant,
            answersJson: {
              ...cur,
              expectedGrantAmount: effectiveExpectedGrant,
              sector: track === 'BUSINESS' ? cur.businessAsk.sector : cur.sector,
            },
          }),
        });

        setLastSavedAt(res.savedAt);
        setApplications((prev) => {
          const idx = prev.findIndex((a) => a.id === res.application.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = {
              ...copy[idx],
              ...res.application,
              documents: copy[idx].documents,
              payments: copy[idx].payments,
            };
            return copy;
          }
          return [res.application, ...prev];
        });
        if (!silent) {
          setFeedback({ type: 'ok', text: `Draft saved (${res.completenessScore}% complete).` });
        }
        return res.application;
      } catch (err: any) {
        if (!silent) setFeedback({ type: 'err', text: err.message });
        return null;
      } finally {
        if (!silent) setSavingDraft(false);
      }
    },
    [selectedCycleId, track, isLocked]
  );

  // Automatic 20-second draft autosave
  useEffect(() => {
    if (loading || isLocked || !selectedCycleId) return;
    const timer = window.setInterval(() => {
      saveDraftNow(true);
    }, 20000);
    return () => window.clearInterval(timer);
  }, [loading, isLocked, selectedCycleId, saveDraftNow]);

  // Verification Handlers
  async function handleVerifyEmailOutboxLink() {
    setFeedback(null);
    try {
      let tokenToUse = verificationToken;
      if (!tokenToUse) {
        const resend = await apiFetch<{ verificationToken?: string }>('/api/auth/resend-email', {
          method: 'POST',
        });
        tokenToUse = resend.verificationToken || '';
        setVerificationToken(tokenToUse);
      }
      await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token: tokenToUse }),
      });
      onUserUpdated({ ...user, emailVerified: true });
      setFeedback({ type: 'ok', text: 'Email address verified via your Messages & Receipts link.' });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  }

  async function handleResendVerificationOutbox() {
    setFeedback(null);
    try {
      const res = await apiFetch<{ verificationToken?: string }>('/api/auth/resend-email', {
        method: 'POST',
      });
      if (res.verificationToken) setVerificationToken(res.verificationToken);
      setFeedback({
        type: 'ok',
        text: 'A fresh email verification link has been sent to your Messages & Receipts drawer.',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'Profile image exceeds 3MB limit.' });
      return;
    }
    setUploadingAvatar(true);
    setFeedback(null);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch<{ avatarUrl: string; user: AuthUser }>('/api/user/avatar', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, base64Data }),
      });
      onUserUpdated(res.user);
      setFeedback({ type: 'ok', text: 'Dashboard portrait photo updated and synced across devices.' });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Unable to upload profile image.' });
    } finally {
      setUploadingAvatar(false);
    }
  }

  const minStoryWords = formRules?.minStoryWords ?? 50;

  function markSkipped(label: string, advanceToStep?: number) {
    setAnswers((prev) => {
      const nextSkipped = prev.skippedItems.includes(label)
        ? prev.skippedItems
        : [...prev.skippedItems, label];
      return { ...prev, skippedItems: nextSkipped };
    });
    setFeedback({ type: 'info', text: `Skipped "${label}" — saved to your Skipped Items list so you can revisit anytime.` });
    if (advanceToStep) {
      setActiveStep(advanceToStep);
      if (!isLocked) {
        saveDraftNow(true);
      }
    }
  }

  function clearSkipped(label: string) {
    setAnswers((prev) => ({
      ...prev,
      skippedItems: prev.skippedItems.filter((item) => item !== label),
    }));
  }

  function validateStepForNext(step: number): string | null {
    if (isLocked) return null;
    if (step === 1) {
      if (!answers.acceptedTermsStep1) {
        return 'Please accept the Terms, Conditions & Monthly Grant Rules in Step 1 before continuing.';
      }
      if (!answers.identity.pronoun) {
        return 'Please choose how you wish to be called (He / Him, She / Her, or Rather not say).';
      }
      if (
        !answers.identity.fullName.trim() ||
        !answers.identity.country.trim() ||
        !answers.identity.phone.trim() ||
        !answers.identity.email.trim()
      ) {
        return 'Enter your Full Name, Country, Phone, and Email before continuing.';
      }
      if (answers.entryTier === 'TEAM') {
        const namedCount = answers.teamEntry.members
          .slice(0, answers.teamEntry.memberCount)
          .filter((m) => m.name.trim().length >= 2).length;
        if (namedCount < Math.min(4, answers.teamEntry.memberCount)) {
          return 'Team entries require at least 4 named team members registered under the team lead.';
        }
      }
    }
    if (step === 2) {
      if (track === 'BUSINESS') {
        if (
          !answers.entity.legalName.trim() ||
          !answers.entity.bankName.trim() ||
          !answers.entity.bankAccountName.trim() ||
          answers.entity.bankAccountNumber.trim().length < 6
        ) {
          return 'Complete your Venture Name and Payout Bank Account details (account number >= 6 digits).';
        }
      } else {
        if (
          !answers.schoolRegistration.institutionName.trim() ||
          !answers.schoolRegistration.course.trim()
        ) {
          return 'Complete your School / Institution Name and Course / Programme before advancing.';
        }
      }
    }
    if (step === 3) {
      if (answers.projectTitle.trim().length < 3) {
        return 'Enter a clear Proposal / Project Title (minimum 3 characters).';
      }
      if (track === 'BUSINESS') {
        if (countWords(answers.businessAsk.description100) < minStoryWords) {
          return `Tell us about your business in at least ${minStoryWords} words before continuing.`;
        }
      } else {
        if (countWords(answers.schoolRegistration.projectSummary) < minStoryWords) {
          return `Describe your school project in at least ${minStoryWords} words before continuing.`;
        }
      }
    }
    if (step === 4) {
      if (!answers.team.founderName.trim() && !answers.identity.fullName.trim()) {
        return 'Confirm a Lead Contact Name before advancing to review.';
      }
    }
    if (step === 5) {
      const dec = answers.declarations;
      if (!dec.truthfulInformation || dec.typedSignature.trim().length < 2) {
        return 'Check the confirmation box and enter your Typed Signature to proceed to Payment.';
      }
    }
    return null;
  }

  async function handleOpenPaymentBox(prolong = false) {
    setFeedback(null);
    if (!user.emailVerified) {
      setFeedback({ type: 'err', text: 'Verify your Gmail / email address first in Priority Step 1.' });
      return;
    }
    setOpeningPayBox(true);
    try {
      const ensured = currentApp || (await saveDraftNow(false));
      if (!ensured) throw new Error('Unable to save application draft before generating payment instructions.');
      const res = await apiFetch<{
        application: ApplicationRecord;
        contestantNumber: number;
        referenceId: string;
        expiresAt: string;
        expectedAmount: number;
        currency: string;
        rotatedAccount: {
          bankName: string;
          accountName: string;
          accountNumber: string;
          swiftOrRouting?: string;
          methodCode: string;
        };
      }>(`/api/applications/${ensured.id}/payment-box`, {
        method: 'POST',
        body: JSON.stringify({ prolong }),
      });

      setPaymentBoxState({
        applicationId: ensured.id,
        contestantNumber: res.contestantNumber,
        referenceId: res.referenceId,
        expiresAt: res.expiresAt,
        expectedAmount: res.expectedAmount,
        currency: res.currency,
        bankName: res.rotatedAccount.bankName,
        accountName: res.rotatedAccount.accountName,
        accountNumber: res.rotatedAccount.accountNumber,
        swiftOrRouting: res.rotatedAccount.swiftOrRouting,
        methodCode: res.rotatedAccount.methodCode,
        expired: false,
      });
      setFeedback({
        type: 'ok',
        text: prolong
          ? `15:00 payment box prolonged! Contestant #${res.contestantNumber} reserved — complete transfer and upload proof below.`
          : `Contestant #${res.contestantNumber} assigned! Copy account details & Reference ID within 15:00 minutes.`,
      });
      await loadOverview(false);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Could not open payment instruction box.' });
    } finally {
      setOpeningPayBox(false);
    }
  }

  async function handleSelectReceiptProofFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'Receipt file exceeds 5MB limit.' });
      return;
    }
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read receipt file.'));
      reader.readAsDataURL(file);
    });
    setPaymentReceiptFile({
      fileName: file.name,
      mimeType: file.type,
      base64Data,
    });
  }

  async function handleSubmitPaymentProof(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentBoxState && !currentApp) return;
    const appId = paymentBoxState?.applicationId || currentApp?.id;
    if (!appId) return;
    setFeedback(null);
    setSubmittingProof(true);
    try {
      const res = await apiFetch<{
        waitBannerTitle?: string;
        waitBannerMessage?: string;
        referralsRemaining?: number;
      }>(`/api/applications/${appId}/submit-payment-proof`, {
        method: 'POST',
        body: JSON.stringify({
          paymentRemark,
          referenceId: paymentBoxState?.referenceId,
          ...(paymentReceiptFile || {}),
        }),
      });
      playSubmissionChime();
      const targetRef = referralSummary?.targetForAutoWin ?? slotDefaults.referralTarget;
      const computedRemaining =
        typeof res?.referralsRemaining === 'number'
          ? res.referralsRemaining
          : Math.max(0, targetRef - (referralSummary?.verifiedCount ?? 0));
      setPaymentWaitNotice({
        title:
          res?.waitBannerTitle ||
          formRules?.waitBannerTitle ||
          'Payment Submitted — Please Wait While Your Payment Is Reviewed',
        message:
          res?.waitBannerMessage ||
          formRules?.waitBannerMessage ||
          'We heard your submission! Our team is confirming your transfer now. Meanwhile, share your referral code toward the 50-referral auto-spot promise or return to any optional items you skipped.',
        appId,
        referralsRemaining: computedRemaining,
      });
      setFeedback({
        type: 'ok',
        text: `Transfer proof received for APP-${appId}! Please wait while your payment is reviewed — taking you to the Referral Hub below.`,
      });
      setPaymentReceiptFile(null);
      await loadOverview(false);
      window.setTimeout(() => {
        referralSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 350);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Unable to submit payment proof.' });
    } finally {
      setSubmittingProof(false);
    }
  }

  async function handleReroll(appId: number) {
    setFeedback(null);
    setRerollingAppId(appId);
    try {
      const res = await apiFetch<{ application: ApplicationRecord; rerollPayment: { amount: number } }>(
        `/api/applications/${appId}/reroll`,
        { method: 'POST' }
      );
      setFeedback({
        type: 'ok',
        text: `Next-Month Re-Entry unlocked for APP-${res.application.id} (₦${(res.rerollPayment?.amount || feeDefaults.reroll).toLocaleString()} request logged). Step-by-step winning tips are now active across Steps 1–5!`,
      });
      setActiveStep(1);
      await loadOverview(false);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Unable to activate next-month re-entry.' });
    } finally {
      setRerollingAppId(null);
    }
  }

  function handleCopyText(label: string, val: string) {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedField(label);
    window.setTimeout(() => setCopiedField(null), 1800);
  }

  // Document Upload (PDF / JPG <= 5MB)
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, overrideType?: string) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'File exceeds the 5MB upload limit.' });
      return;
    }

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.pdf') && !lowerName.endsWith('.jpg') && !lowerName.endsWith('.jpeg')) {
      setFeedback({ type: 'err', text: 'Only PDF and JPG files are accepted.' });
      return;
    }

    setUploadingDoc(true);
    setFeedback(null);
    try {
      const ensuredDraft = currentApp || (await saveDraftNow(true));
      if (!ensuredDraft) {
        throw new Error('Could not initialize application draft for upload.');
      }

      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch<{ document: ApplicationRecord['documents'][number] }>(
        '/api/documents/upload',
        {
          method: 'POST',
          body: JSON.stringify({
            applicationId: ensuredDraft.id,
            type: overrideType || docTypeSelect,
            fileName: file.name,
            mimeType: file.type,
            base64Data,
          }),
        }
      );

      setFeedback({
        type: 'ok',
        text: `Uploaded "${file.name}" (${res.document.type}) securely to the official document vault.`,
      });
      await loadOverview();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setUploadingDoc(false);
    }
  }

  async function handleDeleteDocument(docId: number) {
    setFeedback(null);
    try {
      await apiFetch(`/api/documents/${docId}`, { method: 'DELETE' });
      setFeedback({ type: 'ok', text: 'Uploaded document deleted.' });
      await loadOverview();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  }

  async function handleFinalSubmit() {
    setFeedback(null);
    setSubmittingApp(true);
    try {
      const ensuredDraft = currentApp || (await saveDraftNow(true));
      if (!ensuredDraft) throw new Error('Draft could not be prepared.');

      const res = await apiFetch<{ application: ApplicationRecord }>(
        `/api/applications/${ensuredDraft.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({
            priorityCategory: answers.priorityCategory,
            priorityStory: answers.priorityStory,
            expectedGrantAmount: answers.expectedGrantAmount,
            answersJson: {
              ...answers,
              sector: track === 'BUSINESS' ? answers.businessAsk.sector : answers.sector,
            },
          }),
        }
      );

      setSubmittedCongratsApp(res.application);
      setFeedback({
        type: 'ok',
        text: `Congratulations! Application APP-${res.application.id} submitted, locked for screening, and dispatched to the Administration Secretariat.`,
      });
      await loadOverview();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmittingApp(false);
    }
  }

  async function handleAddReferral(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSendingReferral(true);
    try {
      const res = await apiFetch<{
        verifiedCount: number;
        federalAutoWinUnlocked: boolean;
      }>('/api/referrals', {
        method: 'POST',
        body: JSON.stringify({
          nomineeName,
          nomineeEmail,
          note: nomineeNote,
        }),
      });
      setNomineeName('');
      setNomineeEmail('');
      setNomineeNote('');
      const referralTarget = referralSummary?.targetForAutoWin ?? slotDefaults.referralTarget;
      setFeedback({
        type: 'ok',
        text: res.federalAutoWinUnlocked
          ? `${referralTarget}-Referral Milestone Reached! You have unlocked 1 Guaranteed Priority Spot.`
          : `Nomination logged cleanly! Active community referral count: ${res.verifiedCount} / ${referralTarget}.`,
      });
      const updated = await apiFetch<ReferralSummary>('/api/referrals/my');
      setReferralSummary(updated);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSendingReferral(false);
    }
  }

  async function handleSaveBankDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBankAppId) return;
    setFeedback(null);
    setSavingBank(true);
    try {
      await apiFetch(`/api/applicant/applications/${editingBankAppId}/bank-details`, {
        method: 'PATCH',
        body: JSON.stringify(bankForm),
      });
      setFeedback({
        type: 'ok',
        text: 'Payout bank account & expected grant details updated cleanly.',
      });
      setEditingBankAppId(null);
      await loadOverview();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSavingBank(false);
    }
  }

  // Direct Payment Settlement (STRICTLY ONLY for PASSED_SCREENING)
  async function handleDirectSettlement(
    applicationId: number,
    scenario: 'EXACT' | 'UNDERPAY' | 'OVERPAY',
    methodCode?: string
  ) {
    setFeedback(null);
    setSettlingPay(true);
    try {
      const res = await apiFetch<{
        outcome: string;
        payment: { id: number; receiptNumber: string | null; amount: number; currency: string };
        alert: { notes: string } | null;
      }>('/api/payments/simulate', {
        method: 'POST',
        body: JSON.stringify({ applicationId, scenario, methodCode }),
      });

      if (res.outcome === 'PAID') {
        setFeedback({
          type: 'ok',
          text: `Payment confirmed! Official Receipt ${res.payment.receiptNumber} has been delivered to your Messages & Receipts.`,
        });
      } else {
        setFeedback({
          type: 'err',
          text: `${res.outcome}: ${res.alert?.notes || 'Flagged for Finance Officer reconciliation.'}`,
        });
      }
      await loadOverview();
      if (res.outcome === 'PAID' || res.outcome === 'PAID_OVERPAID') {
        await handleViewReceipt(res.payment.id);
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSettlingPay(false);
    }
  }

  async function handleViewReceipt(paymentId: number) {
    try {
      const res = await apiFetch<{ receipt: OfficialReceipt }>(`/api/payments/${paymentId}/receipt`);
      setActiveReceipt(res.receipt);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  }

  async function handleConfirmSecondChance(scId: number) {
    setFeedback(null);
    setConfirmingScId(scId);
    try {
      const res = await apiFetch<{
        secondChance: SecondChanceRecord;
        application: ApplicationRecord;
      }>(`/api/second-chance/${scId}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ refreshNote: refreshNotes[scId] || '' }),
      });

      setFeedback({
        type: 'ok',
        text: `Free second-chance re-entry confirmed! Application APP-${res.application.id} has been pre-filled with your previous answers and documents (Fee Status: PAID). Refresh any optional documents in Step 4 before submitting.`,
      });
      setSelectedCycleId(res.application.cycleId);
      setTrack(res.application.track);
      setActiveStep(4);
      await loadOverview();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setConfirmingScId(null);
    }
  }

  function jumpToSection(step: number, skipValidation = false) {
    const clampedStep = Math.max(1, Math.min(6, step));
    if (clampedStep > activeStep && !skipValidation && !isLocked) {
      const errMsg = validateStepForNext(activeStep);
      if (errMsg) {
        setFeedback({ type: 'err', text: errMsg });
        return;
      }
      if (clampedStep - activeStep > 1) {
        for (let s = activeStep; s < clampedStep; s += 1) {
          const earlierErr = validateStepForNext(s);
          if (earlierErr) {
            setFeedback({ type: 'err', text: `Step ${s}: ${earlierErr}` });
            setActiveStep(s);
            return;
          }
        }
      }
    }
    setFeedback(null);
    setActiveStep(clampedStep);
    if (!isLocked) {
      saveDraftNow(true);
    }
  }

  const businessBudgetTotal = answers.businessAsk.budgetItems.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );
  const schoolBudgetTotal = answers.schoolRegistration.budgetItems.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const sectionLabels =
    track === 'BUSINESS'
      ? [
          '1. About You & Tier',
          '2. Venture & Payout Bank',
          '3. Title & 50-Word Story',
          '4. Lead Contact & Files',
          '5. Confirm & Quick Review',
          '6. Payment & Submit',
        ]
      : [
          '1. About You & Tier',
          '2. School & Programme',
          '3. Title & 50-Word Story',
          '4. Lead Contact & Files',
          '5. Confirm & Quick Review',
          '6. Payment & Submit',
        ];

  const liveProgressPercent = currentApp?.completenessScore ?? Math.round((activeStep / 6) * 100);
  const docsList = currentApp?.documents || [];

  const passedScreeningApps = applications.filter(
    (a) =>
      a.status === 'PASSED_SCREENING' &&
      (!a.paymentDeadlineAt || simNow().getTime() <= new Date(a.paymentDeadlineAt).getTime())
  );

  const pendingSecondChances = secondChances.filter(
    (sc) => sc.reentryStatus === 'PENDING_CONFIRMATION'
  );
  const resolvedSecondChances = secondChances.filter(
    (sc) => sc.reentryStatus !== 'PENDING_CONFIRMATION'
  );

  const inputClass = 'glass-input w-full px-3 py-2 text-sm rounded-xl';
  const inputMonoClass = 'glass-input w-full px-3 py-2 text-sm font-mono rounded-xl';

  const isResubmission = (currentApp?.resubmissionCount || 0) >= 1;
  const teamAllocation = calculateTeamGrantAllocation(
    answers.teamEntry.memberCount,
    answers.teamEntry.scopeMode
  );
  const referralTarget = referralSummary?.targetForAutoWin ?? slotDefaults.referralTarget;
  const referralsRemaining = Math.max(0, referralTarget - (referralSummary?.verifiedCount ?? 0));

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6 overflow-x-hidden">
      {/* Header Bento Card with Dashboard Image Upload */}
      <div className="bento-glass rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="relative group shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-emerald-950/15 dark:border-white/20 bg-emerald-950/10 dark:bg-white/10 flex items-center justify-center">
              {user.avatarUrl ? (
                <ResilientImage
                  src={user.avatarUrl}
                  alt={answers.identity.fullName || user.email}
                  fallbackLabel={answers.identity.fullName || user.email}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserCheck className="w-7 h-7 text-[#0B5335] dark:text-emerald-300" />
              )}
            </div>
            <label
              title="Upload Dashboard Portrait / Entity Photo"
              className="btn-secondary !min-h-8 mt-1.5 w-full !px-2 !py-1 rounded-lg text-[10px] cursor-pointer"
            >
              <Camera className="w-3 h-3 shrink-0" />
              {uploadingAvatar ? 'Saving...' : 'Photo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploadingAvatar}
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300 font-semibold">
              Applicant Workspace · Monthly Spots {monthlyCohort?.claimedSlots ?? 0}/{monthlyCohort?.maxContestants ?? slotDefaults.maxContestants}
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0D1B17] dark:text-white mt-0.5">
              5-Step Grant Application &amp; 15-Min Payment Box
            </h1>
            <p className="text-xs text-[#2F4942] dark:text-stone-300 mt-1">
              {entities.length > 0
                ? `Linked Venture: ${entities[0].legalName}`
                : 'Email verification -> Complete 5 quick steps -> Step 6 15-Min Payment Box -> Auto-Publish on approval.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="text-xs font-mono text-[#2F4942] dark:text-stone-300">
            {user.email}
          </span>
          <button
            type="button"
            onClick={onOpenOutbox}
            className="btn-secondary text-xs"
          >
            Messages &amp; Receipts
          </button>
        </div>
      </div>

      {/* Concise Guided Next-Step Banner */}
      <div className="bento-glass-subtle rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
            What&apos;s Next
          </span>
          <span className="text-[#2F4942] dark:text-stone-200">
            {!user.emailVerified
              ? 'Verify your Gmail / Email link first using the box below.'
              : currentApp?.status === 'PAYMENT_PENDING'
                ? 'Your transfer proof is under review—share referrals below while you wait.'
                : activeStep < 6
                  ? `Complete Step ${activeStep} (${sectionLabels[activeStep - 1]}) toward Step 6 Payment.`
                  : 'Draw your random contestant slot (1–200), transfer inside 15 minutes, and upload your receipt proof.'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => jumpToSection(activeStep < 6 ? activeStep : 6)}
          className="btn-secondary !min-h-8 !py-1.5 !px-3 text-xs whitespace-nowrap shrink-0"
        >
          Jump to Step {activeStep} →
        </button>
      </div>

      {/* Streamlined 4-Card KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bento-glass rounded-2xl p-4 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#0D1B17] dark:text-stone-200">01. Gmail / Email</span>
          <span
            className={`text-xs font-mono font-semibold ${
              user.emailVerified
                ? 'text-[#0B5335] dark:text-emerald-300'
                : 'text-[#92400E] dark:text-amber-300'
            }`}
          >
            {user.emailVerified ? 'Verified' : 'Pending'}
          </span>
        </div>
        <div className="bento-glass rounded-2xl p-4 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#0D1B17] dark:text-stone-200">02. Monthly Spots</span>
          <span className="text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
            {currentApp?.contestantNumber
              ? `#${String(currentApp.contestantNumber).padStart(3, '0')}`
              : `${monthlyCohort?.claimedSlots ?? 0}/${monthlyCohort?.maxContestants ?? 200}`}
          </span>
        </div>
        <div className="bento-glass rounded-2xl p-4 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#0D1B17] dark:text-stone-200">03. Entry Tier</span>
          <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
            {formatEntryTier(answers.entryTier)}
          </span>
        </div>
        <div className="bento-glass-emerald rounded-2xl p-4 flex items-center justify-between gap-2 text-white">
          <span className="text-xs font-medium text-emerald-100">04. Completeness</span>
          <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
            {liveProgressPercent}%
          </span>
        </div>
      </div>

      <FeedbackToast feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* PRIORITY GATE: Gmail / Email Verification Only */}
      {!user.emailVerified && (
        <div className="bento-glass rounded-3xl p-6 border border-amber-500/40 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300 font-semibold">
              Priority Step 1 — Gmail / Email Verification
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
              Confirm your Gmail / Email link before unlocking final payment &amp; submission
            </h2>
            <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Verify once via your Messages &amp; Receipts link and proceed straight through Steps 1–5.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleVerifyEmailOutboxLink}
              className="btn-primary text-xs"
            >
              Verify Email Instantly
            </button>
            <button
              type="button"
              onClick={handleResendVerificationOutbox}
              className="btn-secondary text-xs"
            >
              Resend Link
            </button>
          </div>
        </div>
      )}

      {/* Congratulatory Post-Submission Banner & Direct Gmail Forwarding */}
      {(submittedCongratsApp ||
        applications.some((a) => ['SUBMITTED', 'PAID', 'PASSED_SCREENING', 'SELECTED'].includes(a.status))) && (
        <section className="bento-glass-emerald rounded-3xl p-6 sm:p-8 text-white space-y-4">
          {(() => {
            const targetApp =
              submittedCongratsApp ||
              applications.find((a) => ['SUBMITTED', 'PAID', 'PASSED_SCREENING', 'SELECTED'].includes(a.status))!;
            const gmailSubject = encodeURIComponent(
              `[Pan-African Grant Foundation] Application Summary — APP-${targetApp.id} (${targetApp.track})`
            );
            const gmailBody = encodeURIComponent(
              `Dear Grant Secretariat Support Desk (${liveSupportEmail}),\n\nI have submitted my verified grant application on the Pan-African Grant Foundation portal.\n\nReference: APP-${targetApp.id}\nContestant #: ${targetApp.contestantNumber || 'Assigned'}\nEntry Tier: ${targetApp.entryTier || 'INDIVIDUAL'}\nApplicant Email: ${user.email}\nTrack: ${targetApp.track}\nPriority Window: ${targetApp.priorityCategory || answers.priorityCategory}\nProject Title: ${String(targetApp.answersJson?.projectTitle || answers.projectTitle || 'Grant Proposal')}\nExpected Grant Amount: ${Number(targetApp.expectedGrantAmount || answers.expectedGrantAmount || 0).toLocaleString()}\nReferral Progress: ${referralSummary?.verifiedCount ?? 0} / ${referralTarget}\n\nWarm regards,\n${answers.identity.fullName || user.email}`
            );
            const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(liveSupportEmail)}&su=${gmailSubject}&body=${gmailBody}`;

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                  <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-4 h-4" />
                    Application Submitted · Confirmation Sent to Administration
                  </div>
                  <span className="text-xs font-mono text-emerald-200">
                    APP-{targetApp.id} · Payout: {formatPayoutStage(targetApp.payoutStatus || 'PROCESSING')}
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-8 space-y-2">
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
                      Congratulations on Stepping Into Your Next Chapter!
                    </h2>
                    <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                      Your dossier has been logged and an official notice has been delivered to our
                      Administration Desk. Forward a quick copy via Gmail directly to{' '}
                      <strong className="text-amber-200">{liveSupportEmail}</strong> for priority
                      follow-up, or stay encouraged: every verified participant retains continuity
                      guidance, early interview-fee alerts, and peer community uplift.
                    </p>
                  </div>
                  <div className="lg:col-span-4 flex flex-col gap-2">
                    <a
                      href={gmailComposeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-amber w-full text-xs shadow-lg"
                    >
                      <Mail className="w-4 h-4" />
                      Forward via Gmail to Support
                    </a>
                    <span className="text-[11px] font-mono text-center text-emerald-200">
                      To: {liveSupportEmail}
                    </span>
                  </div>
                </div>
              </>
            );
          })()}
        </section>
      )}

      {/* Second-Chance Free Re-Entry Banner & Confirmation Panel */}
      {pendingSecondChances.length > 0 && (
        <section className="space-y-4">
          {pendingSecondChances.map((sc) => {
            const prevAns = sc.previousAnswers || sc.previousAnswersJson || {};
            const prevDocs = sc.previousDocuments || [];
            const prevTitle = String(prevAns.projectTitle || 'Grant Application Proposal');
            const prevEntityOrSchool =
              sc.track === 'SCHOOL'
                ? String(prevAns.schoolRegistration?.institutionName || 'School Project')
                : String(prevAns.entity?.legalName || 'Registered Enterprise');
            const prevSector = String(prevAns.businessAsk?.sector || prevAns.sector || 'General');

            return (
              <div
                key={`sc-banner-${sc.id}`}
                className="bento-glass-emerald rounded-3xl p-6 space-y-5 text-white"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono uppercase tracking-widest text-amber-300 flex items-center gap-2">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Second-Chance Pool · Free Re-Entry Available (Fee Waived)
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-white">
                      You have one free re-entry in the next cycle.
                    </h2>
                  </div>
                  <div className="text-xs font-mono text-emerald-100 sm:text-right">
                    <div>From: {sc.sourceCycleName}</div>
                    <div className="text-amber-300 font-semibold">
                      Target: {sc.targetCycleName || 'Awaiting Upcoming Cycle'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bento-glass-subtle rounded-2xl p-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="font-semibold text-[#0D1B17] dark:text-white uppercase font-mono text-[11px]">
                      Previous Application Summary (APP-{sc.applicationId} · {sc.track})
                    </div>
                    <div className="text-[#2F4942] dark:text-stone-300">
                      Proposal:{' '}
                      <span className="text-[#0D1B17] dark:text-white font-medium">{prevTitle}</span>
                    </div>
                    <div className="text-[#2F4942] dark:text-stone-300">
                      Entity / School:{' '}
                      <span className="text-[#0D1B17] dark:text-white font-medium">
                        {prevEntityOrSchool}
                      </span>
                    </div>
                    <div className="text-[#2F4942] dark:text-stone-300">Sector: {prevSector}</div>
                    {sc.track === 'BUSINESS' && prevAns.businessAsk?.fundingAmountRequested && (
                      <div className="text-[#2F4942] dark:text-stone-300 font-mono tabular-nums">
                        Ask: {feeDefaults.currency}{' '}
                        {Number(prevAns.businessAsk.fundingAmountRequested).toLocaleString()}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-semibold text-[#0D1B17] dark:text-white uppercase font-mono text-[11px]">
                      Previous Supporting Documents ({prevDocs.length})
                    </div>
                    {prevDocs.length === 0 ? (
                      <div className="text-[#2F4942] dark:text-stone-300">
                        No prior documents attached.
                      </div>
                    ) : (
                      <ul className="space-y-1 text-[#2F4942] dark:text-stone-300">
                        {prevDocs.map((d) => (
                          <li key={d.id} className="font-mono text-[11px] truncate">
                            {formatDocType(d.type)} — {d.fileName || d.fileUrl}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="pt-1 text-[#92400E] dark:text-amber-300 font-medium">
                      Refresh-Documents Prompt: Confirming copies your previous answers and files.
                      Please upload refreshed tax, bank, or enrolment certificates in Section 4.
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-emerald-100 mb-1">
                      Document Refresh / Update Note (Optional)
                    </label>
                    <input
                      value={refreshNotes[sc.id] || ''}
                      onChange={(e) =>
                        setRefreshNotes((prev) => ({ ...prev, [sc.id]: e.target.value }))
                      }
                      placeholder="e.g. Updated Q4 bank statement and renewed registration filing ready."
                      className="glass-input w-full px-3 py-2 text-xs rounded-xl"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={confirmingScId === sc.id || !sc.targetCycleId}
                    onClick={() => handleConfirmSecondChance(sc.id)}
                    className="btn-amber text-xs shrink-0"
                  >
                    {confirmingScId === sc.id ? 'Confirming Re-Entry...' : 'Confirm Free Re-Entry'}
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {resolvedSecondChances.length > 0 && (
        <div className="bento-glass-subtle rounded-2xl px-4 py-3 text-xs text-[#2F4942] dark:text-stone-300 space-y-1">
          {resolvedSecondChances.map((sc) => (
            <div key={sc.id} className="font-mono">
              Second-Chance Record #{sc.id} ({sc.sourceCycleName} →{' '}
              {sc.targetCycleName || 'Next Cycle'}):{' '}
              <span className="font-semibold text-[#0D1B17] dark:text-white">
                {sc.reentryStatus}
              </span>
              {sc.confirmedApplicationId ? ` (Created APP-${sc.confirmedApplicationId})` : ''}
            </div>
          ))}
        </div>
      )}

      {/* STRICTLY PASSED_SCREENING ONLY: Direct Treasury Settlement & Rotating Account Panel */}
      {passedScreeningApps.length > 0 && (
        <section className="space-y-4">
          {passedScreeningApps.map((appItem) => {
            const cycleObj = cycles.find((c) => c.id === appItem.cycleId) || activeCycle;
            const exactFee =
              appItem.track === 'SCHOOL'
                ? cycleObj?.schoolFeeAmount ?? feeDefaults.school
                : cycleObj?.feeAmount ?? feeDefaults.business;
            const feeCurr = cycleObj?.feeCurrency || feeDefaults.currency;

            const chosenMethodCode =
              selectedMethodByApp[appItem.id] ||
              appItem.assignedPaymentMethod ||
              activePaymentOptions[0]?.code ||
              'CORPORATE_BANK_TRANSFER';

            const activeMethod =
              activePaymentOptions.find((o) => o.code === chosenMethodCode) ||
              activePaymentOptions[0];

            // Resolve assigned rotated treasury corridor or pick matching active corridor
            const matchedCorridor =
              activeRotatingAccounts.find(
                (a) => a.accountNumber === appItem.virtualAccountNumber
              ) ||
              activeRotatingAccounts.find((a) => a.methodCode === chosenMethodCode) ||
              activeRotatingAccounts[Math.abs(appItem.id) % Math.max(1, activeRotatingAccounts.length)];

            const virtualAcct =
              appItem.virtualAccountNumber ||
              matchedCorridor?.accountNumber ||
              generateDeterministicAccountNumber(appItem.id);
            const bankName =
              appItem.virtualBankName || matchedCorridor?.bankName || virtualBank.name;
            const corridorLabel =
              matchedCorridor?.label || 'Assigned Foundation Rotating Treasury Corridor';
            const beneficiaryName =
              matchedCorridor?.accountName || foundationInfo.paymentAccountName;

            return (
              <div
                key={`payment-panel-${appItem.id}`}
                className="bento-glass-emerald rounded-3xl p-5 sm:p-6 space-y-6 text-white"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-4">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      Post-Screening Settlement Unlocked · APP-{appItem.id} ({appItem.track})
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-white mt-1">
                      Post-Screening Treasury Settlement Panel
                    </h2>
                  </div>
                  <div className="sm:text-right space-y-1">
                    <div className="text-xs text-emerald-100">
                      Payment Window Deadline
                    </div>
                    <PaymentDeadlineTimer deadlineIso={appItem.paymentDeadlineAt} />
                  </div>
                </div>

                {/* Admin-Configured Active Payment Options Selector */}
                {activePaymentOptions.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-mono uppercase tracking-wider text-emerald-100">
                        Select Approved Settlement Method ({activePaymentOptions.length} Active Rails)
                      </div>
                      {appItem.assignedPaymentMethod && (
                        <span className="text-xs font-mono text-amber-300">
                          Recommended Method: {formatMethodLabel(appItem.assignedPaymentMethod)}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {activePaymentOptions.map((opt) => {
                        const isSelected = opt.code === chosenMethodCode;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSelectedMethodByApp((prev) => ({
                                ...prev,
                                [appItem.id]: opt.code,
                              }))
                            }
                            className={`text-left p-3.5 rounded-2xl transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#0B5335] text-white border-2 border-emerald-400 shadow-lg'
                                : 'bg-white/95 dark:bg-[#0D1F1A]/90 text-[#0D1B17] dark:text-stone-100 border border-emerald-950/20 dark:border-emerald-400/20 hover:border-[#0B5335] dark:hover:border-emerald-400'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold">{opt.label}</span>
                              <span
                                className={`text-[10px] font-mono ${
                                  isSelected
                                    ? 'text-emerald-200'
                                    : 'text-[#2F4942] dark:text-stone-300'
                                }`}
                              >
                                {opt.currencies.join(' · ')}
                              </span>
                            </div>
                            <p
                              className={`text-[11px] mt-1 leading-relaxed ${
                                isSelected
                                  ? 'text-emerald-100'
                                  : 'text-[#2F4942] dark:text-stone-300'
                              }`}
                            >
                              {opt.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Assigned Payment Account Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bento-glass-subtle rounded-2xl p-4">
                  <div>
                    <div className="text-xs text-[#2F4942] dark:text-stone-300">
                      Designated Bank &amp; Desk
                    </div>
                    <div className="text-sm font-semibold text-[#0D1B17] dark:text-white mt-0.5">
                      {bankName}
                    </div>
                    <div className="text-[11px] font-mono text-[#0B5335] dark:text-emerald-300 mt-0.5">
                      {corridorLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#2F4942] dark:text-stone-300">
                      Designated Account Number
                    </div>
                    <div className="font-mono text-lg font-bold text-[#0B5335] dark:text-emerald-300 tabular-nums mt-0.5">
                      {virtualAcct}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#2F4942] dark:text-stone-300">
                      Beneficiary Account Name
                    </div>
                    <div className="text-sm font-semibold text-[#0D1B17] dark:text-white mt-0.5">
                      {beneficiaryName}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#2F4942] dark:text-stone-300">
                      Exact Entry Fee
                    </div>
                    <div className="font-mono text-lg font-bold text-[#92400E] dark:text-amber-300 tabular-nums mt-0.5">
                      {feeCurr} {exactFee.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Method Instructions, Rotating Security Notice & Inline Refund Policy */}
                <div className="bento-glass-subtle rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-[#0D1B17] dark:text-white font-semibold">
                    <RefreshCw className="w-4 h-4 text-[#0B5335] dark:text-emerald-300 shrink-0 mt-0.5" />
                    <span>
                      {activeMethod?.instructions ||
                        'Transfer the exact assessment fee from your registered bank account.'}
                    </span>
                  </div>
                  <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                    {clearingConfig.securityPolicyNote}
                  </p>
                  {appItem.paymentStatus !== 'UNPAID' && (
                    <div className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
                      Payment Status: {formatPayStatus(appItem.paymentStatus)}
                    </div>
                  )}
                  <details className="text-xs text-[#2F4942] dark:text-stone-300 pt-1">
                    <summary className="font-semibold text-[#0B5335] dark:text-emerald-300 cursor-pointer">
                      View Refund &amp; Rotating Security Account Policy Inline
                    </summary>
                    <pre className="whitespace-pre-wrap font-sans mt-2 leading-relaxed">
                      {policyDefaults.refundText}
                    </pre>
                  </details>
                </div>

                {/* Clean Treasury Settlement Confirmation */}
                <div className="border-t border-white/15 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-emerald-100">
                    Confirm exact interview &amp; assessment fee settlement ({activeMethod?.label || chosenMethodCode}). Early settlement secures priority review scheduling.
                  </div>
                  <button
                    type="button"
                    disabled={settlingPay}
                    onClick={() => handleDirectSettlement(appItem.id, 'EXACT', chosenMethodCode)}
                    className="btn-amber w-full sm:w-auto text-xs shrink-0"
                  >
                    Confirm &amp; Settle Fee ({feeCurr} {exactFee.toLocaleString()})
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* 5-Step + Step 6 Payment Application Form with 20s Autosave */}
      <section ref={wizardSectionRef} className="bento-glass rounded-3xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-emerald-950/15 dark:border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#2F4942] dark:text-stone-300">
              <span>5-STEP GRANT APPLICATION + PAYMENT</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0B5335] dark:text-emerald-300 font-semibold">
                {currentApp ? `APP-${currentApp.id} (${currentApp.status})` : 'NEW DRAFT'}
              </span>
              {lastSavedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Autosaved {new Date(lastSavedAt).toLocaleTimeString()}</span>
                </>
              )}
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
              Streamlined Grant Application Form
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {cycles.length > 1 && (
              <select
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(Number(e.target.value))}
                className="glass-input px-3 py-2 text-xs font-mono rounded-xl"
              >
                {cycles
                  .filter((c) => c.status !== 'AWARDED')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.status === 'OPEN' ? 'Open' : c.status === 'CLOSED' ? 'Closed' : c.status})
                    </option>
                  ))}
              </select>
            )}
            <select
              value={track}
              onChange={(e) => {
                const nextT = e.target.value as TrackType;
                setTrack(nextT);
                setAnswers((prev) => ({
                  ...prev,
                  identity: { ...prev.identity, applicantType: nextT },
                }));
              }}
              className="glass-input px-3 py-2 text-xs font-mono rounded-xl"
            >
              <option value="BUSINESS">BUSINESS TRACK</option>
              <option value="SCHOOL">SCHOOL TRACK</option>
            </select>

            {!isLocked && (
              <button
                type="button"
                disabled={savingDraft}
                onClick={() => saveDraftNow(false)}
                className="btn-secondary text-xs"
              >
                <Save className="w-3.5 h-3.5" />
                {savingDraft ? 'Saving...' : 'Save & Resume Draft'}
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar & 6-Step Navigation (Steps 1-5 Form + Step 6 Payment) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#0D1B17] dark:text-white">
              Step {activeStep} of 6 — {sectionLabels[activeStep - 1]}
            </span>
            <span className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300 tabular-nums">
              {liveProgressPercent}% completeness
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#0B5335] dark:bg-emerald-400 transition-all duration-200 rounded-full"
              style={{ width: `${Math.max(12, liveProgressPercent)}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {sectionLabels.map((label, idx) => {
              const stepNum = idx + 1;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => jumpToSection(stepNum)}
                  className={`px-3 py-2.5 text-xs text-left rounded-xl transition-colors cursor-pointer leading-snug ${
                    activeStep === stepNum
                      ? 'bg-[#0B5335] text-white border border-emerald-700 shadow-sm dark:bg-emerald-400 dark:text-[#04130D] dark:border-emerald-300 font-semibold'
                      : 'btn-secondary !justify-start !text-left text-xs'
                  }`}
                  title={label}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {isSelectedCycleClosed && !isStatusLocked && (
          <div className="rounded-2xl border border-[#92400E]/50 bg-amber-500/10 px-4 py-3 text-xs text-[#0D1B17] dark:text-amber-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#92400E] dark:text-amber-300 shrink-0" />
            <span>
              Submission cycle <strong className="font-mono">{activeCycle?.name}</strong> is closed (
              <strong className="font-mono">{activeCycle?.status}</strong>). Incomplete drafts are
              preserved read-only and cannot be edited or submitted.
            </span>
          </div>
        )}

        {isStatusLocked && (
          <div className="rounded-2xl border border-[#92400E]/50 bg-amber-500/10 px-4 py-3 text-xs text-[#0D1B17] dark:text-amber-100 flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#92400E] dark:text-amber-300 shrink-0" />
            <span>
              This {track === 'SCHOOL' ? 'School' : 'Business'} application is currently in{' '}
              <strong className="font-mono">{formatAppStatus(currentApp?.status)}</strong> status. You may inspect every
              submitted section below.
            </span>
          </div>
        )}

        {/* Resubmission-Only Winning Probability Tips (Shown strictly on resubmission >= 1) */}
        {isResubmission && activeStep <= 5 && RESUBMISSION_TIPS[activeStep] && (
          <div className="rounded-2xl border border-emerald-600/35 bg-emerald-500/10 p-4 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 font-mono font-semibold text-[#0B5335] dark:text-emerald-300 uppercase tracking-wider">
              <Lightbulb className="w-4 h-4 shrink-0" />
              Resubmission Coaching · Higher Winning Probability (How to Start &amp; Continue)
            </div>
            <p className="text-[#0D1B17] dark:text-stone-100 leading-relaxed">
              <strong>How to Start:</strong> {RESUBMISSION_TIPS[activeStep].start}
            </p>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">
              <strong>How to Continue:</strong> {RESUBMISSION_TIPS[activeStep].continue}
            </p>
          </div>
        )}

        {/* SECTION 1: Identity, Entry Tier & Terms */}
        {activeStep === 1 && (
          <div className="space-y-6">
            {/* Entry Tier & Fee Rationale Selector */}
            <div className="bento-glass-subtle rounded-2xl p-5 space-y-4 border border-[#0B5335]/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300 font-semibold">
                    Entry Tier &amp; 200-Contestant Monthly Cycle Allocation
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                    Choose Individual ({feeDefaults.currency} {feeDefaults.individual.toLocaleString()} → ₦5M) or Team ({feeDefaults.currency} {feeDefaults.team.toLocaleString()} · 4–10 Members)
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#0B5335] dark:text-emerald-300">
                  Spots Claimed: {monthlyCohort?.claimedSlots ?? 0}/{monthlyCohort?.maxContestants ?? slotDefaults.maxContestants}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() =>
                    setAnswers((p) => ({
                      ...p,
                      entryTier: 'INDIVIDUAL',
                      expectedGrantAmount: feeDefaults.individualReward,
                    }))
                  }
                  className={`text-left p-4 rounded-2xl transition-all cursor-pointer disabled:opacity-60 ${
                    answers.entryTier === 'INDIVIDUAL'
                      ? 'bg-[#0B5335] text-white border-2 border-emerald-500 shadow-md dark:bg-emerald-900/90 dark:border-emerald-400'
                      : 'bento-glass text-[#0D1B17] dark:text-white border border-emerald-950/20 dark:border-white/15 hover:border-[#0B5335] dark:hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono font-semibold">
                    <span>INDIVIDUAL ENTRY</span>
                    <span>₦{feeDefaults.individual.toLocaleString()} One-Time</span>
                  </div>
                  <div className="font-serif text-base font-semibold mt-1">
                    Up to ₦{feeDefaults.individualReward.toLocaleString()} Grant Award
                  </div>
                  <p className={`text-[11px] mt-1 leading-relaxed ${answers.entryTier === 'INDIVIDUAL' ? 'text-emerald-100' : 'text-[#2F4942] dark:text-stone-300'}`}>
                    Includes full ₦5,000 registration refund if selected among the 50 monthly winners + 1-week international entrepreneurship tour.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    const alloc = calculateTeamGrantAllocation(
                      answers.teamEntry.memberCount,
                      answers.teamEntry.scopeMode
                    );
                    setAnswers((p) => ({
                      ...p,
                      entryTier: 'TEAM',
                      expectedGrantAmount: alloc.totalGrantAmount,
                    }));
                  }}
                  className={`text-left p-4 rounded-2xl transition-all cursor-pointer disabled:opacity-60 ${
                    answers.entryTier === 'TEAM'
                      ? 'bg-[#0B5335] text-white border-2 border-emerald-500 shadow-md dark:bg-emerald-900/90 dark:border-emerald-400'
                      : 'bento-glass text-[#0D1B17] dark:text-white border border-emerald-950/20 dark:border-white/15 hover:border-[#0B5335] dark:hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono font-semibold">
                    <span>TEAM ENTRY (4–10 MEMBERS)</span>
                    <span>₦{feeDefaults.team.toLocaleString()} One-Time</span>
                  </div>
                  <div className="font-serif text-base font-semibold mt-1">
                    {feeDefaults.currency} {teamAllocation.totalGrantAmount.toLocaleString()} Scaled Team Scope
                  </div>
                  <p className={`text-[11px] mt-1 leading-relaxed ${answers.entryTier === 'TEAM' ? 'text-emerald-100' : 'text-[#2F4942] dark:text-stone-300'}`}>
                    Registered under your account with 4–10 named members. Grant amount &amp; conference tour seats scale directly with verified team size.
                  </p>
                </button>
              </div>

              {answers.entryTier === 'TEAM' && (
                <div className="bento-glass rounded-2xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Team Size (4–10 Members) *
                      </label>
                      <select
                        disabled={isLocked}
                        value={answers.teamEntry.memberCount}
                        onChange={(e) => {
                          const cnt = Math.min(10, Math.max(4, Number(e.target.value)));
                          const alloc = calculateTeamGrantAllocation(cnt, answers.teamEntry.scopeMode);
                          setAnswers((p) => {
                            const nextMembers = [...p.teamEntry.members];
                            while (nextMembers.length < cnt) {
                              nextMembers.push({ name: '', role: 'Member', email: '', phone: '' });
                            }
                            return {
                              ...p,
                              expectedGrantAmount: alloc.totalGrantAmount,
                              teamEntry: {
                                ...p.teamEntry,
                                memberCount: cnt,
                                members: nextMembers,
                              },
                            };
                          });
                        }}
                        className={inputMonoClass}
                      >
                        {[4, 5, 6, 7, 8, 9, 10].map((n) => (
                          <option key={n} value={n}>
                            {n} Team Members
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Grant Scaling Formula *
                      </label>
                      <select
                        disabled={isLocked}
                        value={answers.teamEntry.scopeMode}
                        onChange={(e) => {
                          const mode = e.target.value as TeamScopeKey;
                          const alloc = calculateTeamGrantAllocation(answers.teamEntry.memberCount, mode);
                          setAnswers((p) => ({
                            ...p,
                            expectedGrantAmount: alloc.totalGrantAmount,
                            teamEntry: { ...p.teamEntry, scopeMode: mode },
                          }));
                        }}
                        className={inputClass}
                      >
                        <option value="PER_MEMBER_STEP">Per-Member Step Scaling (Recommended)</option>
                        <option value="SHARED_POOL">Shared Team Grant (Fixed ₦20M)</option>
                        <option value="REGIONAL_SCALE">Multi-Site Regional Scale</option>
                      </select>
                    </div>
                    <div className="flex flex-col justify-center bento-glass-emerald rounded-xl px-3.5 py-2.5 text-white">
                      <span className="text-[11px] font-mono uppercase text-amber-300 font-semibold">
                        Calculated Team Award
                      </span>
                      <span className="font-mono text-base font-bold text-white tabular-nums">
                        {feeDefaults.currency} {teamAllocation.totalGrantAmount.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-emerald-100">
                        ~{feeDefaults.currency} {teamAllocation.perMemberAmount.toLocaleString()} / member
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                      Registered Team Roster ({answers.teamEntry.memberCount} Members Under Your Account)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {Array.from({ length: answers.teamEntry.memberCount }).map((_, idx) => {
                        const member = answers.teamEntry.members[idx] || {
                          name: '',
                          role: '',
                          email: '',
                          phone: '',
                        };
                        return (
                          <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bento-glass-subtle p-2.5 sm:p-1.5 rounded-xl">
                            <span className="sm:col-span-1 font-mono text-xs text-[#2F4942] dark:text-stone-300 font-semibold">
                              #{idx + 1}
                            </span>
                            <input
                              disabled={isLocked}
                              value={member.name}
                              placeholder={`Member ${idx + 1} Full Name *`}
                              onChange={(e) =>
                                setAnswers((p) => {
                                  const next = [...p.teamEntry.members];
                                  next[idx] = { ...member, name: e.target.value };
                                  return { ...p, teamEntry: { ...p.teamEntry, members: next } };
                                })
                              }
                              className="sm:col-span-6 glass-input px-2.5 py-2 text-xs rounded-xl"
                            />
                            <input
                              disabled={isLocked}
                              value={member.role}
                              placeholder="Role"
                              onChange={(e) =>
                                setAnswers((p) => {
                                  const next = [...p.teamEntry.members];
                                  next[idx] = { ...member, role: e.target.value };
                                  return { ...p, teamEntry: { ...p.teamEntry, members: next } };
                                })
                              }
                              className="sm:col-span-5 glass-input px-2.5 py-2 text-xs rounded-xl"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-[#2F4942] dark:text-stone-300 leading-relaxed">
                <strong>Why this one-time commitment?</strong> Capping each month at 200 serious applicants keeps spam out and underwrites independent verification. 50 winners monthly (announced on the 25th, paid 25th–31st) receive ₦5,000,000+ grants, a full refund of their ₦5,000/₦20,000 entry fee, and a 1-week entrepreneurship tour. Unselected applicants can re-enter next month for ₦{feeDefaults.reroll.toLocaleString()}.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Full Name *</label>
                <input
                  disabled={isLocked}
                  value={answers.identity.fullName}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      identity: { ...p.identity, fullName: e.target.value },
                    }))
                  }
                  placeholder="Amina Adeyemi"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  How do you wish to be called? *
                </label>
                <select
                  disabled={isLocked}
                  value={answers.identity.pronoun}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      identity: {
                        ...p.identity,
                        pronoun: e.target.value as 'He / Him' | 'She / Her' | 'Rather not say' | '',
                      },
                    }))
                  }
                  className={inputClass}
                >
                  <option value="">Select preference...</option>
                  <option value="He / Him">He / Him</option>
                  <option value="She / Her">She / Her</option>
                  <option value="Rather not say">Rather not say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Country of Residence *</label>
                <select
                  disabled={isLocked}
                  value={answers.identity.country}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      identity: { ...p.identity, country: e.target.value },
                    }))
                  }
                  className={inputClass}
                >
                  {africanCountries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone Number *</label>
                <input
                  disabled={isLocked}
                  value={answers.identity.phone}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, identity: { ...p.identity, phone: e.target.value } }))
                  }
                  className={inputMonoClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address *</label>
                <input
                  disabled={isLocked}
                  type="email"
                  value={answers.identity.email}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, identity: { ...p.identity, email: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>

              {/* Optional Personal / ID Details Collapsible */}
              <details className="sm:col-span-2 lg:col-span-3 bento-glass-subtle rounded-2xl p-4 space-y-3">
                <summary className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300 cursor-pointer flex flex-wrap items-center justify-between gap-2">
                  <span>Optional Extra Personal &amp; ID Details (Nationality, DOB, City, ID Number)</span>
                  <span className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                    Optional — Expand only if you want to add these now
                  </span>
                </summary>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-medium mb-1">Date of Birth</label>
                    <input
                      disabled={isLocked}
                      type="date"
                      value={answers.identity.dob}
                      onChange={(e) =>
                        setAnswers((p) => ({ ...p, identity: { ...p.identity, dob: e.target.value } }))
                      }
                      className={inputMonoClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Nationality</label>
                    <select
                      disabled={isLocked}
                      value={answers.identity.nationality}
                      onChange={(e) =>
                        setAnswers((p) => ({
                          ...p,
                          identity: { ...p.identity, nationality: e.target.value },
                        }))
                      }
                      className={inputClass}
                    >
                      {africanCountries.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">State / Province</label>
                    <input
                      disabled={isLocked}
                      value={answers.identity.state}
                      onChange={(e) =>
                        setAnswers((p) => ({ ...p, identity: { ...p.identity, state: e.target.value } }))
                      }
                      placeholder="Optional"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">City</label>
                    <input
                      disabled={isLocked}
                      value={answers.identity.city}
                      onChange={(e) =>
                        setAnswers((p) => ({ ...p, identity: { ...p.identity, city: e.target.value } }))
                      }
                      placeholder="Optional"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">ID Type (Optional)</label>
                    <select
                      disabled={isLocked}
                      value={answers.identity.idType}
                      onChange={(e) =>
                        setAnswers((p) => ({ ...p, identity: { ...p.identity, idType: e.target.value } }))
                      }
                      className={inputClass}
                    >
                      <option value="NIN">National ID (NIN / Huduma / Ghana Card)</option>
                      <option value="PASSPORT">ECOWAS / AU Passport</option>
                      <option value="DRIVERS_LICENSE">Driver&apos;s License</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">ID Number (Optional)</label>
                    <input
                      disabled={isLocked}
                      value={answers.identity.idNumber}
                      onChange={(e) =>
                        setAnswers((p) => ({
                          ...p,
                          identity: { ...p.identity, idNumber: e.target.value },
                        }))
                      }
                      placeholder="Optional"
                      className={inputMonoClass}
                    />
                  </div>
                </div>
              </details>

              {/* Priority Inclusion Category & Story */}
              <div className="sm:col-span-2 lg:col-span-3 bento-glass-subtle rounded-2xl p-4 space-y-3 border border-[#0B5335]/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300 flex items-center gap-1.5">
                    <HeartHandshake className="w-4 h-4" />
                    Priority Inclusion &amp; Human Dignity Window (Optional)
                  </div>
                  <span className="text-[11px] font-mono text-[#92400E] dark:text-amber-300">
                    Honors Matriarchs, Widows, Unsupported Families &amp; Unseen Innovators
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Inclusion Window Category
                    </label>
                    <select
                      disabled={isLocked}
                      value={answers.priorityCategory}
                      onChange={(e) =>
                        setAnswers((p) => ({
                          ...p,
                          priorityCategory: e.target.value as PriorityCategory,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="STANDARD">Standard Registered Applicant</option>
                      <option value="ELDERLY_MATRIARCH">
                        Elderly Woman / Community Matriarch (60+)
                      </option>
                      <option value="WIDOW">Widow Leading Family Enterprise or Care</option>
                      <option value="UNSUPPORTED_FAMILY">
                        Unsupported Household / Caregiver Builder
                      </option>
                      <option value="OVERLOOKED_INNOVATOR">
                        Overlooked Technical / Village Genius
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Expected Grant Amount Requested ({feeDefaults.currency})
                    </label>
                    <input
                      disabled={isLocked}
                      type="number"
                      min={0}
                      value={answers.expectedGrantAmount}
                      onChange={(e) =>
                        setAnswers((p) => ({
                          ...p,
                          expectedGrantAmount: Number(e.target.value),
                        }))
                      }
                      className={`${inputMonoClass} tabular-nums`}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium mb-1">
                      Personal Story &amp; Community Note (Optional)
                    </label>
                    <textarea
                      disabled={isLocked}
                      rows={2}
                      value={answers.priorityStory}
                      onChange={(e) =>
                        setAnswers((p) => ({ ...p, priorityStory: e.target.value }))
                      }
                      placeholder="Optional note on your journey or family/community need..."
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <label className="sm:col-span-2 lg:col-span-3 flex items-start gap-3 bento-glass-emerald rounded-2xl p-4 cursor-pointer text-white">
                <input
                  disabled={isLocked}
                  type="checkbox"
                  checked={answers.acceptedTermsStep1}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, acceptedTermsStep1: e.target.checked }))
                  }
                  className="mt-0.5 accent-amber-400"
                />
                <span className="text-xs sm:text-sm text-emerald-50 leading-relaxed">
                  <strong className="text-amber-300">Confirm Terms &amp; Monthly Grant Rules:</strong> I accept the Foundation Terms &amp; Conditions, understand registration closes on the 21st (or 200/200 spots), and agree to complete transfer inside the 15-minute payment instruction box in Step 6.
                </span>
              </label>
            </div>
          </div>
        )}

        {/* STEP 2: VENTURE & PAYOUT BANK (OR SCHOOL REGISTRATION) */}
        {activeStep === 2 && track === 'BUSINESS' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Business / Venture Name *</label>
                <input
                  disabled={isLocked}
                  value={answers.entity.legalName}
                  onChange={(e) => {
                    clearSkipped('Optional Registration Numbers');
                    setAnswers((p) => ({ ...p, entity: { ...p.entity, legalName: e.target.value } }));
                  }}
                  placeholder="Zuri Solar Systems"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Payout Bank Name *</label>
                <input
                  disabled={isLocked}
                  value={answers.entity.bankName}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, entity: { ...p.entity, bankName: e.target.value } }))
                  }
                  placeholder="Zenith Bank Plc"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Payout Account Number *</label>
                <input
                  disabled={isLocked}
                  value={answers.entity.bankAccountNumber}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      entity: { ...p.entity, bankAccountNumber: e.target.value },
                    }))
                  }
                  placeholder="1019283746"
                  className={inputMonoClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  Account Holder / Business Name *
                </label>
                <input
                  disabled={isLocked}
                  value={answers.entity.bankAccountName}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      entity: { ...p.entity, bankAccountName: e.target.value },
                    }))
                  }
                  placeholder="Zuri Solar Systems or Founder Name"
                  className={inputClass}
                />
              </div>
            </div>

            <details className="bento-glass-subtle rounded-2xl p-4 space-y-3">
              <summary className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300 cursor-pointer flex flex-wrap items-center justify-between gap-2">
                <span>Optional Registration Numbers &amp; Addresses (RC, TIN, SMEDAN)</span>
                <span className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                  Optional — Expand or skip
                </span>
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-medium mb-1">RC Number (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.entity.rcNumber}
                    onChange={(e) => {
                      clearSkipped('Optional Registration Numbers');
                      setAnswers((p) => ({ ...p, entity: { ...p.entity, rcNumber: e.target.value } }));
                    }}
                    placeholder="Optional"
                    className={inputMonoClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">SMEDAN / MSME Number (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.entity.smedanNumber}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        entity: { ...p.entity, smedanNumber: e.target.value },
                      }))
                    }
                    placeholder="Optional"
                    className={inputMonoClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Tax ID / TIN (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.entity.tin}
                    onChange={(e) =>
                      setAnswers((p) => ({ ...p, entity: { ...p.entity, tin: e.target.value } }))
                    }
                    placeholder="Optional"
                    className={inputMonoClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Start / Registration Date</label>
                  <input
                    disabled={isLocked}
                    type="date"
                    value={answers.entity.registrationDate}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        entity: { ...p.entity, registrationDate: e.target.value },
                      }))
                    }
                    className={inputMonoClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Registered Address (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.entity.registeredAddress}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        entity: { ...p.entity, registeredAddress: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Operational Address (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.entity.operationalAddress}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        entity: { ...p.entity, operationalAddress: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </details>

            {!isLocked && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const err = validateStepForNext(2);
                    if (err) {
                      setFeedback({ type: 'err', text: err });
                      return;
                    }
                    markSkipped('Optional Registration Numbers', 3);
                  }}
                  className="btn-secondary text-xs"
                >
                  Skip Optional Registration Numbers &amp; Continue →
                </button>
              </div>
            )}
          </div>
        )}

        {activeStep === 2 && track === 'SCHOOL' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  School / Institution Name *
                </label>
                <input
                  disabled={isLocked}
                  value={answers.schoolRegistration.institutionName}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      schoolRegistration: {
                        ...p.schoolRegistration,
                        institutionName: e.target.value,
                      },
                    }))
                  }
                  placeholder="Nyeri Technical Innovation Institute"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Course / Programme *</label>
                <input
                  disabled={isLocked}
                  value={answers.schoolRegistration.course}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      schoolRegistration: { ...p.schoolRegistration, course: e.target.value },
                    }))
                  }
                  placeholder="Mechatronics & Solar Engineering"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Grant Sector Track</label>
                <select
                  disabled={isLocked}
                  value={answers.sector}
                  onChange={(e) => setAnswers((p) => ({ ...p, sector: e.target.value }))}
                  className={inputClass}
                >
                  {sectors.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <details className="bento-glass-subtle rounded-2xl p-4 space-y-3">
              <summary className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300 cursor-pointer flex flex-wrap items-center justify-between gap-2">
                <span>Optional Academic Details (Student ID, Level, Graduation, Enrolment Slip)</span>
                <span className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                  Optional — Expand or skip
                </span>
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Student ID (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.schoolRegistration.studentId}
                    onChange={(e) => {
                      clearSkipped('Optional School ID & Dates');
                      setAnswers((p) => ({
                        ...p,
                        schoolRegistration: { ...p.schoolRegistration, studentId: e.target.value },
                      }));
                    }}
                    placeholder="Optional"
                    className={inputMonoClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Academic Level (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.schoolRegistration.level}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        schoolRegistration: { ...p.schoolRegistration, level: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Expected Graduation</label>
                  <input
                    disabled={isLocked}
                    type="date"
                    value={answers.schoolRegistration.expectedGraduation}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        schoolRegistration: {
                          ...p.schoolRegistration,
                          expectedGraduation: e.target.value,
                        },
                      }))
                    }
                    className={inputMonoClass}
                  />
                </div>
              </div>
              {!isLocked && (
                <div className="pt-2">
                  <label className="btn-secondary text-xs cursor-pointer inline-flex">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingDoc ? 'Uploading...' : 'Optional: Upload Enrolment Slip (PDF/JPG)'}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg"
                      disabled={uploadingDoc}
                      onChange={(e) => handleFileUpload(e, 'PROOF_OF_ENROLMENT')}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </details>

            {!isLocked && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const err = validateStepForNext(2);
                    if (err) {
                      setFeedback({ type: 'err', text: err });
                      return;
                    }
                    markSkipped('Optional School ID & Dates', 3);
                  }}
                  className="btn-secondary text-xs"
                >
                  Skip Optional School ID &amp; Continue →
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: TITLE & 50-WORD STORY */}
        {activeStep === 3 && track === 'BUSINESS' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Grant Sector *</label>
                <select
                  disabled={isLocked}
                  value={answers.businessAsk.sector}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      sector: e.target.value,
                      businessAsk: { ...p.businessAsk, sector: e.target.value },
                    }))
                  }
                  className={inputClass}
                >
                  {sectors.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Proposal / Venture Title *</label>
                <input
                  disabled={isLocked}
                  value={answers.projectTitle}
                  onChange={(e) => setAnswers((p) => ({ ...p, projectTitle: e.target.value }))}
                  placeholder="Solar Cold-Chain Hub"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Funding Amount Requested ({feeDefaults.currency})
                </label>
                <input
                  disabled={isLocked}
                  type="number"
                  min={0}
                  value={answers.businessAsk.fundingAmountRequested}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      businessAsk: {
                        ...p.businessAsk,
                        fundingAmountRequested: Number(e.target.value),
                      },
                    }))
                  }
                  className={`${inputMonoClass} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                <label className="font-semibold text-[#0D1B17] dark:text-white">
                  Tell Us About Your Business &amp; What the Grant Achieves ({minStoryWords}+ words required) *
                </label>
                <span
                  className={`font-mono font-semibold ${
                    countWords(answers.businessAsk.description100) >= minStoryWords
                      ? 'text-[#0B5335] dark:text-emerald-300'
                      : 'text-[#92400E] dark:text-amber-300'
                  }`}
                >
                  {countWords(answers.businessAsk.description100)} / {minStoryWords} words minimum
                </span>
              </div>
              <textarea
                disabled={isLocked}
                rows={5}
                value={answers.businessAsk.description100}
                onChange={(e) =>
                  setAnswers((p) => ({
                    ...p,
                    businessAsk: { ...p.businessAsk, description100: e.target.value },
                  }))
                }
                placeholder={`Write at least ${minStoryWords} words in plain language explaining what you do, who you serve, and what this grant helps you accomplish...`}
                className={inputClass}
              />
            </div>

            <details className="bento-glass-subtle rounded-2xl p-4 space-y-4">
              <summary className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300 cursor-pointer flex flex-wrap items-center justify-between gap-2">
                <span>Optional Budget Breakdown &amp; Extra Project Notes</span>
                <span className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                  Optional — Expand or skip
                </span>
              </summary>

              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                    Line-Item Budget Breakdown (Total: {businessBudgetTotal.toLocaleString()})
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((p) => ({
                          ...p,
                          businessAsk: {
                            ...p.businessAsk,
                            budgetItems: [
                              ...p.businessAsk.budgetItems,
                              { category: 'Operations', description: '', amount: 0 },
                            ],
                          },
                        }))
                      }
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Line Item
                    </button>
                  )}
                </div>
                {answers.businessAsk.budgetItems.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      disabled={isLocked}
                      value={row.category}
                      placeholder="Category"
                      onChange={(e) => {
                        clearSkipped('Optional Budget Breakdown');
                        setAnswers((p) => {
                          const copy = [...p.businessAsk.budgetItems];
                          copy[idx] = { ...copy[idx], category: e.target.value };
                          return { ...p, businessAsk: { ...p.businessAsk, budgetItems: copy } };
                        });
                      }}
                      className="sm:col-span-3 glass-input px-2.5 py-1.5 text-xs rounded-xl"
                    />
                    <input
                      disabled={isLocked}
                      value={row.description}
                      placeholder="Line-item description"
                      onChange={(e) =>
                        setAnswers((p) => {
                          const copy = [...p.businessAsk.budgetItems];
                          copy[idx] = { ...copy[idx], description: e.target.value };
                          return { ...p, businessAsk: { ...p.businessAsk, budgetItems: copy } };
                        })
                      }
                      className="sm:col-span-5 glass-input px-2.5 py-1.5 text-xs rounded-xl"
                    />
                    <input
                      disabled={isLocked}
                      type="number"
                      min={0}
                      value={row.amount}
                      onChange={(e) =>
                        setAnswers((p) => {
                          const copy = [...p.businessAsk.budgetItems];
                          copy[idx] = { ...copy[idx], amount: Number(e.target.value) };
                          return { ...p, businessAsk: { ...p.businessAsk, budgetItems: copy } };
                        })
                      }
                      className="sm:col-span-3 glass-input px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-xl"
                    />
                    {!isLocked && answers.businessAsk.budgetItems.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove budget item"
                        onClick={() =>
                          setAnswers((p) => ({
                            ...p,
                            businessAsk: {
                              ...p.businessAsk,
                              budgetItems: p.businessAsk.budgetItems.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                        className="sm:col-span-1 btn-danger !min-h-8 !py-1 !px-2 text-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">What Funds Unlock (Optional)</label>
                    <textarea
                      disabled={isLocked}
                      rows={2}
                      value={answers.businessAsk.whatFundsUnlock}
                      onChange={(e) =>
                        setAnswers((p) => ({
                          ...p,
                          businessAsk: { ...p.businessAsk, whatFundsUnlock: e.target.value },
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Last 12 Months Revenue (Optional)</label>
                    <input
                      disabled={isLocked}
                      type="number"
                      min={0}
                      value={answers.businessAsk.last12MonthsRevenue}
                      onChange={(e) =>
                        setAnswers((p) => ({
                          ...p,
                          businessAsk: {
                            ...p.businessAsk,
                            last12MonthsRevenue: Number(e.target.value),
                          },
                        }))
                      }
                      className={`${inputMonoClass} tabular-nums`}
                    />
                  </div>
                </div>
              </div>
            </details>

            {!isLocked && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const err = validateStepForNext(3);
                    if (err) {
                      setFeedback({ type: 'err', text: err });
                      return;
                    }
                    markSkipped('Optional Budget Breakdown', 4);
                  }}
                  className="btn-secondary text-xs"
                >
                  Skip Optional Budget Breakdown &amp; Continue →
                </button>
              </div>
            )}
          </div>
        )}

        {activeStep === 3 && track === 'SCHOOL' && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium mb-1">Project Title *</label>
              <input
                disabled={isLocked}
                value={answers.projectTitle}
                onChange={(e) => setAnswers((p) => ({ ...p, projectTitle: e.target.value }))}
                placeholder="Solar Robotics Workshop"
                className={inputClass}
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                <label className="font-semibold text-[#0D1B17] dark:text-white">
                  School Project Story &amp; Goals ({minStoryWords}+ words required) *
                </label>
                <span
                  className={`font-mono font-semibold ${
                    countWords(answers.schoolRegistration.projectSummary) >= minStoryWords
                      ? 'text-[#0B5335] dark:text-emerald-300'
                      : 'text-[#92400E] dark:text-amber-300'
                  }`}
                >
                  {countWords(answers.schoolRegistration.projectSummary)} / {minStoryWords} words minimum
                </span>
              </div>
              <textarea
                disabled={isLocked}
                rows={5}
                value={answers.schoolRegistration.projectSummary}
                onChange={(e) =>
                  setAnswers((p) => ({
                    ...p,
                    schoolRegistration: {
                      ...p.schoolRegistration,
                      projectSummary: e.target.value,
                    },
                  }))
                }
                placeholder={`Write at least ${minStoryWords} words explaining your school project, who benefits, and how this grant supports your education...`}
                className={inputClass}
              />
            </div>

            <details className="bento-glass-subtle rounded-2xl p-4 space-y-4">
              <summary className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300 cursor-pointer flex flex-wrap items-center justify-between gap-2">
                <span>Optional Referee Contact &amp; Project Budget Breakdown</span>
                <span className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                  Optional — Expand or skip
                </span>
              </summary>

              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Academic Referee Name (Optional)</label>
                    <input
                      disabled={isLocked}
                      value={answers.schoolRegistration.refereeName}
                      onChange={(e) => {
                        clearSkipped('Optional Referee & Budget');
                        setAnswers((p) => ({
                          ...p,
                          schoolRegistration: {
                            ...p.schoolRegistration,
                            refereeName: e.target.value,
                          },
                        }));
                      }}
                      placeholder="Optional"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Referee Email / Phone (Optional)</label>
                    <input
                      disabled={isLocked}
                      value={answers.schoolRegistration.refereeContact}
                      onChange={(e) =>
                        setAnswers((p) => ({
                          ...p,
                          schoolRegistration: {
                            ...p.schoolRegistration,
                            refereeContact: e.target.value,
                          },
                        }))
                      }
                      placeholder="Optional"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                    Project Budget Breakdown (Total: {schoolBudgetTotal.toLocaleString()})
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((p) => ({
                          ...p,
                          schoolRegistration: {
                            ...p.schoolRegistration,
                            budgetItems: [
                              ...p.schoolRegistration.budgetItems,
                              { category: 'Materials', description: '', amount: 0 },
                            ],
                          },
                        }))
                      }
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Item
                    </button>
                  )}
                </div>
                {answers.schoolRegistration.budgetItems.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      disabled={isLocked}
                      value={row.category}
                      onChange={(e) =>
                        setAnswers((p) => {
                          const copy = [...p.schoolRegistration.budgetItems];
                          copy[idx] = { ...copy[idx], category: e.target.value };
                          return {
                            ...p,
                            schoolRegistration: { ...p.schoolRegistration, budgetItems: copy },
                          };
                        })
                      }
                      className="sm:col-span-3 glass-input px-2.5 py-1.5 text-xs rounded-xl"
                    />
                    <input
                      disabled={isLocked}
                      value={row.description}
                      onChange={(e) =>
                        setAnswers((p) => {
                          const copy = [...p.schoolRegistration.budgetItems];
                          copy[idx] = { ...copy[idx], description: e.target.value };
                          return {
                            ...p,
                            schoolRegistration: { ...p.schoolRegistration, budgetItems: copy },
                          };
                        })
                      }
                      className="sm:col-span-5 glass-input px-2.5 py-1.5 text-xs rounded-xl"
                    />
                    <input
                      disabled={isLocked}
                      type="number"
                      min={0}
                      value={row.amount}
                      onChange={(e) =>
                        setAnswers((p) => {
                          const copy = [...p.schoolRegistration.budgetItems];
                          copy[idx] = { ...copy[idx], amount: Number(e.target.value) };
                          return {
                            ...p,
                            schoolRegistration: { ...p.schoolRegistration, budgetItems: copy },
                          };
                        })
                      }
                      className="sm:col-span-3 glass-input px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-xl"
                    />
                    {!isLocked && answers.schoolRegistration.budgetItems.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove school budget row"
                        onClick={() =>
                          setAnswers((p) => ({
                            ...p,
                            schoolRegistration: {
                              ...p.schoolRegistration,
                              budgetItems: p.schoolRegistration.budgetItems.filter(
                                (_, i) => i !== idx
                              ),
                            },
                          }))
                        }
                        className="sm:col-span-1 btn-danger !min-h-8 !py-1 !px-2 text-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </details>

            {!isLocked && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const err = validateStepForNext(3);
                    if (err) {
                      setFeedback({ type: 'err', text: err });
                      return;
                    }
                    markSkipped('Optional Referee & Budget', 4);
                  }}
                  className="btn-secondary text-xs"
                >
                  Skip Optional Referee &amp; Budget →
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: LEAD CONTACT & OPTIONAL SUPPORTING FILES */}
        {activeStep === 4 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium">
                    Lead Contact / Founder Name *
                  </label>
                  {!isLocked && answers.identity.fullName.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((p) => ({
                          ...p,
                          team: { ...p.team, founderName: p.identity.fullName },
                        }))
                      }
                      className="text-[11px] font-mono text-[#0B5335] dark:text-emerald-300 underline cursor-pointer"
                    >
                      Use my name
                    </button>
                  )}
                </div>
                <input
                  disabled={isLocked}
                  value={answers.team.founderName}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, team: { ...p.team, founderName: e.target.value } }))
                  }
                  placeholder={answers.identity.fullName || 'Your full name'}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Role (Optional)</label>
                <input
                  disabled={isLocked}
                  value={answers.team.founderRole}
                  onChange={(e) =>
                    setAnswers((p) => ({ ...p, team: { ...p.team, founderRole: e.target.value } }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {/* Optional PDF / JPG Upload Vault */}
            <div className="bento-glass-subtle rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#0D1B17] dark:text-white">
                    Optional Document Uploads (PDF or JPG, max 5MB)
                  </h3>
                  <p className="text-xs text-[#2F4942] dark:text-stone-300">
                    Attach any helpful ID, business slip, or school proof if ready—or skip for now and upload later.
                  </p>
                </div>
                {!isLocked && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={docTypeSelect}
                      onChange={(e) => setDocTypeSelect(e.target.value)}
                      className="glass-input px-2.5 py-1.5 text-xs rounded-xl"
                    >
                      <option value="CAC_CERTIFICATE">Business / Corporate Certificate</option>
                      <option value="TAX_CLEARANCE">Tax / Registration Slip</option>
                      <option value="PROOF_OF_ENROLMENT">School Proof of Enrolment</option>
                      <option value="FINANCIAL_STATEMENT">Bank / Activity Statement</option>
                    </select>
                    <label className="btn-primary text-xs cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingDoc ? 'Uploading...' : 'Select PDF / JPG'}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg"
                        disabled={uploadingDoc}
                        onChange={(e) => {
                          clearSkipped('Supporting Documents (PDF/JPG)');
                          handleFileUpload(e);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>

              {docsList.length === 0 ? (
                <div className="text-xs text-[#2F4942] dark:text-stone-300 bento-glass rounded-xl p-4">
                  No documents uploaded yet. You can upload one above or skip to Step 5 right away.
                </div>
              ) : (
                <div className="divide-y divide-emerald-950/10 dark:divide-white/10 bento-glass rounded-2xl overflow-hidden">
                  {docsList.map((doc) => (
                    <div
                      key={doc.id}
                      className="px-4 py-3 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#0D1B17] dark:text-white">
                          {doc.fileName || formatDocType(doc.type)} ·{' '}
                          <span className="font-mono text-[#0B5335] dark:text-emerald-300">
                            {formatDocType(doc.type)}
                          </span>
                        </div>
                        <div className="font-mono text-[#2F4942] dark:text-stone-300">
                          Status:{' '}
                          {doc.verifiedStatus === 'VERIFIED'
                            ? 'Verified'
                            : doc.verifiedStatus === 'REJECTED'
                              ? 'Needs Update'
                              : 'Pending Review'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                        >
                          View <ExternalLink className="w-3 h-3" />
                        </a>
                        {!isLocked && (
                          <button
                            type="button"
                            onClick={() => handleDeleteDocument(doc.id)}
                            className="btn-danger !min-h-8 !py-1 !px-3 text-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Optional Extra Traction & Background Collapsible */}
            <details className="bento-glass-subtle rounded-2xl p-4 space-y-4">
              <summary className="text-xs font-semibold text-[#0B5335] dark:text-emerald-300 cursor-pointer flex flex-wrap items-center justify-between gap-2">
                <span>Optional Traction &amp; Experience Context</span>
                <span className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                  Optional — Expand only if relevant
                </span>
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Customers / Learners (90d)</label>
                  <input
                    disabled={isLocked}
                    type="number"
                    min={0}
                    value={answers.traction.activeCustomers90Days}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        traction: { ...p.traction, activeCustomers90Days: Number(e.target.value) },
                      }))
                    }
                    className={`${inputMonoClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Full-Time Staff</label>
                  <input
                    disabled={isLocked}
                    type="number"
                    min={0}
                    value={answers.team.fullTimeCount}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        team: { ...p.team, fullTimeCount: Number(e.target.value) },
                      }))
                    }
                    className={`${inputMonoClass} tabular-nums`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Experience Summary (Optional)</label>
                  <input
                    disabled={isLocked}
                    value={answers.team.founderExperience100}
                    onChange={(e) =>
                      setAnswers((p) => ({
                        ...p,
                        team: { ...p.team, founderExperience100: e.target.value },
                      }))
                    }
                    placeholder="Optional short background..."
                    className={inputClass}
                  />
                </div>
              </div>
            </details>

            {!isLocked && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!answers.team.founderName.trim() && answers.identity.fullName.trim()) {
                      setAnswers((p) => ({
                        ...p,
                        team: { ...p.team, founderName: p.identity.fullName },
                      }));
                    }
                    markSkipped('Supporting Documents (PDF/JPG)', 5);
                  }}
                  className="btn-secondary text-xs"
                >
                  Skip Document Upload &amp; Continue →
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 5: QUICK REVIEW & CONFIRMATION */}
        {activeStep === 5 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center border-b border-emerald-950/15 dark:border-white/10 pb-1.5">
                  <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                    1. About You &amp; Tier
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => jumpToSection(1)}
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      Edit Step 1
                    </button>
                  )}
                </div>
                <div className="text-xs text-[#2F4942] dark:text-stone-300 space-y-1">
                  <div>
                    Name: {answers.identity.fullName || 'Missing'} ({answers.identity.pronoun || 'Not selected'})
                  </div>
                  <div>Country: {answers.identity.country}</div>
                  <div>Tier: {answers.entryTier}</div>
                </div>
              </div>

              <div className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center border-b border-emerald-950/15 dark:border-white/10 pb-1.5">
                  <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                    {track === 'BUSINESS' ? '2. Venture & Payout Bank' : '2. School & Programme'}
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => jumpToSection(2)}
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      Edit Step 2
                    </button>
                  )}
                </div>
                <div className="text-xs text-[#2F4942] dark:text-stone-300 space-y-1">
                  {track === 'BUSINESS' ? (
                    <>
                      <div>Venture: {answers.entity.legalName || 'Missing'}</div>
                      <div>
                        Bank: {answers.entity.bankName || 'Missing'} ({answers.entity.bankAccountNumber || '—'})
                      </div>
                    </>
                  ) : (
                    <>
                      <div>Institution: {answers.schoolRegistration.institutionName || 'Missing'}</div>
                      <div>Course: {answers.schoolRegistration.course || 'Missing'}</div>
                    </>
                  )}
                </div>
              </div>

              <div className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center border-b border-emerald-950/15 dark:border-white/10 pb-1.5">
                  <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                    3. Title &amp; Story
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => jumpToSection(3)}
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      Edit Step 3
                    </button>
                  )}
                </div>
                <div className="text-xs text-[#2F4942] dark:text-stone-300 space-y-1">
                  <div>Title: {answers.projectTitle || 'Untitled'}</div>
                  <div>
                    Word Count:{' '}
                    {track === 'BUSINESS'
                      ? countWords(answers.businessAsk.description100)
                      : countWords(answers.schoolRegistration.projectSummary)}{' '}
                    words (min {minStoryWords})
                  </div>
                </div>
              </div>

              <div className="bento-glass-subtle rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center border-b border-emerald-950/15 dark:border-white/10 pb-1.5">
                  <span className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                    4. Lead Contact &amp; Files
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => jumpToSection(4)}
                      className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                    >
                      Edit Step 4
                    </button>
                  )}
                </div>
                <div className="text-xs text-[#2F4942] dark:text-stone-300 space-y-1">
                  <div>Lead Contact: {answers.team.founderName || answers.identity.fullName || 'Missing'}</div>
                  <div>Uploaded PDF/JPG Files: {docsList.length}</div>
                </div>
              </div>
            </div>

            {answers.skippedItems.length > 0 && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2 text-xs">
                <div className="font-semibold text-[#92400E] dark:text-amber-300">
                  Skipped Optional Items ({answers.skippedItems.length}) — Finish now or anytime later
                </div>
                <div className="flex flex-wrap gap-2">
                  {answers.skippedItems.map((item) => {
                    const targetStep =
                      item.includes('Registration') || item.includes('School ID')
                        ? 2
                        : item.includes('Budget') || item.includes('Referee')
                          ? 3
                          : 4;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => jumpToSection(targetStep, true)}
                        className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                      >
                        Revisit {item} (Step {targetStep}) →
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="flex items-start gap-3 bento-glass-subtle rounded-2xl p-4 cursor-pointer">
              <input
                disabled={isLocked}
                type="checkbox"
                checked={answers.declarations.truthfulInformation}
                onChange={(e) =>
                  setAnswers((p) => ({
                    ...p,
                    declarations: {
                      ...p.declarations,
                      truthfulInformation: e.target.checked,
                      corporateAccountOnly: e.target.checked,
                      oneEntryPerCycle: e.target.checked,
                      postScreeningFeeRule: e.target.checked,
                    },
                  }))
                }
                className="mt-0.5 accent-[#0B5335]"
              />
              <span className="text-xs text-[#0D1B17] dark:text-stone-200 leading-relaxed">
                I confirm my details are accurate, understand public winner stories require explicit media consent, and accept the one-time monthly grant rules (full refund + tour if selected among 50 monthly winners).
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Typed Signature *</label>
                <input
                  disabled={isLocked}
                  value={answers.declarations.typedSignature}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      declarations: { ...p.declarations, typedSignature: e.target.value },
                    }))
                  }
                  placeholder="Type your full name"
                  className="glass-input w-full px-3 py-2 text-sm font-serif italic rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Date</label>
                <input
                  disabled={isLocked}
                  type="date"
                  value={answers.declarations.declarationDate}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      declarations: { ...p.declarations, declarationDate: e.target.value },
                    }))
                  }
                  className={inputMonoClass}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: PAYMENT & SUBMIT */}
        {activeStep === 6 && (
          <div className="space-y-5">
            {/* Please Wait Banner + Auto Referral Redirect Notice */}
            {(paymentWaitNotice || currentApp?.status === 'PAYMENT_PENDING') && (
              <div className="bento-glass-emerald rounded-2xl p-5 sm:p-6 space-y-3 border border-emerald-400/40 text-white">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-amber-300 font-semibold">
                  <span>
                    CONTESTANT #{currentApp?.contestantNumber || paymentBoxState?.contestantNumber || '—'} · PAYMENT UNDER REVIEW
                  </span>
                  <span>
                    REF: {currentApp?.paymentReferenceId || paymentBoxState?.referenceId || 'LOGGED'}
                  </span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                  {paymentWaitNotice?.title ||
                    formRules?.waitBannerTitle ||
                    'Payment Submitted — Please Wait While Your Payment Is Reviewed'}
                </h3>
                <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                  {paymentWaitNotice?.message ||
                    formRules?.waitBannerMessage ||
                    'We heard your submission! Please wait while your payment is reviewed. Meanwhile, check your 50-referral promise and any skipped optional items below.'}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-mono text-amber-200">
                    Referral Promise: {referralSummary?.verifiedCount ?? 0} / {referralTarget} ({referralsRemaining} left)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      referralSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    className="btn-amber text-xs"
                  >
                    Open Referral Hub &amp; Skipped Items →
                  </button>
                </div>
              </div>
            )}

            {/* Pre-Submission 15-Minute Payment Box & Final Proof Gate */}
            {!isLocked && (
              <div className="space-y-5">
                {!user.emailVerified ? (
                  <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center gap-2 text-xs text-[#92400E] dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Verify your Gmail / Email link in Priority Step 1 above before opening the 15-minute payment box.
                  </div>
                ) : (
                  <div className="bento-glass-subtle rounded-2xl p-5 space-y-4 border border-[#0B5335]/25">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-white/10 pb-3">
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300 font-semibold">
                          Step 6 · Timed 15-Minute Payment Box (200 Monthly Spots)
                        </div>
                        <h3 className="font-serif text-lg font-semibold text-[#0D1B17] dark:text-white">
                          Draw Random Contestant # (1–200) &amp; Copy Payment Instructions
                        </h3>
                      </div>
                      {!paymentBoxState ? (
                        <button
                          type="button"
                          disabled={openingPayBox}
                          onClick={() => handleOpenPaymentBox(false)}
                          className="btn-primary text-xs shrink-0"
                        >
                          {openingPayBox
                            ? 'Reserving Contestant Slot...'
                            : `Open 15-Min Payment Box (₦${(answers.entryTier === 'TEAM' ? feeDefaults.team : feeDefaults.individual).toLocaleString()})`}
                        </button>
                      ) : (
                        <FifteenMinTimer
                          expiresAtIso={paymentBoxState.expiresAt}
                          onExpire={() =>
                            setPaymentBoxState((prev) =>
                              prev ? { ...prev, expired: true } : prev
                            )
                          }
                        />
                      )}
                    </div>

                    {paymentBoxState && (
                      <>
                        {paymentBoxState.expired ? (
                          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 space-y-3 text-xs">
                            <div className="font-semibold text-red-900 dark:text-red-200 flex items-center gap-2">
                              <Clock className="w-4 h-4 shrink-0" />
                              15-Minute Payment Window Elapsed — Account Hidden for Security
                            </div>
                            <p className="text-[#2F4942] dark:text-stone-300">
                              The auto-generated account number has cleared. Your Contestant #{String(paymentBoxState.contestantNumber).padStart(3, '0')} reservation can be prolonged immediately below, or open Support Chat for recovery help.
                            </p>
                            <button
                              type="button"
                              disabled={openingPayBox}
                              onClick={() => handleOpenPaymentBox(true)}
                              className="btn-amber text-xs"
                            >
                              {openingPayBox ? 'Prolonging Window...' : 'Prolong & Refresh 15-Min Box'}
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                            <div className="bento-glass rounded-xl p-3 space-y-1">
                              <div className="text-[10px] font-mono uppercase text-[#2F4942] dark:text-stone-400">
                                Random Contestant #
                              </div>
                              <div className="font-mono text-lg font-bold text-[#0B5335] dark:text-emerald-300 tabular-nums">
                                #{String(paymentBoxState.contestantNumber).padStart(3, '0')} / {monthlyCohort?.maxContestants ?? 200}
                              </div>
                              <div className="text-[11px] text-[#2F4942] dark:text-stone-300">
                                Tier: {formatEntryTier(answers.entryTier)}
                              </div>
                            </div>

                            <div className="bento-glass rounded-xl p-3 space-y-1">
                              <div className="text-[10px] font-mono uppercase text-[#2F4942] dark:text-stone-400">
                                Designated Bank &amp; Name
                              </div>
                              <div className="font-semibold text-[#0D1B17] dark:text-white">
                                {paymentBoxState.bankName}
                              </div>
                              <div className="text-[11px] text-[#2F4942] dark:text-stone-300">
                                {paymentBoxState.accountName}
                              </div>
                            </div>

                            <div className="bento-glass rounded-xl p-3 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-mono uppercase text-[#2F4942] dark:text-stone-400">
                                  Account Number
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText('acct', paymentBoxState.accountNumber)}
                                  className="btn-secondary !min-h-7 !py-0.5 !px-2 text-[10px]"
                                >
                                  <Copy className="w-3 h-3" />
                                  {copiedField === 'acct' ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                              <div className="font-mono text-base font-bold text-[#0B5335] dark:text-emerald-300 tabular-nums">
                                {paymentBoxState.accountNumber}
                              </div>
                              <div className="font-mono text-[11px] text-[#92400E] dark:text-amber-300">
                                {paymentBoxState.currency} {Number(paymentBoxState.expectedAmount).toLocaleString()}
                              </div>
                            </div>

                            <div className="bento-glass rounded-xl p-3 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-mono uppercase text-[#2F4942] dark:text-stone-400">
                                  Reference ID
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText('ref', paymentBoxState.referenceId)}
                                  className="btn-secondary !min-h-7 !py-0.5 !px-2 text-[10px]"
                                >
                                  <Copy className="w-3 h-3" />
                                  {copiedField === 'ref' ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                              <div className="font-mono text-xs font-bold text-[#0D1B17] dark:text-white break-all">
                                {paymentBoxState.referenceId}
                              </div>
                            </div>
                          </div>
                        )}

                        <form onSubmit={handleSubmitPaymentProof} className="space-y-3 border-t border-emerald-950/15 dark:border-white/10 pt-3">
                          <div className="text-xs font-semibold text-[#0D1B17] dark:text-white">
                            Confirm Transfer Completion (Remark + Receipt Image/PDF Proof)
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                            <input
                              required
                              value={paymentRemark}
                              onChange={(e) => setPaymentRemark(e.target.value)}
                              placeholder="Enter sender bank name, transfer remark, or transaction timestamp..."
                              className="md:col-span-7 glass-input px-3 py-2 text-xs rounded-xl"
                            />
                            <label className="md:col-span-5 btn-secondary text-xs cursor-pointer truncate">
                              <Upload className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {paymentReceiptFile ? paymentReceiptFile.fileName : 'Attach Transfer Receipt (JPG/PNG/PDF)'}
                              </span>
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                onChange={handleSelectReceiptProofFile}
                                className="hidden"
                              />
                            </label>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <span className="text-xs text-[#2F4942] dark:text-stone-300">
                              On submit, you will hear a confirmation chime, see our Wait notice, and jump to your Referral Hub.
                            </span>
                            <div className="flex flex-col sm:flex-row flex-wrap gap-2 w-full sm:w-auto">
                              <button
                                type="submit"
                                disabled={submittingProof}
                                className="btn-primary w-full sm:w-auto text-xs"
                              >
                                {submittingProof ? 'Submitting Proof...' : 'Confirm Transfer & Submit'}
                              </button>
                              <button
                                type="button"
                                disabled={submittingApp}
                                onClick={handleFinalSubmit}
                                className="btn-secondary w-full sm:w-auto text-xs"
                              >
                                {submittingApp ? 'Submitting...' : 'Save Draft / Direct Submit'}
                              </button>
                            </div>
                          </div>
                        </form>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Step Next/Back Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-950/15 dark:border-white/10 pt-4">
          <button
            type="button"
            disabled={activeStep <= 1}
            onClick={() => jumpToSection(activeStep - 1)}
            className="btn-secondary text-xs"
          >
            ← Previous Step
          </button>
          {activeStep < 6 && (
            <button
              type="button"
              onClick={() => jumpToSection(activeStep + 1)}
              className="btn-primary text-xs"
            >
              Next Step →
            </button>
          )}
        </div>
      </section>

      {/* Community Referral Hub — 50 Nominations Auto-Spot Promise & Skipped Items */}
      <section ref={referralSectionRef} className="bento-glass rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-950/15 dark:border-white/10 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300 flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              Referral Promise &amp; {referralTarget}-Referral Auto-Spot Pathway
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
              Invite Fellow Builders · Track Your {referralTarget}-Referral Promise
            </h2>
          </div>
          <div className="bento-glass-emerald rounded-2xl px-4 py-2.5 text-white text-right">
            <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
              Verified Referrals Progress
            </div>
            <div className="font-mono text-lg font-bold tabular-nums">
              {referralSummary?.verifiedCount ?? 0} / {referralTarget}
              {referralSummary?.federalAutoWinUnlocked
                ? ' · 50-REFERRAL PRIORITY UNLOCKED'
                : ` · ${referralsRemaining} left`}
            </div>
          </div>
        </div>

        <div className="bento-glass-subtle rounded-2xl p-4 text-xs sm:text-sm text-[#2F4942] dark:text-stone-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-[#0B5335] dark:text-emerald-300">The {referralTarget}-Referral Promise:</strong>{' '}
            Every applicant who invites {referralTarget} verified builders unlocks 1 guaranteed spot without waiting on lottery luck. You currently have{' '}
            <strong className="font-mono text-[#92400E] dark:text-amber-300">{referralsRemaining} referrals left</strong>.
          </span>
        </div>

        {answers.skippedItems.length > 0 && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2 text-xs">
            <div className="font-semibold text-[#92400E] dark:text-amber-300">
              Optional Items You Skipped ({answers.skippedItems.length}) — Jump Back Anytime
            </div>
            <div className="flex flex-wrap gap-2">
              {answers.skippedItems.map((item) => {
                const targetStep =
                  item.includes('Registration') || item.includes('School ID')
                    ? 2
                    : item.includes('Budget') || item.includes('Referee')
                      ? 3
                      : 4;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      jumpToSection(targetStep, true);
                      wizardSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
                  >
                    Finish {item} (Step {targetStep}) →
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="w-full h-2.5 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-amber-500 transition-all duration-300 rounded-full"
            style={{
              width: `${Math.min(100, Math.round(((referralSummary?.verifiedCount ?? 0) / Math.max(1, referralTarget)) * 100))}%`,
            }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddReferral} className="lg:col-span-6 bento-glass-subtle rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0D1B17] dark:text-white">
                Register Someone You Believe In
              </span>
              <span className="font-mono text-[#0B5335] dark:text-emerald-300">
                Code: {referralSummary?.referralCode || user.referralCode || `PAEEGF-${user.id}79`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={nomineeName}
                onChange={(e) => setNomineeName(e.target.value)}
                placeholder="Nominee Full Name"
                className={inputClass}
              />
              <input
                required
                type="email"
                value={nomineeEmail}
                onChange={(e) => setNomineeEmail(e.target.value)}
                placeholder="Nominee Email Address"
                className={inputClass}
              />
            </div>
            <input
              value={nomineeNote}
              onChange={(e) => setNomineeNote(e.target.value)}
              placeholder="Why do you believe in their business, school, or family?"
              className={inputClass}
            />
            <button
              type="submit"
              disabled={sendingReferral}
              className="btn-primary w-full text-xs"
            >
              {sendingReferral ? 'Sending Nomination...' : 'Send Nomination & Increment Counter'}
            </button>
          </form>

          <div className="lg:col-span-6 bento-glass-subtle rounded-2xl p-5 space-y-3">
            <div className="text-xs font-semibold text-[#0D1B17] dark:text-white">
              Your Community Nominations ({referralSummary?.referrals.length ?? 0})
            </div>
            {!referralSummary || referralSummary.referrals.length === 0 ? (
              <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                Share your referral code above or invite elders, widows, rural inventors, and
                schools directly. Reaching {referralTarget} referrals unlocks 1 guaranteed Priority Spot.
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto divide-y divide-emerald-950/10 dark:divide-white/10 text-xs">
                {referralSummary.referrals.map((r) => (
                  <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#0D1B17] dark:text-white">
                        {r.nomineeName}
                      </div>
                      <div className="text-[11px] font-mono text-[#2F4942] dark:text-stone-400">
                        {r.nomineeEmail}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-[#0B5335] dark:text-emerald-300">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* My Applications Ledger, Editable Payout Account & Official Receipts */}
      <section ref={ledgerSectionRef} className="bento-glass rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="border-b border-emerald-950/15 dark:border-white/10 pb-3">
          <h2 className="font-serif text-2xl font-semibold text-[#0D1B17] dark:text-white">
            My Applications, Contestant Slots &amp; Receipts
          </h2>
        </div>

        {loading ? (
          <div className="py-6 text-xs text-[#2F4942] dark:text-stone-300">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="py-6 text-xs text-[#2F4942] dark:text-stone-300">
            Start typing in Step 1 above to auto-create your autosaved draft.
          </div>
        ) : (
          <div className="divide-y divide-emerald-950/10 dark:divide-white/10">
            {applications.map((appItem) => {
              const paidPayment = appItem.payments.find(
                (p) => p.status === 'PAID' || p.status === 'PAID_OVERPAID'
              );
              const payoutStage = appItem.payoutStatus || 'PROCESSING';
              const appEntityBank = appItem.answersJson?.entity || {};

              return (
                <div
                  key={appItem.id}
                  className="py-5 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#2F4942] dark:text-stone-300">
                        <span>APP-{appItem.id}</span>
                        {appItem.contestantNumber && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#0B5335] dark:text-emerald-300 font-semibold">
                              Contestant #{String(appItem.contestantNumber).padStart(3, '0')}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0B5335] dark:text-emerald-300 font-semibold">
                          {formatEntryTier(appItem.entryTier)} · {appItem.track === 'SCHOOL' ? 'School' : 'Business'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Status: {formatAppStatus(appItem.status)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Payment: {formatPayStatus(appItem.paymentStatus)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#92400E] dark:text-amber-300 font-semibold">
                          Payout: {formatPayoutStage(payoutStage)}
                        </span>
                      </div>
                      <div className="font-medium text-sm text-[#0D1B17] dark:text-white flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#2F4942] dark:text-stone-400" />
                        {String(appItem.answersJson?.projectTitle || 'Grant Draft Application')}
                      </div>
                      <div className="text-xs text-[#2F4942] dark:text-stone-300 flex flex-wrap items-center gap-3">
                        <span>
                          Expected Award:{' '}
                          <strong className="font-mono text-[#0D1B17] dark:text-white">
                            {feeDefaults.currency}{' '}
                            {Number(
                              appItem.expectedGrantAmount ||
                                appItem.answersJson?.expectedGrantAmount ||
                                5000000
                            ).toLocaleString()}
                          </strong>
                        </span>
                        {appEntityBank.bankName && (
                          <span className="font-mono">
                            Payout Bank: {appEntityBank.bankName} ({appEntityBank.bankAccountNumber})
                          </span>
                        )}
                      </div>
                      {appItem.screeningReason && (
                        <div className="text-xs text-[#2F4942] dark:text-stone-300">
                          Review Note: {appItem.screeningReason}
                        </div>
                      )}
                      {appItem.virtualAccountNumber && (
                        <div className="text-xs font-mono text-[#0B5335] dark:text-emerald-300">
                          Checkout Account: {appItem.virtualBankName || virtualBank.name}{' '}
                          · {appItem.virtualAccountNumber}
                        </div>
                      )}
                      {appItem.secondChanceGranted && (
                        <div className="text-xs font-mono text-[#0B5335] dark:text-emerald-300">
                          Free Next-Cycle Re-Entry Active — Greater Continuity Weighting Unlocked!
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBankAppId(appItem.id);
                          setBankForm({
                            bankName: String(appEntityBank.bankName || ''),
                            bankAccountName: String(appEntityBank.bankAccountName || ''),
                            bankAccountNumber: String(appEntityBank.bankAccountNumber || ''),
                            expectedGrantAmount: Number(
                              appItem.expectedGrantAmount ||
                                appItem.answersJson?.expectedGrantAmount ||
                                5000000
                            ),
                          });
                        }}
                        className="btn-secondary text-xs"
                      >
                        Edit Settlement Account
                      </button>

                      {appItem.status !== 'DRAFT' && (
                        <button
                          type="button"
                          disabled={rerollingAppId === appItem.id}
                          onClick={() => handleReroll(appItem.id)}
                          className="btn-amber text-xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {rerollingAppId === appItem.id
                            ? 'Activating...'
                            : `Re-Enter Next Month (₦${feeDefaults.reroll.toLocaleString()})`}
                        </button>
                      )}

                      {paidPayment ? (
                        <button
                          type="button"
                          onClick={() => handleViewReceipt(paidPayment.id)}
                          className="btn-secondary text-xs"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Receipt ({paidPayment.receiptNumber})
                        </button>
                      ) : appItem.status === 'PASSED_SCREENING' &&
                        (!appItem.paymentDeadlineAt ||
                          simNow().getTime() <= new Date(appItem.paymentDeadlineAt).getTime()) ? (
                        <span className="text-xs font-mono text-[#0B5335] dark:text-emerald-300">
                          Complete Settlement Above
                        </span>
                      ) : (
                        <span className="text-xs font-mono text-[#2F4942] dark:text-stone-300">
                          {formatAppStatus(appItem.status)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Payout Milestone Tracker */}
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono">
                    {(['PROCESSING', 'VERIFIED', 'COMPLETED'] as const).map((stepName) => {
                      const activeIdx =
                        payoutStage === 'COMPLETED' ? 2 : payoutStage === 'VERIFIED' ? 1 : 0;
                      const stepIdx =
                        stepName === 'COMPLETED' ? 2 : stepName === 'VERIFIED' ? 1 : 0;
                      const reached = stepIdx <= activeIdx;
                      return (
                        <div
                          key={stepName}
                          className={`rounded-xl px-3 py-1.5 text-center border ${
                            reached
                              ? 'bg-[#0B5335]/10 border-[#0B5335]/40 text-[#0B5335] dark:bg-emerald-500/20 dark:border-emerald-400/40 dark:text-emerald-300 font-semibold'
                              : 'border-emerald-950/15 dark:border-white/10 text-[#2F4942] dark:text-stone-400'
                          }`}
                        >
                          {stepName === 'COMPLETED'
                            ? 'Completed'
                            : stepName === 'VERIFIED'
                              ? 'Verified'
                              : 'Processing'}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Settlement Bank Modal (with Back, Close, Escape & Backdrop Dismissal) */}
      {editingBankAppId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingBankAppId(null)}
        >
          <form
            onSubmit={handleSaveBankDetails}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bento-glass rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-emerald-950/15 dark:border-white/10 pb-3">
              <button
                type="button"
                onClick={() => setEditingBankAppId(null)}
                className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
              >
                ← Back
              </button>
              <span className="text-xs font-mono text-[#92400E] dark:text-amber-300 font-semibold">
                APP-{editingBankAppId} Settlement Details
              </span>
              <button
                type="button"
                onClick={() => setEditingBankAppId(null)}
                className="btn-secondary !min-h-8 !py-1 !px-3 text-xs"
              >
                Close
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Settlement Bank Name</label>
                <input
                  required
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm((p) => ({ ...p, bankName: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Account Name (Must Match Entity / School)
                </label>
                <input
                  required
                  value={bankForm.bankAccountName}
                  onChange={(e) => setBankForm((p) => ({ ...p, bankAccountName: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Account Number</label>
                <input
                  required
                  value={bankForm.bankAccountNumber}
                  onChange={(e) => setBankForm((p) => ({ ...p, bankAccountNumber: e.target.value }))}
                  className={inputMonoClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Expected Grant Amount ({feeDefaults.currency})
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={bankForm.expectedGrantAmount}
                  onChange={(e) =>
                    setBankForm((p) => ({ ...p, expectedGrantAmount: Number(e.target.value) }))
                  }
                  className={inputMonoClass}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBankAppId(null)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBank}
                className="btn-primary text-xs"
              >
                {savingBank ? 'Saving...' : 'Save Settlement Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}

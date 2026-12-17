export type UserRole =
  | 'APPLICANT'
  | 'SUPER_ADMIN'
  | 'FINANCE_OFFICER'
  | 'SCREENING_OFFICER'
  | 'REVIEWER'
  | 'CONTENT_MODERATOR';

export type TrackType = 'BUSINESS' | 'SCHOOL';

export type PriorityCategory =
  | 'GENERAL'
  | 'ELDERLY_MATRIARCH'
  | 'WIDOW'
  | 'UNSUPPORTED_FAMILY'
  | 'OVERLOOKED_INNOVATOR'
  | string;

export type EntryTier = 'INDIVIDUAL' | 'TEAM';

export type TeamScopeMode = 'PER_MEMBER_STEP' | 'SHARED_POOL' | 'REGIONAL_SCALE';

export type CycleStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'CLOSED'
  | 'SCREENING'
  | 'PAYMENT'
  | 'SELECTION'
  | 'AWARDED';

export type SponsorTier = 'LEAD_FEDERAL' | 'CO_FUNDER' | 'IN_KIND' | 'PATRON';

export type PublicRoutePath =
  | '/'
  | '/eligibility'
  | '/about'
  | '/sponsors'
  | '/sectors'
  | '/business-grant'
  | '/school-grant'
  | '/how-it-works'
  | '/winners'
  | '/faq'
  | '/contact'
  | '/legal/terms'
  | '/legal/privacy'
  | '/legal/refund-policy'
  | '/legal/grant-rules'
  | '/portal';

export interface AuthUser {
  id: number;
  email: string;
  phone: string | null;
  fullName?: string | null;
  role: UserRole;
  emailVerified: boolean;
  phoneVerified: boolean;
  active?: boolean;
  referralCode?: string | null;
  allowedRoutes?: string[];
  avatarUrl?: string | null;
  createdAt?: string;
  // Enriched CRM fields populated for Admin User Directory
  pronoun?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  preferredContact?: string | null;
  whatsappNumber?: string | null;
  entityName?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
  applicationsCount?: number;
  latestAppId?: number | null;
  latestTrack?: TrackType | null;
  latestStatus?: string | null;
  latestPaymentStatus?: string | null;
  latestContestantNumber?: number | null;
  latestEntryTier?: EntryTier | null;
  latestProjectTitle?: string | null;
  latestExpectedGrantAmount?: number | null;
  referralsCount?: number;
  referralsRemaining?: number;
  unreadSupportCount?: number;
}

export interface Cycle {
  id: number;
  name: string;
  track: 'BUSINESS' | 'SCHOOL' | 'BOTH';
  openAt: string;
  closeAt: string;
  screeningDays: number;
  paymentWindowDays: number;
  winnersBusiness: number;
  winnersSchool: number;
  feeAmount: number;
  schoolFeeAmount: number;
  teamFeeAmount?: number;
  rerollFeeAmount?: number;
  maxContestants?: number;
  feeCurrency: string;
  secondChanceEnabled: boolean;
  status: CycleStatus;
  createdAt: string;
}

export interface Sponsor {
  id: number;
  tier: SponsorTier;
  name: string;
  logoUrl: string;
  linkUrl: string;
  roleDescription: string;
  active: boolean;
}

export interface Winner {
  id: number;
  applicationId?: number | null;
  cycleId: number;
  cycleName?: string;
  track: TrackType;
  publicName: string;
  businessName: string;
  country: string;
  sector: string;
  institutionName?: string | null;
  course?: string | null;
  photoUrl: string;
  videoUrl: string | null;
  testimonial: string;
  awardDate?: string | null;
  branchRegion?: string | null;
  storyChallenge?: string | null;
  storyTransformation?: string | null;
  storyAdvice?: string | null;
  consentPublic: boolean;
  mediaStatus: 'PENDING_MEDIA' | 'APPROVED' | 'RETURNED_FOR_REVISION' | string;
  moderatorNotes?: string | null;
  approvedBy: number | null;
  approvedAt: string | null;
  publicPending?: boolean;
}

export interface SecondChanceRecord {
  id: number;
  applicationId: number;
  userId: number;
  track: TrackType;
  sourceCycleId: number;
  sourceCycleName?: string;
  targetCycleId: number | null;
  targetCycleName?: string | null;
  targetCycleStatus?: string | null;
  reentryStatus: 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'EXPIRED' | string;
  freeReentry: boolean;
  contactStatus: string;
  confirmedApplicationId: number | null;
  confirmedAt: string | null;
  expiredAt: string | null;
  createdAt: string;
  applicantEmail?: string;
  applicantName?: string;
  previousAnswers?: Record<string, any> | null;
  previousAnswersJson?: Record<string, any>;
  previousDocuments?: ApplicationDocument[];
}

export interface Testimonial {
  id: number;
  winnerId: number;
  quote: string;
  mediaUrl: string | null;
  approved: boolean;
  createdAt: string;
}

export interface LegalIdentity {
  programmeName: string;
  motto?: string;
  rcNumber: string;
  registeredAddress: string;
  supportEmail: string;
  supportPhone: string;
  contactPerson?: string;
  paymentAccountName?: string;
  jurisdiction: string;
  responseWindow?: string;
}

export interface PolicySetting {
  title: string;
  effectiveDate?: string;
  summary?: string;
  fullText: string;
}

export interface FaqSettingItem {
  question: string;
  answer: string;
}

export interface HomeHeroSetting {
  kicker?: string;
  headline: string;
  subhead: string;
  motto?: string;
  primaryCta: string;
  captionLabel?: string;
  captionText?: string;
}

export interface FoundingSpeechSetting {
  founderName: string;
  founderTitle: string;
  addressTitle: string;
  deliveredLocation: string;
  deliveredDate: string;
  photoUrl: string;
  openingQuote: string;
  paragraphs: string[];
  closingSignature: string;
}

export type CarouselTransitionMode = 'slide' | 'rotate' | 'cube' | 'scale-flip';

export interface CarouselSlideItem {
  id: string;
  title: string;
  subtitle: string;
  awardeeName: string;
  countryBranch: string;
  awardDate: string;
  awardBadge: string;
  imageUrl: string;
  ctaLabel: string;
}

export interface RegionalBranchItem {
  id: string;
  name: string;
  armType: 'CONTINENTAL_AFRICA' | 'INTERNATIONAL_DIASPORA';
  cityCountry: string;
  deskFocus: string;
  address: string;
}

export interface ReferralRecord {
  id: number;
  referrerUserId: number;
  nomineeEmail: string;
  nomineeName: string;
  nomineeCountry: string;
  track: TrackType;
  note?: string | null;
  status: 'INVITED' | 'VERIFIED' | 'AUTO_AWARD_QUALIFIED' | string;
  createdAt: string;
}

export interface ReferralSummary {
  referralCode: string;
  verifiedCount: number;
  targetForAutoWin: number;
  federalAutoWinUnlocked: boolean;
  referrals: ReferralRecord[];
}

export interface PaymentClearingOption {
  id: string;
  code: string;
  label: string;
  description: string;
  instructions: string;
  currencies: string[];
  active: boolean;
}

export interface RotatingTreasuryAccount {
  id: string;
  label: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  swiftOrRouting?: string;
  referenceFormat?: string;
  currency: string;
  methodCode: string;
  notes?: string;
  active: boolean;
}

export interface PaymentPreDraftTemplate {
  id: string;
  name: string;
  description: string;
  referenceFormat: string;
  methodCode: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  swiftOrRouting: string;
  currency: string;
  notes: string;
}

export interface PaymentClearingConfig {
  rotationMode: 'PER_APPLICATION_HASH' | 'ROUND_ROBIN' | 'MANUAL_ADMIN_ASSIGNED';
  rotationNotice: string;
  securityPolicyNote: string;
  referenceFormat?: string;
  paymentOptions: PaymentClearingOption[];
  rotatingAccounts: RotatingTreasuryAccount[];
  preDraftTemplates?: PaymentPreDraftTemplate[];
}

export interface MonthlyCohortStatus {
  phase: 'REGISTRATION_OPEN' | 'POOL_FULL_WAIT' | 'OUTREACH_WINDOW' | 'ANNOUNCEMENT_TOUR' | 'TRANSITION';
  phaseLabel: string;
  phaseDetail: string;
  nextMilestoneLabel: string;
  nextMilestoneIso: string;
  claimedSlots: number;
  maxContestants: number;
  remainingSlots: number;
  isRegistrationOpen: boolean;
  winnersTarget: number;
  currentMonthLabel: string;
  tourCountries: string[];
}

export interface SupportMessage {
  id: number;
  threadKey: string;
  userId: number | null;
  senderRole: 'USER' | 'ADMIN' | string;
  senderLabel: string;
  messageText: string;
  attachmentUrl?: string | null;
  readByUser: boolean;
  readByAdmin: boolean;
  collapsed: boolean;
  createdAt: string;
}

export interface UserNotification {
  id: number;
  userId: number | null;
  category: 'DEADLINE' | 'WINNER' | 'PAYMENT' | 'NEWS' | 'GRANT' | 'REFERRAL' | 'CHAT' | string;
  title: string;
  body: string;
  targetRoute: PublicRoutePath | string;
  targetSection: string;
  read?: boolean;
  isRead?: boolean;
  createdAt: string;
}

export interface EmailTemplateItem {
  subject: string;
  body: string;
}

export type EmailTemplatesSetting = Record<string, EmailTemplateItem>;

export interface FormRulesSetting {
  minStoryWords: number;
  maxContestants: number;
  allowSkipOptional: boolean;
  waitBannerTitle: string;
  waitBannerMessage: string;
}

export interface PublicBootstrapData {
  cycles: Cycle[];
  upcomingCycle?: Cycle | null;
  monthlyCohort?: MonthlyCohortStatus;
  sponsors: Sponsor[];
  winners: Winner[];
  testimonials: Testimonial[];
  regionalBranches?: RegionalBranchItem[];
  settings: {
    legal_identity: LegalIdentity;
    refund_policy: PolicySetting;
    terms_of_service: PolicySetting;
    privacy_policy: PolicySetting;
    grant_rules?: PolicySetting;
    home_hero?: HomeHeroSetting;
    founding_speech?: FoundingSpeechSetting;
    carousel_slides?: { items: CarouselSlideItem[]; defaultTransition?: CarouselTransitionMode };
    faq_entries?: { items: FaqSettingItem[] };
    payment_clearing_config?: PaymentClearingConfig;
    email_templates?: EmailTemplatesSetting;
    form_rules?: FormRulesSetting;
  };
  africanCountries: string[];
  hasSuperAdmin: boolean;
  clockOffsetMs?: number;
  offsetBanner?: string;
}

export interface ApplicantProfile {
  id: number;
  userId: number;
  fullName: string;
  dob: string;
  nationality: string;
  country: string;
  state: string;
  city: string;
  idType: string;
  idNumber: string;
  applicantType: TrackType;
}

export interface CorporateEntity {
  id: number;
  userId: number;
  legalName: string;
  rcNumber: string;
  smedanNumber: string | null;
  tin: string;
  registrationDate: string;
  registeredAddress: string;
  operationalAddress: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  accountNameMatchesEntity: boolean;
}

export interface PaymentRecord {
  id: number;
  applicationId: number | null;
  targetAccountNumber?: string | null;
  targetAccountLabel?: string | null;
  amount: number;
  expectedAmount?: number | null;
  delta?: number;
  currency: string;
  gateway: string;
  gatewayReference: string;
  status: string;
  receiptUrl: string | null;
  receiptNumber: string | null;
  programmeLegalName: string | null;
  programmeRcNumber: string | null;
  notes?: string | null;
  paidAt: string | null;
  createdAt: string;
  entityLegalName?: string | null;
  entityRcNumber?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  applicantEmail?: string | null;
  track?: TrackType | null;
  cycleName?: string | null;
}

export interface ApplicationDocument {
  id: number;
  applicationId: number;
  type: string;
  fileName?: string | null;
  fileUrl: string;
  verifiedStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  uploadedAt: string;
}

export interface ApplicationRecord {
  id: number;
  cycleId: number;
  track: TrackType;
  userId: number;
  entityId: number | null;
  status: string;
  answersJson: Record<string, any>;
  completenessScore: number;
  submittedAt: string | null;
  screenedAt?: string | null;
  screeningReason?: string | null;
  paymentDeadlineAt?: string | null;
  virtualAccountNumber?: string | null;
  virtualBankName?: string | null;
  assignedPaymentMethod?: string | null;
  screeningScore: number | null;
  assignedReviewerIds?: number[];
  reviewerNotes: string | null;
  paymentStatus: string;
  secondChanceGranted?: boolean;
  priorityCategory?: string;
  priorityStory?: string | null;
  verificationStatus?: string;
  payoutStatus?: string;
  expectedGrantAmount?: number | null;
  entryTier?: EntryTier;
  teamMemberCount?: number;
  teamMembersJson?: Array<{ name: string; role: string; email?: string; phone?: string }>;
  contestantNumber?: number | null;
  paymentBoxExpiresAt?: string | null;
  paymentRemark?: string | null;
  paymentReceiptUrl?: string | null;
  paymentReferenceId?: string | null;
  resubmissionCount?: number;
  rerollCount?: number;
  documents: ApplicationDocument[];
  payments: PaymentRecord[];
}

export interface LedgerPreviewRow {
  refCode: string;
  recipientOrEntity: string;
  countryBranch: string;
  track: TrackType;
  priorityWindow: string;
  verification: string;
  rubricScore: number;
  referralsCount: number;
  status: string;
  awardAmount: string;
  awardDate: string;
}

export interface OfficialReceipt {
  id: number;
  receiptNumber: string;
  status: string;
  amount: number;
  currency: string;
  gateway: string;
  gatewayReference: string;
  paidAt: string | null;
  programmeLegalName: string;
  programmeRcNumber: string;
  registeredAddress: string;
  supportEmail: string;
  applicantName: string;
  entityLegalName: string;
  entityRcNumber: string;
  track: TrackType;
  applicationId: number;
}

export interface OutboxMessage {
  id: number;
  userId: number | null;
  applicationId: number | null;
  recipientEmail: string;
  category: string;
  subject: string;
  bodyText: string;
  actionLabel: string | null;
  actionUrl: string | null;
  payloadJson: Record<string, any> | null;
  status: string;
  editedBy: number | null;
  sentAt: string | null;
  createdAt: string;
}

export interface FinanceAlert {
  id: number;
  alertType: string;
  applicationId: number | null;
  paymentId: number | null;
  accountNumber: string;
  expectedAmount: number;
  receivedAmount: number;
  currency: string;
  notes: string;
  resolved: boolean;
  resolvedBy: number | null;
  createdAt: string;
}

export interface EligibilitySeedData {
  country: string;
  dob: string;
  track: TrackType;
  applicantType: string;
}

export interface AuditLogRow {
  id: number;
  actorId: number | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson: Record<string, unknown> | null;
  afterJson: Record<string, unknown> | null;
  ip: string;
  createdAt: string;
}

export interface QaChecklistItem {
  key: string;
  label: string;
  category: 'AUTOMATED' | 'MANUAL';
  autoPassed: boolean | null;
  manualPassed: boolean;
  status: 'PASS' | 'FAIL';
  detail: string;
  note?: string;
}

export interface DemoStepResult {
  step: number;
  title: string;
  passed: boolean;
  detail: string;
}

export interface SimulationResetReport {
  beforeCounts: Record<string, number>;
  afterCounts: Record<string, number>;
  baselineCounts: Record<string, number>;
  exactMatch: boolean;
  resetAt: string;
}

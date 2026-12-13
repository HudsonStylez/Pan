import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
  'APPLICANT',
  'SUPER_ADMIN',
  'FINANCE_OFFICER',
  'SCREENING_OFFICER',
  'REVIEWER',
  'CONTENT_MODERATOR',
]);

export const applicantTypeEnum = pgEnum('applicant_type', ['BUSINESS', 'SCHOOL']);

export const cycleTrackEnum = pgEnum('cycle_track', ['BUSINESS', 'SCHOOL', 'BOTH']);

export const cycleStatusEnum = pgEnum('cycle_status', [
  'DRAFT',
  'OPEN',
  'CLOSED',
  'SCREENING',
  'PAYMENT',
  'SELECTION',
  'AWARDED',
]);

export const applicationStatusEnum = pgEnum('application_status', [
  'DRAFT',
  'SUBMITTED',
  'SCREENING',
  'PASSED_SCREENING',
  'ELIGIBILITY_FAILED',
  'SHORTLISTED',
  'PAYMENT_PENDING',
  'PAYMENT_EXPIRED',
  'PAID',
  'SECOND_CHANCE',
  'SELECTED',
  'AWARDED',
  'REJECTED',
  'REFUNDED',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'PENDING',
  'PAID',
  'UNDERPAID',
  'PAID_OVERPAID',
  'LATE_PAYMENT',
  'ORPHAN_PAYMENT',
  'FAILED',
  'REFUNDED',
]);

export const documentStatusEnum = pgEnum('document_status', [
  'PENDING',
  'VERIFIED',
  'REJECTED',
]);

export const sponsorTierEnum = pgEnum('sponsor_tier', [
  'LEAD_FEDERAL',
  'CO_FUNDER',
  'IN_KIND',
  'PATRON',
]);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  phone: text('phone').unique(),
  passwordHash: text('password_hash'),
  role: userRoleEnum('role').notNull().default('APPLICANT'),
  emailVerified: boolean('email_verified').notNull().default(false),
  phoneVerified: boolean('phone_verified').notNull().default(false),
  active: boolean('active').notNull().default(true),
  emailVerificationTokenHash: text('email_verification_token_hash'),
  phoneOtpHash: text('phone_otp_hash'),
  phoneOtpExpiresAt: timestamp('phone_otp_expires_at'),
  referralCode: text('referral_code'),
  referredByUserId: integer('referred_by_user_id'),
  allowedRoutes: jsonb('allowed_routes').$type<string[]>().notNull().default([]),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const applicantProfiles = pgTable(
  'applicant_profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    fullName: text('full_name').notNull(),
    dob: text('dob').notNull(),
    nationality: text('nationality').notNull(),
    country: text('country').notNull(),
    state: text('state').notNull(),
    city: text('city').notNull(),
    idType: text('id_type').notNull(),
    idNumber: text('id_number').notNull(),
    applicantType: applicantTypeEnum('applicant_type').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('applicant_profiles_id_number_idx').on(table.idNumber)]
);

export const entities = pgTable(
  'entities',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    legalName: text('legal_name').notNull(),
    rcNumber: text('rc_number').notNull(),
    smedanNumber: text('smedan_number'),
    tin: text('tin').notNull(),
    registrationDate: text('registration_date').notNull(),
    registeredAddress: text('registered_address').notNull(),
    operationalAddress: text('operational_address').notNull(),
    bankName: text('bank_name').notNull(),
    bankAccountName: text('bank_account_name').notNull(),
    bankAccountNumber: text('bank_account_number').notNull(),
    accountNameMatchesEntity: boolean('account_name_matches_entity').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('entities_rc_number_idx').on(table.rcNumber),
    uniqueIndex('entities_bank_account_number_idx').on(table.bankAccountNumber),
  ]
);

export const cycles = pgTable('cycles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  track: cycleTrackEnum('track').notNull().default('BOTH'),
  openAt: timestamp('open_at').notNull(),
  closeAt: timestamp('close_at').notNull(),
  screeningDays: integer('screening_days').notNull().default(14),
  paymentWindowDays: integer('payment_window_days').notNull().default(7),
  winnersBusiness: integer('winners_business').notNull().default(35),
  winnersSchool: integer('winners_school').notNull().default(15),
  feeAmount: integer('fee_amount').notNull().default(5000),
  schoolFeeAmount: integer('school_fee_amount').notNull().default(5000),
  teamFeeAmount: integer('team_fee_amount').notNull().default(20000),
  rerollFeeAmount: integer('reroll_fee_amount').notNull().default(1500),
  maxContestants: integer('max_contestants').notNull().default(200),
  feeCurrency: text('fee_currency').notNull().default('NGN'),
  secondChanceEnabled: boolean('second_chance_enabled').notNull().default(true),
  status: cycleStatusEnum('status').notNull().default('DRAFT'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const applications = pgTable(
  'applications',
  {
    id: serial('id').primaryKey(),
    cycleId: integer('cycle_id')
      .notNull()
      .references(() => cycles.id, { onDelete: 'cascade' }),
    track: applicantTypeEnum('track').notNull(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    entityId: integer('entity_id').references(() => entities.id, { onDelete: 'set null' }),
    status: applicationStatusEnum('status').notNull().default('DRAFT'),
    answersJson: jsonb('answers_json').$type<Record<string, unknown>>().notNull().default({}),
    completenessScore: integer('completeness_score').notNull().default(0),
    submittedAt: timestamp('submitted_at'),
    screenedAt: timestamp('screened_at'),
    screeningReason: text('screening_reason'),
    paymentDeadlineAt: timestamp('payment_deadline_at'),
    virtualAccountNumber: text('virtual_account_number'),
    virtualBankName: text('virtual_bank_name'),
    assignedPaymentMethod: text('assigned_payment_method'),
    screeningScore: integer('screening_score'),
    assignedReviewerIds: jsonb('assigned_reviewer_ids').$type<number[]>().notNull().default([]),
    reviewerNotes: text('reviewer_notes'),
    paymentStatus: text('payment_status').notNull().default('UNPAID'),
    secondChanceGranted: boolean('second_chance_granted').notNull().default(false),
    priorityCategory: text('priority_category').notNull().default('STANDARD'),
    priorityStory: text('priority_story'),
    verificationStatus: text('verification_status').notNull().default('PENDING_REVIEW'),
    payoutStatus: text('payout_status').notNull().default('NOT_STARTED'),
    expectedGrantAmount: integer('expected_grant_amount'),
    entryTier: text('entry_tier').notNull().default('INDIVIDUAL'),
    teamMemberCount: integer('team_member_count').notNull().default(1),
    teamMembersJson: jsonb('team_members_json')
      .$type<Array<{ name: string; role: string; email?: string; phone?: string }>>()
      .notNull()
      .default([]),
    contestantNumber: integer('contestant_number'),
    paymentBoxExpiresAt: timestamp('payment_box_expires_at'),
    paymentRemark: text('payment_remark'),
    paymentReceiptUrl: text('payment_receipt_url'),
    resubmissionCount: integer('resubmission_count').notNull().default(0),
    rerollCount: integer('reroll_count').notNull().default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('applications_cycle_track_user_idx').on(table.cycleId, table.track, table.userId),
  ]
);

export const referrals = pgTable('referrals', {
  id: serial('id').primaryKey(),
  referrerUserId: integer('referrer_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  nomineeEmail: text('nominee_email').notNull(),
  nomineeName: text('nominee_name').notNull(),
  nomineeCountry: text('nominee_country').notNull(),
  track: applicantTypeEnum('track').notNull().default('BUSINESS'),
  note: text('note'),
  status: text('status').notNull().default('VERIFIED'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id').references(() => applications.id, { onDelete: 'cascade' }),
  targetAccountNumber: text('target_account_number'),
  targetAccountLabel: text('target_account_label'),
  amount: integer('amount').notNull(),
  expectedAmount: integer('expected_amount'),
  currency: text('currency').notNull().default('NGN'),
  gateway: text('gateway').notNull().default('CORPORATE_BANK_TRANSFER'),
  gatewayReference: text('gateway_reference').notNull().unique(),
  status: paymentStatusEnum('status').notNull().default('PENDING'),
  receiptUrl: text('receipt_url'),
  receiptNumber: text('receipt_number'),
  programmeLegalName: text('programme_legal_name'),
  programmeRcNumber: text('programme_rc_number'),
  notes: text('notes'),
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id')
    .notNull()
    .references(() => applications.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  fileName: text('file_name'),
  fileUrl: text('file_url').notNull(),
  verifiedStatus: documentStatusEnum('verified_status').notNull().default('PENDING'),
  uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
});

export const reviewers = pgTable('reviewers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  sectorTrack: text('sector_track').notNull().default('GENERAL'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const scores = pgTable(
  'scores',
  {
    id: serial('id').primaryKey(),
    applicationId: integer('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    reviewerId: integer('reviewer_id')
      .notNull()
      .references(() => reviewers.id, { onDelete: 'cascade' }),
    rubricJson: jsonb('rubric_json').$type<Record<string, number>>().notNull().default({}),
    totalScore: integer('total_score').notNull(),
    recommendation: text('recommendation').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('scores_application_reviewer_idx').on(table.applicationId, table.reviewerId)]
);

export const outboxMessages = pgTable('outbox_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  applicationId: integer('application_id').references(() => applications.id, { onDelete: 'set null' }),
  recipientEmail: text('recipient_email').notNull(),
  category: text('category').notNull(),
  subject: text('subject').notNull(),
  bodyText: text('body_text').notNull(),
  actionLabel: text('action_label'),
  actionUrl: text('action_url'),
  payloadJson: jsonb('payload_json').$type<Record<string, unknown>>(),
  status: text('status').notNull().default('PENDING'),
  editedBy: integer('edited_by').references(() => users.id, { onDelete: 'set null' }),
  sentAt: timestamp('sent_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const financeAlerts = pgTable('finance_alerts', {
  id: serial('id').primaryKey(),
  alertType: text('alert_type').notNull(),
  applicationId: integer('application_id').references(() => applications.id, { onDelete: 'set null' }),
  paymentId: integer('payment_id').references(() => payments.id, { onDelete: 'set null' }),
  accountNumber: text('account_number').notNull(),
  expectedAmount: integer('expected_amount').notNull().default(0),
  receivedAmount: integer('received_amount').notNull(),
  currency: text('currency').notNull().default('NGN'),
  notes: text('notes').notNull(),
  resolved: boolean('resolved').notNull().default(false),
  resolvedBy: integer('resolved_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const sponsors = pgTable('sponsors', {
  id: serial('id').primaryKey(),
  tier: sponsorTierEnum('tier').notNull(),
  name: text('name').notNull(),
  logoUrl: text('logo_url').notNull(),
  linkUrl: text('link_url').notNull(),
  roleDescription: text('role_description').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const winners = pgTable('winners', {
  id: serial('id').primaryKey(),
  applicationId: integer('application_id').references(() => applications.id, { onDelete: 'set null' }),
  cycleId: integer('cycle_id')
    .notNull()
    .references(() => cycles.id, { onDelete: 'cascade' }),
  track: applicantTypeEnum('track').notNull(),
  publicName: text('public_name').notNull(),
  businessName: text('business_name').notNull(),
  country: text('country').notNull(),
  sector: text('sector').notNull(),
  institutionName: text('institution_name'),
  course: text('course'),
  photoUrl: text('photo_url').notNull().default(''),
  videoUrl: text('video_url'),
  testimonial: text('testimonial').notNull().default(''),
  awardDate: text('award_date'),
  branchRegion: text('branch_region'),
  storyChallenge: text('story_challenge'),
  storyTransformation: text('story_transformation'),
  storyAdvice: text('story_advice'),
  consentPublic: boolean('consent_public').notNull().default(false),
  mediaStatus: text('media_status').notNull().default('PENDING_MEDIA'),
  moderatorNotes: text('moderator_notes'),
  approvedBy: integer('approved_by').references(() => users.id, { onDelete: 'set null' }),
  approvedAt: timestamp('approved_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const secondChances = pgTable(
  'second_chances',
  {
    id: serial('id').primaryKey(),
    applicationId: integer('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    track: applicantTypeEnum('track').notNull(),
    sourceCycleId: integer('source_cycle_id')
      .notNull()
      .references(() => cycles.id, { onDelete: 'cascade' }),
    targetCycleId: integer('target_cycle_id').references(() => cycles.id, { onDelete: 'set null' }),
    reentryStatus: text('reentry_status').notNull().default('PENDING_CONFIRMATION'),
    freeReentry: boolean('free_reentry').notNull().default(true),
    contactStatus: text('contact_status').notNull().default('NOTIFIED'),
    confirmedApplicationId: integer('confirmed_application_id').references(() => applications.id, {
      onDelete: 'set null',
    }),
    confirmedAt: timestamp('confirmed_at'),
    expiredAt: timestamp('expired_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('second_chances_application_idx').on(table.applicationId)]
);

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  winnerId: integer('winner_id')
    .notNull()
    .references(() => winners.id, { onDelete: 'cascade' }),
  quote: text('quote').notNull(),
  mediaUrl: text('media_url'),
  approved: boolean('approved').notNull().default(false),
  approvedBy: integer('approved_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  valueJson: jsonb('value_json').$type<Record<string, unknown>>().notNull(),
  updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorId: integer('actor_id').references(() => users.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  beforeJson: jsonb('before_json').$type<Record<string, unknown> | null>(),
  afterJson: jsonb('after_json').$type<Record<string, unknown> | null>(),
  ip: text('ip').notNull().default('unknown'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const emailLogs = pgTable('email_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  recipientEmail: text('recipient_email').notNull(),
  template: text('template').notNull(),
  status: text('status').notNull(),
  providerId: text('provider_id'),
  sentAt: timestamp('sent_at').notNull().defaultNow(),
});

export const supportMessages = pgTable('support_messages', {
  id: serial('id').primaryKey(),
  threadKey: text('thread_key').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  senderRole: text('sender_role').notNull(),
  senderLabel: text('sender_label').notNull(),
  messageText: text('message_text').notNull(),
  attachmentUrl: text('attachment_url'),
  readByUser: boolean('read_by_user').notNull().default(false),
  readByAdmin: boolean('read_by_admin').notNull().default(false),
  collapsed: boolean('collapsed').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const userNotifications = pgTable('user_notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  category: text('category').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  targetRoute: text('target_route').notNull().default('/portal'),
  targetSection: text('target_section').notNull().default('overview'),
  readByUserIds: jsonb('read_by_user_ids').$type<number[]>().notNull().default([]),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(applicantProfiles, {
    fields: [users.id],
    references: [applicantProfiles.userId],
  }),
  entities: many(entities),
  applications: many(applications),
  reviewerProfile: one(reviewers, {
    fields: [users.id],
    references: [reviewers.userId],
  }),
}));

export const entitiesRelations = relations(entities, ({ one, many }) => ({
  owner: one(users, {
    fields: [entities.userId],
    references: [users.id],
  }),
  applications: many(applications),
}));

export const cyclesRelations = relations(cycles, ({ many }) => ({
  applications: many(applications),
  winners: many(winners),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  cycle: one(cycles, {
    fields: [applications.cycleId],
    references: [cycles.id],
  }),
  applicant: one(users, {
    fields: [applications.userId],
    references: [users.id],
  }),
  entity: one(entities, {
    fields: [applications.entityId],
    references: [entities.id],
  }),
  payments: many(payments),
  documents: many(documents),
  scores: many(scores),
}));

export const winnersRelations = relations(winners, ({ one, many }) => ({
  cycle: one(cycles, {
    fields: [winners.cycleId],
    references: [cycles.id],
  }),
  testimonials: many(testimonials),
}));

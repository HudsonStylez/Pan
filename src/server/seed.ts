import { count, eq } from 'drizzle-orm';
import { db, pool } from '../db/index.ts';
import {
  applicantProfiles,
  applications,
  auditLogs,
  cycles,
  documents,
  emailLogs,
  entities,
  financeAlerts,
  outboxMessages,
  payments,
  referrals,
  reviewers,
  scores,
  secondChances,
  settings,
  sponsors,
  supportMessages,
  testimonials,
  userNotifications,
  users,
  winners,
} from '../db/schema.ts';
import {
  cycle as simCycle,
  fees as simFees,
  generateDeterministicAccountNumber,
  programme,
  seededSimAccounts,
  seededSponsors,
  seededWinners,
  simNow,
  slots as simSlots,
  virtualBank,
} from '../lib/sim/config.ts';
import { reset as resetClock, setOffset } from '../lib/sim/clock.ts';
import {
  DEFAULT_CAROUSEL_SLIDES,
  DEFAULT_EMAIL_TEMPLATES,
  DEFAULT_FAQ_ENTRIES,
  DEFAULT_FORM_RULES,
  DEFAULT_FOUNDING_SPEECH,
  DEFAULT_GRANT_RULES,
  DEFAULT_HOME_HERO,
  DEFAULT_LEGAL_IDENTITY,
  DEFAULT_PAYMENT_CLEARING_CONFIG,
  DEFAULT_PRIVACY_POLICY,
  DEFAULT_QA_CHECKLIST_STATE,
  DEFAULT_REFUND_POLICY,
  DEFAULT_TERMS_OF_SERVICE,
} from './constants.ts';
import { hashPassword } from './crypto.ts';
import { recordAudit } from './audit.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureInitialFoundationData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

function buildSeededBusinessAnswers(params: {
  fullName: string;
  email: string;
  phone: string;
  legalName: string;
  rcNumber: string;
  smedanNumber: string;
  tin: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  country: string;
  state: string;
  city: string;
  idNumber: string;
  sector: string;
  projectTitle: string;
  summary: string;
  amountRequested: number;
}) {
  return {
    sector: params.sector,
    projectTitle: params.projectTitle,
    identity: {
      fullName: params.fullName,
      dob: '1991-06-15',
      nationality: params.country,
      country: params.country,
      state: params.state,
      city: params.city,
      phone: params.phone,
      email: params.email,
      idType: 'NIN',
      idNumber: params.idNumber,
      applicantType: 'BUSINESS',
    },
    entity: {
      legalName: params.legalName,
      rcNumber: params.rcNumber,
      smedanNumber: params.smedanNumber,
      tin: params.tin,
      registrationDate: '2022-04-12',
      registeredAddress: `18 Enterprise Way, ${params.city}, ${params.state}`,
      operationalAddress: `18 Enterprise Way, ${params.city}, ${params.state}`,
      bankName: params.bankName,
      bankAccountName: params.bankAccountName,
      bankAccountNumber: params.bankAccountNumber,
      accountNameMatchesEntity: true,
    },
    businessAsk: {
      sector: params.sector,
      description100: params.summary,
      problemAndEvidence:
        'Regional clinics and agro-cooperatives lose up to 34% of cold-sensitive stock due to grid outages exceeding 9 hours per day.',
      differentiation:
        'Modular lithium-iron storage paired with local technician telemetry cuts levelized maintenance cost by 38% over diesel.',
      fundingAmountRequested: params.amountRequested,
      budgetItems: [
        { category: 'Equipment', description: 'Commercial inverter & solar storage rack', amount: Math.round(params.amountRequested * 0.6) },
        { category: 'Installation', description: 'Grid integration & safety commissioning', amount: Math.round(params.amountRequested * 0.25) },
        { category: 'Training', description: 'Local technician certification & spares', amount: Math.round(params.amountRequested * 0.15) },
      ],
      whatFundsUnlock: 'Doubles regional processing capacity and adds 14 permanent technical jobs within 12 months.',
      milestonePlan12Months:
        'Q1: Equipment procurement; Q2: Commissioning & pilot; Q3: Regional commercial rollout; Q4: Independent audit & second shift.',
      impactIndicators: [
        '4,200 direct households or clinic patients served monthly',
        '14 full-time technical and logistics jobs created',
        '42% reduction in post-harvest or cold-chain spoilage',
      ],
      revenueModel: 'B2B service subscriptions plus Pay-As-You-Store cooling fees.',
      last12MonthsRevenue: 18500000,
    },
    traction: {
      activeCustomers90Days: 64,
      lastFinancialYearRevenue: 16200000,
      monthlyBurn: 950000,
      runwayMonths: 9,
      priorFunding: [
        { amount: 2500000, source: 'Founder Seed Equity', year: '2023' },
      ],
    },
    team: {
      founderName: params.fullName,
      founderRole: 'Managing Director',
      founderExperience100:
        'Eight years managing industrial power and agro-logistics deployments across West Africa, leading cross-functional engineering and compliance teams.',
      members: [
        { name: 'Ibrahim Musa', role: 'Lead Operations Engineer', employmentType: 'FULL_TIME' },
        { name: 'Ngozi Eze', role: 'Finance & Compliance Lead', employmentType: 'FULL_TIME' },
      ],
      fullTimeCount: 8,
      partTimeCount: 3,
      contractorCount: 2,
      statedSkillGap: 'Automated supply-chain QA analytics and export quality certification.',
      legalSignatory: params.fullName,
    },
    riskCompliance: {
      disclosures: {
        sanctionsOrLitigation: { answer: 'NO', explanation: '' },
        insolvencyOrBankruptcy: { answer: 'NO', explanation: '' },
        relatedPartyOverlap: { answer: 'NO', explanation: '' },
        taxArrears: { answer: 'NO', explanation: '' },
      },
      consentChecks: {
        auditInspection: true,
        duplicateCheckConsent: true,
        privacyCharterConsent: true,
      },
    },
    declarations: {
      truthfulInformation: true,
      corporateAccountOnly: true,
      oneEntryPerCycle: true,
      postScreeningFeeRule: true,
      typedSignature: params.fullName,
      declarationDate: '2026-11-22',
    },
  };
}

function buildSeededSchoolAnswers(params: {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  idNumber: string;
  institutionName: string;
  studentId: string;
}) {
  return {
    sector: 'STEM & Technical School Labs',
    projectTitle: 'Nyeri Solar Robotics & IoT Student Makerspace',
    identity: {
      fullName: params.fullName,
      dob: '2003-08-19',
      nationality: params.country,
      country: params.country,
      state: params.state,
      city: params.city,
      phone: params.phone,
      email: params.email,
      idType: 'NIN',
      idNumber: params.idNumber,
      applicantType: 'SCHOOL',
    },
    schoolRegistration: {
      institutionName: params.institutionName,
      studentId: params.studentId,
      level: 'Undergraduate / Diploma Year 3',
      course: 'Mechatronics & Renewable Energy Engineering',
      expectedGraduation: '2027-07-30',
      refereeName: 'Dr. Samuel Kariuki',
      refereeContact: 's.kariuki@nyeritech.edu.ke (+254711223344)',
      projectSummary:
        'Building a shared low-cost solar robotics prototyping bench inside our accredited technical institute to train 180 secondary and diploma students annually in sensor calibration and agricultural automation.',
      budgetItems: [
        { category: 'Lab Kits', description: '20 Microcontroller & solar sensor training kits', amount: 1800000 },
        { category: 'Bench Power', description: 'Solar backup inverter and battery safety enclosure', amount: 950000 },
        { category: 'Curriculum', description: 'Open-source printed workshop workbooks', amount: 350000 },
      ],
    },
    traction: {
      activeCustomers90Days: 95,
      lastFinancialYearRevenue: 0,
      monthlyBurn: 120000,
      runwayMonths: 12,
      priorFunding: [
        { amount: 300000, source: 'Institutional Science Club Micro-Grant', year: '2025' },
      ],
    },
    team: {
      founderName: params.fullName,
      founderRole: 'Student Project Lead',
      founderExperience100:
        'President of the Nyeri Mechatronics Society and winner of the 2025 Rift Valley Secondary & Tertiary Applied Robotics Challenge.',
      members: [
        { name: 'Brian Ochieng', role: 'Embedded Systems Co-Lead', employmentType: 'PART_TIME' },
        { name: 'Faith Wambui', role: 'Workshop Curriculum Coordinator', employmentType: 'PART_TIME' },
      ],
      fullTimeCount: 0,
      partTimeCount: 4,
      contractorCount: 1,
      statedSkillGap: 'PCB stencil assembly and industrial enclosure fabrication.',
      legalSignatory: 'Dr. Samuel Kariuki (Dean of Engineering)',
    },
    riskCompliance: {
      disclosures: {
        sanctionsOrLitigation: { answer: 'NO', explanation: '' },
        insolvencyOrBankruptcy: { answer: 'NO', explanation: '' },
        relatedPartyOverlap: { answer: 'NO', explanation: '' },
        taxArrears: { answer: 'NO', explanation: '' },
      },
      consentChecks: {
        auditInspection: true,
        duplicateCheckConsent: true,
        privacyCharterConsent: true,
      },
    },
    declarations: {
      truthfulInformation: true,
      corporateAccountOnly: true,
      oneEntryPerCycle: true,
      postScreeningFeeRule: true,
      typedSignature: params.fullName,
      declarationDate: '2026-11-22',
    },
  };
}

export async function loadPersistedClockOffset(): Promise<number> {
  const [clockRow] = await db
    .select()
    .from(settings)
    .where(eq(settings.key, 'sim_clock_offset'))
    .limit(1);
  if (clockRow && typeof (clockRow.valueJson as any)?.offsetMs === 'number') {
    const val = Number((clockRow.valueJson as any).offsetMs) || 0;
    setOffset(val);
    return val;
  }
  await db
    .insert(settings)
    .values({ key: 'sim_clock_offset', valueJson: { offsetMs: 0 } })
    .onConflictDoNothing();
  setOffset(0);
  return 0;
}

async function ensureSchemaUpgrades(): Promise<void> {
  if (!process.env.SQL_HOST) {
    await pool.query(`
      DO $$ BEGIN CREATE TYPE user_role AS ENUM ('APPLICANT', 'SUPER_ADMIN', 'FINANCE_OFFICER', 'SCREENING_OFFICER', 'REVIEWER', 'CONTENT_MODERATOR'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE TYPE applicant_type AS ENUM ('BUSINESS', 'SCHOOL'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE TYPE cycle_track AS ENUM ('BUSINESS', 'SCHOOL', 'BOTH'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE TYPE cycle_status AS ENUM ('DRAFT', 'OPEN', 'CLOSED', 'SCREENING', 'PAYMENT', 'SELECTION', 'AWARDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE TYPE application_status AS ENUM ('DRAFT', 'SUBMITTED', 'SCREENING', 'PASSED_SCREENING', 'ELIGIBILITY_FAILED', 'SHORTLISTED', 'PAYMENT_PENDING', 'PAYMENT_EXPIRED', 'PAID', 'SECOND_CHANCE', 'SELECTED', 'AWARDED', 'REJECTED', 'REFUNDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE TYPE payment_status AS ENUM ('PENDING', 'PAID', 'UNDERPAID', 'PAID_OVERPAID', 'LATE_PAYMENT', 'ORPHAN_PAYMENT', 'FAILED', 'REFUNDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE TYPE document_status AS ENUM ('PENDING', 'VERIFIED', 'REJECTED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
      DO $$ BEGIN CREATE TYPE sponsor_tier AS ENUM ('LEAD_FEDERAL', 'CO_FUNDER', 'IN_KIND', 'PATRON'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      CREATE TABLE IF NOT EXISTS users (
        id serial PRIMARY KEY,
        uid text UNIQUE,
        email text NOT NULL UNIQUE,
        phone text UNIQUE,
        password_hash text,
        role user_role NOT NULL DEFAULT 'APPLICANT',
        email_verified boolean NOT NULL DEFAULT false,
        phone_verified boolean NOT NULL DEFAULT false,
        active boolean NOT NULL DEFAULT true,
        email_verification_token_hash text,
        phone_otp_hash text,
        phone_otp_expires_at timestamp,
        referral_code text,
        referred_by_user_id integer,
        allowed_routes jsonb NOT NULL DEFAULT '[]'::jsonb,
        avatar_url text,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS applicant_profiles (
        id serial PRIMARY KEY,
        user_id integer NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        full_name text NOT NULL,
        dob text NOT NULL,
        nationality text NOT NULL,
        country text NOT NULL,
        state text NOT NULL,
        city text NOT NULL,
        id_type text NOT NULL,
        id_number text NOT NULL,
        applicant_type applicant_type NOT NULL,
        created_at timestamp NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS applicant_profiles_id_number_idx ON applicant_profiles(id_number);

      CREATE TABLE IF NOT EXISTS entities (
        id serial PRIMARY KEY,
        user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        legal_name text NOT NULL,
        rc_number text NOT NULL,
        smedan_number text,
        tin text NOT NULL,
        registration_date text NOT NULL,
        registered_address text NOT NULL,
        operational_address text NOT NULL,
        bank_name text NOT NULL,
        bank_account_name text NOT NULL,
        bank_account_number text NOT NULL,
        account_name_matches_entity boolean NOT NULL DEFAULT false,
        created_at timestamp NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS entities_rc_number_idx ON entities(rc_number);
      CREATE UNIQUE INDEX IF NOT EXISTS entities_bank_account_number_idx ON entities(bank_account_number);

      CREATE TABLE IF NOT EXISTS cycles (
        id serial PRIMARY KEY,
        name text NOT NULL,
        track cycle_track NOT NULL DEFAULT 'BOTH',
        open_at timestamp NOT NULL,
        close_at timestamp NOT NULL,
        screening_days integer NOT NULL DEFAULT 14,
        payment_window_days integer NOT NULL DEFAULT 7,
        winners_business integer NOT NULL DEFAULT 35,
        winners_school integer NOT NULL DEFAULT 15,
        fee_amount integer NOT NULL DEFAULT 5000,
        school_fee_amount integer NOT NULL DEFAULT 5000,
        team_fee_amount integer NOT NULL DEFAULT 20000,
        reroll_fee_amount integer NOT NULL DEFAULT 1500,
        max_contestants integer NOT NULL DEFAULT 200,
        fee_currency text NOT NULL DEFAULT 'NGN',
        second_chance_enabled boolean NOT NULL DEFAULT true,
        status cycle_status NOT NULL DEFAULT 'DRAFT',
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS applications (
        id serial PRIMARY KEY,
        cycle_id integer NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
        track applicant_type NOT NULL,
        user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        entity_id integer REFERENCES entities(id) ON DELETE SET NULL,
        status application_status NOT NULL DEFAULT 'DRAFT',
        answers_json jsonb NOT NULL DEFAULT '{}'::jsonb,
        completeness_score integer NOT NULL DEFAULT 0,
        submitted_at timestamp,
        screened_at timestamp,
        screening_reason text,
        payment_deadline_at timestamp,
        virtual_account_number text,
        virtual_bank_name text,
        assigned_payment_method text,
        screening_score integer,
        assigned_reviewer_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
        reviewer_notes text,
        payment_status text NOT NULL DEFAULT 'UNPAID',
        second_chance_granted boolean NOT NULL DEFAULT false,
        priority_category text NOT NULL DEFAULT 'STANDARD',
        priority_story text,
        verification_status text NOT NULL DEFAULT 'PENDING_REVIEW',
        payout_status text NOT NULL DEFAULT 'NOT_STARTED',
        expected_grant_amount integer,
        entry_tier text NOT NULL DEFAULT 'INDIVIDUAL',
        team_member_count integer NOT NULL DEFAULT 1,
        team_members_json jsonb NOT NULL DEFAULT '[]'::jsonb,
        contestant_number integer,
        payment_box_expires_at timestamp,
        payment_remark text,
        payment_receipt_url text,
        resubmission_count integer NOT NULL DEFAULT 0,
        reroll_count integer NOT NULL DEFAULT 0,
        created_at timestamp NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS applications_cycle_track_user_idx ON applications(cycle_id, track, user_id);

      CREATE TABLE IF NOT EXISTS payments (
        id serial PRIMARY KEY,
        application_id integer REFERENCES applications(id) ON DELETE CASCADE,
        target_account_number text,
        target_account_label text,
        amount integer NOT NULL,
        expected_amount integer,
        currency text NOT NULL DEFAULT 'NGN',
        gateway text NOT NULL DEFAULT 'CORPORATE_BANK_TRANSFER',
        gateway_reference text NOT NULL UNIQUE,
        status payment_status NOT NULL DEFAULT 'PENDING',
        receipt_url text,
        receipt_number text,
        programme_legal_name text,
        programme_rc_number text,
        notes text,
        paid_at timestamp,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS documents (
        id serial PRIMARY KEY,
        application_id integer NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        type text NOT NULL,
        file_name text,
        file_url text NOT NULL,
        verified_status document_status NOT NULL DEFAULT 'PENDING',
        uploaded_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS reviewers (
        id serial PRIMARY KEY,
        user_id integer NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        sector_track text NOT NULL DEFAULT 'GENERAL',
        active boolean NOT NULL DEFAULT true,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS scores (
        id serial PRIMARY KEY,
        application_id integer NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        reviewer_id integer NOT NULL REFERENCES reviewers(id) ON DELETE CASCADE,
        rubric_json jsonb NOT NULL DEFAULT '{}'::jsonb,
        total_score integer NOT NULL,
        recommendation text NOT NULL,
        notes text,
        created_at timestamp NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS scores_application_reviewer_idx ON scores(application_id, reviewer_id);

      CREATE TABLE IF NOT EXISTS outbox_messages (
        id serial PRIMARY KEY,
        user_id integer REFERENCES users(id) ON DELETE CASCADE,
        application_id integer REFERENCES applications(id) ON DELETE SET NULL,
        recipient_email text NOT NULL,
        category text NOT NULL,
        subject text NOT NULL,
        body_text text NOT NULL,
        action_label text,
        action_url text,
        payload_json jsonb,
        status text NOT NULL DEFAULT 'PENDING',
        edited_by integer REFERENCES users(id) ON DELETE SET NULL,
        sent_at timestamp,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS finance_alerts (
        id serial PRIMARY KEY,
        alert_type text NOT NULL,
        application_id integer REFERENCES applications(id) ON DELETE SET NULL,
        payment_id integer REFERENCES payments(id) ON DELETE SET NULL,
        account_number text NOT NULL,
        expected_amount integer NOT NULL DEFAULT 0,
        received_amount integer NOT NULL,
        currency text NOT NULL DEFAULT 'NGN',
        notes text NOT NULL,
        resolved boolean NOT NULL DEFAULT false,
        resolved_by integer REFERENCES users(id) ON DELETE SET NULL,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS sponsors (
        id serial PRIMARY KEY,
        tier sponsor_tier NOT NULL,
        name text NOT NULL,
        logo_url text NOT NULL,
        link_url text NOT NULL,
        role_description text NOT NULL,
        active boolean NOT NULL DEFAULT true,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS winners (
        id serial PRIMARY KEY,
        application_id integer REFERENCES applications(id) ON DELETE SET NULL,
        cycle_id integer NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
        track applicant_type NOT NULL,
        public_name text NOT NULL,
        business_name text NOT NULL,
        country text NOT NULL,
        sector text NOT NULL,
        institution_name text,
        course text,
        photo_url text NOT NULL DEFAULT '',
        video_url text,
        testimonial text NOT NULL DEFAULT '',
        award_date text,
        branch_region text,
        story_challenge text,
        story_transformation text,
        story_advice text,
        consent_public boolean NOT NULL DEFAULT false,
        media_status text NOT NULL DEFAULT 'PENDING_MEDIA',
        moderator_notes text,
        approved_by integer REFERENCES users(id) ON DELETE SET NULL,
        approved_at timestamp,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS second_chances (
        id serial PRIMARY KEY,
        application_id integer NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        track applicant_type NOT NULL,
        source_cycle_id integer NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
        target_cycle_id integer REFERENCES cycles(id) ON DELETE SET NULL,
        reentry_status text NOT NULL DEFAULT 'PENDING_CONFIRMATION',
        free_reentry boolean NOT NULL DEFAULT true,
        contact_status text NOT NULL DEFAULT 'NOTIFIED',
        confirmed_application_id integer REFERENCES applications(id) ON DELETE SET NULL,
        confirmed_at timestamp,
        expired_at timestamp,
        created_at timestamp NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS second_chances_application_idx ON second_chances(application_id);

      CREATE TABLE IF NOT EXISTS testimonials (
        id serial PRIMARY KEY,
        winner_id integer NOT NULL REFERENCES winners(id) ON DELETE CASCADE,
        quote text NOT NULL,
        media_url text,
        approved boolean NOT NULL DEFAULT false,
        approved_by integer REFERENCES users(id) ON DELETE SET NULL,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS settings (
        key text PRIMARY KEY,
        value_json jsonb NOT NULL,
        updated_by integer REFERENCES users(id) ON DELETE SET NULL,
        updated_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id serial PRIMARY KEY,
        actor_id integer REFERENCES users(id) ON DELETE SET NULL,
        action text NOT NULL,
        entity_type text NOT NULL,
        entity_id text NOT NULL,
        before_json jsonb,
        after_json jsonb,
        ip text NOT NULL DEFAULT 'unknown',
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS email_logs (
        id serial PRIMARY KEY,
        user_id integer REFERENCES users(id) ON DELETE CASCADE,
        recipient_email text NOT NULL,
        template text NOT NULL,
        status text NOT NULL,
        provider_id text,
        sent_at timestamp NOT NULL DEFAULT now()
      );
    `);
  }

  const colCheck = await pool.query(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (
        (table_name = 'users' AND column_name IN ('referral_code', 'referred_by_user_id', 'allowed_routes', 'avatar_url'))
        OR (table_name = 'cycles' AND column_name IN ('team_fee_amount', 'reroll_fee_amount', 'max_contestants'))
        OR (table_name = 'applications' AND column_name IN (
          'priority_category', 'priority_story', 'verification_status', 'payout_status', 'expected_grant_amount',
          'entry_tier', 'team_member_count', 'team_members_json', 'contestant_number', 'payment_box_expires_at',
          'payment_remark', 'payment_receipt_url', 'resubmission_count', 'reroll_count'
        ))
        OR (table_name = 'winners' AND column_name IN ('award_date', 'branch_region', 'story_challenge', 'story_transformation', 'story_advice'))
        OR (table_name = 'referrals' AND column_name = 'id')
        OR (table_name = 'support_messages' AND column_name = 'id')
        OR (table_name = 'user_notifications' AND column_name = 'id')
      )
  `);
  if ((colCheck.rowCount ?? 0) >= 29) {
    return;
  }
  try {
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_code text;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by_user_id integer;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_routes jsonb NOT NULL DEFAULT '[]'::jsonb;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url text;

      ALTER TABLE cycles ADD COLUMN IF NOT EXISTS team_fee_amount integer NOT NULL DEFAULT 20000;
      ALTER TABLE cycles ADD COLUMN IF NOT EXISTS reroll_fee_amount integer NOT NULL DEFAULT 1500;
      ALTER TABLE cycles ADD COLUMN IF NOT EXISTS max_contestants integer NOT NULL DEFAULT 200;

      ALTER TABLE applications ADD COLUMN IF NOT EXISTS priority_category text NOT NULL DEFAULT 'STANDARD';
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS priority_story text;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'PENDING_REVIEW';
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS payout_status text NOT NULL DEFAULT 'NOT_STARTED';
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS expected_grant_amount integer;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS entry_tier text NOT NULL DEFAULT 'INDIVIDUAL';
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS team_member_count integer NOT NULL DEFAULT 1;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS team_members_json jsonb NOT NULL DEFAULT '[]'::jsonb;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS contestant_number integer;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS payment_box_expires_at timestamp;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS payment_remark text;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS payment_receipt_url text;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS resubmission_count integer NOT NULL DEFAULT 0;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS reroll_count integer NOT NULL DEFAULT 0;

      ALTER TABLE winners ADD COLUMN IF NOT EXISTS award_date text;
      ALTER TABLE winners ADD COLUMN IF NOT EXISTS branch_region text;
      ALTER TABLE winners ADD COLUMN IF NOT EXISTS story_challenge text;
      ALTER TABLE winners ADD COLUMN IF NOT EXISTS story_transformation text;
      ALTER TABLE winners ADD COLUMN IF NOT EXISTS story_advice text;

      CREATE TABLE IF NOT EXISTS referrals (
        id serial PRIMARY KEY,
        referrer_user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        nominee_email text NOT NULL,
        nominee_name text NOT NULL,
        nominee_country text NOT NULL,
        track applicant_type NOT NULL DEFAULT 'BUSINESS',
        note text,
        status text NOT NULL DEFAULT 'VERIFIED',
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS support_messages (
        id serial PRIMARY KEY,
        thread_key text NOT NULL,
        user_id integer REFERENCES users(id) ON DELETE CASCADE,
        sender_role text NOT NULL,
        sender_label text NOT NULL,
        message_text text NOT NULL,
        attachment_url text,
        read_by_user boolean NOT NULL DEFAULT false,
        read_by_admin boolean NOT NULL DEFAULT false,
        collapsed boolean NOT NULL DEFAULT false,
        created_at timestamp NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS user_notifications (
        id serial PRIMARY KEY,
        user_id integer REFERENCES users(id) ON DELETE CASCADE,
        category text NOT NULL,
        title text NOT NULL,
        body text NOT NULL,
        target_route text NOT NULL DEFAULT '/portal',
        target_section text NOT NULL DEFAULT 'overview',
        read_by_user_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
        created_at timestamp NOT NULL DEFAULT now()
      );
    `);
  } catch (err: any) {
    // Cloud SQL app users do not own tables already provisioned via Drizzle schema push
    if (err?.code !== '42501') throw err;
  }
}

async function runSeed() {
  await ensureSchemaUpgrades();
  await loadPersistedClockOffset();
  const baseMs = Date.now();
  const now = simNow();

  const defaultPinHash = await hashPassword('1234');

  await db
    .insert(settings)
    .values([
      { key: 'legal_identity', valueJson: DEFAULT_LEGAL_IDENTITY },
      { key: 'refund_policy', valueJson: DEFAULT_REFUND_POLICY },
      { key: 'terms_of_service', valueJson: DEFAULT_TERMS_OF_SERVICE },
      { key: 'privacy_policy', valueJson: DEFAULT_PRIVACY_POLICY },
      { key: 'grant_rules', valueJson: DEFAULT_GRANT_RULES },
      { key: 'email_templates', valueJson: DEFAULT_EMAIL_TEMPLATES },
      { key: 'form_rules', valueJson: DEFAULT_FORM_RULES },
      { key: 'home_hero', valueJson: DEFAULT_HOME_HERO },
      { key: 'founding_speech', valueJson: DEFAULT_FOUNDING_SPEECH },
      { key: 'carousel_slides', valueJson: DEFAULT_CAROUSEL_SLIDES },
      { key: 'faq_entries', valueJson: DEFAULT_FAQ_ENTRIES },
      { key: 'payment_clearing_config', valueJson: DEFAULT_PAYMENT_CLEARING_CONFIG },
      { key: 'qa_checklist_state', valueJson: DEFAULT_QA_CHECKLIST_STATE },
      { key: 'sim_clock_offset', valueJson: { offsetMs: 0 } },
      {
        key: 'admin_pin_config',
        valueJson: {
          pinHash: defaultPinHash,
          pinLength: 4,
          updatedAt: now.toISOString(),
          updatedByEmail: 'system-seed',
        },
      },
    ])
    .onConflictDoNothing();

  // Merge expanded pre-drafted email templates without overwriting existing admin edits
  const [tplRow] = await db.select().from(settings).where(eq(settings.key, 'email_templates')).limit(1);
  if (tplRow && typeof tplRow.valueJson === 'object') {
    const existingTpls = tplRow.valueJson as Record<string, any>;
    const missingKey = Object.keys(DEFAULT_EMAIL_TEMPLATES).some((k) => !existingTpls[k]);
    if (missingKey) {
      await db
        .update(settings)
        .set({ valueJson: { ...DEFAULT_EMAIL_TEMPLATES, ...existingTpls } })
        .where(eq(settings.key, 'email_templates'));
    }
  }

  // Upgrade earlier Turn 1-4 copy defaults cleanly if still matching previous unedited values
  const [legalRow] = await db.select().from(settings).where(eq(settings.key, 'legal_identity')).limit(1);
  if (
    legalRow &&
    (legalRow.valueJson as any)?.programmeName === 'Pan-African Enterprise & Education Grant Foundation' &&
    !(legalRow.valueJson as any)?.motto
  ) {
    await db
      .update(settings)
      .set({ valueJson: DEFAULT_LEGAL_IDENTITY })
      .where(eq(settings.key, 'legal_identity'));
  }

  const [heroRow] = await db.select().from(settings).where(eq(settings.key, 'home_hero')).limit(1);
  if (
    heroRow &&
    ((heroRow.valueJson as any)?.headline === 'Direct Grants for African Businesses & Accredited Schools' ||
      (heroRow.valueJson as any)?.headline === 'Unlock Capital, Dignity & Global Recognition for Unseen Builders' ||
      String((heroRow.valueJson as any)?.subhead || '').includes('complete KYC') ||
      String((heroRow.valueJson as any)?.captionLabel || '') === 'Co-Backed by Aliko Dangote Philanthropy & Google Africa')
  ) {
    await db
      .update(settings)
      .set({ valueJson: DEFAULT_HOME_HERO })
      .where(eq(settings.key, 'home_hero'));
  }

  const [carouselRow] = await db.select().from(settings).where(eq(settings.key, 'carousel_slides')).limit(1);
  if (carouselRow && Array.isArray((carouselRow.valueJson as any)?.items)) {
    const items = (carouselRow.valueJson as any).items as Array<Record<string, any>>;
    const hasStaleSlideMedia = items.some(
      (it) =>
        String(it?.imageUrl || '').startsWith('/sim-media/') ||
        it?.id === 'slide-gala-1' ||
        it?.id === 'slide-scholars-3'
    );
    if (hasStaleSlideMedia && items.some((it) => it?.id === 'slide-gala-1')) {
      await db
        .update(settings)
        .set({ valueJson: DEFAULT_CAROUSEL_SLIDES })
        .where(eq(settings.key, 'carousel_slides'));
    }
  }

  const [speechRow] = await db.select().from(settings).where(eq(settings.key, 'founding_speech')).limit(1);
  if (
    speechRow &&
    (String((speechRow.valueJson as any)?.photoUrl || '').includes('founder-hendrick') ||
      String((speechRow.valueJson as any)?.closingSignature || '').includes('RC-8942019'))
  ) {
    await db
      .update(settings)
      .set({
        valueJson: {
          ...(speechRow.valueJson as Record<string, unknown>),
          photoUrl: DEFAULT_FOUNDING_SPEECH.photoUrl,
          closingSignature: DEFAULT_FOUNDING_SPEECH.closingSignature,
        },
      })
      .where(eq(settings.key, 'founding_speech'));
  }

  const [privRow] = await db.select().from(settings).where(eq(settings.key, 'privacy_policy')).limit(1);
  if (privRow && String((privRow.valueJson as any)?.fullText || '').includes('consentPublic')) {
    await db
      .update(settings)
      .set({ valueJson: DEFAULT_PRIVACY_POLICY })
      .where(eq(settings.key, 'privacy_policy'));
  }

  const [termsRow] = await db.select().from(settings).where(eq(settings.key, 'terms_of_service')).limit(1);
  if (termsRow && String((termsRow.valueJson as any)?.fullText || '').includes('KYC')) {
    await db
      .update(settings)
      .set({ valueJson: DEFAULT_TERMS_OF_SERVICE })
      .where(eq(settings.key, 'terms_of_service'));
  }

  const [rulesRow] = await db.select().from(settings).where(eq(settings.key, 'grant_rules')).limit(1);
  if (rulesRow && String((rulesRow.valueJson as any)?.fullText || '').includes('KYC')) {
    await db
      .update(settings)
      .set({ valueJson: DEFAULT_GRANT_RULES })
      .where(eq(settings.key, 'grant_rules'));
  }

  const [payCfgRow] = await db.select().from(settings).where(eq(settings.key, 'payment_clearing_config')).limit(1);
  if (payCfgRow && !(payCfgRow.valueJson as any)?.preDraftTemplates) {
    await db
      .update(settings)
      .set({
        valueJson: {
          ...DEFAULT_PAYMENT_CLEARING_CONFIG,
          ...(payCfgRow.valueJson as Record<string, unknown>),
          preDraftTemplates: DEFAULT_PAYMENT_CLEARING_CONFIG.preDraftTemplates,
          referenceFormat: (payCfgRow.valueJson as any)?.referenceFormat || DEFAULT_PAYMENT_CLEARING_CONFIG.referenceFormat,
        },
      })
      .where(eq(settings.key, 'payment_clearing_config'));
  }

  const [faqRow] = await db.select().from(settings).where(eq(settings.key, 'faq_entries')).limit(1);
  if (faqRow && Array.isArray((faqRow.valueJson as any)?.items)) {
    const firstQ = String((faqRow.valueJson as any).items[0]?.question || '');
    if (
      firstQ.includes('completely free') ||
      firstQ.includes('How do the ₦5,000 Individual') ||
      (faqRow.valueJson as any).items.length >= 12
    ) {
      await db
        .update(settings)
        .set({ valueJson: DEFAULT_FAQ_ENTRIES })
        .where(eq(settings.key, 'faq_entries'));
    }
  }

  const existingCycles = await db.select().from(cycles).orderBy(cycles.id);
  let cycleAId: number;
  let cycleARecord: typeof cycles.$inferSelect;
  let cycleBId: number;

  const existingCycleA =
    existingCycles.find((c) => c.name.includes('Cycle A') || c.id === 1) || existingCycles[0];
  const existingCycleB = existingCycles.find(
    (c) => c.status === 'AWARDED' && c.name.includes('Cycle B')
  );

  if (!existingCycleA) {
    const [insertedA] = await db
      .insert(cycles)
      .values({
        name: 'Cycle A — 2026 Monthly Cohort (3rd–21st Pool · 50 Winners)',
        track: 'BOTH',
        openAt: new Date(baseMs - 6 * 24 * 60 * 60 * 1000),
        closeAt: new Date(baseMs + 14 * 24 * 60 * 60 * 1000),
        screeningDays: simCycle.screeningDays,
        paymentWindowDays: simCycle.paymentWindowDays,
        winnersBusiness: simSlots.business,
        winnersSchool: simSlots.school,
        feeAmount: simFees.individual,
        schoolFeeAmount: simFees.individual,
        teamFeeAmount: simFees.team,
        rerollFeeAmount: simFees.reroll,
        maxContestants: simSlots.maxContestants,
        feeCurrency: simFees.currency,
        secondChanceEnabled: true,
        status: 'OPEN',
      })
      .returning();
    cycleAId = insertedA.id;
    cycleARecord = insertedA;
  } else {
    cycleAId = existingCycleA.id;
    cycleARecord = existingCycleA;
    if (
      (existingCycleA.feeAmount === 15000 || existingCycleA.winnersBusiness === 10) &&
      existingCycleA.status === 'OPEN'
    ) {
      const [updatedA] = await db
        .update(cycles)
        .set({
          name: 'Cycle A — 2026 Monthly Cohort (3rd–21st Pool · 50 Winners)',
          winnersBusiness: simSlots.business,
          winnersSchool: simSlots.school,
          feeAmount: simFees.individual,
          schoolFeeAmount: simFees.individual,
          teamFeeAmount: simFees.team,
          rerollFeeAmount: simFees.reroll,
          maxContestants: simSlots.maxContestants,
          secondChanceEnabled: true,
        })
        .where(eq(cycles.id, existingCycleA.id))
        .returning();
      cycleARecord = updatedA;
    }
  }

  if (!existingCycleB) {
    const [insertedB] = await db
      .insert(cycles)
      .values({
        name: 'Cycle B — Prior Awarded Pan-African Cohort',
        track: 'BOTH',
        openAt: new Date(baseMs - 55 * 24 * 60 * 60 * 1000),
        closeAt: new Date(baseMs - 35 * 24 * 60 * 60 * 1000),
        screeningDays: simCycle.screeningDays,
        paymentWindowDays: simCycle.paymentWindowDays,
        winnersBusiness: simSlots.business,
        winnersSchool: simSlots.school,
        feeAmount: simFees.individual,
        schoolFeeAmount: simFees.individual,
        teamFeeAmount: simFees.team,
        rerollFeeAmount: simFees.reroll,
        maxContestants: simSlots.maxContestants,
        feeCurrency: simFees.currency,
        secondChanceEnabled: true,
        status: 'AWARDED',
      })
      .returning();
    cycleBId = insertedB.id;
  } else {
    cycleBId = existingCycleB.id;
  }

  const activeCycleId = cycleAId;
  const activeCycleRecord = cycleARecord;

  const existingSponsors = await db.select().from(sponsors);
  const hasLegacySimulatedSponsor = existingSponsors.some(
    (s) =>
      s.name.toLowerCase().includes('simulated') ||
      s.roleDescription.toLowerCase().includes('simulated') ||
      s.roleDescription.toLowerCase().includes('placeholder')
  );
  const hasDangotePartner = existingSponsors.some((s) => s.name.includes('Aliko Dangote'));
  const hasGooglePartner = existingSponsors.some((s) => s.name.includes('Google'));
  if (existingSponsors.length === 0 || hasLegacySimulatedSponsor || !hasDangotePartner || !hasGooglePartner) {
    if (existingSponsors.length > 0) {
      await db.delete(sponsors);
    }
    await db.insert(sponsors).values(
      seededSponsors.map((sp) => ({
        tier: sp.tier,
        name: sp.name,
        logoUrl: sp.logoUrl,
        linkUrl: sp.linkUrl,
        roleDescription: sp.roleDescription,
        active: true,
      }))
    );
  } else {
    // Upsert Human Affairs partner & refresh stale /sim-media URLs without deleting admin custom sponsors
    const hasHumanAffairsPartner = existingSponsors.some(
      (s) =>
        s.name.toLowerCase().includes('humanitarian affairs') ||
        s.name.toLowerCase().includes('human affairs')
    );
    if (!hasHumanAffairsPartner) {
      const humanAffairsSeed = seededSponsors.find((s) =>
        s.name.toLowerCase().includes('human affairs')
      );
      if (humanAffairsSeed) {
        await db.insert(sponsors).values({
          tier: humanAffairsSeed.tier,
          name: humanAffairsSeed.name,
          logoUrl: humanAffairsSeed.logoUrl,
          linkUrl: humanAffairsSeed.linkUrl,
          roleDescription: humanAffairsSeed.roleDescription,
          active: true,
        });
      }
    }
    for (const sp of existingSponsors) {
      if (sp.logoUrl.startsWith('/sim-media/')) {
        const seedMatch = seededSponsors.find(
          (s) =>
            s.name === sp.name ||
            (sp.name.includes('Google') && s.name.includes('Google')) ||
            (sp.name.includes('Federal Ministry of Industry') && s.name.includes('Federal Government Grant')) ||
            (sp.name.includes('Dangote') && s.name.includes('Dangote'))
        );
        if (seedMatch) {
          await db
            .update(sponsors)
            .set({ logoUrl: seedMatch.logoUrl })
            .where(eq(sponsors.id, sp.id));
        }
      }
    }
  }

  const existingWinners = await db.select().from(winners);
  const cycleBWinners = existingWinners.filter((w) => w.cycleId === cycleBId);
  const missingStoryFields = cycleBWinners.some((w) => !w.awardDate || !w.storyTransformation);
  const winnerPhotoSet = new Set(cycleBWinners.map((w) => w.photoUrl));
  const hasDuplicateWinnerPhotos = winnerPhotoSet.size < cycleBWinners.length;
  const hasStaleWinnerMedia = cycleBWinners.some((w) => w.photoUrl.startsWith('/sim-media/'));
  if (cycleBWinners.length < 20 || missingStoryFields) {
    const legacyWinners = existingWinners.filter((w) => w.cycleId === cycleAId && w.applicationId === null);
    if (legacyWinners.length > 0 || cycleBWinners.length > 0) {
      await db.delete(testimonials);
      await db.delete(winners).where(eq(winners.cycleId, cycleBId));
      for (const lw of legacyWinners) {
        await db.delete(winners).where(eq(winners.id, lw.id));
      }
    }

    const cycleBAwardedAt = new Date(baseMs - 20 * 24 * 60 * 60 * 1000);
    const insertedWinners = await db
      .insert(winners)
      .values(
        seededWinners.map((w) => ({
          cycleId: cycleBId,
          track: w.track,
          publicName: w.publicName,
          businessName: w.businessName,
          country: w.country,
          sector: w.sector,
          institutionName: w.institutionName || null,
          course: w.course || null,
          photoUrl: w.photoUrl,
          videoUrl: w.videoUrl,
          testimonial: w.testimonial,
          awardDate: w.awardDate,
          branchRegion: w.branchRegion,
          storyChallenge: w.storyChallenge,
          storyTransformation: w.storyTransformation,
          storyAdvice: w.storyAdvice,
          consentPublic: w.consentPublic,
          mediaStatus: w.approved ? 'APPROVED' : 'PENDING_MEDIA',
          approvedAt: w.approved ? cycleBAwardedAt : null,
        }))
      )
      .returning();

    for (const w of insertedWinners) {
      await db.insert(testimonials).values({
        winnerId: w.id,
        quote: w.testimonial,
        mediaUrl: w.videoUrl,
        approved: w.approvedAt !== null,
      });
    }
  } else if (hasDuplicateWinnerPhotos || hasStaleWinnerMedia) {
    for (const w of cycleBWinners) {
      const seedMatch = seededWinners.find((sw) => sw.businessName === w.businessName && sw.publicName === w.publicName);
      if (seedMatch && seedMatch.photoUrl !== w.photoUrl) {
        await db.update(winners).set({ photoUrl: seedMatch.photoUrl }).where(eq(winners.id, w.id));
      }
    }
  }

  // Seed the 8 simulation user accounts cleanly if not already seeded
  const simPasswordHash = await hashPassword('sim-password');
  const seededUserIds: Record<string, number> = {};

  for (const acc of seededSimAccounts) {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, acc.email))
      .limit(1);

    if (existing) {
      seededUserIds[acc.email] = existing.id;
      const updates: Record<string, unknown> = {};
      if (existing.role !== acc.role) updates.role = acc.role;
      if (!existing.referralCode) updates.referralCode = `PAEEGF-${existing.id}79`;
      if (Object.keys(updates).length > 0) {
        await db.update(users).set(updates).where(eq(users.id, existing.id));
      }
    } else {
      const [inserted] = await db
        .insert(users)
        .values({
          email: acc.email,
          phone: acc.phone,
          passwordHash: simPasswordHash,
          role: acc.role,
          emailVerified: true,
          phoneVerified: true,
          referralCode: `PAEEGF-${Math.floor(1000 + Math.random() * 8999)}`,
        })
        .returning({ id: users.id });
      seededUserIds[acc.email] = inserted.id;
      await db
        .update(users)
        .set({ referralCode: `PAEEGF-${inserted.id}79` })
        .where(eq(users.id, inserted.id));
    }

    if (acc.role === 'REVIEWER') {
      const revUid = seededUserIds[acc.email];
      const [revRow] = await db
        .select()
        .from(reviewers)
        .where(eq(reviewers.userId, revUid))
        .limit(1);
      if (!revRow) {
        await db.insert(reviewers).values({
          userId: revUid,
          sectorTrack: acc.sectorTrack,
          active: true,
        });
      }
    }
  }

  // Seed applicant1@sim.local -> BUSINESS PAID state
  const app1Uid = seededUserIds['applicant1@sim.local'];
  if (app1Uid) {
    const existingApp1 = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, app1Uid))
      .limit(1);

    if (existingApp1.length === 0) {
      await db
        .insert(applicantProfiles)
        .values({
          userId: app1Uid,
          fullName: 'Tunde Adeyemi',
          dob: '1989-03-21',
          nationality: 'Nigeria',
          country: 'Nigeria',
          state: 'Lagos',
          city: 'Ikeja',
          idType: 'NIN',
          idNumber: 'SIM-NIN-100001',
          applicantType: 'BUSINESS',
        })
        .onConflictDoNothing();

      const [ent1] = await db
        .insert(entities)
        .values({
          userId: app1Uid,
          legalName: 'Kano Solar ColdHub Ltd',
          rcNumber: 'RC-SIM-1001',
          smedanNumber: 'SMEDAN-1001',
          tin: 'TIN-SIM-1001',
          registrationDate: '2021-06-10',
          registeredAddress: '14 Airport Road, Ikeja, Lagos',
          operationalAddress: '14 Airport Road, Ikeja, Lagos',
          bankName: 'Zenith Bank Plc',
          bankAccountName: 'Kano Solar ColdHub Ltd',
          bankAccountNumber: '1010001001',
          accountNameMatchesEntity: true,
        })
        .onConflictDoNothing()
        .returning({ id: entities.id });

      const entityRow1 =
        ent1 ||
        (await db.select().from(entities).where(eq(entities.userId, app1Uid)).limit(1))[0];

      const answers1 = buildSeededBusinessAnswers({
        fullName: 'Tunde Adeyemi',
        email: 'applicant1@sim.local',
        phone: '+2348000000101',
        legalName: 'Kano Solar ColdHub Ltd',
        rcNumber: 'RC-SIM-1001',
        smedanNumber: 'SMEDAN-1001',
        tin: 'TIN-SIM-1001',
        bankName: 'Zenith Bank Plc',
        bankAccountName: 'Kano Solar ColdHub Ltd',
        bankAccountNumber: '1010001001',
        country: 'Nigeria',
        state: 'Lagos',
        city: 'Ikeja',
        idNumber: 'SIM-NIN-100001',
        sector: 'Clean Energy & Microgrids',
        projectTitle: 'Modular Solar Refrigeration Hubs for Peri-Urban Pharmacies',
        summary:
          'We design and deploy lithium-backed solar cooling units that preserve vaccines and perishables across underserved peri-urban health centres without diesel generators.',
        amountRequested: 12000000,
      });

      const [insertedApp1] = await db
        .insert(applications)
        .values({
          cycleId: activeCycleId,
          track: 'BUSINESS',
          userId: app1Uid,
          entityId: entityRow1.id,
          status: 'PAID',
          answersJson: answers1,
          completenessScore: 100,
          submittedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
          screenedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
          screeningReason: 'All corporate filings, bank KYC, and budget milestones verified.',
          paymentDeadlineAt: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
          paymentStatus: 'PAID',
          virtualBankName: virtualBank.name,
          contestantNumber: 14,
          entryTier: 'INDIVIDUAL',
          teamMemberCount: 1,
          expectedGrantAmount: 5000000,
        })
        .returning();

      const acct1 = generateDeterministicAccountNumber(insertedApp1.id);
      await db
        .update(applications)
        .set({ virtualAccountNumber: acct1 })
        .where(eq(applications.id, insertedApp1.id));

      await db.insert(documents).values({
        applicationId: insertedApp1.id,
        type: 'CAC_CERTIFICATE',
        fileName: 'sim-cac-sample.pdf',
        fileUrl: '/sim-uploads/sim-cac-sample.pdf',
        verifiedStatus: 'VERIFIED',
      });

      const receiptNum1 = `RCP-PAEEGF-${insertedApp1.id}-1001`;
      const payRef1 = `PAEEGF-PAY-${insertedApp1.id}-EXACT`;
      await db.insert(payments).values({
        applicationId: insertedApp1.id,
        targetAccountNumber: acct1,
        targetAccountLabel: 'Corridor B — Lagos Meridian Corporate Escrow',
        amount: activeCycleRecord.feeAmount,
        expectedAmount: activeCycleRecord.feeAmount,
        currency: activeCycleRecord.feeCurrency,
        gateway: 'CORPORATE_BANK_TRANSFER',
        gatewayReference: payRef1,
        status: 'PAID',
        receiptNumber: receiptNum1,
        programmeLegalName: programme.legalName,
        programmeRcNumber: programme.rcNumber,
        paidAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      });

      await db.insert(outboxMessages).values({
        userId: app1Uid,
        applicationId: insertedApp1.id,
        recipientEmail: 'applicant1@sim.local',
        category: 'RECEIPT',
        subject: `Official Assessment Fee Receipt (${receiptNum1}) — ${programme.legalName}`,
        bodyText: `Issued by: ${programme.legalName} (${programme.rcNumber})\nApplicant: Tunde Adeyemi / Kano Solar ColdHub Ltd\nCycle: ${activeCycleRecord.name}\nTrack: BUSINESS\nAmount: ${activeCycleRecord.feeCurrency} ${activeCycleRecord.feeAmount.toLocaleString()}\nDate: ${now.toISOString()}\nReference: ${payRef1}\nReceipt Number: ${receiptNum1}`,
        status: 'DISPATCHED',
        sentAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      });
    }
  }

  // Seed applicant2@sim.local -> BUSINESS PASSED_SCREENING (Payment Panel Ready!)
  const app2Uid = seededUserIds['applicant2@sim.local'];
  if (app2Uid) {
    const existingApp2 = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, app2Uid))
      .limit(1);

    if (existingApp2.length === 0) {
      await db
        .insert(applicantProfiles)
        .values({
          userId: app2Uid,
          fullName: 'Kofi Mensah',
          dob: '1992-11-04',
          nationality: 'Ghana',
          country: 'Ghana',
          state: 'Greater Accra',
          city: 'Accra',
          idType: 'PASSPORT',
          idNumber: 'SIM-PASS-200002',
          applicantType: 'BUSINESS',
        })
        .onConflictDoNothing();

      const [ent2] = await db
        .insert(entities)
        .values({
          userId: app2Uid,
          legalName: 'Savanna Cassava Processing Ltd',
          rcNumber: 'RC-SIM-2002',
          smedanNumber: 'NBSSI-2002',
          tin: 'TIN-SIM-2002',
          registrationDate: '2023-01-18',
          registeredAddress: '22 Tema Harbour Avenue, Accra',
          operationalAddress: '22 Tema Harbour Avenue, Accra',
          bankName: 'Ecobank Ghana',
          bankAccountName: 'Savanna Cassava Processing Ltd',
          bankAccountNumber: '2020002002',
          accountNameMatchesEntity: true,
        })
        .onConflictDoNothing()
        .returning({ id: entities.id });

      const entityRow2 =
        ent2 ||
        (await db.select().from(entities).where(eq(entities.userId, app2Uid)).limit(1))[0];

      const answers2 = buildSeededBusinessAnswers({
        fullName: 'Kofi Mensah',
        email: 'applicant2@sim.local',
        phone: '+2348000000102',
        legalName: 'Savanna Cassava Processing Ltd',
        rcNumber: 'RC-SIM-2002',
        smedanNumber: 'NBSSI-2002',
        tin: 'TIN-SIM-2002',
        bankName: 'Ecobank Ghana',
        bankAccountName: 'Savanna Cassava Processing Ltd',
        bankAccountNumber: '2020002002',
        country: 'Ghana',
        state: 'Greater Accra',
        city: 'Accra',
        idNumber: 'SIM-PASS-200002',
        sector: 'Agribusiness & Cold-Chain',
        projectTitle: 'Automated High-Quality Cassava Flash Dryer Line',
        summary:
          'Mechanizing smallholder cassava processing in northern Ghana with moisture-controlled flash dryers that cut spoilage from 40% to under 5% within 24 hours of harvest.',
        amountRequested: 9500000,
      });

      const [insertedApp2] = await db
        .insert(applications)
        .values({
          cycleId: activeCycleId,
          track: 'BUSINESS',
          userId: app2Uid,
          entityId: entityRow2.id,
          status: 'PASSED_SCREENING',
          answersJson: answers2,
          completenessScore: 100,
          submittedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
          screenedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
          screeningReason:
            'Passed initial screening. Eligible for post-screening fee transfer and dual-reviewer rubric panel.',
          paymentDeadlineAt: new Date(now.getTime() + simCycle.paymentWindowDays * 24 * 60 * 60 * 1000),
          paymentStatus: 'UNPAID',
          virtualBankName: virtualBank.name,
          contestantNumber: 42,
          entryTier: 'INDIVIDUAL',
          teamMemberCount: 1,
          expectedGrantAmount: 5000000,
        })
        .returning();

      const acct2 = generateDeterministicAccountNumber(insertedApp2.id);
      await db
        .update(applications)
        .set({ virtualAccountNumber: acct2 })
        .where(eq(applications.id, insertedApp2.id));

      await db.insert(documents).values({
        applicationId: insertedApp2.id,
        type: 'CAC_CERTIFICATE',
        fileName: 'sim-cac-sample.pdf',
        fileUrl: '/sim-uploads/sim-cac-sample.pdf',
        verifiedStatus: 'VERIFIED',
      });

      await db.insert(outboxMessages).values({
        userId: app2Uid,
        applicationId: insertedApp2.id,
        recipientEmail: 'applicant2@sim.local',
        category: 'SCREENING',
        subject: `Passed Initial Screening — Next Step: Settlement Instructions (APP-${insertedApp2.id})`,
        bodyText: `Congratulations Kofi Mensah (Savanna Cassava Processing Ltd). Your BUSINESS track application APP-${insertedApp2.id} passed initial screening. Transfer the exact assessment fee (${activeCycleRecord.feeCurrency} ${activeCycleRecord.feeAmount.toLocaleString()}) to virtual account ${acct2} at ${virtualBank.name} (${programme.paymentAccountName}) before the 7-day payment deadline.`,
        status: 'DISPATCHED',
        sentAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      });
    }
  }

  // Seed applicant3@sim.local -> SCHOOL SUBMITTED state
  const app3Uid = seededUserIds['applicant3@sim.local'];
  if (app3Uid) {
    const existingApp3 = await db
      .select()
      .from(applications)
      .where(eq(applications.userId, app3Uid))
      .limit(1);

    if (existingApp3.length === 0) {
      await db
        .insert(applicantProfiles)
        .values({
          userId: app3Uid,
          fullName: 'Wanjiru Kamau',
          dob: '2003-08-19',
          nationality: 'Kenya',
          country: 'Kenya',
          state: 'Nyeri County',
          city: 'Nyeri',
          idType: 'NIN',
          idNumber: 'SIM-KE-300003',
          applicantType: 'SCHOOL',
        })
        .onConflictDoNothing();

      const [ent3] = await db
        .insert(entities)
        .values({
          userId: app3Uid,
          legalName: 'Nyeri Technical Innovation Institute',
          rcNumber: 'EDU-SIM-3003',
          smedanNumber: 'TVETA-3003',
          tin: 'PIN-SIM-3003',
          registrationDate: '2016-09-01',
          registeredAddress: 'Kimathi Way, Nyeri',
          operationalAddress: 'Kimathi Way, Nyeri',
          bankName: 'KCB Bank Kenya',
          bankAccountName: 'Nyeri Technical Innovation Institute',
          bankAccountNumber: '3030003003',
          accountNameMatchesEntity: true,
        })
        .onConflictDoNothing()
        .returning({ id: entities.id });

      const entityRow3 =
        ent3 ||
        (await db.select().from(entities).where(eq(entities.userId, app3Uid)).limit(1))[0];

      const answers3 = buildSeededSchoolAnswers({
        fullName: 'Wanjiru Kamau',
        email: 'applicant3@sim.local',
        phone: '+2547000000103',
        country: 'Kenya',
        state: 'Nyeri County',
        city: 'Nyeri',
        idNumber: 'SIM-KE-300003',
        institutionName: 'Nyeri Technical Innovation Institute',
        studentId: 'NTII-ENG-2024-881',
      });

      const [insertedApp3] = await db
        .insert(applications)
        .values({
          cycleId: activeCycleId,
          track: 'SCHOOL',
          userId: app3Uid,
          entityId: entityRow3.id,
          status: 'SUBMITTED',
          answersJson: answers3,
          completenessScore: 100,
          submittedAt: new Date(now.getTime() - 6 * 60 * 60 * 1000),
          paymentStatus: 'UNPAID',
          virtualBankName: virtualBank.name,
        })
        .returning();

      const acct3 = generateDeterministicAccountNumber(insertedApp3.id);
      await db
        .update(applications)
        .set({ virtualAccountNumber: acct3 })
        .where(eq(applications.id, insertedApp3.id));

      await db.insert(documents).values({
        applicationId: insertedApp3.id,
        type: 'PROOF_OF_ENROLMENT',
        fileName: 'sim-school-enrolment.pdf',
        fileUrl: '/sim-uploads/sim-school-enrolment.pdf',
        verifiedStatus: 'PENDING',
      });

      await db
        .update(applications)
        .set({ contestantNumber: 87, entryTier: 'INDIVIDUAL', teamMemberCount: 1, expectedGrantAmount: 5000000 })
        .where(eq(applications.id, insertedApp3.id));
    }
  }

  const existingNotifs = await db
    .select({ id: userNotifications.id, category: userNotifications.category, title: userNotifications.title })
    .from(userNotifications);
  const existingTitles = new Set(existingNotifs.map((n) => n.title));
  const superAdminUid = seededUserIds['superadmin@sim.local'] ?? null;

  const seedNotificationRows: Array<{
    userId: number | null;
    category: string;
    title: string;
    body: string;
    targetRoute: string;
    targetSection: string;
  }> = [
    {
      userId: null,
      category: 'GRANT',
      title: '₦5,000,000 Individual Award + 100% Entry Fee Refund for Monthly Winners',
      body: 'Every selected monthly winner receives ₦5,000,000 (or ₦10M–₦25M scaled Team Pool), a complete 100% entry fee refund, and a 1-week global entrepreneurship conference tour.',
      targetRoute: '/portal',
      targetSection: 'wizard',
    },
    {
      userId: null,
      category: 'DEADLINE',
      title: 'Monthly Cohort Open (3rd – 21st) · 200 Contestant Pool',
      body: 'Claim your random contestant number (1–200) inside your portal before the 21st or before all 200 seats fill. 50 winners announced on the 25th.',
      targetRoute: '/portal',
      targetSection: 'wizard',
    },
    {
      userId: null,
      category: 'PAYMENT',
      title: '15-Minute Clearing Box & Instant Receipt Proof Guidance',
      body: 'Transfer to the selected Foundation clearing account within 15 minutes (prolongable once if needed) and upload your receipt proof so your submission publishes on confirmation.',
      targetRoute: '/portal',
      targetSection: 'wizard',
    },
    {
      userId: null,
      category: 'WINNER',
      title: 'Finalist Outreach Window (22nd – 24th) · Public Awards (25th – 31st)',
      body: 'Watch your verified Gmail, voice line, and WhatsApp from the 22nd to 24th. Fifty selected builders are announced publicly on the 25th alongside tour travel schedules.',
      targetRoute: '/winners',
      targetSection: 'winners',
    },
    {
      userId: null,
      category: 'NEWS',
      title: '50-Referral Auto-Spot & Team Tier (4–10 Members) Active',
      body: 'Invite 50 verified builders to unlock a guaranteed spot, or register a 4–10 member team for scaled grants and 1-week entrepreneurship tour seats.',
      targetRoute: '/how-it-works',
      targetSection: 'schedule',
    },
    {
      userId: null,
      category: 'REFERRAL',
      title: 'Ambassador Milestone: Earn 50 Verified Referrals for an Automatic Seat',
      body: 'Copy your referral code from your portal Overview to invite founders and schools. Verified referrals auto-credit toward your guaranteed 50-referral cohort spot.',
      targetRoute: '/portal',
      targetSection: 'overview',
    },
  ];

  if (superAdminUid) {
    seedNotificationRows.push(
      {
        userId: superAdminUid,
        category: 'ADMIN_UPDATE',
        title: 'Admin Alert: Staged New Year 2027 Pre-Drafts Ready in CMS',
        body: 'New Year Grace 2027 pre-draft templates for Hero, Founding Speech, Policies, Broadcasts, and Cycle settings are staged inside Admin Content & Cycles (hidden from public until published).',
        targetRoute: '/admin',
        targetSection: 'content',
      },
      {
        userId: superAdminUid,
        category: 'ADMIN_UPDATE',
        title: 'Admin Treasury Desk: 200-Slot Pool & Payment Proof Queue Active',
        body: 'Monitor newly claimed contestant digits (1–200), uploaded payment receipts awaiting confirmation, and incoming applicant support threads inside Governance.',
        targetRoute: '/admin',
        targetSection: 'payments',
      }
    );
  }

  const missingNotifs = seedNotificationRows.filter((n) => !existingTitles.has(n.title));
  if (missingNotifs.length > 0) {
    await db.insert(userNotifications).values(missingNotifs);
  }
}

export async function getSiteSettingsMap(): Promise<Record<string, Record<string, unknown>>> {
  const rows = await db.select().from(settings);
  const map: Record<string, Record<string, unknown>> = {};
  for (const row of rows) {
    if (row.key === 'admin_pin_config') {
      continue;
    }
    if (row.key === 'legal_identity') {
      map[row.key] = {
        ...DEFAULT_LEGAL_IDENTITY,
        ...(row.valueJson as Record<string, unknown>),
      };
    } else {
      map[row.key] = row.valueJson;
    }
  }
  return map;
}

export async function getLegalIdentity() {
  const [row] = await db.select().from(settings).where(eq(settings.key, 'legal_identity')).limit(1);
  if (!row) return DEFAULT_LEGAL_IDENTITY;
  return {
    ...DEFAULT_LEGAL_IDENTITY,
    ...(row.valueJson as Record<string, string>),
  };
}

export const EXPECTED_BASELINE_COUNTS: Record<string, number> = {
  users: 8,
  reviewers: 2,
  cycles: 2,
  sponsors: seededSponsors.length,
  winners: seededWinners.length,
  testimonials: seededWinners.length,
  applicantProfiles: 3,
  entities: 3,
  applications: 3,
  documents: 3,
  payments: 1,
  financeAlerts: 0,
  secondChances: 0,
  scores: 0,
  outboxMessages: 2,
  settings: 15,
};

export async function getFoundationTableCounts(): Promise<Record<string, number>> {
  const [
    usersC,
    reviewersC,
    cyclesC,
    sponsorsC,
    winnersC,
    testimonialsC,
    profilesC,
    entitiesC,
    appsC,
    docsC,
    paymentsC,
    alertsC,
    scC,
    scoresC,
    outboxC,
    settingsC,
    auditsC,
  ] = await Promise.all([
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(reviewers),
    db.select({ n: count() }).from(cycles),
    db.select({ n: count() }).from(sponsors),
    db.select({ n: count() }).from(winners),
    db.select({ n: count() }).from(testimonials),
    db.select({ n: count() }).from(applicantProfiles),
    db.select({ n: count() }).from(entities),
    db.select({ n: count() }).from(applications),
    db.select({ n: count() }).from(documents),
    db.select({ n: count() }).from(payments),
    db.select({ n: count() }).from(financeAlerts),
    db.select({ n: count() }).from(secondChances),
    db.select({ n: count() }).from(scores),
    db.select({ n: count() }).from(outboxMessages),
    db.select({ n: count() }).from(settings),
    db.select({ n: count() }).from(auditLogs),
  ]);

  return {
    users: Number(usersC[0]?.n || 0),
    reviewers: Number(reviewersC[0]?.n || 0),
    cycles: Number(cyclesC[0]?.n || 0),
    sponsors: Number(sponsorsC[0]?.n || 0),
    winners: Number(winnersC[0]?.n || 0),
    testimonials: Number(testimonialsC[0]?.n || 0),
    applicantProfiles: Number(profilesC[0]?.n || 0),
    entities: Number(entitiesC[0]?.n || 0),
    applications: Number(appsC[0]?.n || 0),
    documents: Number(docsC[0]?.n || 0),
    payments: Number(paymentsC[0]?.n || 0),
    financeAlerts: Number(alertsC[0]?.n || 0),
    secondChances: Number(scC[0]?.n || 0),
    scores: Number(scoresC[0]?.n || 0),
    outboxMessages: Number(outboxC[0]?.n || 0),
    settings: Number(settingsC[0]?.n || 0),
    auditLogs: Number(auditsC[0]?.n || 0),
  };
}

export async function resetFoundationDatabaseToSeed(
  actorId: number | null,
  ip: string
): Promise<{
  beforeCounts: Record<string, number>;
  afterCounts: Record<string, number>;
  baselineCounts: Record<string, number>;
  exactMatch: boolean;
  resetAt: string;
}> {
  const beforeCounts = await getFoundationTableCounts();
  resetClock();

  await db.transaction(async (tx) => {
    await tx.delete(supportMessages);
    await tx.delete(userNotifications);
    await tx.delete(referrals);
    await tx.delete(testimonials);
    await tx.delete(winners);
    await tx.delete(secondChances);
    await tx.delete(scores);
    await tx.delete(financeAlerts);
    await tx.delete(payments);
    await tx.delete(documents);
    await tx.delete(applications);
    await tx.delete(entities);
    await tx.delete(applicantProfiles);
    await tx.delete(outboxMessages);
    await tx.delete(emailLogs);
    await tx.delete(reviewers);
    await tx.delete(sponsors);
    await tx.delete(cycles);
    await tx.delete(settings);
    await tx.delete(auditLogs);
    await tx.delete(users);
  });

  seedPromise = null;
  await ensureInitialFoundationData();
  const afterCounts = await getFoundationTableCounts();

  const exactMatch = Object.entries(EXPECTED_BASELINE_COUNTS).every(
    ([tableName, expected]) => afterCounts[tableName] === expected
  );

  // Record the reset audit event referencing the fresh superadmin if previous actor ID was recreated
  const [freshAdmin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'SUPER_ADMIN'))
    .limit(1);

  await recordAudit(db, {
    actorId: freshAdmin?.id ?? actorId,
    action: 'ADMIN_RESET_BASELINE_SEED',
    entityType: 'system',
    entityId: 'baseline_seed',
    beforeJson: beforeCounts,
    afterJson: { ...afterCounts, exactMatch },
    ip,
  });

  return {
    beforeCounts,
    afterCounts,
    baselineCounts: EXPECTED_BASELINE_COUNTS,
    exactMatch,
    resetAt: simNow().toISOString(),
  };
}


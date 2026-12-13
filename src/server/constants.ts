import {
  programme,
  policy,
  fees,
  slots,
  defaultHomeHero,
  defaultFoundingSpeech,
  defaultCarouselSlides,
  faqs,
  defaultPaymentClearingConfig,
} from '../lib/sim/config.ts';

export const AFRICAN_COUNTRIES = [
  'Algeria',
  'Angola',
  'Benin',
  'Botswana',
  'Burkina Faso',
  'Burundi',
  'Cabo Verde',
  'Cameroon',
  'Central African Republic',
  'Chad',
  'Comoros',
  'Congo',
  'Democratic Republic of the Congo',
  "Cote d'Ivoire",
  'Djibouti',
  'Egypt',
  'Equatorial Guinea',
  'Eritrea',
  'Eswatini',
  'Ethiopia',
  'Gabon',
  'Gambia',
  'Ghana',
  'Guinea',
  'Guinea-Bissau',
  'Kenya',
  'Lesotho',
  'Liberia',
  'Libya',
  'Madagascar',
  'Malawi',
  'Mali',
  'Mauritania',
  'Mauritius',
  'Morocco',
  'Mozambique',
  'Namibia',
  'Niger',
  'Nigeria',
  'Rwanda',
  'Sahrawi Arab Democratic Republic',
  'Sao Tome and Principe',
  'Senegal',
  'Seychelles',
  'Sierra Leone',
  'Somalia',
  'South Africa',
  'South Sudan',
  'Sudan',
  'Tanzania',
  'Togo',
  'Tunisia',
  'Uganda',
  'Zambia',
  'Zimbabwe',
] as const;

export const DEFAULT_LEGAL_IDENTITY = {
  programmeName: programme.legalName,
  motto: programme.motto,
  rcNumber: programme.rcNumber,
  registeredAddress: programme.address,
  supportEmail: programme.officialEmail,
  supportPhone: programme.phone,
  contactPerson: programme.contactPerson,
  paymentAccountName: programme.paymentAccountName,
  jurisdiction: programme.jurisdiction,
  responseWindow: programme.responseWindow,
};

export const DEFAULT_REFUND_POLICY = {
  title: 'Entry Fee, Refund & Reroll Policy',
  effectiveDate: '2026-11-22',
  summary: `One-time cohort fees (${fees.currency} ${fees.individual.toLocaleString()} Individual / ${fees.currency} ${fees.team.toLocaleString()} Team of 4–10 / ${fees.currency} ${fees.reroll.toLocaleString()} Monthly Reroll) are refunded 100% to all ${slots.monthlyWinners} monthly winners alongside their ${fees.currency} ${fees.individualReward.toLocaleString()}+ grant and 1-week tour.`,
  fullText: policy.refundText,
};

export const DEFAULT_TERMS_OF_SERVICE = {
  title: 'Terms & Conditions of Grant Participation',
  effectiveDate: '2026-11-22',
  fullText: policy.termsText,
};

export const DEFAULT_PRIVACY_POLICY = {
  title: 'Data Protection & Privacy Charter',
  effectiveDate: '2026-11-22',
  fullText: policy.privacyText,
};

export const DEFAULT_GRANT_RULES = {
  title: 'Monthly Cohort Rules (200 Pool · 50 Winners)',
  effectiveDate: '2026-11-22',
  summary: `${slots.monthlyWinners} Monthly Winners (${slots.business} Business · ${slots.school} School) selected from ${slots.maxContestants} contestant numbers (1–200). Opens 3rd, closes 21st, announced 25th.`,
  fullText: policy.grantRulesText,
};

export const DEFAULT_HOME_HERO = {
  ...defaultHomeHero,
};

export const DEFAULT_FOUNDING_SPEECH = {
  ...defaultFoundingSpeech,
};

export const DEFAULT_CAROUSEL_SLIDES = {
  defaultTransition: 'cube' as const,
  items: defaultCarouselSlides,
};

export const DEFAULT_FAQ_ENTRIES = {
  items: faqs,
};

export const DEFAULT_PAYMENT_CLEARING_CONFIG = {
  ...defaultPaymentClearingConfig,
};

export const DEFAULT_QA_CHECKLIST_STATE = {
  manualChecks: {
    responsive_no_overflow: {
      passed: true,
      note: 'Verified 375px mobile & 1440px desktop viewports with single-column stacked cards and collapsible navigation.',
      updatedAt: '2026-11-22T00:00:00.000Z',
    },
  },
};

export const DEFAULT_EMAIL_TEMPLATES = {
  email_verification: {
    subject: 'Verify your Pan-African Grant Portal email address',
    body: 'Welcome to {{programmeName}} ({{rcNumber}}). Use verification token {{token}} to confirm your email address.',
  },
  application_submitted: {
    subject: 'Free application received — {{cycleName}} ({{track}})',
    body: 'Your free application #{{applicationId}} for {{entityName}} is now queued for initial screening.',
  },
  payment_receipt: {
    subject: 'Official Payment Receipt {{receiptNumber}} — {{programmeName}}',
    body: 'Payment of {{currency}} {{amount}} confirmed via {{gateway}} (Ref: {{gatewayReference}}). Issuing Entity: {{programmeName}}, {{rcNumber}}.',
  },
  award_selection: {
    subject: 'Cycle Selection Notice — {{cycleName}}',
    body: 'Update regarding your application in {{cycleName}}. Please log into your applicant portal to review your status or second-chance entry.',
  },
};

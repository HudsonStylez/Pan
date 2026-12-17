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
  title: 'Entry Fee, Refund & Re-Entry Policy',
  effectiveDate: '2026-11-22',
  summary: `One-time entry fees (${fees.currency} ${fees.individual.toLocaleString()} Individual / ${fees.currency} ${fees.team.toLocaleString()} Team of 4–10 / ${fees.currency} ${fees.reroll.toLocaleString()} Next-Month Re-Entry) are refunded 100% to all ${slots.monthlyWinners} monthly winners alongside their ${fees.currency} ${fees.individualReward.toLocaleString()}+ grant and 1-week tour.`,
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
  title: 'Monthly Grant Rules (200 Spots · 50 Winners)',
  effectiveDate: '2026-11-22',
  summary: `${slots.monthlyWinners} Monthly Winners (${slots.business} Business · ${slots.school} School) selected from ${slots.maxContestants} applicant numbers (1–200). Opens 3rd, closes 21st, announced 25th.`,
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

export const DEFAULT_FORM_RULES = {
  minStoryWords: 50,
  maxContestants: slots.maxContestants,
  allowSkipOptional: true,
  waitBannerTitle: 'Payment Submitted — Please Wait While Your Payment Is Reviewed',
  waitBannerMessage:
    'We heard your submission! Our team is confirming your transfer now. Meanwhile, you can share your referral link toward the 50-referral auto-spot promise or return to any optional items you skipped.',
};

export const DEFAULT_EMAIL_TEMPLATES: Record<string, { subject: string; body: string }> = {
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
    subject: 'Screening passed — APP-{{applicationId}} moving to panel review',
    body: 'Congratulations {{applicantName}}, {{entityName}} passed initial review for {{cycleName}}. Please watch your dashboard and Messages & Receipts for your next update.',
  },
  screening_failed: {
    subject: 'Review update for APP-{{applicationId}} — How to refine & re-enter',
    body: 'Hello {{applicantName}}, your entry APP-{{applicationId}} requires a quick update ({{reason}}). You can edit your draft or re-enter the next monthly cycle with step-by-step tips unlocked.',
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
    subject: 'Cycle Selection Notice — {{cycleName}}',
    body: 'Update regarding your application APP-{{applicationId}} in {{cycleName}}. Please log into your portal to view your selection status, refund/disbursement schedule, and next steps.',
  },
  support_reply: {
    subject: 'Support desk reply from {{programmeName}}',
    body: 'Hello {{applicantName}}, our support team replied to your message: "{{replyExcerpt}}". Open the support chatbox anytime to continue the conversation.',
  },
};

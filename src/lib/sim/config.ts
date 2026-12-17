import { simNow } from './clock.ts';

export const SIM_BASE_ISO = '2026-11-22T00:00:00.000Z';

export { simNow };

export const programme = {
  legalName: 'Pan-African Grant Foundation',
  shortName: 'PAEEGF',
  motto: 'Get the opportunity to realize the rights the world never let you realize.',
  rcNumber: 'RC-8942019',
  address: 'Plot 14, Diplomatic Drive, Central Business District, Abuja, Nigeria',
  officialEmail: 'grants@paeegf.org',
  phone: '+234 800 472 6800',
  contactPerson: 'Chidinma Okafor (Director of Applicant Care)',
  paymentAccountName: 'Pan-African Grant Foundation',
  jurisdiction: 'Federal Republic of Nigeria · Pan-African Continental & Diaspora Charter',
  responseWindow: 'Monday to Friday, 08:30–17:00 WAT (written replies within 24–48 business hours)',
} as const;

export const fees = {
  business: 5000,
  school: 5000,
  individual: 5000,
  team: 20000,
  reroll: 1500,
  individualReward: 5000000,
  currency: 'NGN',
} as const;

export const slots = {
  business: 35,
  school: 15,
  monthlyWinners: 50,
  maxContestants: 200,
  referralTarget: 50,
} as const;

export const cycle = {
  lengthDays: 19,
  openDayOfMonth: 3,
  closeDayOfMonth: 21,
  outreachStartDay: 22,
  outreachEndDay: 24,
  announcementStartDay: 25,
  announcementEndDay: 31,
  screeningDays: 3,
  paymentWindowDays: 1,
  paymentBoxMinutes: 15,
} as const;

export const TOUR_COUNTRIES = [
  'United Kingdom (London Enterprise Forum)',
  'Kenya (Nairobi Innovation Week)',
  'United Arab Emirates (Dubai Global Founders Expo)',
  'Singapore (ASEAN-Africa Trade Summit)',
  'Ghana (Accra Continental Builders Summit)',
  'South Africa (Johannesburg Industrial & Tech Tour)',
] as const;

export type TeamScopeKey = 'PER_MEMBER_STEP' | 'SHARED_POOL' | 'REGIONAL_SCALE';

export function calculateTeamGrantAllocation(
  memberCount: number,
  scopeMode: TeamScopeKey = 'PER_MEMBER_STEP'
) {
  const count = Math.min(10, Math.max(4, Math.round(Number(memberCount) || 4)));
  let totalGrantAmount = 5000000;
  let label = 'Member-Step Scaling';
  let explanation = 'Base ₦5,000,000 plus ₦2,500,000 for each member above 4.';

  if (scopeMode === 'SHARED_POOL') {
    totalGrantAmount = 20000000;
    label = 'Shared Team Cohort Pool';
    explanation = 'Fixed ₦20,000,000 team pool split transparently across your 4–10 registered members.';
  } else if (scopeMode === 'REGIONAL_SCALE') {
    if (count >= 9) {
      totalGrantAmount = 25000000;
      label = 'Continental Flagship Scope (9–10 Members)';
    } else if (count >= 6) {
      totalGrantAmount = 17500000;
      label = 'National Scale Scope (6–8 Members)';
    } else {
      totalGrantAmount = 10000000;
      label = 'Community Venture Scope (4–5 Members)';
    }
    explanation = 'Scaled between ₦10,000,000 and ₦25,000,000 based on verified team headcount and operational scope.';
  } else {
    totalGrantAmount = 5000000 + (count - 4) * 2500000;
  }

  return {
    memberCount: count,
    scopeMode,
    totalGrantAmount,
    perMemberAmount: Math.round(totalGrantAmount / count),
    teamFee: fees.team,
    feeRefundOnWin: fees.team,
    tourSeats: count,
    label,
    explanation,
  };
}

export function computeMonthlyCohortSchedule(
  nowInput: Date = new Date(),
  claimedSlots: number = 0,
  maxContestants: number = slots.maxContestants
) {
  const now = new Date(nowInput.getTime());
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const remainingSlots = Math.max(0, maxContestants - claimedSlots);

  if (day >= 3 && day <= 21) {
    const closeDate = new Date(year, month, 21, 23, 59, 59);
    if (claimedSlots >= maxContestants) {
      const nextOpen = new Date(year, month + 1, 3, 8, 0, 0);
      return {
        phase: 'POOL_FULL_WAIT' as const,
        phaseLabel: '200/200 Monthly Spots Filled',
        phaseDetail:
          'All 200 numbered applicant spots (1–200) for this month have been claimed. Winner outreach runs 22nd–24th, and public announcement + 1-week entrepreneurship tour begins on the 25th.',
        nextMilestoneLabel: 'Next Monthly Cycle Opens (3rd)',
        nextMilestoneIso: nextOpen.toISOString(),
        claimedSlots,
        maxContestants,
        remainingSlots: 0,
        isRegistrationOpen: false,
        winnersTarget: slots.monthlyWinners,
        currentMonthLabel: monthLabel,
        tourCountries: [...TOUR_COUNTRIES],
      };
    }
    return {
      phase: 'REGISTRATION_OPEN' as const,
      phaseLabel: 'Monthly Registration Open (3rd – 21st)',
      phaseDetail:
        `Submit your entry and confirm your one-time spot before the 21st or before all ${maxContestants} applicant numbers (1–200) are claimed. 50 winners receive ₦5M+ grants, full fee refund, and a 1-week international tour.`,
      nextMilestoneLabel: 'Registration Closes (21st)',
      nextMilestoneIso: closeDate.toISOString(),
      claimedSlots,
      maxContestants,
      remainingSlots,
      isRegistrationOpen: true,
      winnersTarget: slots.monthlyWinners,
      currentMonthLabel: monthLabel,
      tourCountries: [...TOUR_COUNTRIES],
    };
  }

  if (day >= 22 && day <= 24) {
    const announceDate = new Date(year, month, 25, 8, 0, 0);
    return {
      phase: 'OUTREACH_WINDOW' as const,
      phaseLabel: 'Winner Outreach Active (22nd – 24th)',
      phaseDetail:
        'Registration is closed. Selected finalists and 50 monthly winners are being contacted directly via verified email, voice call, and WhatsApp ahead of public announcement on the 25th.',
      nextMilestoneLabel: 'Public Winner Announcement & Tour (25th)',
      nextMilestoneIso: announceDate.toISOString(),
      claimedSlots,
      maxContestants,
      remainingSlots: 0,
      isRegistrationOpen: false,
      winnersTarget: slots.monthlyWinners,
      currentMonthLabel: monthLabel,
      tourCountries: [...TOUR_COUNTRIES],
    };
  }

  if (day >= 25) {
    const nextOpen = new Date(year, month + 1, 3, 8, 0, 0);
    return {
      phase: 'ANNOUNCEMENT_TOUR' as const,
      phaseLabel: 'Winners Announced · Disbursement & Tour (25th – 31st)',
      phaseDetail:
        '50 monthly winners have been announced, registration fees are refunded alongside grant payouts, and our 1-week global entrepreneurship conference tour is underway.',
      nextMilestoneLabel: 'Next Monthly Cycle Opens (3rd)',
      nextMilestoneIso: nextOpen.toISOString(),
      claimedSlots,
      maxContestants,
      remainingSlots: 0,
      isRegistrationOpen: false,
      winnersTarget: slots.monthlyWinners,
      currentMonthLabel: monthLabel,
      tourCountries: [...TOUR_COUNTRIES],
    };
  }

  const openDate = new Date(year, month, 3, 8, 0, 0);
  return {
    phase: 'TRANSITION' as const,
    phaseLabel: 'New Cycle Opens on the 3rd',
    phaseDetail:
      'Monthly cycle preparation is underway. Registration opens on the 3rd at 08:00 with 200 fresh applicant numbers (1–200).',
    nextMilestoneLabel: 'Registration Opens (3rd)',
    nextMilestoneIso: openDate.toISOString(),
    claimedSlots,
    maxContestants,
    remainingSlots: maxContestants,
    isRegistrationOpen: false,
    winnersTarget: slots.monthlyWinners,
    currentMonthLabel: monthLabel,
    tourCountries: [...TOUR_COUNTRIES],
  };
}

export const REGIONAL_BRANCHES = [
  {
    id: 'branch-abuja',
    name: 'West Africa Continental Headquarters',
    armType: 'CONTINENTAL_AFRICA' as const,
    cityCountry: 'Abuja, Nigeria',
    deskFocus: 'Continental Charter Registry, Treasury Clearing & Federal Cohort Desk',
    address: 'Plot 14, Diplomatic Drive, Central Business District, Abuja',
  },
  {
    id: 'branch-nairobi',
    name: 'East Africa Innovation & STEM Arm',
    armType: 'CONTINENTAL_AFRICA' as const,
    cityCountry: 'Nairobi, Kenya',
    deskFocus: 'Secondary STEM Labs, Clean Energy Microgrids & East Africa Verification',
    address: 'Upper Hill Road, Kilimani Civic Towers, Floor 8, Nairobi',
  },
  {
    id: 'branch-accra',
    name: 'West Coast Enterprise & Agribusiness Arm',
    armType: 'CONTINENTAL_AFRICA' as const,
    cityCountry: 'Accra, Ghana',
    deskFocus: 'Cold-Chain Agribusiness, Cooperative Processing & ECOWAS Trade Desk',
    address: 'Airport Residential Area, Liberation Road 42, Accra',
  },
  {
    id: 'branch-johannesburg',
    name: 'Southern Africa Industrial & Water Arm',
    armType: 'CONTINENTAL_AFRICA' as const,
    cityCountry: 'Johannesburg, South Africa',
    deskFocus: 'Light Manufacturing, Water Purification & SADC Institutional Desk',
    address: 'Sandton Maude Street Governance Wing, Johannesburg',
  },
  {
    id: 'branch-london',
    name: 'UK & Europe Pan-African Diaspora Arm',
    armType: 'INTERNATIONAL_DIASPORA' as const,
    cityCountry: 'London, United Kingdom',
    deskFocus: 'Diaspora Co-Investment, Legal Assurance & Cross-Border Mentorship',
    address: '18 Bishopsgate Commonwealth Exchange, London EC2N',
  },
  {
    id: 'branch-north-america',
    name: 'North America Pan-African Diaspora Arm',
    armType: 'INTERNATIONAL_DIASPORA' as const,
    cityCountry: 'Toronto & Atlanta',
    deskFocus: 'Global Philanthropy Patron Desk, Tech Fellowships & Cloud Grants',
    address: 'Bay Street Global Philanthropy Suite, Toronto · Peachtree Center, Atlanta',
  },
] as const;

export const defaultFoundingSpeech = {
  founderName: 'Hendrick Lawson',
  founderTitle: 'Co-Founder & Chairman Emeritus, Pan-African Grant Foundation',
  addressTitle: 'Founding Convocation Address — Lifting Unseen Builders Into Their Rightful Place',
  deliveredLocation: 'Abuja Continental Hall & Diaspora Broadcast',
  deliveredDate: 'Inaugural Charter Convocation',
  photoUrl: '/src/assets/images/founder_hendrick_lawson_1797129968488.jpg',
  openingQuote:
    'A brilliant mind born in an overlooked village, an elderly mother feeding three households from a market stall, a widow keeping a neighborhood school lit with kerosene — none of them lack dignity or drive. What the world withheld was a fair door. We built this Foundation so you can get the opportunity to realize the rights the world never let you realize.',
  paragraphs: [
    'When we drafted the Charter of the Pan-African Grant Foundation alongside fellow continental philanthropists, educators, and technology partners, we confronted a hard truth: talent across Africa and our global diaspora is everywhere, yet capital and recognition remain locked behind closed rooms.',
    'Too many elderly mothers, widows raising bright children alone, unsupported families carrying invisible burdens, and quiet community geniuses never receive a seat at an investor table. Too many accredited neighborhood schools teach physics without a single oscilloscope or solar bench.',
    'That is why every monthly cycle runs openly with 200 numbered applicant spots (numbers 1–200), selects 50 monthly winners announced on the 25th, refunds winning entrants’ registration fees in full alongside ₦5,000,000+ grant payouts and a 1-week entrepreneurship tour, and empowers communities through our 50-Referral Priority Spot pathway.',
    'Whether you are awarded this month or re-enter next month with strengthened details, stay encouraged, celebrate every fellow builder who crosses the stage on the 25th, and keep advancing with clarity and integrity. Your turn is never erased — it is being built.',
  ],
  closingSignature: 'Hendrick Lawson — Founding Address, Pan-African Grant Foundation',
};

export const defaultCarouselSlides = [
  {
    id: 'slide-gala-1',
    title: 'Continental Gala: Builders Stepping Into Their Rightful Future',
    subtitle: 'Cohort laureates raising continental distinction plaques alongside Federal Grant & Human Affairs observers.',
    awardeeName: '2026 Business & School Cohort Laureates',
    countryBranch: 'Nigeria · Kenya · Ghana · Diaspora',
    awardDate: '14 November 2026',
    awardBadge: 'Verified Grantees',
    imageUrl: '/src/assets/images/award_ceremony_entrepreneurs_1797464484022.jpg',
    ctaLabel: 'Explore Winner Stories',
  },
  {
    id: 'slide-woman-2',
    title: 'Solar & Clean-Tech Enterprise Grant Expansion',
    subtitle: 'Female founders transforming rural cold-chain storage and clean microgrid access across West & East Africa.',
    awardeeName: 'Amina Okonkwo — SolarShift Microgrids',
    countryBranch: 'Abuja Hub · Nigeria',
    awardDate: '08 November 2026',
    awardBadge: 'Business Track Laureate',
    imageUrl: '/src/assets/images/business_award_woman_1797129968364.jpg',
    ctaLabel: 'Read Her Journey',
  },
  {
    id: 'slide-scholars-3',
    title: 'Accredited School & STEM Lab Honors',
    subtitle: 'Young scholars and technical college teams equipped with solar robotics benches and laboratory tools.',
    awardeeName: 'Grace Wanjiku & Nyeri STEM Fellows',
    countryBranch: 'Nairobi Arm · Kenya',
    awardDate: '29 October 2026',
    awardBadge: 'School Track Laureate',
    imageUrl: '/src/assets/images/stem_scholars_laboratory_1797464483431.jpg',
    ctaLabel: 'View School Impact',
  },
  {
    id: 'slide-matriarch-4',
    title: 'Human Affairs Outreach: Matriarchs, Widows & Cooperatives',
    subtitle: 'In collaboration with Human Affairs social welfare desks, empowering mothers and rural guilds to scale local cold-chain & grain trade.',
    awardeeName: 'Mama Hawa Ibrahim — Northern Shea Guild',
    countryBranch: 'Accra Arm · Ghana',
    awardDate: '19 October 2026',
    awardBadge: 'Human Affairs Priority Award',
    imageUrl: '/src/assets/images/human_affairs_community_grant_1797464485209.jpg',
    ctaLabel: 'Read Matriarch Story',
  },
  {
    id: 'slide-diaspora-5',
    title: 'Global Pan-African Diaspora Bridge Cohort',
    subtitle: 'Cross-border entrepreneurs in London, Toronto, and Atlanta scaling healthcare diagnostics and digital trade homeward.',
    awardeeName: 'Marcus & Simone Osei — Diaspora HealthLink',
    countryBranch: 'London & Toronto Diaspora Arms',
    awardDate: '04 October 2026',
    awardBadge: 'Diaspora Fellows Cohort',
    imageUrl: '/src/assets/images/diaspora_fellows_award_1797129969078.jpg',
    ctaLabel: 'Explore Diaspora Impact',
  },
  {
    id: 'slide-founder-6',
    title: 'Hendrick Lawson Inaugural Vision & Sponsor Alliance',
    subtitle: 'Co-backed by African philanthropy led by Aliko Dangote Philanthropy and global technology support from Google Africa.',
    awardeeName: 'Hendrick Lawson & Sponsor Council',
    countryBranch: 'Pan-African & Global Council',
    awardDate: 'Charter Address',
    awardBadge: 'Founding Leadership',
    imageUrl: '/src/assets/images/founder_hendrick_lawson_1797129968488.jpg',
    ctaLabel: 'Read Founding Speech',
  },
];

export const policy = {
  refundText: `1. Transparent One-Time Entry & Next-Month Re-Entry Structure
Every monthly round admits up to ${slots.maxContestants} applicant spots (numbers 1–200), selecting ${slots.monthlyWinners} monthly winners (${fees.currency} ${fees.individualReward.toLocaleString()} individual grant + full ${fees.currency} ${fees.individual.toLocaleString()} fee return + 1-week international entrepreneurship tour).
- Individual Entry: ${fees.currency} ${fees.individual.toLocaleString()} one-time fee per monthly spot.
- Team Entry (4 to 10 Members): ${fees.currency} ${fees.team.toLocaleString()} registered under the team lead, scaling the grant amount by team size and scope.
- Next-Month Re-Entry Option: Returning applicants can re-enter a new monthly round for ${fees.currency} ${fees.reroll.toLocaleString()} per month.

2. Why the ₦5,000 Individual & ₦20,000 Team Contribution Exists
- Refundable Verification Deposit: All ${slots.monthlyWinners} monthly winners receive a 100% refund of their entry fee on top of their grant payout.
- Anti-Spam Spot Reservation & Review: Keeps our 200 monthly spots reserved exclusively for genuine builders and schools.
- Tour & Operations Support: Helps coordinate verification checks and the 1-week global entrepreneurship conference tour across rotating host countries.

3. 15-Minute Timed Payment Box & Protected Accounts
On Step 6 (Payment & Final Confirmation), your portal displays a timed 15-minute payment instruction box with the designated account number, bank name, Reference ID, and your assigned Contestant Number (1–200). Upload your transfer receipt image/PDF and remark of completion; while your payment is reviewed, you are taken to your referral page to track remaining referrals and any optional items you skipped.

4. Full Refund Conditions
You receive a 100% refund directly to your verified payout account if:
- You are selected among the ${slots.monthlyWinners} monthly winners (automatic fee refund included with payout).
- Duplicate transfer occurred on the same application or contestant number.
- The programme cancels or reschedules the active monthly round prior to winner selection.`,

  termsText: `1. African & Pan-African Diaspora Eligibility
This grant programme welcomes citizens of African Union member states as well as verified Pan-African diaspora founders, teams (4–10 members), and accredited schools operating impactful initiatives.

2. Monthly Grant Calendar (3rd – 31st Loop)
- Registration Window: Opens on the 3rd of each month and closes on the 21st (or immediately once all 200 applicant numbers 1–200 are claimed).
- Winner Outreach (22nd – 24th): Selected winners are contacted directly via verified email, phone call, and WhatsApp.
- Winner Announcement & 1-Week Tour (25th – 31st): 50 winners are publicly announced, paid out, refunded their entry fee, and scheduled for our rotating international entrepreneurship tour.
- Next Cycle Reset: Reopens on the 3rd of the following month.

3. 50-Referral Priority Auto-Spot Pathway
Each member receives a personal referral link. Referring 50 verified peers unlocks 1 guaranteed priority spot under foundation rules.

4. Simple 5-Step Application + Payment Confirmation
Complete your basic contact details, payout bank account, short 50-word minimum proposal story, optional supporting details, simple declaration, and Step 6 payment confirmation to join the active round.`,

  privacyText: `1. Confidentiality & Data Protection
Personal contact numbers, bank details, receipt uploads, and family priority stories are protected and visible only to authorized programme officers.

2. Multi-Device Sync & Account Protection
Payment records, contestant numbers (1–200), account allocations, and support updates carry official receipt references and synchronize in real time across devices.

3. Explicit Permission Before Story Publication
No recipient photograph, testimonial, challenge story, or organization name is placed in the public celebration gallery without explicit permission from the recipient.`,

  consentText:
    'I confirm that my submitted details and payout account information are accurate, accept the monthly 200-spot grant terms, and allow public gallery publication only if I grant permission.',

  grantRulesText: `1. Individual & Team Tiers (50 Monthly Winners out of 200 Spots)
Each monthly round admits up to ${slots.maxContestants} applicants (random spots 1–200) and awards ${slots.monthlyWinners} winners: ${fees.currency} ${fees.individualReward.toLocaleString()} + ${fees.currency} ${fees.individual.toLocaleString()} refund + 1-week entrepreneurship tour for individuals, or scaled team grants (4–10 members) under the ${fees.currency} ${fees.team.toLocaleString()} team tier.

2. Fast 5-Step Application + Step 6 Payment
Sign in with email or Gmail, complete 5 concise steps (with a simple 50-word minimum story and optional fields you can skip and revisit anytime), claim your random contestant number (1–200) inside the 15-minute payment instruction box, and submit proof for confirmation and live updates.

3. Next-Month Re-Entry & 50-Referral Spot
Returning applicants can re-enter any open monthly round for ${fees.currency} ${fees.reroll.toLocaleString()}, or unlock a guaranteed spot through 50 verified referrals.`,
} as const;

export interface SimSector {
  id: string;
  name: string;
  description: string;
  examples: [string, string];
}

export const sectors: SimSector[] = [
  {
    id: 'agribusiness',
    name: 'Agribusiness & Cold-Chain',
    description:
      'Supports registered farms, food processors, and post-harvest storage hubs cutting regional crop spoilage and empowering rural cooperatives.',
    examples: ['Solar-powered cold storage hubs', 'Women-led cassava & shea milling cooperatives'],
  },
  {
    id: 'clean-energy',
    name: 'Clean Energy & Microgrids',
    description:
      'Backs off-grid solar installers, battery assembly workshops, and productive-use energy providers serving clinics, schools, and local markets.',
    examples: ['Commercial solar mini-grid operators', 'Clean cooking bio-fuel manufacturers'],
  },
  {
    id: 'manufacturing',
    name: 'Light Manufacturing & Fabrication',
    description:
      'Funds workshops producing essential hardware, packaging, construction components, or agricultural machinery that expand local skilled employment.',
    examples: ['Precision metal & agricultural tool fabricators', 'Recycled packaging and textile plants'],
  },
  {
    id: 'healthcare',
    name: 'Primary Healthcare & Diagnostics',
    description:
      'Equips community pharmacies, diagnostic laboratories, and medical supply distributors improving reliable neighborhood access to care.',
    examples: ['Regional diagnostic testing labs', 'Cold-chain vaccine and medicine logistics'],
  },
  {
    id: 'water-sanitation',
    name: 'Water, Sanitation & Circular Waste',
    description:
      'Supports clean water treatment plants, borehole engineering teams, and municipal waste-to-value recyclers serving underserved communities.',
    examples: ['Solar water purification kiosks', 'Plastic and organic waste recycling plants'],
  },
  {
    id: 'digital-commerce',
    name: 'Software, Logistics & Digital Trade',
    description:
      'Helps African and diaspora technology ventures building SME bookkeeping, dispatch, and inclusive rural commerce tooling.',
    examples: ['Merchant inventory and B2B dispatch platforms', 'Offline-first rural fintech tooling'],
  },
  {
    id: 'vocational-stem',
    name: 'STEM & Technical School Labs',
    description:
      'Upgrades accredited primary, secondary, and technical schools with modern science benches, robotics kits, and reliable solar backup power.',
    examples: ['Secondary school physics & robotics labs', 'Solar-powered vocational ICT centres'],
  },
  {
    id: 'creative-publishing',
    name: 'Educational Publishing & Craft Guilds',
    description:
      'Supports curriculum publishers, local-language learning studios, and women artisan guilds preserving regional craft with global demand.',
    examples: ['Bilingual curriculum textbook presses', 'Certified leather and woven textile cooperatives'],
  },
];

export interface SimTeamMember {
  name: string;
  role: string;
  bio: string;
  photoUrl: string;
}

export const defaultHomeHero = {
  kicker: 'Pan-African Grant Foundation · Federal Grant & Human Affairs Collaboration · Google Partner',
  motto: programme.motto,
  headline: '₦5,000,000+ Grants & Global Entrepreneurship Tours for Unseen Builders',
  subhead:
    'In collaboration with Federal Government Grant programmes, Human Affairs social welfare desks, and Google Africa: apply in 5 quick steps with a 50-word story, claim 1 of 200 monthly spots (3rd–21st), and compete for 50 monthly grants, full fee refunds for winners, and 1-week conference tours.',
  primaryCta: 'Apply for This Month',
  captionLabel: 'In Collaboration with Federal Government Grant, Human Affairs Services & Google',
  captionText: 'Individual ₦5,000 · Team (4–10) ₦20,000 · Re-Entry ₦1,500 · 50 Winners Announced on the 25th.',
};

export const teamMembers: SimTeamMember[] = [
  {
    name: 'Hendrick Lawson',
    role: 'Co-Founder & Chairman Emeritus',
    bio: 'Architect of the continental Charter championing inclusive direct capital for overlooked builders, widows, and rural schools.',
    photoUrl: '/src/assets/images/founder_hendrick_lawson_1797129968488.jpg',
  },
  {
    name: 'Dr. Folake Adeyemi',
    role: 'Executive Programme Director',
    bio: 'Development-finance leader overseeing continental grant governance, Human Affairs family windows, and milestone disbursements.',
    photoUrl: '/src/assets/images/team_director_portrait_1795351087638.jpg',
  },
  {
    name: 'Ibrahim Danjuma, FCA',
    role: 'Chief Audit & Compliance Officer',
    bio: 'Chartered accountant leading verification checks, settlement matching, and statutory receipt governance.',
    photoUrl: '/src/assets/images/team_governance_portrait_1795351087631.jpg',
  },
  {
    name: 'Wanjiru Kamau',
    role: 'Head of Enterprise & School Screening',
    bio: 'Coordinates independent sector reviewers across East, West, and Southern Africa plus our diaspora advisory desks.',
    photoUrl: '/src/assets/images/team_grants_portrait_1795351087626.jpg',
  },
];

export interface SimSponsorSeed {
  tier: 'LEAD_FEDERAL' | 'CO_FUNDER' | 'IN_KIND' | 'PATRON';
  name: string;
  logoUrl: string;
  linkUrl: string;
  roleDescription: string;
}

export const seededSponsors: SimSponsorSeed[] = [
  {
    tier: 'LEAD_FEDERAL',
    name: 'Federal Government Grant & Ministry of Industry, Trade & Investment',
    logoUrl: '/src/assets/images/partner_sovereign_ministries_1795358415252.jpg',
    linkUrl: 'https://fmiti.gov.ng',
    roleDescription: 'Official Federal Government Grant collaboration — programme charter endorsement, MSME & school verification alignment, and continental SME policy oversight.',
  },
  {
    tier: 'LEAD_FEDERAL',
    name: 'Federal Ministry of Humanitarian Affairs & Human Affairs Services',
    logoUrl: '/src/assets/images/human_affairs_community_grant_1797464485209.jpg',
    linkUrl: 'https://fmhds.gov.ng',
    roleDescription: 'Human Affairs & Social Welfare Desk collaborator — safeguarding widows, elderly matriarchs, unsupported households, and rural cooperatives in grant selection.',
  },
  {
    tier: 'IN_KIND',
    name: 'Google — Official Technology, Search & Google Africa Collaborator',
    logoUrl: '/src/assets/images/partner_google_africa_1795358415176.jpg',
    linkUrl: 'https://startup.google.com/programs/accelerator/africa/',
    roleDescription: 'Official Google collaboration — continental digital discovery, Google for Startups Africa cloud credits, Android/Search outreach, and STEM clinics.',
  },
  {
    tier: 'CO_FUNDER',
    name: 'Aliko Dangote Philanthropy & Foundation Partner',
    logoUrl: '/src/assets/images/partner_summit_banner_1795358416556.jpg',
    linkUrl: 'https://www.dangote.com/foundation/',
    roleDescription: 'African Philanthropy Co-Sponsor — nutrition, agribusiness processing, maternal enterprise, and SME industrialization grants across Africa.',
  },
  {
    tier: 'LEAD_FEDERAL',
    name: 'German Federal Ministry for Economic Cooperation & Development (BMZ / GIZ)',
    logoUrl: '/src/assets/images/partner_intl_agencies_1795358415170.jpg',
    linkUrl: 'https://www.bmz.de/en',
    roleDescription: 'International development partner — clean energy microgrid underwriting and technical vocational STEM lab equipment grants.',
  },
  {
    tier: 'LEAD_FEDERAL',
    name: 'UK Foreign, Commonwealth & Development Office (FCDO)',
    logoUrl: '/src/assets/images/global_entrepreneurship_tour_1797464483418.jpg',
    linkUrl: 'https://www.gov.uk/government/organisations/foreign-commonwealth-development-office',
    roleDescription: 'Commonwealth international sponsor — East & West Africa agribusiness, climate resilience, and diaspora enterprise bridge.',
  },
  {
    tier: 'LEAD_FEDERAL',
    name: 'U.S. African Development Foundation (USADF)',
    logoUrl: '/src/assets/images/hero_pan_african_summit_1797464481179.jpg',
    linkUrl: 'https://www.usadf.gov',
    roleDescription: 'United States development partner — grassroots community enterprise capacity building and women-led cooperative support.',
  },
  {
    tier: 'CO_FUNDER',
    name: 'African Development Bank (AfDB) Youth & Innovation Facility',
    logoUrl: '/src/assets/images/partner_multilateral_bank_1795358415478.jpg',
    linkUrl: 'https://www.afdb.org',
    roleDescription: 'Multilateral development bank — continental manufacturing, water sanitation, and secondary STEM facility co-financing.',
  },
  {
    tier: 'CO_FUNDER',
    name: 'Continental Meridian Bank Plc',
    logoUrl: '/src/assets/images/capital_endowment_vault_1797464484902.jpg',
    linkUrl: 'https://continentalmeridianbank.africa',
    roleDescription: 'Escrow settlement partner — dedicated clearing corridors and cross-border NGN / USD disbursement rails.',
  },
  {
    tier: 'CO_FUNDER',
    name: 'Savanna Telecoms Foundation',
    logoUrl: '/src/assets/images/stem_scholars_laboratory_1797464483431.jpg',
    linkUrl: 'https://savannatelco.org/foundation',
    roleDescription: 'Co-funder — accredited school broadband connectivity and rural science laboratory underwriting.',
  },
  {
    tier: 'IN_KIND',
    name: 'Abuja & Nairobi Civic Counsel LLP',
    logoUrl: '/src/assets/images/foundation_emblem_seal_1795350243466.jpg',
    linkUrl: 'https://civiccounsel.africa',
    roleDescription: 'In-kind legal partner — cross-border charter, intellectual property, and governance compliance guidance.',
  },
  {
    tier: 'IN_KIND',
    name: 'Meridian Assurance & Audit Partners',
    logoUrl: '/src/assets/images/award_ceremony_entrepreneurs_1797464484022.jpg',
    linkUrl: 'https://meridianaudit.africa',
    roleDescription: 'In-kind accounting firm — independent cycle reconciliation, audit verification, and disbursement sign-off.',
  },
  {
    tier: 'IN_KIND',
    name: 'Co-Creation Continental Innovation Hub',
    logoUrl: '/src/assets/images/celebration_gala_hero_1797129967618.jpg',
    linkUrl: 'https://cchub.africa',
    roleDescription: 'In-kind innovation hub — post-award engineering clinics, hardware prototyping benches, and founder mentorship.',
  },
  {
    tier: 'PATRON',
    name: 'Chief Olusegun Balogun',
    logoUrl: '/src/assets/images/winner_manufacturing_founder_1795353826149.jpg',
    linkUrl: 'https://paeegf.org/patrons/olusegun-balogun',
    roleDescription: 'Founding Individual Patron — Gold Endowment Tier underwriting Accredited School STEM Lab cohorts.',
  },
  {
    tier: 'PATRON',
    name: 'Amb. Amina Diallo-Mensah',
    logoUrl: '/src/assets/images/winner_healthcare_director_1795353827417.jpg',
    linkUrl: 'https://paeegf.org/patrons/amina-diallo-mensah',
    roleDescription: 'Individual Patron — Emerald Enterprise Tier championing women matriarchs and clean-energy builders.',
  },
];

export const howItWorksSteps = [
  {
    step: 1,
    title: 'Step 1 · Quick Profile, Salutation & Tier Selection',
    detail: 'Sign in with Gmail or email, choose how you wish to be addressed (He / Him, She / Her, or Rather not say), and pick Individual (₦5,000) or Team (₦20,000 · 4–10 members).',
  },
  {
    step: 2,
    title: 'Step 2 · Venture or School & Payout Bank Details',
    detail: 'Enter your venture or school name alongside your payout bank details. Extra registration numbers (such as RC or TIN) are optional and can be skipped anytime.',
  },
  {
    step: 3,
    title: 'Step 3 · Short Proposal & 50-Word Story',
    detail: 'Tell us what you are building in a plain, simple proposal story (minimum 50 words—no long exams or complex jargon required).',
  },
  {
    step: 4,
    title: 'Step 4 · Lead Contact & Optional Files',
    detail: 'Confirm your lead contact person and upload a supporting certificate or school letter if available—or skip the upload and return to it later.',
  },
  {
    step: 5,
    title: 'Step 5 · Single Pledge, Signature & Quick Review',
    detail: 'Review your summary (including any skipped optional items), sign one simple integrity pledge, and move straight into Step 6 Payment.',
  },
  {
    step: 6,
    title: 'Step 6 · 15-Min Payment Box, Wait Notice & Referral Hub',
    detail: 'Claim a random Contestant # (1–200), transfer inside the 15-minute payment box, and hear your confirmation chime while we review your payment and open your 50-Referral tracker.',
  },
];

export interface SimFaqItem {
  question: string;
  answer: string;
}

export const faqs: SimFaqItem[] = [
  {
    question: 'How simple is the application form and what is the minimum word count?',
    answer:
      'The application takes only 5 straightforward steps plus Step 6 payment confirmation. Only one short proposal story of at least 50 words is required—heavy corporate paperwork like RC or TIN numbers is completely optional and can be skipped without blocking your entry.',
  },
  {
    question: 'How do the ₦5,000 Individual, ₦20,000 Team, and ₦1,500 Re-Entry fees work?',
    answer:
      'Individual applicants pay a one-time ₦5,000 monthly entry fee toward a ₦5,000,000 grant, full ₦5,000 fee refund upon winning, and a 1-week international conference tour. Teams of 4–10 members pay ₦20,000 under the lead applicant for scaled team grants. Returning applicants can re-enter a new monthly round for ₦1,500.',
  },
  {
    question: 'How do the 200 monthly applicant numbers (1–200) and schedule work?',
    answer:
      'Registration opens on the 3rd of each month and assigns each applicant a unique random number between 1 and 200. Registration closes on the 21st—or immediately when all 200 numbers are taken—followed by winner outreach (22nd–24th via email, Call & WhatsApp), public announcement + payout + 1-week tour (25th–31st), and reopening on the 3rd.',
  },
  {
    question: 'What happens inside the 15-minute payment instruction box on Step 6?',
    answer:
      'Step 6 generates your assigned Contestant Number (1–200), Reference ID, and designated payment account inside a 15-minute window. Once you submit your payment proof, a confirmation chime plays, a waiting status banner confirms your payment is under review, and you are taken directly to your Referral Hub.',
  },
  {
    question: 'How does the 50-Referral Priority Auto-Spot pathway work?',
    answer:
      'After submitting, your Referral Hub shows the 50-referral promise, your live progress count, how many referrals remain to reach 50, and quick links back to any optional items you skipped earlier.',
  },
  {
    question: 'When do the winning probability example tips appear?',
    answer:
      'To keep first-time evaluations authentic, detailed starter and continuation tips appear exclusively on your second resubmission or next-month re-entry inside the application form.',
  },
  {
    question: 'How do I reach support if a payment or deadline needs help?',
    answer:
      'Use the floating Cloud Support Chatbox in the bottom corner—managed directly by the Administration team. It collapses cleanly when resolved and updates in real time whenever a reply arrives.',
  },
];

export interface SeedWinnerItem {
  track: 'BUSINESS' | 'SCHOOL';
  publicName: string;
  businessName: string;
  country: string;
  sector: string;
  institutionName?: string;
  course?: string;
  photoUrl: string;
  videoUrl: string | null;
  testimonial: string;
  awardDate: string;
  branchRegion: string;
  storyChallenge: string;
  storyTransformation: string;
  storyAdvice: string;
  consentPublic: boolean;
  approved: boolean;
}

export const seededWinners: SeedWinnerItem[] = [
  {
    track: 'BUSINESS',
    publicName: 'Amina Okonkwo',
    businessName: 'SolarShift Microgrids Ltd',
    country: 'Nigeria',
    sector: 'Clean Energy & Microgrids',
    photoUrl: '/src/assets/images/business_award_woman_1797129968364.jpg',
    videoUrl: null,
    awardDate: '08 November 2026',
    branchRegion: 'West Africa HQ — Abuja, Nigeria',
    storyChallenge:
      'Four banks turned Amina away when she asked for warehouse expansion credit, insisting women-led hardware firms were too risky despite 14 working rural installations.',
    storyTransformation:
      'With her grant tranche disbursed straight to SolarShift’s corporate account, she installed cold-chain microgrids across 18 maternal clinics and hired 11 female electrical technicians.',
    storyAdvice:
      'Document every household or clinic you have already helped — real proof outshines fancy pitch decks every time.',
    testimonial:
      'Only after passing screening did we clear the assessment step, receive our stamped receipt, and connect 18 rural maternity clinics to silent 24-hour solar cold storage.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Mama Hawa Ibrahim',
    businessName: 'Tamale Widows Shea & Grain Guild',
    country: 'Ghana',
    sector: 'Agribusiness & Cold-Chain',
    photoUrl: '/src/assets/images/matriarch_enterprise_award_1797129968622.jpg',
    videoUrl: null,
    awardDate: '19 October 2026',
    branchRegion: 'West Coast Arm — Accra, Ghana',
    storyChallenge:
      'At age 61 and raising grandchildren alone after losing her husband, Hawa crushed shea nuts by hand under scorching heat alongside twelve other widows.',
    storyTransformation:
      'Through the Foundation’s Human Affairs & Matriarch Priority Window, the guild installed two hydraulic presses and a clean drying house, tripling monthly family incomes.',
    storyAdvice:
      'Never tell yourself you are too old or too unseen to apply. Ask a younger neighbor to help upload your documents and stand tall in your truth.',
    testimonial:
      'This grant saw the worth in thirty older women whom the formal banking system ignored for twenty years. Today every grandchild in our guild is in school.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'SCHOOL',
    publicName: 'Grace Wanjiku',
    businessName: 'Nyeri STEM & Robotics Academy',
    country: 'Kenya',
    sector: 'STEM & Technical School Labs',
    institutionName: 'Nyeri National Science & Robotics High School',
    course: 'Applied Physics & Solar Robotics Engineering',
    photoUrl: '/src/assets/images/scholars_celebration_1797129968256.jpg',
    videoUrl: null,
    awardDate: '29 October 2026',
    branchRegion: 'East Africa Arm — Nairobi, Kenya',
    storyChallenge:
      'Four hundred science students shared two cracked voltmeters and learned circuit theory strictly from chalk drawings.',
    storyTransformation:
      'Funding delivered four solar-backed engineering benches, microcontrollers, and soldering stations—taking three girls to the continental robotics finals.',
    storyAdvice:
      'Prepare your school accreditation letter and bank letter early so screening verification clears on your very first attempt.',
    testimonial:
      'Our secondary school upgraded four solar-powered science benches serving 420 students, with funds arriving directly inside our institutional account.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Marcus & Simone Osei',
    businessName: 'Diaspora HealthLink Diagnostics',
    country: 'United Kingdom / Ghana',
    sector: 'Primary Healthcare & Diagnostics',
    photoUrl: '/src/assets/images/diaspora_fellows_award_1797129969078.jpg',
    videoUrl: null,
    awardDate: '04 October 2026',
    branchRegion: 'Diaspora Arm — London, United Kingdom',
    storyChallenge:
      'Straddling London clinical engineering jobs and Kumasi family roots, Marcus and Simone struggled for three years to fund freight and calibration for portable ultrasound clinics.',
    storyTransformation:
      'Backed through the Diaspora Bridge Arm, their Kumasi partner clinic now completes same-hour prenatal scans for 1,600 mothers quarterly.',
    storyAdvice:
      'Pair your diaspora technical training with grounded local governance on the continent — accountability builds unstoppable trust.',
    testimonial:
      'The London and Abuja desks bridged diaspora expertise straight into Kumasi maternal wards without months of bureaucracy.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Chukwuemeka Nwosu',
    businessName: 'EcoFresh Cold-Chain Logistics Ltd',
    country: 'Ghana',
    sector: 'Agribusiness & Cold-Chain',
    photoUrl: '/src/assets/images/human_affairs_community_grant_1797464485209.jpg',
    videoUrl: null,
    awardDate: '14 September 2026',
    branchRegion: 'West Coast Arm — Accra, Ghana',
    storyChallenge:
      'Nearly 45% of small-farmer tomatoes rotted along rural feeder roads before reaching wholesale buyers.',
    storyTransformation:
      'Chukwuemeka deployed two solar mobile chill vans linking 190 smallholder farms directly to urban markets.',
    storyAdvice:
      'Show clear before-and-after unit economics; reviewers love humble founders who measure every kilogram saved.',
    testimonial:
      'The blind scoring rubric rewarded real cold-room metrics over flashy pitches. Our tomato spoilage dropped by more than half.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Beatrice Muthoni',
    businessName: 'Rift Valley Pump Fabricators Ltd',
    country: 'Kenya',
    sector: 'Light Manufacturing & Fabrication',
    photoUrl: '/src/assets/images/winner_manufacturing_founder_1795353826149.jpg',
    videoUrl: null,
    awardDate: '02 September 2026',
    branchRegion: 'East Africa Arm — Nairobi, Kenya',
    storyChallenge:
      'Imported irrigation pump brackets doubled in price overnight, stalling smallholder drip-farming supplies.',
    storyTransformation:
      'A Foundation equipment grant bought a CNC pipe bender, lowering local bracket costs by 41% and hiring six apprentices.',
    storyAdvice:
      'Upload crisp invoices and equipment quotes — reviewers immediately trust verifiable supplier budgets.',
    testimonial:
      'Grant capital purchased our CNC bender, doubling solar borehole bracket output across Nakuru cooperatives.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Dr. Kwame Boateng',
    businessName: 'MediTrust Regional Diagnostics Ltd',
    country: 'Ghana',
    sector: 'Primary Healthcare & Diagnostics',
    photoUrl: '/src/assets/images/winner_healthcare_director_1795353827417.jpg',
    videoUrl: null,
    awardDate: '21 August 2026',
    branchRegion: 'West Coast Arm — Accra, Ghana',
    storyChallenge:
      'Expectant mothers traveled 60 kilometers each way simply to obtain reliable hemoglobin blood counts.',
    storyTransformation:
      'Automated hematology equipment now serves four district maternity posts with same-afternoon electronic lab reports.',
    storyAdvice:
      'Apply early, keep your entity documents clear, and treat verification as your strength.',
    testimonial:
      'Our analyzer reduced diagnostic turnaround from three days to two hours across four rural maternity clinics.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Aissatou Diop',
    businessName: 'Diapo Éditions & Craft Guild SARL',
    country: 'Senegal',
    sector: 'Educational Publishing & Craft Guilds',
    photoUrl: '/src/assets/images/award_ceremony_entrepreneurs_1797464484022.jpg',
    videoUrl: null,
    awardDate: '11 August 2026',
    branchRegion: 'West Africa HQ — Abuja, Nigeria',
    storyChallenge:
      'Rural primary schools lacked illustrated science workbooks written in familiar community languages alongside French.',
    storyTransformation:
      'Grant support printed 18,000 bilingual science kits bound by 28 women bookcraft artisans in Thiès.',
    storyAdvice:
      'Include the community voices you serve — culture and literacy can scale side by side.',
    testimonial:
      'We scaled illustrated Wolof and French science workbooks while creating stable craft income for 28 women.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Tunde Bakare',
    businessName: 'Sahel Grid Engineering Plc',
    country: 'Nigeria',
    sector: 'Clean Energy & Microgrids',
    photoUrl: '/src/assets/images/winner_business_portrait_1795350244420.jpg',
    videoUrl: null,
    awardDate: '28 July 2026',
    branchRegion: 'West Africa HQ — Abuja, Nigeria',
    storyChallenge:
      'Diesel generator repairs consumed over half of community grain-mill earnings every quarter.',
    storyTransformation:
      'Tunde’s workshop assembled modular lithium battery racks powering 14 solar community mills cleanly.',
    storyAdvice:
      'Match your payout bank account name carefully before submitting — clean details accelerate every approval.',
    testimonial:
      'Every milestone tranche was disbursed smoothly into our verified treasury account.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Nadia El-Mansouri',
    businessName: 'Atlas Water Kiosks Ltd',
    country: 'Morocco',
    sector: 'Water, Sanitation & Circular Waste',
    photoUrl: '/src/assets/images/celebration_gala_hero_1797129967618.jpg',
    videoUrl: null,
    awardDate: '15 July 2026',
    branchRegion: 'Diaspora & North Corridor',
    storyChallenge:
      'Rising borehole salinity left peri-urban neighborhoods spending scarce wages on bottled truck water.',
    storyTransformation:
      'Three solar reverse-osmosis community kiosks now deliver mineral-safe water to 3,400 residents daily.',
    storyAdvice:
      'Even if you were missed once, use your second-chance pass — we refined our maintenance schedule on our second run and won.',
    testimonial:
      'Our solar brackish-water units now supply affordable clean water to 3,400 residents every day.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Jean-Paul Habimana',
    businessName: 'Kigali Merchant Dispatch Ltd',
    country: 'Rwanda',
    sector: 'Software, Logistics & Digital Trade',
    photoUrl: '/src/assets/images/global_entrepreneurship_tour_1797464483418.jpg',
    videoUrl: null,
    awardDate: '03 July 2026',
    branchRegion: 'East Africa Arm — Nairobi, Kenya',
    storyChallenge:
      'Family hardware shopkeepers lost inventory visibility whenever intermittent rural data networks dropped.',
    storyTransformation:
      'Built offline-first USSD restock alerts now trusted by 620 hardware and agro-input dealers.',
    storyAdvice:
      'Share your active referral link honestly — rallying 50 peers builds an entire ecosystem around you.',
    testimonial:
      'Offline USSD inventory tracking helped 620 neighborhood merchants stay stocked and bank-ready.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Thandiwe Ndlovu',
    businessName: 'Zambezi Grain Milling Co-op',
    country: 'Zambia',
    sector: 'Agribusiness & Cold-Chain',
    photoUrl: '/src/assets/images/hero_pan_african_enterprise_1795350244555.jpg',
    videoUrl: null,
    awardDate: '19 June 2026',
    branchRegion: 'Southern Africa Arm — Johannesburg',
    storyChallenge:
      'Single-mother farming households sold raw maize at distress prices right after harvest because storage silos were miles away.',
    storyTransformation:
      'Installed clean fortified hammer-milling lines supplying 14 district school nutrition contracts year-round.',
    storyAdvice:
      'Write clearly about who your enterprise lifts out of poverty — dignity matters to the judging panel.',
    testimonial:
      'Fortified milling lines unlocked reliable contracts feeding thousands of primary school pupils.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Youssef Benali',
    businessName: 'Nile Circular Packaging Ltd',
    country: 'Egypt',
    sector: 'Water, Sanitation & Circular Waste',
    photoUrl: '/src/assets/images/hero_pan_african_summit_1797464481179.jpg',
    videoUrl: null,
    awardDate: '06 June 2026',
    branchRegion: 'East & North Africa Window',
    storyChallenge:
      'Seasonal burning of rice straw harmed rural air quality while food vendors struggled with expensive imported plastics.',
    storyTransformation:
      'Converted agricultural straw pulp into molded compostable food trays now shipped to three neighboring markets.',
    storyAdvice:
      'Break your 12-month plan into crisp quarterly targets — clarity signals execution readiness.',
    testimonial:
      'Turning rice straw into compostable packaging opened regional exports and eliminated field burning.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Darnell & Nia Campbell',
    businessName: 'Atlanta-Accra Cocoa Tech Co.',
    country: 'United States / Ghana',
    sector: 'Agribusiness & Cold-Chain',
    photoUrl: '/src/assets/images/partner_summit_banner_1795358416556.jpg',
    videoUrl: null,
    awardDate: '24 May 2026',
    branchRegion: 'Diaspora Arm — Toronto & Atlanta',
    storyChallenge:
      'Young diaspora engineers wanted to invest back into Ghanaian cocoa fermentation quality without losing crop value to intermediaries.',
    storyTransformation:
      'Deployed solar IoT fermentation sensors raising grade-A cocoa premiums paid straight to 85 farm families.',
    storyAdvice:
      'Keep faith in transparent governance and support every deserving founder in your circle.',
    testimonial:
      'Transparency from verification to payout proved diaspora capital can build real value on African soil.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'SCHOOL',
    publicName: 'Samuel Kiprop & Team',
    businessName: 'Eldoret Solar Rover Student Lab',
    country: 'Kenya',
    sector: 'STEM & Technical School Labs',
    institutionName: 'Greenhill Technical Secondary School',
    course: 'Secondary Mechatronics & Renewable Energy Systems',
    photoUrl: '/src/assets/images/stem_scholars_laboratory_1797464483431.jpg',
    videoUrl: null,
    awardDate: '12 May 2026',
    branchRegion: 'East Africa Arm — Nairobi, Kenya',
    storyChallenge:
      'Curious rural teens salvaged broken radio parts because their workshop had zero calibrated test rigs.',
    storyTransformation:
      'Funded a 60-student robotics guild where teenagers now build automated drip-irrigation timers for neighboring farms.',
    storyAdvice:
      'Have your principal and workshop patron endorse your school letter upfront.',
    testimonial:
      'Sixty students designed solar DC test rigs funded entirely through the School innovation track.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'SCHOOL',
    publicName: 'Mariama Sow',
    businessName: 'Dakar Bilingual Science Press Club',
    country: 'Senegal',
    sector: 'Educational Publishing & Craft Guilds',
    institutionName: 'Lycée Technique Mariama Bâ',
    course: 'Applied Chemistry & Bilingual Curriculum Design',
    photoUrl: '/src/assets/images/winner_school_portrait_1795350243850.jpg',
    videoUrl: null,
    awardDate: '28 April 2026',
    branchRegion: 'West Africa HQ — Abuja, Nigeria',
    storyChallenge:
      'Laboratory instructions assumed imported chemicals none of the district schools could afford.',
    storyTransformation:
      'Students authored micro-scale safe chemistry guides adapted to local botanical reagents across twelve schools.',
    storyAdvice:
      'Celebrate peers who win and keep sharpening your budget notes — your perseverance inspires reviewers.',
    testimonial:
      'Students authored practical chemistry manuals now shared across twelve partner technical schools.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'SCHOOL',
    publicName: 'Kofi Mensah',
    businessName: 'Takoradi Medical Instrumentation Fellows',
    country: 'Ghana',
    sector: 'Primary Healthcare & Diagnostics',
    institutionName: 'Takoradi Technical University',
    course: 'Biomedical Equipment Maintenance (HND Year 3)',
    photoUrl: '/src/assets/images/partner_google_africa_1795358415176.jpg',
    videoUrl: null,
    awardDate: '14 April 2026',
    branchRegion: 'West Coast Arm — Accra, Ghana',
    storyChallenge:
      'District clinics piled broken incubators in storerooms simply because repair kits cost more than student clubs held.',
    storyTransformation:
      'Student fellows repaired 34 maternal ward incubators and patient monitors across Ghana’s Western Region.',
    storyAdvice:
      'Prove how each piece of lab equipment solves an urgent neighborhood problem.',
    testimonial:
      'Grant tools let final-year fellows restore 34 non-working incubators for rural maternity clinics.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'SCHOOL',
    publicName: 'Chisom Eze',
    businessName: 'Nsukka Hydro-Pump Engineering Society',
    country: 'Nigeria',
    sector: 'Water, Sanitation & Circular Waste',
    institutionName: 'University of Nigeria, Nsukka',
    course: 'Agricultural & Bioresources Engineering',
    photoUrl: '/src/assets/images/partner_intl_agencies_1795358415170.jpg',
    videoUrl: null,
    awardDate: '02 April 2026',
    branchRegion: 'West Africa HQ — Abuja, Nigeria',
    storyChallenge:
      'Community boreholes sat dry for months waiting on costly pump technicians from capital cities.',
    storyTransformation:
      'Built three portable DC pump test stands and trained 90 rural artisans in preventive pump rewinding.',
    storyAdvice:
      'Stay persistent! Being passed over once simply gives you feedback to return stronger.',
    testimonial:
      'Our student workshop built three borehole test benches and trained 90 rural technicians.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Zainab Bello',
    businessName: 'Kaduna Inclusive Tailoring Collective',
    country: 'Nigeria',
    sector: 'Educational Publishing & Craft Guilds',
    photoUrl: '/src/assets/images/winner_textile_cooperative_1795353827114.jpg',
    videoUrl: null,
    awardDate: '18 March 2026',
    branchRegion: 'West Africa HQ — Abuja, Nigeria',
    storyChallenge:
      'Unsupported mothers stitching school uniforms on foot-pedal machines missed regional tenders during power cuts.',
    storyTransformation:
      'Equipped an industrial solar embroidery cooperative supporting 24 single mothers and widows.',
    storyAdvice:
      'Use the Human Affairs & Unsupported Family priority narrative honestly — human resilience is counted alongside numbers.',
    testimonial:
      'Twenty-four mothers now fulfill school uniform contracts reliably without kerosene lamps.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'SCHOOL',
    publicName: 'Tendai Moyo',
    businessName: 'Harare Rural Coding & Brailled STEM Club',
    country: 'Zimbabwe',
    sector: 'STEM & Technical School Labs',
    institutionName: 'Mbare Heritage High School',
    course: 'Inclusive Assistive Computing & Audio-STEM',
    photoUrl: '/src/assets/images/partner_sovereign_ministries_1795358415252.jpg',
    videoUrl: null,
    awardDate: '04 March 2026',
    branchRegion: 'Southern Africa Arm — Johannesburg',
    storyChallenge:
      'Visually impaired learners had zero tactile math graphs or Braille audio coding workstations.',
    storyTransformation:
      'Grant funding equipped 12 tactile Braille STEM workstations now empowering 65 students.',
    storyAdvice:
      'Never doubt that inclusive classrooms deserve continental support.',
    testimonial:
      'Visually impaired scholars now code Python and build tactile electronics right beside their classmates.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'BUSINESS',
    publicName: 'Bintou Traoré',
    businessName: 'Bamako Solar Grain & Honey Mill',
    country: 'Mali',
    sector: 'Agribusiness & Cold-Chain',
    photoUrl: '/src/assets/images/winner_agritech_portrait_1795351087743.jpg',
    videoUrl: null,
    awardDate: '19 February 2026',
    branchRegion: 'West Africa HQ — Abuja, Nigeria',
    storyChallenge:
      'Village honey harvesters lost purity grades without hygienic stainless extractors.',
    storyTransformation:
      'Solar centrifuges and glass bottling unlocked certified regional retail contracts for 40 women keepers.',
    storyAdvice:
      'Keep your settlement account details current and invite fellow cooperatives through your referral link.',
    testimonial:
      'Direct investment turned backyard beehives into certified export honey jars supporting forty households.',
    consentPublic: true,
    approved: true,
  },
  {
    track: 'SCHOOL',
    publicName: 'Dr. Oluwaseun Adewale & Scholars',
    businessName: 'Toronto-Ibadan Diaspora Chemistry Bridge',
    country: 'Canada / Nigeria',
    sector: 'STEM & Technical School Labs',
    institutionName: 'Ibadan Community Technical College',
    course: 'Water Quality Testing & Analytical Chemistry',
    photoUrl: '/src/assets/images/winner_stem_students_1795353826653.jpg',
    videoUrl: null,
    awardDate: '05 February 2026',
    branchRegion: 'Diaspora Arm — Toronto & Atlanta',
    storyChallenge:
      'Community polytechnic students graduated without ever calibrating live water spectrophotometers.',
    storyTransformation:
      'Diaspora mentors co-designed mobile water-testing kits empowering graduates to certify village wells.',
    storyAdvice:
      'Verification first, transparent documentation second, and unshakeable community spirit.',
    testimonial:
      'Graduates now earn real income certifying neighborhood boreholes with modern portable analyzers.',
    consentPublic: true,
    approved: true,
  },
];

export const SIM_PHONE_OTP = '000000';
export const SIM_PASSWORD = 'sim-password';

export const virtualBank = {
  name: 'Pan-African Treasury Settlement Bank',
  accountName: programme.paymentAccountName,
  orphanTestAccountNumber: '8499999999',
} as const;

export const PAYMENT_PRE_DRAFT_TEMPLATES = [
  {
    id: 'predraft-nip-standard',
    name: 'Format 1 · Standard NGN NIP Bank Transfer',
    description: 'Domestic Nigerian Naira corporate & individual instant transfer format.',
    referenceFormat: 'PAEEGF-{CYCLE}-C{CONTESTANT}-{APPID}',
    methodCode: 'CORPORATE_BANK_TRANSFER',
    bankName: 'Pan-African Treasury Settlement Bank',
    accountName: programme.paymentAccountName,
    accountNumber: '8401928374',
    swiftOrRouting: 'PATSNGLA · NIP-00084',
    currency: 'NGN',
    notes: 'Fastest domestic NGN settlement; include contestant digit in transfer narration.',
  },
  {
    id: 'predraft-meridian-escrow',
    name: 'Format 2 · Continental Meridian Escrow Desk',
    description: 'Secondary Lagos corporate escrow corridor with shortened bank reference.',
    referenceFormat: 'CMB-{APPID}-SLOT{CONTESTANT}-{TIER}',
    methodCode: 'CORPORATE_BANK_TRANSFER',
    bankName: 'Continental Meridian Bank Plc',
    accountName: programme.paymentAccountName,
    accountNumber: '8405619203',
    swiftOrRouting: 'CMBLNGLA · RTGS-044',
    currency: 'NGN',
    notes: 'Ideal for high-volume cohort days and team entry transfers.',
  },
  {
    id: 'predraft-diaspora-swift',
    name: 'Format 3 · Diaspora & Domiciliary SWIFT Wire',
    description: 'Cross-border USD / GBP / EUR settlement format for diaspora & multi-country teams.',
    referenceFormat: 'SWIFT-PAEEGF-{CONTESTANT}-{APPID}',
    methodCode: 'DOMICILIARY_WIRE',
    bankName: 'Pan-African Treasury Settlement Bank (Domiciliary)',
    accountName: programme.paymentAccountName,
    accountNumber: '8490041288',
    swiftOrRouting: 'PATSUS33XXX · IBAN-PA8490041288',
    currency: 'USD',
    notes: 'Quote full SWIFT reference so Finance reconciles cross-border entries promptly.',
  },
  {
    id: 'predraft-mobile-paybill',
    name: 'Format 4 · Mobile Paybill & USSD Express',
    description: 'Regional East & West African merchant paybill & mobile money corridor.',
    referenceFormat: 'MOB-{CONTESTANT}-{APPID}-PA',
    methodCode: 'REGIONAL_MOBILE_CLEARING',
    bankName: 'East Africa Institutional Clearing Bank',
    accountName: programme.paymentAccountName,
    accountNumber: '8411402958',
    swiftOrRouting: 'EAICKENA · PAYBILL-841100',
    currency: 'KES',
    notes: 'Enter Reference ID in the Paybill Account field before authorizing PIN.',
  },
  {
    id: 'predraft-team-multi',
    name: 'Format 5 · Team Multi-Signatory & Accra Treasury',
    description: 'Structured format for 4–10 member teams and West Coast corporate lodgements.',
    referenceFormat: 'TEAM-{CONTESTANT}-{APPID}-{TIER}',
    methodCode: 'CERTIFIED_TREASURY_DRAFT',
    bankName: 'Ecobank Pan-African Clearing Desk',
    accountName: programme.paymentAccountName,
    accountNumber: '8422084176',
    swiftOrRouting: 'ECOCGHAC · GH-CLEARING',
    currency: 'NGN',
    notes: 'Recommended for ₦20,000 Team entries and reroll settlements.',
  },
];

export const defaultPaymentClearingConfig = {
  rotationMode: 'PER_APPLICATION_HASH' as const,
  referenceFormat: 'PAEEGF-{CYCLE}-C{CONTESTANT}-{APPID}',
  rotationNotice:
    'For your payment security and anti-fraud protection, official bank accounts rotate across Foundation partner banks and stay active for 15 minutes inside your checkout box. Always copy the exact account number, Reference ID, and Contestant Number shown before transferring.',
  securityPolicyNote:
    'Transfer the exact Individual (₦5,000), Team (₦20,000), or Re-Entry (₦1,500) amount using your generated Reference ID, then submit your completion remark and receipt image/PDF.',
  preDraftTemplates: PAYMENT_PRE_DRAFT_TEMPLATES,
  paymentOptions: [
    {
      id: 'opt-corp-bank',
      code: 'CORPORATE_BANK_TRANSFER',
      label: 'Corporate Bank Transfer (NIP / RTGS)',
      description: 'Same-day interbank settlement from your verified business or accredited school account.',
      instructions: 'Transfer the exact cohort fee quoting your generated Reference ID and Contestant Number.',
      currencies: ['NGN', 'GHS', 'KES', 'ZAR'],
      active: true,
    },
    {
      id: 'opt-dom-wire',
      code: 'DOMICILIARY_WIRE',
      label: 'Cross-Border Domiciliary / SWIFT Wire',
      description: 'International USD / EUR / GBP settlement for multi-country Pan-African and diaspora institutions.',
      instructions: 'Remit via SWIFT/IBAN quoting your application ID and upload the transfer slip.',
      currencies: ['USD', 'EUR', 'GBP', 'NGN'],
      active: true,
    },
    {
      id: 'opt-mobile-clearing',
      code: 'REGIONAL_MOBILE_CLEARING',
      label: 'Registered Business Mobile Money Clearing',
      description: 'Approved East & West African merchant paybill settlement linked to registered entities.',
      instructions: 'Use only corporate/school paybill wallets and attach screenshot proof.',
      currencies: ['KES', 'GHS', 'UGX', 'RWF'],
      active: true,
    },
    {
      id: 'opt-treasury-draft',
      code: 'CERTIFIED_TREASURY_DRAFT',
      label: 'Certified Bank Draft & Regional Desk Clearing',
      description: 'Manager cheque or physical treasury lodgement verified by Finance Officers.',
      instructions: 'Deposit at any partner branch and upload the slip inside your 15-minute checkout box.',
      currencies: ['NGN', 'USD'],
      active: true,
    },
    {
      id: 'opt-admin-waiver',
      code: 'DIRECT_TREASURY_ADJUSTMENT',
      label: 'Admin-Verified Direct Clearing / Adjustment',
      description: 'Direct Foundation treasury reconciliation applied by Programme Administration.',
      instructions: 'Updated directly inside your application payment panel.',
      currencies: ['NGN', 'USD', 'KES', 'GHS'],
      active: true,
    },
  ],
  rotatingAccounts: [
    {
      id: 'rot-acct-1',
      label: 'Corridor A — Abuja Federal Clearing Vault',
      bankName: 'Pan-African Treasury Settlement Bank',
      accountName: programme.paymentAccountName,
      accountNumber: '8401928374',
      swiftOrRouting: 'PATSNGLA · NIP-00084',
      referenceFormat: 'PAEEGF-{CYCLE}-C{CONTESTANT}-{APPID}',
      currency: 'NGN',
      methodCode: 'CORPORATE_BANK_TRANSFER',
      notes: 'Primary West African NGN clearing corridor.',
      active: true,
    },
    {
      id: 'rot-acct-2',
      label: 'Corridor B — Lagos Meridian Corporate Escrow',
      bankName: 'Continental Meridian Bank Plc',
      accountName: programme.paymentAccountName,
      accountNumber: '8405619203',
      swiftOrRouting: 'CMBLNGLA · RTGS-044',
      referenceFormat: 'CMB-{APPID}-SLOT{CONTESTANT}-{TIER}',
      currency: 'NGN',
      methodCode: 'CORPORATE_BANK_TRANSFER',
      notes: 'Secondary NGN institutional escrow desk (rotates automatically).',
      active: true,
    },
    {
      id: 'rot-acct-3',
      label: 'Corridor C — Nairobi East Africa Sovereign Desk',
      bankName: 'East Africa Institutional Clearing Bank',
      accountName: programme.paymentAccountName,
      accountNumber: '8411402958',
      swiftOrRouting: 'EAICKENA · PAYBILL-841100',
      referenceFormat: 'MOB-{CONTESTANT}-{APPID}-PA',
      currency: 'KES',
      methodCode: 'REGIONAL_MOBILE_CLEARING',
      notes: 'East African KES & accredited STEM school clearing desk.',
      active: true,
    },
    {
      id: 'rot-acct-4',
      label: 'Corridor D — Accra & West Coast Trade Escrow',
      bankName: 'Ecobank Pan-African Clearing Desk',
      accountName: programme.paymentAccountName,
      accountNumber: '8422084176',
      swiftOrRouting: 'ECOCGHAC · GH-CLEARING',
      referenceFormat: 'TEAM-{CONTESTANT}-{APPID}-{TIER}',
      currency: 'GHS',
      methodCode: 'CORPORATE_BANK_TRANSFER',
      notes: 'Ghana & WAEMU enterprise assessment collection desk.',
      active: true,
    },
    {
      id: 'rot-acct-5',
      label: 'Corridor E — Global Diaspora & Domiciliary USD Corridor',
      bankName: 'Pan-African Treasury Settlement Bank (Domiciliary)',
      accountName: programme.paymentAccountName,
      accountNumber: '8490041288',
      swiftOrRouting: 'PATSUS33XXX · IBAN-PA8490041288',
      referenceFormat: 'SWIFT-PAEEGF-{CONTESTANT}-{APPID}',
      currency: 'USD',
      methodCode: 'DOMICILIARY_WIRE',
      notes: 'International USD / EUR / GBP diaspora & corporate wire clearing.',
      active: true,
    },
  ],
};

export function generateDeterministicAccountNumber(applicationId: number): string {
  const pool = defaultPaymentClearingConfig.rotatingAccounts.filter((a) => a.active);
  if (pool.length > 0) {
    return pool[Math.abs(applicationId) % pool.length].accountNumber;
  }
  const numeric = (Math.abs(applicationId) * 7919 + 104729) % 100000000;
  return `84${String(numeric).padStart(8, '0')}`;
}

export interface RubricCriterion {
  key: string;
  label: string;
  weightPercent: number;
  guidance: string;
}

export const rubricCriteria: RubricCriterion[] = [
  {
    key: 'problemValidity',
    label: 'Problem Validity & Evidence',
    weightPercent: 20,
    guidance: 'Clarity of the local market gap and strength of supporting community evidence.',
  },
  {
    key: 'solutionDifferentiation',
    label: 'Solution Differentiation',
    weightPercent: 20,
    guidance: 'Defensibility, technical practicality, and edge over local alternatives.',
  },
  {
    key: 'budgetPlausibility',
    label: 'Budget Plausibility',
    weightPercent: 20,
    guidance: 'Alignment of line-item budget with 12-month milestones and funding ask.',
  },
  {
    key: 'teamCapability',
    label: 'Team Capability & Governance',
    weightPercent: 20,
    guidance: 'Founder experience, staffing depth, and legal signatory accountability.',
  },
  {
    key: 'impactMeasurability',
    label: 'Impact Measurability',
    weightPercent: 20,
    guidance: 'Specific, verifiable 12-month KPIs and sustainable community outcomes.',
  },
];

export const schoolRubricCriteria: RubricCriterion[] = [
  {
    key: 'academicMerit',
    label: 'Academic Merit & Enrolment Standing',
    weightPercent: 20,
    guidance: 'Accredited institutional standing, academic performance, and referee endorsement.',
  },
  {
    key: 'projectFeasibility',
    label: 'Project Feasibility & Scope',
    weightPercent: 20,
    guidance: 'Practicality of implementing the STEM or campus initiative before graduation.',
  },
  {
    key: 'budgetAppropriateness',
    label: 'Budget Appropriateness',
    weightPercent: 20,
    guidance: 'Clear itemized costs for lab tools, instrumentation, and workshop materials.',
  },
  {
    key: 'financialNeed',
    label: 'Verified Financial Need',
    weightPercent: 20,
    guidance: 'Demonstrated resource gap preventing completion without grant assistance.',
  },
  {
    key: 'impactPotential',
    label: 'Student & Community Impact Potential',
    weightPercent: 20,
    guidance: 'Number of peer learners and local communities benefiting from the project.',
  },
];

export const seededSimAccounts = [
  {
    email: 'superadmin@sim.local',
    password: SIM_PASSWORD,
    role: 'SUPER_ADMIN' as const,
    phone: '+2348000000001',
    summary: 'Full governance console, role/route/profile editor, selection sign-off, and editable Outbox.',
    sectorTrack: 'ALL',
  },
  {
    email: 'reviewer1@sim.local',
    password: SIM_PASSWORD,
    role: 'REVIEWER' as const,
    phone: '+2348000000002',
    summary: 'Sector Reviewer (Agribusiness, Clean Energy, Manufacturing, Primary Healthcare).',
    sectorTrack:
      'Agribusiness & Cold-Chain, Clean Energy & Microgrids, Light Manufacturing & Fabrication, Primary Healthcare & Diagnostics',
  },
  {
    email: 'reviewer2@sim.local',
    password: SIM_PASSWORD,
    role: 'REVIEWER' as const,
    phone: '+2348000000003',
    summary: 'Sector Reviewer (EdTech, Water & Climate, Digital Trade, STEM School Labs).',
    sectorTrack:
      'EdTech & Vocational Training, Water, Sanitation & Climate, Digital Commerce & Logistics, STEM & Technical School Labs',
  },
  {
    email: 'finance@sim.local',
    password: SIM_PASSWORD,
    role: 'FINANCE_OFFICER' as const,
    phone: '+2348000000004',
    summary: 'Payment ledger, underpayment/overpayment/late/orphan alerts, and official receipts.',
    sectorTrack: 'FINANCE',
  },
  {
    email: 'moderator@sim.local',
    password: SIM_PASSWORD,
    role: 'CONTENT_MODERATOR' as const,
    phone: '+2348000000005',
    summary: 'Winner gallery and public story moderation.',
    sectorTrack: 'MODERATION',
  },
  {
    email: 'applicant1@sim.local',
    password: SIM_PASSWORD,
    role: 'APPLICANT' as const,
    phone: '+2348000000101',
    summary: 'BUSINESS track — Status PAID (receipt issued, payment panel completed).',
    sectorTrack: 'Clean Energy & Microgrids',
  },
  {
    email: 'applicant2@sim.local',
    password: SIM_PASSWORD,
    role: 'APPLICANT' as const,
    phone: '+2348000000102',
    summary: 'BUSINESS track — Status PASSED_SCREENING (assessment payment panel ready).',
    sectorTrack: 'Agribusiness & Cold-Chain',
  },
  {
    email: 'applicant3@sim.local',
    password: SIM_PASSWORD,
    role: 'APPLICANT' as const,
    phone: '+2547000000103',
    summary: 'SCHOOL track — Status SUBMITTED (awaiting initial screening queue).',
    sectorTrack: 'STEM & Technical School Labs',
  },
] as const;

export interface ConnectionTreeNode {
  id: string;
  tier: 'FOUNDER' | 'EXECUTIVE' | 'ALLIANCE' | 'ARM';
  name: string;
  title: string;
  location: string;
  contribution: string;
  remark: string;
  imageUrl?: string;
}

export const FOUNDERS_CONNECTION_TREE: {
  root: ConnectionTreeNode;
  executives: ConnectionTreeNode[];
  alliances: ConnectionTreeNode[];
  continentalArms: ConnectionTreeNode[];
} = {
  root: {
    id: 'tree-root-hendrick',
    tier: 'FOUNDER',
    name: 'Hendrick Lawson',
    title: 'Co-Founder & Chairman Emeritus',
    location: 'Abuja · London Diplomatic Charter',
    contribution:
      'Endowed the founding charter in 2019, architected the non-dilutive grant constitution, and established the 200-spot monthly programme with transparent fee-refund guarantees.',
    remark:
      'We did not establish this Foundation to ask founders for equity—we established it to give builders the first right to stand on their own strength.',
    imageUrl: '/src/assets/images/founder_hendrick_lawson_1797129968488.jpg',
  },
  executives: [
    {
      id: 'tree-exec-folake',
      tier: 'EXECUTIVE',
      name: 'Dr. Folake Adeyemi',
      title: 'Executive Director, Secretariat',
      location: 'Abuja Continental HQ',
      contribution:
        'Leads continental operations, Federal Grant & Human Affairs alignment, and monthly finalist outreach across all participating hubs.',
      remark:
        'Every merit application is scored across transparent criteria so talent from any workshop or campus can compete on equal footing.',
      imageUrl: '/src/assets/images/team_director_portrait_1795351087638.jpg',
    },
    {
      id: 'tree-exec-ibrahim',
      tier: 'EXECUTIVE',
      name: 'Ibrahim Danjuma, FCA',
      title: 'Chief Treasury & Compliance Officer',
      location: 'Abuja · Lagos Clearing',
      contribution:
        'Oversees the 15-minute checkout window, rotating settlement corridors, 100% winner fee-refund accounting, and clean audit trails.',
      remark:
        'Financial clarity protects both the applicant and the endowment; every verified receipt carries an official reference.',
      imageUrl: '/src/assets/images/team_governance_portrait_1795351087631.jpg',
    },
    {
      id: 'tree-exec-wanjiru',
      tier: 'EXECUTIVE',
      name: 'Wanjiru Kamau',
      title: 'Head of Grants & School Merit Tracks',
      location: 'Nairobi East Africa Hub',
      contribution:
        'Coordinates STEM & Vocational School Labs, 4–10 member Team Allocation parity, and the 1-week global entrepreneurship conference tour logistics.',
      remark:
        'Whether a solo enterprise receives ₦5,000,000 or a ten-member team scales to ₦25,000,000, mentorship begins the day winners are announced on the 25th.',
      imageUrl: '/src/assets/images/team_grants_portrait_1795351087626.jpg',
    },
  ],
  alliances: [
    {
      id: 'tree-ally-federal-human-affairs',
      tier: 'ALLIANCE',
      name: 'Federal Government Grant & Human Affairs Services',
      title: 'Federal Enterprise Charter & Social Welfare Desk',
      location: 'Abuja · Continental Ministries',
      contribution:
        'Co-aligns Federal Government Grant MSME standards alongside Human Affairs social welfare protection for widows, elders, and community cooperatives.',
      remark:
        'Direct collaboration keeps grassroots families and community entrepreneurs at the center of national recovery.',
      imageUrl: '/src/assets/images/human_affairs_community_grant_1797464485209.jpg',
    },
    {
      id: 'tree-ally-google',
      tier: 'ALLIANCE',
      name: 'Google — Google Africa Partner',
      title: 'Official Advertising, Cloud & Startup Partner',
      location: 'Nairobi · Accra · London',
      contribution:
        'Supports continental Search & Ads outreach, Google Cloud credits, digital trade clinics, and executive leadership sessions on the 1-week tour.',
      remark:
        'Connecting resilient local entrepreneurs directly to global technical networks turns neighborhood prototypes into cross-border builders.',
      imageUrl: '/src/assets/images/partner_google_africa_1795358415176.jpg',
    },
    {
      id: 'tree-ally-dangote',
      tier: 'ALLIANCE',
      name: 'Aliko Dangote Philanthropy',
      title: 'Founding Patron & Industrial Endowment',
      location: 'Lagos · West Africa',
      contribution:
        'Co-underwrites cold-chain agribusiness, fabrication equipment grants, and industrial supply-chain mentoring for Cohort winners.',
      remark:
        'Africa’s industrial capacity grows fastest when young workshop founders receive non-dilutive tooling capital before debt traps slow them down.',
      imageUrl: '/src/assets/images/partner_summit_banner_1795358416556.jpg',
    },
  ],
  continentalArms: [
    {
      id: 'tree-arm-west',
      tier: 'ARM',
      name: 'Abuja & Accra Regional Hubs',
      title: 'West Africa Civic & Agribusiness Arms',
      location: 'Nigeria · Ghana',
      contribution:
        'Manage local enterprise verification, cold-storage pilot visits, and cooperative business registry checks.',
      remark: 'Rooted on the ground where food, power, and everyday trade are built.',
    },
    {
      id: 'tree-arm-east-south',
      tier: 'ARM',
      name: 'Nairobi & Johannesburg Hubs',
      title: 'East & Southern Africa STEM & Clean-Tech Arms',
      location: 'Kenya · South Africa',
      contribution:
        'Anchor secondary STEM laboratory audits, solar microgrid cohorts, and Southern-East regional summit hosting.',
      remark: 'Bridging secondary laboratories directly to real-world hardware commercialization.',
    },
    {
      id: 'tree-arm-diaspora',
      tier: 'ARM',
      name: 'London, Dubai & Singapore Fellows Desk',
      title: 'Global Diaspora & Conference Tour Arm',
      location: 'UK · UAE · Singapore',
      contribution:
        'Hosts winning cohorts during the 1-week international entrepreneurship tour and matches founders with export partners.',
      remark: 'Carrying Pan-African excellence onto every global stage without surrendering local ownership.',
    },
  ],
};

export const NEW_YEAR_PREDRAFTS = {
  cycleLabel: 'New Year Grace Cohort 2027',
  home_hero: {
    kicker: 'NEW YEAR 2027 GRACE & ELEVATION COHORT',
    motto: 'Step boldly into a new year — realize the enterprise and scholarly rights built for your future.',
    headline: 'Step Into 2027 With Direct Grant Capital, Zero Equity Dilution & A Global Founders Tour.',
    subhead:
      'Enter our New Year Grace cycle: 200 verified contestant seats (1–200), 50 monthly winners receiving ₦5,000,000+ individual grants or up to ₦25,000,000 scaled team funding, 100% entry fee refund on selection, and a 1-week international entrepreneurship conference tour.',
    primaryCta: 'Claim 2027 New Year Seat',
    captionLabel: 'NEW YEAR 2027 GRACE COHORT · 50 MONTHLY WINNERS · ZERO EQUITY',
    captionText: '₦5,000,000+ Individual Grants · ₦10M–₦25M Team Awards · 1-Week Global Founders Tour',
  },
  founding_speech: {
    addressTitle: 'New Year Grace Address · Building 2027 With Courage & Accountability',
    founderName: 'Hendrick Lawson & the Secretariat Board',
    founderTitle: 'Co-Founder & Continental Governance Desk',
    deliveredLocation: 'Abuja Continental Desk & London Diaspora Assembly',
    deliveredDate: 'New Year 2027 Special Address',
    photoUrl: '/src/assets/images/founder_hendrick_lawson_1797129968488.jpg',
    openingQuote:
      '“Every new calendar year renews our solemn promise: non-dilutive capital paired with fearless mentorship turns quiet resilience into continental prosperity.”',
    paragraphs: [
      'As we cross into a fresh calendar year, the Pan-African Grant Foundation renews our founding promise with fresh grace, wider continental reach, and an expanded international tour calendar.',
      'Over the past twelve cycles, builders from workshops, classrooms, agricultural cooperatives, and diaspora hubs turned modest operational equipment grants into thriving clinics, cold-chain depots, and campus laboratories.',
      'For the 2027 New Year Grace Cohort, every selected winner not only receives ₦5,000,000 in direct individual grant capital (or ₦10M–₦25M for registered teams of 4 to 10 members), but also receives a full 100% refund of their entry fee and an all-expenses-paid 1-week international entrepreneurship tour.',
      'May this new year reward disciplined preparation, transparent stewardship, and the bold courage to build systems that outlast us all.',
    ],
    closingSignature: 'Hendrick Lawson & the PAEEGF Continental Secretariat · New Year 2027',
  },
  carousel_slides: [
    {
      id: 'ny2027-slide-1',
      title: 'New Year Grace: 50 Winners Selected on the 25th',
      subtitle:
        'Start 2027 inside the 200-contestant merit pool—₦5,000,000 individual capital, 100% registration refund, and global summit travel.',
      awardeeName: '2027 New Year Cohort',
      countryBranch: 'West & East Africa Hubs',
      awardDate: '25 January 2027 Cohort',
      awardBadge: 'NEW YEAR 2027',
      imageUrl: '/src/assets/images/capital_endowment_vault_1797464484902.jpg',
      ctaLabel: 'Explore 2027 Grant Tiers',
    },
    {
      id: 'ny2027-slide-2',
      title: '1-Week International Entrepreneurship Conference Tour',
      subtitle:
        'Selected 2027 winners tour leading enterprise summits across London, Nairobi, Dubai, Singapore, Accra, and Johannesburg.',
      awardeeName: 'Global Tour Delegation',
      countryBranch: 'London · Nairobi · Dubai · Singapore',
      awardDate: '25–31 Monthly Settlement',
      awardBadge: 'GLOBAL TOUR',
      imageUrl: '/src/assets/images/global_entrepreneurship_tour_1797464483418.jpg',
      ctaLabel: 'View Tour Itinerary',
    },
    {
      id: 'ny2027-slide-3',
      title: 'Scaled Team Grants for 4–10 Registered Co-Builders',
      subtitle:
        'Assemble your 4–10 member team for a unified ₦20,000 entry and unlock ₦10M–₦25M scaled project allocation plus conference seats for every member.',
      awardeeName: 'Team Cohort Award',
      countryBranch: 'Pan-African & Diaspora Guilds',
      awardDate: 'Monthly Merit Pool (1–200)',
      awardBadge: 'TEAM COHORT',
      imageUrl: '/src/assets/images/award_ceremony_entrepreneurs_1797464484022.jpg',
      ctaLabel: 'Assemble Your Team',
    },
  ],
  faq_entries: [
    {
      question: 'What makes the New Year 2027 Grace Cohort special?',
      answer:
        'The New Year Grace Cohort preserves our transparent 200-seat monthly cap while expanding international tour placements and prioritizing verified 2027 equipment and lab rollouts from Day 1.',
    },
    {
      question: 'Does my ₦5,000 individual or ₦20,000 team fee still qualify for a 100% refund upon winning?',
      answer:
        'Yes. Every selected monthly winner receives a complete 100% refund of their registration fee alongside their grant disbursement between the 25th and 31st.',
    },
    {
      question: 'How does the ₦1,500 monthly reroll work in 2027?',
      answer:
        'Previously evaluated applicants may reactivate an application for a new 2027 monthly cycle with a ₦1,500 reroll fee, unlocking step-by-step higher-probability winning tips inside the wizard.',
    },
  ],
  policies: {
    legal_identity: {
      programmeName: 'Pan-African Grant Foundation',
      motto: 'Step boldly into 2027 — Empowering resilient founders & bright scholars with zero-equity grant capital.',
      rcNumber: 'RC-8942019',
      jurisdiction: 'Continental Africa & African Diaspora Charter',
      paymentAccountName: 'Pan-African Grant Foundation Treasury Clearing',
      registeredAddress: 'Plot 14, Diplomatic Drive, Central Business District, Abuja, Nigeria',
      supportEmail: 'grants@paeegf.org',
      supportPhone: '+234 800 472 6800',
      contactPerson: 'Chidinma Okafor (Director of Applicant Care)',
      responseWindow: 'Monday to Friday, 08:30–17:00 WAT (New Year 2027 Express Support Desk)',
    },
    refund_policy: {
      title: 'New Year 2027 Treasury Clearing, Fee Return & Rotation Policy',
      fullText:
        'NEW YEAR 2027 TREASURY CHARTER: Individual entry clearance (₦5,000) and Team 4–10 clearance (₦20,000) fund independent rubric verification and anti-fraud custody. 100% of every selected winner’s entry fee is refunded alongside their grant disbursement on the 25th–31st. Returning applicants may reroll into any new 2027 monthly cohort for ₦1,500.',
    },
    terms_of_service: {
      title: 'New Year 2027 Cohort Governance Terms & Participation Charter',
      fullText:
        'NEW YEAR 2027 COHORT TERMS: Applications run from the 3rd to the 21st of each calendar month (or until all 200 contestant digits 1–200 are claimed). Invited finalists are contacted between the 22nd and 24th via verified Gmail, phone call, and WhatsApp. No equity, collateral, or hidden broker commission is ever charged.',
    },
    privacy_policy: {
      title: 'New Year 2027 Applicant Identity & Data Stewardship Charter',
      fullText:
        'NEW YEAR 2027 DATA PROTECTION: Personal identity documents, bank clearing records, and enterprise financials remain encrypted and accessible strictly to authorized Secretariat reviewers, treasury officers, and super-administrators.',
    },
    grant_rules: {
      title: 'New Year 2027 Merit Selection & Tour Eligibility Rules',
      fullText:
        'NEW YEAR 2027 MERIT RULES: Individual entries compete for ₦5,000,000 plus 100% fee return and a 1-week entrepreneurship tour seat. Teams of 4–10 verified members compete for scaled awards (₦10M–₦25M) with shared tour seats. Inviting 50 verified builders grants an automatic cohort spot.',
    },
  },
  broadcast_notification: {
    category: 'GRANT',
    title: 'Happy New Year 2027 · Grace Cohort Now Open (200 Contestant Seats)',
    body: 'Welcome to 2027! Claim your contestant digit (1–200) between the 3rd and 21st for a chance at ₦5,000,000+ grants, 100% fee return, and our 1-week global entrepreneurship tour.',
    targetRoute: '/portal',
    targetSection: 'wizard',
  },
  cycle_preset: {
    name: 'New Year Grace Cohort (Jan 2027)',
    track: 'BOTH' as const,
    status: 'DRAFT' as const,
    openDays: 19,
    screeningDays: 3,
    paymentDays: 1,
    feeAmount: 5000,
    schoolFeeAmount: 5000,
    teamFeeAmount: 20000,
    rerollFeeAmount: 1500,
    maxContestants: 200,
    winnersBusiness: 35,
    winnersSchool: 15,
    secondChanceEnabled: true,
  },
};

export const SIM_CONFIG = {
  simNow,
  SIM_PHONE_OTP,
  programme,
  virtualBank,
  generateDeterministicAccountNumber,
  rubricCriteria,
  schoolRubricCriteria,
  seededSimAccounts,
  fees,
  slots,
  cycle,
  policy,
  sectors,
  teamMembers,
  defaultHomeHero,
  defaultFoundingSpeech,
  defaultCarouselSlides,
  FOUNDERS_CONNECTION_TREE,
  NEW_YEAR_PREDRAFTS,
  REGIONAL_BRANCHES,
  seededSponsors,
  seededWinners,
  howItWorksSteps,
  faqs,
} as const;

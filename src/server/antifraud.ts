import { and, eq, ne } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { applicantProfiles, entities, users } from '../db/schema.ts';
import { AFRICAN_COUNTRIES } from './constants.ts';

const AFRICAN_SET = new Set(AFRICAN_COUNTRIES.map((c) => c.toLowerCase()));

const LEGAL_SUFFIXES = new Set([
  'ltd',
  'limited',
  'plc',
  'inc',
  'llc',
  'corp',
  'corporation',
  'co',
  'company',
  'nigeria',
  'enterprise',
  'enterprises',
  'ventures',
  'group',
  'services',
  'international',
  'intl',
  'school',
  'schools',
  'academy',
  'college',
  'foundation',
]);

const PERSONAL_PREFIXES = ['mr ', 'mrs ', 'miss ', 'ms ', 'dr ', 'chief ', 'alhaji ', 'pastor ', 'personal'];

export function isAfricanCountry(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return false;
  return AFRICAN_SET.has(normalized);
}

export function assertSafeHttpUrl(rawUrl: string, fieldName = 'URL'): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('#sim-') && /^#sim-[a-z0-9-]+$/i.test(trimmed)) {
    return trimmed;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${fieldName} must be a valid URL.`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`${fieldName} must use http:// or https://.`);
  }
  return parsed.toString();
}

function tokenizeEntityName(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !LEGAL_SUFFIXES.has(token));
}

export function checkCorporateAccountMatch(
  legalName: string,
  bankAccountName: string
): { valid: boolean; reason?: string } {
  const cleanLegal = legalName.trim();
  const cleanAccount = bankAccountName.trim();
  if (!cleanLegal || !cleanAccount) {
    return { valid: false, reason: 'Venture/School name and payout bank account name are required.' };
  }
  return { valid: true };
}

export async function checkRegistrationDuplicates(params: {
  email?: string;
  phone?: string;
  excludeUserId?: number;
}): Promise<string | null> {
  if (params.email) {
    const emailNorm = params.email.trim().toLowerCase();
    const existingEmail = await db
      .select({ id: users.id })
      .from(users)
      .where(
        params.excludeUserId
          ? and(eq(users.email, emailNorm), ne(users.id, params.excludeUserId))
          : eq(users.email, emailNorm)
      )
      .limit(1);
    if (existingEmail.length > 0) {
      return 'An account with this email address already exists.';
    }
  }

  if (params.phone) {
    const phoneNorm = params.phone.trim();
    const existingPhone = await db
      .select({ id: users.id })
      .from(users)
      .where(
        params.excludeUserId
          ? and(eq(users.phone, phoneNorm), ne(users.id, params.excludeUserId))
          : eq(users.phone, phoneNorm)
      )
      .limit(1);
    if (existingPhone.length > 0) {
      return 'An account with this phone number already exists.';
    }
  }

  return null;
}

export async function checkProfileDuplicate(params: {
  idNumber: string;
  excludeUserId: number;
}): Promise<string | null> {
  const idNorm = params.idNumber.trim().toUpperCase();
  if (!idNorm || idNorm === 'OPTIONAL' || idNorm.startsWith('ID-') || idNorm.startsWith('REG-')) {
    return null;
  }
  const found = await db
    .select({ id: applicantProfiles.id, userId: applicantProfiles.userId })
    .from(applicantProfiles)
    .where(and(eq(applicantProfiles.idNumber, idNorm), ne(applicantProfiles.userId, params.excludeUserId)))
    .limit(1);

  if (found.length > 0) {
    return 'This ID number is already linked to another applicant.';
  }
  return null;
}

export async function checkEntityDuplicates(params: {
  rcNumber: string;
  bankAccountNumber: string;
  excludeEntityId?: number;
}): Promise<string | null> {
  const rcNorm = params.rcNumber.trim().toUpperCase();
  const acctNorm = params.bankAccountNumber.trim();

  if (rcNorm && rcNorm !== 'OPTIONAL' && !rcNorm.startsWith('UNREG-')) {
    const rcFound = await db
      .select({ id: entities.id })
      .from(entities)
      .where(
        params.excludeEntityId
          ? and(eq(entities.rcNumber, rcNorm), ne(entities.id, params.excludeEntityId))
          : eq(entities.rcNumber, rcNorm)
      )
      .limit(1);

    if (rcFound.length > 0) {
      return 'This registration number is already linked to another entry.';
    }
  }

  if (acctNorm) {
    const acctFound = await db
      .select({ id: entities.id })
      .from(entities)
      .where(
        params.excludeEntityId
          ? and(eq(entities.bankAccountNumber, acctNorm), ne(entities.id, params.excludeEntityId))
          : eq(entities.bankAccountNumber, acctNorm)
      )
      .limit(1);

    if (acctFound.length > 0) {
      return 'This bank account number is already linked to another applicant.';
    }
  }

  return null;
}

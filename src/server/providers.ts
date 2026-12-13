import crypto from 'node:crypto';
import { db } from '../db/index.ts';
import { emailLogs, outboxMessages } from '../db/schema.ts';
import { SIM_PHONE_OTP, simNow } from '../lib/sim/config.ts';

export async function dispatchEmail(params: {
  userId?: number | null;
  applicationId?: number | null;
  to: string;
  template: string;
  category?: string;
  subject: string;
  html: string;
  bodyText?: string;
  actionLabel?: string | null;
  actionUrl?: string | null;
  payloadJson?: Record<string, unknown> | null;
  status?: string;
}): Promise<{ status: string; providerId: string; outboxId: number; mode: 'PORTAL_OUTBOX' }> {
  const providerId = `msg_${crypto.randomBytes(6).toString('hex')}`;
  const status = 'DELIVERED';
  const now = simNow();

  await db.insert(emailLogs).values({
    userId: params.userId ?? null,
    recipientEmail: params.to,
    template: params.template,
    status,
    providerId,
    sentAt: now,
  });

  const [outbox] = await db
    .insert(outboxMessages)
    .values({
      userId: params.userId ?? null,
      applicationId: params.applicationId ?? null,
      recipientEmail: params.to,
      category: params.category || params.template.toUpperCase(),
      subject: params.subject,
      bodyText: params.bodyText || params.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      actionLabel: params.actionLabel ?? null,
      actionUrl: params.actionUrl ?? null,
      payloadJson: params.payloadJson ?? null,
      status: params.status || 'PENDING',
      createdAt: now,
    })
    .returning({ id: outboxMessages.id });

  return { status, providerId, outboxId: outbox.id, mode: 'PORTAL_OUTBOX' };
}

export async function dispatchSmsOtp(params: {
  phone: string;
  programmeName: string;
}): Promise<{ mode: 'PORTAL_SMS'; delivered: boolean; verificationCode: string }> {
  return {
    mode: 'PORTAL_SMS',
    delivered: true,
    verificationCode: SIM_PHONE_OTP,
  };
}

export async function initializeDirectClearingInstruction(params: {
  methodCode: string;
  reference: string;
}): Promise<{
  methodCode: string;
  authorizationUrl: string | null;
  reference: string;
  mode: 'DIRECT_TREASURY_CLEARING';
}> {
  return {
    methodCode: params.methodCode || 'CORPORATE_BANK_TRANSFER',
    authorizationUrl: null,
    reference: params.reference,
    mode: 'DIRECT_TREASURY_CLEARING',
  };
}

export async function confirmDirectTreasuryClearing(): Promise<{
  verified: boolean;
  mode: 'DIRECT_TREASURY_CLEARING';
}> {
  return { verified: true, mode: 'DIRECT_TREASURY_CLEARING' };
}

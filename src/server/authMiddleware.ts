import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { applicantProfiles, users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from './crypto.ts';

export type AppRole =
  | 'APPLICANT'
  | 'SUPER_ADMIN'
  | 'FINANCE_OFFICER'
  | 'SCREENING_OFFICER'
  | 'REVIEWER'
  | 'CONTENT_MODERATOR';

export interface AuthenticatedUser {
  id: number;
  uid: string | null;
  email: string;
  phone: string | null;
  fullName?: string | null;
  role: AppRole;
  emailVerified: boolean;
  phoneVerified: boolean;
  active: boolean;
  referralCode: string | null;
  allowedRoutes: string[];
  avatarUrl: string | null;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required: missing bearer token.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);

  if (session) {
    try {
      const [user] = await db
        .select({
          id: users.id,
          uid: users.uid,
          email: users.email,
          phone: users.phone,
          role: users.role,
          emailVerified: users.emailVerified,
          phoneVerified: users.phoneVerified,
          active: users.active,
          referralCode: users.referralCode,
          allowedRoutes: users.allowedRoutes,
          avatarUrl: users.avatarUrl,
        })
        .from(users)
        .where(eq(users.id, session.userId))
        .limit(1);

      if (!user) {
        return res.status(401).json({ error: 'Session user no longer exists.' });
      }
      if (!user.active) {
        return res.status(403).json({ error: 'This account has been deactivated by the programme administrator.' });
      }
      const [prof] = await db
        .select({ fullName: applicantProfiles.fullName })
        .from(applicantProfiles)
        .where(eq(applicantProfiles.userId, user.id))
        .limit(1);
      req.authUser = {
        ...user,
        fullName: prof?.fullName ?? null,
        allowedRoutes: Array.isArray(user.allowedRoutes) ? user.allowedRoutes : [],
      };
      return next();
    } catch (error) {
      console.error('Auth session lookup failed:', error);
      return res.status(500).json({ error: 'Authentication lookup failed.' });
    }
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) {
      return res.status(401).json({ error: 'Verified email is required for sign-in.' });
    }
    const [existing] = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        phone: users.phone,
        role: users.role,
        emailVerified: users.emailVerified,
        phoneVerified: users.phoneVerified,
        active: users.active,
        referralCode: users.referralCode,
        allowedRoutes: users.allowedRoutes,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    if (!existing) {
      return res.status(401).json({ error: 'Account not registered in grant portal.' });
    }
    if (!existing.active) {
      return res.status(403).json({ error: 'This account has been deactivated by the programme administrator.' });
    }
    const [prof] = await db
      .select({ fullName: applicantProfiles.fullName })
      .from(applicantProfiles)
      .where(eq(applicantProfiles.userId, existing.id))
      .limit(1);
    req.authUser = {
      ...existing,
      fullName: prof?.fullName ?? null,
      allowedRoutes: Array.isArray(existing.allowedRoutes) ? existing.allowedRoutes : [],
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export function requireRole(...allowedRoles: AppRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      return res.status(403).json({
        error: `Access restricted: requires ${allowedRoles.join(' or ')} clearance.`,
      });
    }
    return next();
  };
}

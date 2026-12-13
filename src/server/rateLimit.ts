import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

export function createRateLimiter(options: {
  keyPrefix: string;
  windowMs: number;
  max: number;
  message?: string;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const ip = getClientIp(req);
    const key = `${options.keyPrefix}:${ip}`;
    const existing = buckets.get(key) || { timestamps: [] };
    const cutoff = now - options.windowMs;
    const recent = existing.timestamps.filter((ts) => ts > cutoff);

    if (recent.length >= options.max) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error:
          options.message ||
          `Too many requests on ${options.keyPrefix}. Please retry in ${retryAfterSec}s.`,
      });
    }

    recent.push(now);
    buckets.set(key, { timestamps: recent });
    next();
  };
}

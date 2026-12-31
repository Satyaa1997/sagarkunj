import { randomBytes } from 'node:crypto';
import type { CookieOptions, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env, isProduction } from '../config/environment.js';
import type { AdminDoc } from '../models/index.js';

const COOKIE = 'sk_session';
const HOURS = 8;
export interface Session { sub: string; ver: number; csrf: string }

const options: CookieOptions = { httpOnly: true, secure: isProduction, sameSite: 'strict', path: '/api' };

export function startSession(res: Response, admin: AdminDoc): string {
  const csrf = randomBytes(24).toString('hex');
  const token = jwt.sign({ ver: admin.tokenVersion, csrf }, env.JWT_SECRET, { subject: admin.id, expiresIn: `${HOURS}h`, algorithm: 'HS256' });
  res.cookie(COOKIE, token, { ...options, maxAge: HOURS * 3_600_000 });
  return csrf;
}

export function readSession(req: Request): Session | null {
  const token: unknown = req.cookies?.[COOKIE];
  if (typeof token !== 'string') return null;
  try {
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as unknown as Session;
  } catch {
    return null;
  }
}

export const endSession = (res: Response) => res.clearCookie(COOKIE, options);

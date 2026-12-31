import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { isValidObjectId, Error as MongooseError } from 'mongoose';
import multer from 'multer';
import type { z } from 'zod';
import { allowedOrigins, env } from '../config/environment.js';
import { readSession } from '../services/session.js';
import { Admin, type AdminDoc } from '../models/index.js';
import { HttpError } from '../utils/http.js';
import { log } from '../utils/logger.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request { admin?: AdminDoc; csrf?: string }
  }
}

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fields = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  throw new HttpError(422, 'Please check the highlighted fields', 'VALIDATION_ERROR', fields);
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const session = readSession(req);
  const admin = session && (await Admin.findById(session.sub));
  if (!admin || !admin.isActive || admin.tokenVersion !== session.ver) throw new HttpError(401, 'Please sign in', 'UNAUTHENTICATED');
  req.admin = admin;
  req.csrf = session.csrf;
  next();
};

export const requireRole = (...roles: string[]): RequestHandler => (req, _res, next) => {
  if (!req.admin || !roles.includes(req.admin.role)) {
    log.security('forbidden', { admin: req.admin?.id, path: req.path });
    throw new HttpError(403, 'You do not have permission to do this', 'FORBIDDEN');
  }
  next();
};

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Refuses state-changing requests that a browser sent from another site. */
export const checkOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');
  if (!SAFE.has(req.method) && origin && !allowedOrigins.includes(origin)) {
    log.security('origin_refused', { origin, path: req.path });
    throw new HttpError(403, 'Origin not allowed', 'FORBIDDEN_ORIGIN');
  }
  next();
};

/** The token lives inside the signed session, so it cannot be forged by planting a cookie. */
export const requireCsrf: RequestHandler = (req, _res, next) => {
  if (!SAFE.has(req.method) && (!req.csrf || req.get('x-csrf-token') !== req.csrf)) {
    log.security('csrf_refused', { path: req.path });
    throw new HttpError(403, 'Session check failed. Refresh the page and try again.', 'CSRF');
  }
  next();
};

export const validId: RequestHandler = (req, _res, next) => {
  if (!isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id', 'INVALID_ID');
  next();
};

const limiter = (windowMinutes: number, limit: number, message: string, skipSuccessfulRequests = false) =>
  rateLimit({
    windowMs: windowMinutes * 60_000, limit, skipSuccessfulRequests, standardHeaders: 'draft-7', legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test' && process.env.TEST_RATE_LIMIT !== '1',
    handler: (req) => { log.security('rate_limited', { path: req.path }); throw new HttpError(429, message, 'RATE_LIMITED'); },
  });
export const apiLimiter = limiter(15, 600, 'Too many requests. Please try again shortly.');
export const loginLimiter = limiter(15, 10, 'Too many sign-in attempts. Try again in 15 minutes.', true);
export const enquiryLimiter = limiter(60, 8, 'You have sent several enquiries already. Please try again later.');

export const notFoundHandler: RequestHandler = () => { throw new HttpError(404, 'Route not found', 'NOT_FOUND'); };

export const errorHandler: ErrorRequestHandler = (err: unknown, req: Request, res: Response, _next: NextFunction) => {
  let e: HttpError;
  if (err instanceof HttpError) e = err;
  else if (err instanceof multer.MulterError) e = new HttpError(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400, err.code === 'LIMIT_FILE_SIZE' ? 'The file is too large' : 'Upload refused', 'UPLOAD');
  else if (err instanceof MongooseError.ValidationError || err instanceof MongooseError.CastError) e = new HttpError(422, 'The data is not valid', 'VALIDATION_ERROR');
  else if ((err as { code?: number })?.code === 11000) e = new HttpError(409, 'This already exists', 'DUPLICATE');
  else if ((err as { type?: string })?.type?.startsWith('entity.')) e = new HttpError((err as { status?: number }).status ?? 400, 'The request body could not be read', 'BAD_BODY');
  else {
    log.error('unhandled', { path: req.path, error: err instanceof Error ? err.stack : String(err) });
    e = new HttpError(500, 'Something went wrong on our side', 'INTERNAL');
  }
  res.status(e.status).json({ success: false, error: { code: e.code, message: e.message, ...(e.details ? { details: e.details } : {}) } });
};

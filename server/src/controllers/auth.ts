import bcrypt from 'bcrypt';
import type { RequestHandler } from 'express';
import { parse } from '../middleware/index.js';
import { Admin, type AdminDoc } from '../models/index.js';
import { endSession, startSession } from '../services/session.js';
import { HttpError, ok } from '../utils/http.js';
import { log } from '../utils/logger.js';
import { loginSchema } from '../validators/index.js';

const view = (a: AdminDoc) => ({ id: a.id, name: a.name, email: a.email, role: a.role, lastLogin: a.lastLogin });
// Compared when the account does not exist, so response time does not reveal which emails are real.
const DUMMY = bcrypt.hashSync('no-such-account', 12);

export const login: RequestHandler = async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);
  const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  const match = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY);
  if (!admin || !match || !admin.isActive) {
    log.security('login_failed', { ip: req.ip });
    throw new HttpError(401, 'Email or password is incorrect', 'BAD_CREDENTIALS');
  }
  admin.lastLogin = new Date();
  await admin.save();
  const csrfToken = startSession(res, admin);
  log.security('login', { admin: admin.id, ip: req.ip });
  ok(res, { admin: view(admin), csrfToken });
};

export const logout: RequestHandler = async (req, res) => {
  await Admin.updateOne({ _id: req.admin!._id }, { $inc: { tokenVersion: 1 } });
  endSession(res);
  log.security('logout', { admin: req.admin!.id });
  ok(res, { signedOut: true });
};

export const me: RequestHandler = (req, res) => { ok(res, { admin: view(req.admin!), csrfToken: req.csrf }); };

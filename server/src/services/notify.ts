import nodemailer from 'nodemailer';
import { env, smtpReady } from '../config/environment.js';
import type { EnquiryDoc } from '../models/index.js';
import { log } from '../utils/logger.js';

const mailer = smtpReady
  ? nodemailer.createTransport({
      host: env.SMTP_HOST, port: Number(env.SMTP_PORT), secure: Number(env.SMTP_PORT) === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;

/** Runs after the enquiry is stored. A mail or CRM failure is logged and never reaches the visitor. */
export async function notifyEnquiry(e: EnquiryDoc): Promise<void> {
  const jobs: Promise<unknown>[] = [];
  if (mailer) {
    jobs.push(mailer.sendMail({
      from: env.SMTP_USER ?? env.NOTIFICATION_EMAIL, to: env.NOTIFICATION_EMAIL, replyTo: e.email,
      subject: `New website enquiry: ${e.interestedIn}`,
      text: [`Name: ${e.fullName}`, `Mobile: ${e.mobileNumber}`, `Email: ${e.email}`, `Interested in: ${e.interestedIn}`, '', e.message].join('\n'),
    }));
  }
  if (env.CRM_WEBHOOK_URL?.startsWith('https://')) {
    jobs.push(fetch(env.CRM_WEBHOOK_URL, {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { 'content-type': 'application/json', ...(env.CRM_WEBHOOK_TOKEN ? { authorization: `Bearer ${env.CRM_WEBHOOK_TOKEN}` } : {}) },
      body: JSON.stringify({
        id: e.id, fullName: e.fullName, mobileNumber: e.mobileNumber, email: e.email, interestedIn: e.interestedIn, message: e.message,
        utmSource: e.utmSource, utmMedium: e.utmMedium, utmCampaign: e.utmCampaign, utmContent: e.utmContent, createdAt: e.createdAt,
      }),
    }).then((r) => { if (!r.ok) throw new Error(`CRM answered ${r.status}`); }));
  }
  for (const r of await Promise.allSettled(jobs)) if (r.status === 'rejected') log.error('enquiry_notification_failed', { id: e.id, error: String(r.reason) });
}

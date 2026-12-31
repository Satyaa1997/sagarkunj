import 'dotenv/config';
import { z } from 'zod';

const optional = z.string().trim().optional().transform((v) => v || undefined);

const schema = z
  .object({
    PORT: z.coerce.number().int().positive().default(5000),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    MONGODB_URI: optional,
    JWT_SECRET: z.string({ error: 'is required' }).min(32, 'must be at least 32 characters'),
    CLIENT_URL: z.string().default('http://localhost:5173'),
    ADMIN_EMAIL: optional,
    ADMIN_PASSWORD: optional,
    CLOUDINARY_CLOUD_NAME: optional,
    CLOUDINARY_API_KEY: optional,
    CLOUDINARY_API_SECRET: optional,
    SMTP_HOST: optional,
    SMTP_PORT: optional,
    SMTP_USER: optional,
    SMTP_PASS: optional,
    NOTIFICATION_EMAIL: optional,
    CRM_WEBHOOK_URL: optional,
    CRM_WEBHOOK_TOKEN: optional,
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    const need = ['MONGODB_URI', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'] as const;
    for (const key of need) if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'is required in production' });
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')} ${i.message}`);
  console.error(`Invalid server environment. Copy server/.env.example to server/.env and fix:\n${lines.join('\n')}`);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const allowedOrigins = env.CLIENT_URL.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
export const cloudinaryReady = Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
export const smtpReady = Boolean(env.SMTP_HOST && env.SMTP_PORT && env.NOTIFICATION_EMAIL);

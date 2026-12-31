import { z } from 'zod';
import { ENQUIRY_STATUSES, GALLERY_CATEGORIES, INTERESTS } from '../models/index.js';

const text = (max: number) => z.string().trim().max(max);
/** Strips control characters and angle brackets: visitors' text is only ever plain text. */
// Control characters are exactly what this removes.
// eslint-disable-next-line no-control-regex
const plain = (max: number) => z.string().max(max).transform((v) => v.replace(/[<>]/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim());
const httpsUrl = (max = 600) => z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(max)]);
/** A full https URL, or a path on this site such as /uploads/a.webp. */
const mediaUrl = z.string().max(600).refine((v) => v.startsWith('https://') || /^\/(?!\/)[\w\-./%]+$/.test(v), 'must be an https URL or a site path');
const phone = z.union([z.literal(''), z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/, 'is not a valid phone number')]);
const utm = plain(150).optional();

export const loginSchema = z.object({ email: z.email().max(160), password: z.string().min(1).max(200) });

export const enquirySchema = z.object({
  fullName: plain(100).pipe(z.string().min(2, 'Enter your full name')),
  mobileNumber: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/, 'Enter a valid mobile number')
    .refine((v) => { const n = v.replace(/\D/g, '').length; return n >= 7 && n <= 15; }, 'Enter a valid mobile number'),
  email: z.email('Enter a valid email address').max(160),
  interestedIn: z.enum(INTERESTS),
  message: plain(2000).default(''),
  consent: z.literal(true, { error: 'Consent is required' }),
  source: plain(100).optional(),
  utmSource: utm, utmMedium: utm, utmCampaign: utm, utmContent: utm,
  /** Honeypot: people never see this field. */
  website: z.string().max(200).optional(),
});

const paging = { page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(12) };
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional();
const flag = z.enum(['true', 'false']).transform((v) => v === 'true').optional();

export const galleryQuery = z.object({ ...paging, category: z.enum(GALLERY_CATEGORIES).optional(), featured: flag });
export const adminGalleryQuery = z.object({ ...paging, category: z.enum(GALLERY_CATEGORIES).optional(), search: text(80).optional() });
export const enquiryQuery = z.object({
  ...paging,
  search: text(80).optional(),
  status: z.enum(ENQUIRY_STATUSES).optional(),
  from: isoDay, to: isoDay,
  sort: z.enum(['createdAt', '-createdAt', 'fullName', '-fullName', 'status']).default('-createdAt'),
});
export const mediaQuery = z.object({ ...paging, search: text(80).optional(), type: z.enum(['image', 'video']).optional() });

export const enquiryUpdate = z.object({ status: z.enum(ENQUIRY_STATUSES), internalNotes: text(5000) }).partial().strict();

export const galleryCreate = z.object({
  title: text(120).min(1), description: text(600).default(''), category: z.enum(GALLERY_CATEGORIES),
  mediaType: z.enum(['image', 'video']), mediaUrl, thumbnailUrl: z.union([z.literal(''), mediaUrl]).default(''),
  altText: text(240).min(1), width: z.number().positive().optional(), height: z.number().positive().optional(),
  isConceptual: z.boolean().default(true), isFeatured: z.boolean().default(false), isPublished: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
}).strict();
/** Written out, because defaults inside .partial() would silently reset fields the caller left out. */
export const galleryUpdate = z.object({
  title: text(120).min(1), description: text(600), category: z.enum(GALLERY_CATEGORIES),
  mediaType: z.enum(['image', 'video']), mediaUrl, thumbnailUrl: z.union([z.literal(''), mediaUrl]),
  altText: text(240).min(1), width: z.number().positive(), height: z.number().positive(),
  isConceptual: z.boolean(), isFeatured: z.boolean(), isPublished: z.boolean(), displayOrder: z.number().int(),
}).partial().strict();

export const contentUpdate = z.object({
  sections: z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+){0,3}$/), text(3000)).refine((v) => Object.keys(v).length <= 120, 'has too many fields'),
  seoTitle: text(120).default(''), seoDescription: text(320).default(''),
  ogImage: z.union([z.literal(''), mediaUrl]).default(''),
  action: z.enum(['draft', 'publish']),
}).strict();

export const settingsUpdate = z.object({
  companyName: text(120).min(1), tagline: text(160), logoUrl: z.union([z.literal(''), mediaUrl]),
  officeAddress: text(400), contactNumber: phone, whatsappNumber: phone,
  email: z.union([z.literal(''), z.email()]), businessHours: text(200),
  mapEmbedUrl: z.union([z.literal(''), z.string().max(2000).regex(/^https:\/\/www\.google\.com\/maps\/embed/, 'must be a Google Maps embed URL')]),
  socialLinks: z.object({ instagram: httpsUrl(), facebook: httpsUrl(), linkedin: httpsUrl(), youtube: httpsUrl(), x: httpsUrl() }).partial(),
  analyticsSettings: z.object({
    ga4Id: z.union([z.literal(''), z.string().regex(/^G-[A-Z0-9]{4,20}$/)]),
    gtmId: z.union([z.literal(''), z.string().regex(/^GTM-[A-Z0-9]{4,20}$/)]),
    metaPixelId: z.union([z.literal(''), z.string().regex(/^\d{8,20}$/)]),
  }).partial(),
}).partial().strict();

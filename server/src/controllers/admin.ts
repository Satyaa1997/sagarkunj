import type { RequestHandler } from 'express';
import { parse } from '../middleware/index.js';
import { ENQUIRY_STATUSES, Enquiry, Gallery, Media, PAGES, PageContent, WebsiteSettings } from '../models/index.js';
import { deleteFile, saveFile } from '../services/storage.js';
import { HttpError, escapeRegex, notFound, ok, pageMeta } from '../utils/http.js';
import { log } from '../utils/logger.js';
import * as v from '../validators/index.js';

const like = (s: string) => ({ $regex: escapeRegex(s), $options: 'i' });
const DAY = 86_400_000;
const IST = 'Asia/Kolkata';

/* ---------- Dashboard ---------- */
export const dashboard: RequestHandler = async (_req, res) => {
  const since = new Date(Date.now() - 29 * DAY);
  const [byStatus, trend, recent, publishedGallery] = await Promise.all([
    Enquiry.aggregate<{ _id: string; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Enquiry.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: new Date(since.getTime() - DAY) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: IST } }, count: { $sum: 1 } } },
    ]),
    Enquiry.find().sort('-createdAt').limit(6).select('fullName interestedIn status createdAt').lean(),
    Gallery.countDocuments({ isPublished: true }),
  ]);
  const counts = Object.fromEntries(ENQUIRY_STATUSES.map((s) => [s, byStatus.find((r) => r._id === s)?.count ?? 0]));
  const perDay = new Map(trend.map((t) => [t._id, t.count]));
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: IST });
  ok(res, {
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    counts, publishedGallery, recent,
    trend: Array.from({ length: 30 }, (_, i) => { const date = day.format(new Date(since.getTime() + i * DAY)); return { date, count: perDay.get(date) ?? 0 }; }),
  });
};

/* ---------- Enquiries ---------- */
type EnquiryQuery = ReturnType<typeof readEnquiryQuery>;
const readEnquiryQuery = (query: unknown) => parse(v.enquiryQuery, query);
const enquiryFilter = (q: EnquiryQuery) => ({
  ...(q.status && { status: q.status }),
  ...(q.search && { $or: [{ fullName: like(q.search) }, { email: like(q.search) }, { mobileNumber: like(q.search) }] }),
  ...((q.from || q.to) && { createdAt: { ...(q.from && { $gte: new Date(`${q.from}T00:00:00+05:30`) }), ...(q.to && { $lte: new Date(`${q.to}T23:59:59.999+05:30`) }) } }),
});

export const enquiries: RequestHandler = async (req, res) => {
  const q = readEnquiryQuery(req.query);
  const filter = enquiryFilter(q);
  const [items, total] = await Promise.all([
    Enquiry.find(filter).sort(q.sort).skip((q.page - 1) * q.limit).limit(q.limit).lean(), Enquiry.countDocuments(filter),
  ]);
  ok(res, items, pageMeta(q.page, q.limit, total));
};

export const enquiry: RequestHandler = async (req, res) => {
  const doc = await Enquiry.findById(req.params.id).lean();
  if (!doc) throw notFound('Enquiry');
  ok(res, doc);
};

export const updateEnquiry: RequestHandler = async (req, res) => {
  const doc = await Enquiry.findByIdAndUpdate(req.params.id, { $set: parse(v.enquiryUpdate, req.body) }, { new: true, runValidators: true }).lean();
  if (!doc) throw notFound('Enquiry');
  ok(res, doc);
};

export const deleteEnquiry: RequestHandler = async (req, res) => {
  if (!(await Enquiry.findByIdAndDelete(req.params.id))) throw notFound('Enquiry');
  log.security('enquiry_deleted', { id: req.params.id, admin: req.admin!.id });
  ok(res, { deleted: true });
};

/** Quotes every cell and defuses values a spreadsheet would run as a formula. */
export const csvCell = (value: unknown) => {
  let s = value instanceof Date ? value.toISOString() : String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const exportEnquiries: RequestHandler = async (req, res) => {
  const q = readEnquiryQuery(req.query);
  const cols = ['createdAt', 'fullName', 'mobileNumber', 'email', 'interestedIn', 'message', 'status', 'internalNotes', 'source', 'utmSource', 'utmMedium', 'utmCampaign', 'utmContent'] as const;
  res.type('text/csv').attachment(`sagar-kunj-enquiries-${new Date().toISOString().slice(0, 10)}.csv`);
  res.write(`\ufeff${cols.join(',')}\r\n`);
  for await (const row of Enquiry.find(enquiryFilter(q)).sort(q.sort).lean().cursor()) {
    res.write(`${cols.map((c) => csvCell(row[c])).join(',')}\r\n`);
  }
  log.security('enquiries_exported', { admin: req.admin!.id });
  res.end();
};

/* ---------- Gallery ---------- */
export const gallery: RequestHandler = async (req, res) => {
  const q = parse(v.adminGalleryQuery, req.query);
  const filter = { ...(q.category && { category: q.category }), ...(q.search && { title: like(q.search) }) };
  const [items, total] = await Promise.all([
    Gallery.find(filter).sort({ displayOrder: 1, _id: 1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(), Gallery.countDocuments(filter),
  ]);
  ok(res, items, pageMeta(q.page, q.limit, total));
};

const linkMedia = async (url?: string) => (url ? ((await Media.findOne({ secureUrl: url }).select('_id').lean())?._id ?? null) : undefined);

export const createGallery: RequestHandler = async (req, res) => {
  const data = parse(v.galleryCreate, req.body);
  ok(res, await Gallery.create({ ...data, media: await linkMedia(data.mediaUrl) }), undefined, 201);
};

export const updateGallery: RequestHandler = async (req, res) => {
  const data = parse(v.galleryUpdate, req.body);
  const media = await linkMedia(data.mediaUrl);
  const doc = await Gallery.findByIdAndUpdate(req.params.id, { $set: { ...data, ...(media !== undefined && { media }) } }, { new: true, runValidators: true }).lean();
  if (!doc) throw notFound('Gallery item');
  ok(res, doc);
};

export const deleteGallery: RequestHandler = async (req, res) => {
  if (!(await Gallery.findByIdAndDelete(req.params.id))) throw notFound('Gallery item');
  ok(res, { deleted: true });
};

/* ---------- Content ---------- */
export const contentList: RequestHandler = async (_req, res) => {
  const docs = await PageContent.find().lean();
  ok(res, PAGES.map((pageSlug) => docs.find((d) => d.pageSlug === pageSlug) ?? { pageSlug, sections: {}, draft: null, seoTitle: '', seoDescription: '', ogImage: '', isPublished: false }));
};

export const updateContent: RequestHandler = async (req, res) => {
  const page = String(req.params.page);
  if (!(PAGES as readonly string[]).includes(page)) throw notFound('Page');
  const { action, ...data } = parse(v.contentUpdate, req.body);
  // A draft is stored beside the live text, so saving one never changes the public site.
  const update = action === 'publish' ? { ...data, draft: null, isPublished: true } : { draft: data };
  ok(res, await PageContent.findOneAndUpdate({ pageSlug: page }, { $set: update }, { new: true, upsert: true, runValidators: true }).lean());
};

/* ---------- Settings ---------- */
export const getSettings: RequestHandler = async (_req, res) => {
  ok(res, (await WebsiteSettings.findOne({ key: 'site' })) ?? new WebsiteSettings());
};

export const updateSettings: RequestHandler = async (req, res) => {
  const { socialLinks, analyticsSettings, ...flat } = parse(v.settingsUpdate, req.body);
  const set: Record<string, unknown> = { ...flat };
  for (const [k, val] of Object.entries(socialLinks ?? {})) set[`socialLinks.${k}`] = val;
  for (const [k, val] of Object.entries(analyticsSettings ?? {})) set[`analyticsSettings.${k}`] = val;
  const doc = await WebsiteSettings.findOneAndUpdate({ key: 'site' }, { $set: set }, { new: true, upsert: true, setDefaultsOnInsert: true });
  log.security('settings_changed', { admin: req.admin!.id, fields: Object.keys(set) });
  ok(res, doc);
};

/* ---------- Media ---------- */
/** Where a file is used: gallery items, page text (live or draft) and settings. */
async function usage(url: string, thumb?: string | null): Promise<string[]> {
  const urls = [url, thumb].filter((u): u is string => Boolean(u));
  const [items, pages, site] = await Promise.all([
    Gallery.find({ $or: [{ mediaUrl: { $in: urls } }, { thumbnailUrl: { $in: urls } }] }).select('title').lean(),
    PageContent.find().lean(), WebsiteSettings.findOne({ key: 'site' }).lean(),
  ]);
  return [
    ...items.map((i) => `Gallery: ${i.title}`),
    ...pages.filter((p) => urls.some((u) => JSON.stringify(p).includes(u))).map((p) => `Page: ${p.pageSlug}`),
    ...(site?.logoUrl && urls.includes(site.logoUrl) ? ['Website logo'] : []),
  ];
}

export const mediaList: RequestHandler = async (req, res) => {
  const q = parse(v.mediaQuery, req.query);
  const filter = { ...(q.type && { mediaType: q.type }), ...(q.search && { fileName: like(q.search) }) };
  const [items, total] = await Promise.all([
    Media.find(filter).sort('-createdAt').skip((q.page - 1) * q.limit).limit(q.limit).lean(), Media.countDocuments(filter),
  ]);
  ok(res, await Promise.all(items.map(async (m) => ({ ...m, usedIn: await usage(m.secureUrl, m.thumbnailUrl) }))), pageMeta(q.page, q.limit, total));
};

export const uploadMedia: RequestHandler = async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a file to upload', 'NO_FILE');
  const saved = await saveFile(req.file.buffer);
  // Multer reads names as latin1; this restores Hindi and other non-English names.
  const fileName = Buffer.from(req.file.originalname, 'latin1').toString('utf8').replace(/[<>]/g, '').slice(0, 160);
  const altText = typeof req.body?.altText === 'string' ? req.body.altText.slice(0, 240) : '';
  ok(res, await Media.create({ ...saved, fileName, fileSize: req.file.size, altText }), undefined, 201);
};

export const deleteMedia: RequestHandler = async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) throw notFound('Media');
  const usedIn = await usage(media.secureUrl, media.thumbnailUrl);
  if (usedIn.length) throw new HttpError(409, `This file is in use (${usedIn.join(', ')})`, 'IN_USE', usedIn);
  await deleteFile(media.providerAssetId, media.mediaType);
  await media.deleteOne();
  log.security('media_deleted', { id: media.id, admin: req.admin!.id });
  ok(res, { deleted: true });
};

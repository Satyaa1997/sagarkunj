import type { RequestHandler } from 'express';
import mongoose from 'mongoose';
import { parse } from '../middleware/index.js';
import { Enquiry, Gallery, PAGES, PageContent, WebsiteSettings } from '../models/index.js';
import { notifyEnquiry } from '../services/notify.js';
import { notFound, ok, pageMeta } from '../utils/http.js';
import { enquirySchema, galleryQuery } from '../validators/index.js';

export const health: RequestHandler = (_req, res) => {
  const up = mongoose.connection.readyState === 1;
  ok(res, { status: up ? 'ok' : 'degraded', database: up ? 'connected' : 'disconnected' }, undefined, up ? 200 : 503);
};

export const settings: RequestHandler = async (_req, res) => {
  const doc = (await WebsiteSettings.findOne({ key: 'site' })) ?? new WebsiteSettings();
  const { _id, key: _key, __v, updatedAt: _u, ...data } = doc.toObject() as Record<string, unknown>;
  ok(res, data);
};

export const content: RequestHandler = async (req, res) => {
  const page = String(req.params.page);
  if (!(PAGES as readonly string[]).includes(page)) throw notFound('Page');
  const doc = await PageContent.findOne({ pageSlug: page, isPublished: true }).lean();
  ok(res, {
    pageSlug: page, sections: doc?.sections ?? {}, seoTitle: doc?.seoTitle ?? '', seoDescription: doc?.seoDescription ?? '', ogImage: doc?.ogImage ?? '',
  });
};

const PUBLIC_FIELDS = 'title description category mediaType mediaUrl thumbnailUrl altText width height isConceptual isFeatured displayOrder';

export const galleryList: RequestHandler = async (req, res) => {
  const q = parse(galleryQuery, req.query);
  const filter = { isPublished: true, ...(q.category && { category: q.category }), ...(q.featured !== undefined && { isFeatured: q.featured }) };
  const [items, total] = await Promise.all([
    Gallery.find(filter).select(PUBLIC_FIELDS).sort({ displayOrder: 1, _id: 1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
    Gallery.countDocuments(filter),
  ]);
  ok(res, items, pageMeta(q.page, q.limit, total));
};

export const galleryItem: RequestHandler = async (req, res) => {
  const item = await Gallery.findOne({ _id: req.params.id, isPublished: true }).select(PUBLIC_FIELDS).lean();
  if (!item) throw notFound('Gallery item');
  ok(res, item);
};

export const createEnquiry: RequestHandler = async (req, res) => {
  const { website, ...data } = parse(enquirySchema, req.body);
  const received = { message: 'Thank you for connecting with Sagar Kunj Infra. Your enquiry has been received.' };
  // A filled honeypot is a bot: answer as usual and store nothing.
  if (website) { ok(res, received, undefined, 201); return; }
  const enquiry = await Enquiry.create({ ...data, source: data.source || 'website' });
  ok(res, received, undefined, 201);
  void notifyEnquiry(enquiry);
};

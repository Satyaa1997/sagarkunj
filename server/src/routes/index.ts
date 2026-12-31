import { Router } from 'express';
import multer from 'multer';
import * as admin from '../controllers/admin.js';
import * as auth from '../controllers/auth.js';
import * as pub from '../controllers/public.js';
import { enquiryLimiter, loginLimiter, requireAuth, requireCsrf, requireRole, validId } from '../middleware/index.js';
import { MAX_VIDEO } from '../services/storage.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_VIDEO, files: 1, fields: 5 } });

export const api = Router();
api.get('/health', pub.health);
api.get('/settings', pub.settings);
api.get('/content/:page', pub.content);
api.get('/gallery', pub.galleryList);
api.get('/gallery/:id', validId, pub.galleryItem);
api.post('/enquiries', enquiryLimiter, pub.createEnquiry);

api.post('/auth/login', loginLimiter, auth.login);
api.post('/auth/logout', requireAuth, requireCsrf, auth.logout);
api.get('/auth/me', requireAuth, auth.me);

const a = Router();
const owner = requireRole('admin');
a.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, requireAuth, requireCsrf, requireRole('admin', 'editor'));
a.get('/dashboard', admin.dashboard);
a.get('/enquiries', admin.enquiries);
a.get('/enquiries/export', owner, admin.exportEnquiries);
a.get('/enquiries/:id', validId, admin.enquiry);
a.patch('/enquiries/:id', validId, admin.updateEnquiry);
a.delete('/enquiries/:id', owner, validId, admin.deleteEnquiry);
a.get('/gallery', admin.gallery);
a.post('/gallery', admin.createGallery);
a.patch('/gallery/:id', validId, admin.updateGallery);
a.delete('/gallery/:id', validId, admin.deleteGallery);
a.get('/content', admin.contentList);
a.patch('/content/:page', admin.updateContent);
a.get('/settings', admin.getSettings);
a.patch('/settings', owner, admin.updateSettings);
a.get('/media', admin.mediaList);
a.post('/media/upload', upload.single('file'), admin.uploadMedia);
a.delete('/media/:id', validId, admin.deleteMedia);
api.use('/admin', a);

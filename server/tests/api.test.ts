import { rm } from 'node:fs/promises';
import bcrypt from 'bcrypt';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256-000';
process.env.CLIENT_URL = 'http://localhost:5173';
for (const k of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET', 'SMTP_HOST', 'CRM_WEBHOOK_URL']) process.env[k] = '';

const PASSWORD = 'a-long-test-password';
const uploaded: string[] = [];
let mongo: MongoMemoryServer;
let app: import('express').Express;
let models: typeof import('../src/models/index.js');
let db: typeof import('../src/config/database.js');

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  db = await import('../src/config/database.js');
  await db.connectDatabase(mongo.getUri());
  models = await import('../src/models/index.js');
  app = (await import('../src/app.js')).createApp();
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  await models.Admin.create([
    { name: 'Owner', email: 'owner@example.test', passwordHash, role: 'admin' },
    { name: 'Editor', email: 'editor@example.test', passwordHash, role: 'editor' },
    { name: 'Off', email: 'off@example.test', passwordHash, isActive: false },
  ]);
});
afterAll(async () => {
  await Promise.all(uploaded.map((f) => rm(`uploads/${f}`, { force: true })));
  await db?.disconnectDatabase();
  await mongo?.stop();
});

async function signIn(email = 'owner@example.test') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { agent, csrf: res.body.data.csrfToken as string, cookie: String(res.headers['set-cookie']) };
}
const valid = { fullName: 'Test Person', mobileNumber: '+91 90000 00000', email: 'person@example.test', interestedIn: 'General Enquiry', message: 'Hello', consent: true };

describe('public API', () => {
  it('reports health', async () => { expect((await request(app).get('/api/health').expect(200)).body.data.database).toBe('connected'); });

  it('stores a valid enquiry', async () => {
    const res = await request(app).post('/api/enquiries').send({ ...valid, utmSource: 'google', fullName: '<b>Test</b> Person' }).expect(201);
    expect(res.body.data.message).toContain('Your enquiry has been received');
    const doc = await models.Enquiry.findOne({ email: valid.email }).lean();
    expect(doc).toMatchObject({ status: 'New', utmSource: 'google', consent: true });
    expect(doc!.fullName).not.toMatch(/[<>]/);
  });

  it.each([['no consent', { consent: false }], ['bad email', { email: 'nope' }], ['bad mobile', { mobileNumber: 'abc' }], ['unknown interest', { interestedIn: 'X' }], ['query operator', { email: { $gt: '' } }]])(
    'refuses an enquiry with %s', async (_n, bad) => {
      const before = await models.Enquiry.countDocuments();
      const res = await request(app).post('/api/enquiries').send({ ...valid, ...bad }).expect(422);
      expect(res.body.error.details.length).toBeGreaterThan(0);
      expect(await models.Enquiry.countDocuments()).toBe(before);
    });

  it('does not store honeypot submissions', async () => {
    const before = await models.Enquiry.countDocuments();
    await request(app).post('/api/enquiries').send({ ...valid, website: 'http://spam.test' }).expect(201);
    expect(await models.Enquiry.countDocuments()).toBe(before);
  });

  it('shows only published gallery items, filtered and paged', async () => {
    const base = { mediaType: 'image', mediaUrl: '/images/a.webp', altText: 'a' };
    await models.Gallery.create([
      { ...base, title: 'Live', category: 'Architecture', isPublished: true }, { ...base, title: 'Hidden', category: 'Architecture' },
      { ...base, title: 'Garden', category: 'Landscapes', isPublished: true },
    ]);
    const res = await request(app).get('/api/gallery?category=Architecture').expect(200);
    expect(res.body.data.map((i: { title: string }) => i.title)).toEqual(['Live']);
    const paged = await request(app).get('/api/gallery?limit=1&page=2').expect(200);
    expect(paged.body.data).toHaveLength(1);
    expect(paged.body.meta).toMatchObject({ total: 2, pages: 2 });
    const hidden = await models.Gallery.findOne({ title: 'Hidden' });
    await request(app).get(`/api/gallery/${hidden!.id}`).expect(404);
    await request(app).get('/api/gallery/not-an-id').expect(400);
  });
  it('returns JSON 404s', async () => { expect((await request(app).get('/api/nope').expect(404)).body.success).toBe(false); });
});

describe('authentication', () => {
  it('uses an http-only strict cookie and never returns the hash', async () => {
    const { agent, cookie } = await signIn();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(JSON.stringify((await agent.get('/api/auth/me').expect(200)).body)).not.toContain('passwordHash');
  });
  it('refuses wrong passwords and inactive accounts alike', async () => {
    const a = await request(app).post('/api/auth/login').send({ email: 'owner@example.test', password: 'wrong' }).expect(401);
    const b = await request(app).post('/api/auth/login').send({ email: 'off@example.test', password: PASSWORD }).expect(401);
    expect(a.body).toEqual(b.body);
  });
  it('protects every admin route', async () => {
    for (const p of ['dashboard', 'enquiries', 'enquiries/export', 'gallery', 'content', 'settings', 'media']) await request(app).get(`/api/admin/${p}`).expect(401);
  });
  it('requires the CSRF token and a known origin', async () => {
    const { agent, csrf } = await signIn();
    await agent.patch('/api/admin/settings').send({ tagline: 'x' }).expect(403);
    await agent.patch('/api/admin/settings').set('x-csrf-token', csrf).set('origin', 'https://evil.test').send({ tagline: 'x' }).expect(403);
  });
  it('kills the old token on logout', async () => {
    const { agent, csrf, cookie } = await signIn();
    await agent.post('/api/auth/logout').set('x-csrf-token', csrf).expect(200);
    await request(app).get('/api/auth/me').set('Cookie', cookie.split(';')[0]!).expect(401);
  });
  it('keeps editors away from settings, exports and enquiry deletion', async () => {
    const { agent, csrf } = await signIn('editor@example.test');
    const e = await models.Enquiry.findOne();
    await agent.get('/api/admin/enquiries').expect(200);
    await agent.get('/api/admin/enquiries/export').expect(403);
    await agent.patch('/api/admin/settings').set('x-csrf-token', csrf).send({ tagline: 'x' }).expect(403);
    await agent.delete(`/api/admin/enquiries/${e!.id}`).set('x-csrf-token', csrf).expect(403);
  });
});

describe('admin', () => {
  it('manages enquiries and counts them on the dashboard', async () => {
    const { agent, csrf } = await signIn();
    const doc = await models.Enquiry.create({ ...valid, fullName: '=SUM(A1)', email: 'csv@example.test', status: 'New' });
    await agent.patch(`/api/admin/enquiries/${doc.id}`).set('x-csrf-token', csrf).send({ status: 'Qualified', internalNotes: 'Call back' }).expect(200);
    await agent.patch(`/api/admin/enquiries/${doc.id}`).set('x-csrf-token', csrf).send({ status: 'Nope' }).expect(422);
    expect((await agent.get('/api/admin/enquiries?search=csv%40example&status=Qualified').expect(200)).body.data).toHaveLength(1);
    expect((await agent.get('/api/admin/enquiries?from=2001-01-01&to=2001-01-02').expect(200)).body.data).toHaveLength(0);
    const dash = (await agent.get('/api/admin/dashboard').expect(200)).body.data;
    expect(dash.counts.Qualified).toBe(1);
    expect(dash.total).toBe(await models.Enquiry.countDocuments());
    expect(dash.trend.reduce((s: number, t: { count: number }) => s + t.count, 0)).toBe(dash.total);
    const csv = await agent.get('/api/admin/enquiries/export').expect(200);
    expect(csv.text).toContain(`"'=SUM(A1)"`);
    await agent.delete(`/api/admin/enquiries/${doc.id}`).set('x-csrf-token', csrf).expect(200);
  });

  it('keeps drafts private until they are published', async () => {
    const { agent, csrf } = await signIn();
    const body = { sections: { 'hero.heading': 'Draft heading' }, seoTitle: 'T', seoDescription: 'D' };
    await agent.patch('/api/admin/content/home').set('x-csrf-token', csrf).send({ ...body, action: 'draft' }).expect(200);
    expect((await request(app).get('/api/content/home')).body.data.sections).toEqual({});
    await agent.patch('/api/admin/content/home').set('x-csrf-token', csrf).send({ ...body, action: 'publish' }).expect(200);
    expect((await request(app).get('/api/content/home')).body.data.sections['hero.heading']).toBe('Draft heading');
    await agent.patch('/api/admin/content/home').set('x-csrf-token', csrf).send({ sections: { $where: 'x' }, action: 'draft' }).expect(422);
  });

  it('updates settings and validates them', async () => {
    const { agent, csrf } = await signIn();
    await agent.patch('/api/admin/settings').set('x-csrf-token', csrf).send({ socialLinks: { instagram: 'https://instagram.com/x' } }).expect(200);
    await agent.patch('/api/admin/settings').set('x-csrf-token', csrf).send({ businessHours: '10 to 6' }).expect(200);
    const s = (await request(app).get('/api/settings')).body.data;
    expect(s).toMatchObject({ businessHours: '10 to 6', socialLinks: { instagram: 'https://instagram.com/x' }, contactNumber: '' });
    for (const bad of [{ mapEmbedUrl: 'https://evil.test/embed' }, { socialLinks: { x: 'javascript:alert(1)' } }, { analyticsSettings: { ga4Id: "G-1');alert(1)" } }])
      await agent.patch('/api/admin/settings').set('x-csrf-token', csrf).send(bad).expect(422);
  });

  it('uploads by content, not by name, and protects files in use', async () => {
    const { agent, csrf } = await signIn();
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    await agent.post('/api/admin/media/upload').set('x-csrf-token', csrf).attach('file', Buffer.from('<script>alert(1)</script>....'), 'fake.png').expect(415);
    const media = (await agent.post('/api/admin/media/upload').set('x-csrf-token', csrf).attach('file', png, 'dot.png').expect(201)).body.data;
    uploaded.push(media.secureUrl.split('/').pop());
    await request(app).get(media.secureUrl).expect(200);
    const item = (await agent.post('/api/admin/gallery').set('x-csrf-token', csrf).send({ title: 'Dot', category: 'Architecture', mediaType: 'image', mediaUrl: media.secureUrl, altText: 'dot', isPublished: true }).expect(201)).body.data;
    // A partial edit must not reset the fields it does not mention.
    const edited = (await agent.patch(`/api/admin/gallery/${item._id}`).set('x-csrf-token', csrf).send({ title: 'Dot 2' }).expect(200)).body.data;
    expect(edited).toMatchObject({ title: 'Dot 2', isPublished: true, isConceptual: true });
    await agent.delete(`/api/admin/media/${media._id}`).set('x-csrf-token', csrf).expect(409);
    await agent.delete(`/api/admin/gallery/${item._id}`).set('x-csrf-token', csrf).expect(200);
    await agent.delete(`/api/admin/media/${media._id}`).set('x-csrf-token', csrf).expect(200);
    await request(app).get(media.secureUrl).expect(404);
  });
});

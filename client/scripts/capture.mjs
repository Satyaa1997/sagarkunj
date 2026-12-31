/**
 * Renders the still images and the walkthrough from the site's own 3D scenes.
 * Start the client in development first, then: node client/scripts/capture.mjs [name ...]
 * ffmpeg must be on the PATH.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const base = process.env.WEB_URL ?? 'http://localhost:5173', pub = path.resolve(import.meta.dirname, '../public'), out = path.join(pub, 'images/concepts');
const JOBS = {
  entrance: ['shot=entrance', 1920, 1200], dusk: ['shot=dusk', 2200, 1100], garden: ['shot=garden', 1920, 1200], colonnade: ['shot=colonnade', 1200, 1600],
  pool: ['shot=pool', 1600, 1600], masterplan: ['shot=masterplan', 1600, 1600], siteplan: ['shot=siteplan', 1920, 1200],
  structure: ['scene=exploded&p=1&bg=navy', 1200, 1600], assembly: ['scene=blueprint&p=1&bg=ivory', 1600, 1600], pillar: ['scene=pillar&p=0.2&bg=none', 1920, 1200], towers: ['scene=towers&p=1&bg=none', 1000, 1500],
  panels: ['scene=floating&bg=none&images=' + ['entrance', 'masterplan', 'garden', 'dusk', 'structure', 'pool'].map((n) => `/images/concepts/${n}-900.webp`).join(','), 1920, 1200],
};
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-threads', '2', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); };
const wanted = process.argv.slice(2), names = wanted.length ? wanted : [...Object.keys(JOBS), 'walkthrough'];
await mkdir(out, { recursive: true }); await mkdir(path.join(pub, 'videos'), { recursive: true });
const tmp = await mkdtemp(path.join(os.tmpdir(), 'sk-capture-'));
// Each picture gets its own browser: only that reliably returns all graphics memory on small machines.
let browser;
const launch = async () => { await browser?.close(); browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }); };
const open = async (query, width, height, retry = true) => {
  await launch();
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(`${base}/__capture?${query}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  // A busy graphics card can refuse a context once; a fresh page then works.
  try { await page.waitForFunction(() => (window.__frames ?? 0) >= (location.search.includes('shot=') ? 8 : 1), null, { timeout: 45_000 }); } catch (e) { await page.close(); if (retry) return open(query, width, height, false); throw e; }
  return page;
};
try {
  for (const name of names) {
    const t = Date.now();
    if (name === 'walkthrough') {
      const page = await open('scene=hero&bg=navy', 1280, 720), total = 192;
      for (let i = 0; i < total; i++) {
        const p = i / (total - 1);
        await page.evaluate((v) => new Promise((r) => { window.__progress.current = v; requestAnimationFrame(() => requestAnimationFrame(r)); }), p * p * (3 - 2 * p));
        await page.screenshot({ path: path.join(tmp, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
      }
      await page.close();
      ff('-framerate', '24', '-i', path.join(tmp, 'f%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-preset', 'medium', '-movflags', '+faststart', path.join(pub, 'videos/walkthrough.mp4'));
    } else {
      const [query, w, h] = JOBS[name], png = path.join(tmp, `${name}.png`);
      for (let tries = 0; ; tries++) {
        const page = await open(query, w, h);
        await page.waitForTimeout(query.startsWith('scene') ? 5000 : 1200);
        await page.screenshot({ path: png, omitBackground: query.includes('bg=none') });
        const good = await page.evaluate(() => { const c = document.querySelector('canvas'), gl = c?.getContext('webgl2'); return Boolean(gl && !gl.isContextLost()); });
        await page.close();
        if (good) break;
        if (tries > 1) throw new Error(`${name}: the graphics context was lost three times`);
      }
      ff('-i', png, '-c:v', 'libwebp', '-quality', '82', path.join(out, `${name}.webp`)); ff('-i', png, '-vf', 'scale=900:-2', '-c:v', 'libwebp', '-quality', '80', path.join(out, `${name}-900.webp`));
      if (name === 'entrance') ff('-i', png, '-vf', 'crop=1920:1008:0:100,scale=1200:630', '-q:v', '3', path.join(pub, 'images/og.jpg'));
    }
    console.log(name, `${((Date.now() - t) / 1000).toFixed(1)}s`);
  }
} finally { await browser?.close(); await rm(tmp, { recursive: true, force: true }); }

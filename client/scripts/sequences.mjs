/**
 * Renders the scroll-driven frame sequences of the pages from the site's own 3D scenes, so visitors' devices only have to show pictures.
 * Start the client in development first, then: node client/scripts/sequences.mjs [name ...]   (ffmpeg must be on the PATH)
 */
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const base = process.env.WEB_URL ?? 'http://localhost:5173', out = path.resolve(import.meta.dirname, '../public/images/sequences');
/** Drawn on the colour of the section they stand in: a transparent picture would be several times larger. Keep the frame counts in step with SEQUENCES in src/config/sequences.ts. */
const JOBS = {
  // All of these average 64 passes per picture; `settle` waits for the last one.
  arrival: { query: 'scene=arrival&bg=navy', size: [1600, 900], small: 0, frames: 200, quality: 60, settle: true },
  'arrival-tall': { query: 'scene=arrival&bg=navy', size: [680, 1300], small: 0, frames: 110, quality: 62, settle: true },
  hall: { query: 'scene=hall&bg=navy', size: [1600, 900], small: 0, frames: 120, quality: 62, settle: true },
  'hall-tall': { query: 'scene=hall&bg=navy', size: [680, 1300], small: 0, frames: 80, quality: 62, settle: true },
};
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-threads', '3', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); };
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(JOBS)) {
  const { query, size: [width, height], scale = 1, small, frames, quality, settle } = JOBS[name], started = Date.now(), tmp = await mkdtemp(path.join(os.tmpdir(), 'sk-seq-'));
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    // Editing the code while this runs must not reload the page.
    await page.routeWebSocket(/./, () => {});
    await page.goto(`${base}/__capture?${query}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await page.waitForFunction(() => window.__frames >= 1, null, { timeout: 240_000 }); await page.waitForTimeout(2500);
    for (let i = 0; i < frames; i++) {
      const p = i / (frames - 1);
      await page.evaluate((v) => { window.__progress.current = v; }, p);
      if (settle) await page.waitForFunction((v) => window.__settled === v, p, { timeout: 120_000, polling: 50 });
      else if (scale === 1) await page.waitForTimeout(i ? 160 : 1200);
      // The camera stands exactly at each position, so a few drawn frames are enough.
      else await page.evaluate(() => new Promise((done) => { let n = 4; const f = () => (n-- ? requestAnimationFrame(f) : done()); f(); }));
      await page.screenshot({ path: path.join(tmp, `${String(i).padStart(3, '0')}.png`) });
    }
    if (!(await page.evaluate(() => { const gl = document.querySelector('canvas')?.getContext('webgl2'); return Boolean(gl && !gl.isContextLost()); }))) throw new Error(`${name}: the graphics context was lost`);
    await browser.close();
    const dir = path.join(out, name); await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
    const write = (to, ...filter) => ff('-start_number', '0', '-i', path.join(tmp, '%03d.png'), ...filter, '-c:v', 'libwebp', '-quality', String(quality), '-f', 'image2', '-start_number', '0', path.join(dir, to));
    write('%03d.webp', ...(scale > 1 ? ['-vf', `scale=${width}:${height}:flags=lanczos`] : [])); if (small) write('s%03d.webp', '-vf', `scale=${small}:-2:flags=lanczos`);
    console.log(name, `${((Date.now() - started) / 1000).toFixed(0)}s`);
  } finally { await browser.close(); await rm(tmp, { recursive: true, force: true }); }
}

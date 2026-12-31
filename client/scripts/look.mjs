// Takes review screenshots: node e2e/look.mjs <outDir> <width> <height> <path> [scroll positions as fractions of the page...]
import { chromium } from '@playwright/test';
const [out, w, h, route, ...at] = process.argv.slice(2), base = process.env.WEB_URL ?? 'http://localhost:5173';
const b = await chromium.launch({ channel: process.env.BROWSER_CHANNEL, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }), log = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => log.push(e.message));
await p.goto(base + route); await p.waitForSelector('main h1'); await p.waitForTimeout(+(process.env.WAIT ?? 3000));
for (const [i, f] of (at.length ? at : ['0']).entries()) {
  await p.evaluate((v) => scrollTo({ top: v * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }), +f); await p.waitForTimeout(+(process.env.WAIT ?? 3000));
  await p.screenshot({ path: `${out}/${w}${route.replace(/\W+/g, '_')}_${i}.jpg`, type: 'jpeg', quality: 80 });
}
console.log(log.length ? log.join('\n') : 'console clean'); await b.close();

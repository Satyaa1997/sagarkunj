/**
 * Writes real HTML for every public route after `vite build`, so text and metadata need no JavaScript.
 * PRERENDER_API_URL (for example https://www.example.com) bakes in the text and contact details published in the admin.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadEnv } from 'vite';

const root = path.resolve(import.meta.dirname, '..'), dist = path.join(root, 'dist');
const env = { ...loadEnv('production', root, ''), ...process.env };
const site = (env.VITE_SITE_URL || '').replace(/\/$/, '');
if (!site) console.warn('VITE_SITE_URL is empty: canonical links, social images and the sitemap need it. Set it in client/.env before going live.');

const { render, defaultSeo, legalSeo, COMPANY, TAGLINE } = await import(pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href);
const template = await readFile(path.join(dist, 'index.html'), 'utf8');
if (!template.includes('<!--app-->')) throw new Error('dist is already prerendered. Run `npm run build -w client`, which starts from a fresh build.');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

const snapshot = { content: {} };
if (env.PRERENDER_API_URL) {
  const get = async (p) => { const r = await fetch(`${env.PRERENDER_API_URL.replace(/\/$/, '')}/api${p}`, { signal: AbortSignal.timeout(10_000) }); if (!r.ok) throw new Error(`${p} answered ${r.status}`); return (await r.json()).data; };
  snapshot.settings = await get('/settings');
  for (const page of Object.keys(defaultSeo)) snapshot.content[page] = await get(`/content/${page}`);
}
const s = snapshot.settings ?? {};

const fonts = (await readdir(path.join(dist, 'assets'))).filter((f) => /^(cormorant-garamond|manrope)-latin-wght-normal.*\.woff2$/.test(f));
const preloadFonts = fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}" />`).join('');

const organization = {
  '@context': 'https://schema.org', '@type': 'Organization', name: s.companyName || COMPANY, slogan: s.tagline || TAGLINE,
  ...(site && { url: `${site}/`, logo: `${site}/logo/icon-512.png` }),
  // Only details an administrator has entered.
  ...(s.email && { email: s.email }), ...(s.contactNumber && { telephone: s.contactNumber }), ...(s.officeAddress && { address: s.officeAddress }),
  ...(Object.values(s.socialLinks ?? {}).some(Boolean) && { sameAs: Object.values(s.socialLinks).filter(Boolean) }),
};
const names = { '/about': 'About Us', '/gallery': 'Gallery', '/contact': 'Contact Us' };

function head(route, { title, description, image, noindex }) {
  const url = site + route, img = new URL(image || '/images/og.jpg', site || 'http://localhost').href;
  const crumbs = names[route] && site && { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${site}/` }, { '@type': 'ListItem', position: 2, name: names[route], item: url }] };
  return [
    `<title>${esc(title)}</title>`, `<meta name="description" content="${esc(description)}" />`, `<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}" />`,
    site && !noindex && `<link rel="canonical" href="${esc(url)}" />`,
    '<meta property="og:type" content="website" />', `<meta property="og:site_name" content="${esc(COMPANY)}" />`, `<meta property="og:title" content="${esc(title)}" />`, `<meta property="og:description" content="${esc(description)}" />`,
    site && `<meta property="og:url" content="${esc(url)}" /><meta property="og:image" content="${esc(img)}" />`, '<meta name="twitter:card" content="summary_large_image" />',
    preloadFonts, route === '/' && '<link rel="preload" as="image" fetchpriority="high" imagesrcset="/images/concepts/arrival-900.webp 900w, /images/concepts/arrival.webp 1920w" imagesizes="100vw" />',
    !noindex && `<script type="application/ld+json">${json(organization)}</script>`, crumbs && `<script type="application/ld+json">${json(crumbs)}</script>`,
  ].filter(Boolean).join('\n    ');
}

async function write(route, file, meta) {
  const app = await render(route, snapshot);
  const html = template.replace('<!--seo-->', () => head(route, meta))
    .replace('<div id="root"><!--app--></div>', () => `<div id="root" data-route="${route}">${app}</div>\n    <script type="application/json" id="snapshot">${json(snapshot)}</script>`);
  await mkdir(path.dirname(path.join(dist, file)), { recursive: true });
  await writeFile(path.join(dist, file), html);
  console.log(`prerendered ${route} (${Math.round(html.length / 1024)} KB)`);
}

// The empty shell, used by /admin.
await writeFile(path.join(dist, 'app.html'), template.replace('<!--seo-->', '<title>Sagar Kunj Infra</title><meta name="robots" content="noindex, nofollow" />').replace('<!--app-->', ''));
for (const [page, d] of Object.entries(defaultSeo)) {
  const c = snapshot.content[page] ?? {};
  await write(d.path, d.path === '/' ? 'index.html' : `${d.path.slice(1)}/index.html`, { title: c.seoTitle || d.title, description: c.seoDescription || d.description, image: c.ogImage });
}
for (const [route, d] of Object.entries(legalSeo)) await write(route, `${route.slice(1)}/index.html`, { ...d, noindex: true });
await write('/404', '404.html', { title: `Page not found | ${COMPANY}`, description: 'This page does not exist.', noindex: true });

const inline = template.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? '', hash = `sha256-${createHash('sha256').update(inline.replace(/\r\n/g, '\n')).digest('base64')}`;
if (!(await readFile(path.join(root, '../deployment/nginx.conf'), 'utf8').catch(() => hash)).includes(hash)) console.warn(`The inline script changed. Put '${hash}' into script-src in deployment/nginx.conf.`);

const today = new Date().toISOString().slice(0, 10);
if (site) await writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.values(defaultSeo).map((d) => `  <url><loc>${esc(site + d.path)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
await writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nDisallow: /admin\nDisallow: /api/\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}`);
await rm(path.join(root, 'dist-ssr'), { recursive: true, force: true });
process.exit(0);

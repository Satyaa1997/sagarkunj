const KEY = 'sk-utm';
const MAP = { utm_source: 'utmSource', utm_medium: 'utmMedium', utm_campaign: 'utmCampaign', utm_content: 'utmContent' } as const;

/** Remembers the campaign a visit started from until the tab closes. */
export function captureUtm(search = window.location.search) {
  const q = new URLSearchParams(search);
  const found = Object.fromEntries(Object.entries(MAP).flatMap(([from, to]) => { const v = q.get(from)?.slice(0, 150); return v ? [[to, v]] : []; }));
  if (Object.keys(found).length) try { sessionStorage.setItem(KEY, JSON.stringify(found)); } catch { /* private mode */ }
}
export function readUtm(): Record<string, string> {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? '{}'); } catch { return {}; }
}

import type { Settings } from '@/types';

type Event = 'page_view' | 'gallery_view' | 'gallery_item_open' | 'contact_click' | 'whatsapp_click' | 'enquiry_start' | 'enquiry_submit_success';
type Win = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: ((...a: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void } };

const KEY = 'sk-consent';
let started = false;
export const readConsent = (): 'yes' | 'no' | null => { try { return localStorage.getItem(KEY) as 'yes' | 'no' | null; } catch { return null; } };
export const saveConsent = (v: 'yes' | 'no') => { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } };

const script = (src: string) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };

/** Nothing third-party loads until an ID is configured and the visitor has agreed. */
export function startAnalytics(ids: Settings['analyticsSettings']) {
  if (started || readConsent() !== 'yes' || !(ids.ga4Id || ids.gtmId || ids.metaPixelId)) return;
  started = true;
  const w = window as Win;
  w.dataLayer ??= [];
  if (ids.gtmId) { w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); script(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(ids.gtmId)}`); }
  if (ids.ga4Id) {
    // gtag needs the real `arguments` object, not an array.
    // eslint-disable-next-line prefer-rest-params
    w.gtag = function () { w.dataLayer!.push(arguments); };
    w.gtag('js', new Date());
    w.gtag('config', ids.ga4Id, { send_page_view: false });
    script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids.ga4Id)}`);
  }
  if (ids.metaPixelId) {
    const fbq: NonNullable<Win['fbq']> = (...a) => { if (fbq.callMethod) fbq.callMethod(...a); else fbq.queue!.push(a); };
    fbq.queue = [];
    Object.assign(fbq, { push: fbq, loaded: true, version: '2.0' });
    w.fbq = fbq;
    script('https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', ids.metaPixelId);
  }
  track('page_view', { page_path: location.pathname });
}

/** Params describe the page or item only. Never pass a visitor's name, email, phone number or message. */
export function track(event: Event, params: Record<string, string | number> = {}) {
  if (!started) return;
  const w = window as Win;
  if (w.gtag) w.gtag('event', event, params);
  else w.dataLayer?.push({ event, ...params });
  if (event === 'page_view') w.fbq?.('track', 'PageView');
  else if (event === 'enquiry_submit_success') w.fbq?.('track', 'Lead');
  else w.fbq?.('trackCustom', event, params);
}

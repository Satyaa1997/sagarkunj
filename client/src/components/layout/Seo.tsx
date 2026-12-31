import { useEffect } from 'react';
import { track } from '@/services/analytics';

interface Props { title: string; description: string; path: string; image?: string; noindex?: boolean }

const setMeta = (attr: 'name' | 'property', key: string, value: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.append(el); }
  el.content = value;
};

/** Keeps the head right during client-side navigation. The first load gets the same tags from scripts/prerender.mjs. */
export function Seo({ title, description, path, image, noindex }: Props) {
  useEffect(() => {
    const site = (import.meta.env.VITE_SITE_URL || location.origin).replace(/\/$/, '');
    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', site + path);
    setMeta('property', 'og:image', new URL(image || '/images/og.jpg', site).href);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.append(link); }
    link.href = site + path;
  }, [title, description, path, image, noindex]);
  useEffect(() => { if (!noindex) track('page_view', { page_path: path }); }, [path, noindex]);
  return null;
}

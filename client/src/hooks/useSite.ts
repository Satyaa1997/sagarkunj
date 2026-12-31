import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { COMPANY, TAGLINE, defaultContent, defaultSeo, type PageSlug } from '@/config/content';
import { fetchContent, fetchSettings } from '@/services/api';
import type { PageContent, Settings } from '@/types';

const EMPTY: Settings = {
  companyName: COMPANY, tagline: TAGLINE, logoUrl: '', officeAddress: '', contactNumber: '', whatsappNumber: '', email: '', businessHours: '', mapEmbedUrl: '',
  socialLinks: {}, analyticsSettings: {},
};

/** What the prerendered HTML was made with. Set by main.tsx before hydration. */
export const baked: { settings?: Settings; content: Record<string, PageContent | undefined> } = { content: {} };
const never = () => () => {};
/** False only while prerendered HTML is being taken over. Fresh data may already be there by then, but the first render must match the HTML. */
const useHydrated = () => useSyncExternalStore(never, () => true, () => typeof window === 'undefined');

/** Contact details stay empty, and therefore hidden, until an administrator enters them. */
export function useSettings(): Settings {
  const query = useQuery({ queryKey: ['settings'], queryFn: fetchSettings, staleTime: 5 * 60_000, retry: 1 }), hydrated = useHydrated();
  const data = hydrated ? query.data : baked.settings;
  return data ? { ...EMPTY, ...data } : EMPTY;
}

export const PREVIEW_KEY = 'sk-preview';

export function usePageContent(page: PageSlug) {
  const query = useQuery({ queryKey: ['content', page], queryFn: () => fetchContent(page), staleTime: 60_000, retry: 1 }), hydrated = useHydrated();
  const data = hydrated ? query.data : baked.content[page];
  const [preview, setPreview] = useState<Record<string, string>>({});
  // The admin's preview window reads unsaved text from this browser only.
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('preview')) return;
    try { setPreview(JSON.parse(localStorage.getItem(`${PREVIEW_KEY}:${page}`) ?? '{}')); } catch { /* ignore a broken preview */ }
  }, [page]);
  const t = (key: string) => preview[key] || data?.sections[key] || defaultContent[page][key] || '';
  const seo = defaultSeo[page];
  return { t, seo: { path: seo.path, title: data?.seoTitle || seo.title, description: data?.seoDescription || seo.description, image: data?.ogImage || '' } };
}

const subscribeTo = (query: string) => (cb: () => void) => {
  const m = matchMedia(query);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};
const REDUCED = '(prefers-reduced-motion: reduce)';
const subscribeReduced = subscribeTo(REDUCED);
export const useReducedMotion = () => useSyncExternalStore(subscribeReduced, () => matchMedia(REDUCED).matches, () => false);

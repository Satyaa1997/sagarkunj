import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { Confirm, ErrorNote, PageHead } from '@/components/admin/ui';
import { defaultContent, defaultSeo, type PageSlug } from '@/config/content';
import { PREVIEW_KEY } from '@/hooks/useSite';
import { getData, http } from '@/services/api';
import type { AdminPageContent } from '@/types';

const PAGES: [PageSlug, string][] = [['home', 'Home'], ['about', 'About Us'], ['gallery', 'Gallery'], ['contact', 'Contact Us']];
const words = (s: string) => s.replace(/([A-Z])/g, ' $1').replace(/(\d+)/g, ' $1').replace(/^./, (c) => c.toUpperCase());

function PageEditor({ page, saved }: { page: PageSlug; saved: AdminPageContent }) {
  const client = useQueryClient(), base = saved.draft ?? saved, defaults = defaultContent[page];
  const [text, setText] = useState<Record<string, string>>(() => ({ ...defaults, ...base.sections }));
  const [seo, setSeo] = useState({ seoTitle: base.seoTitle || defaultSeo[page].title, seoDescription: base.seoDescription || defaultSeo[page].description, ogImage: base.ogImage });
  const [asking, setAsking] = useState(false), [picking, setPicking] = useState(false);
  const live = useMemo(() => ({ ...defaults, ...saved.sections }), [defaults, saved.sections]);
  const changed = Object.keys(defaults).filter((k) => text[k] !== live[k]);
  const save = useMutation({
    // Only differences from the supplied copy are stored. An emptied field falls back to it.
    mutationFn: (action: 'draft' | 'publish') => http.patch(`/admin/content/${page}`, { sections: Object.fromEntries(Object.entries(text).filter(([k, v]) => v.trim() && v !== defaults[k])), ...seo, action }),
    onSuccess: () => { setAsking(false); void client.invalidateQueries({ queryKey: ['admin', 'content'] }); void client.invalidateQueries({ queryKey: ['content', page] }); },
  });
  const preview = () => { localStorage.setItem(`${PREVIEW_KEY}:${page}`, JSON.stringify(text)); window.open(`${defaultSeo[page].path}?preview=1`, 'sk-preview'); };
  const groups = [...new Set(Object.keys(defaults).map((k) => k.split('.')[0]!))];
  return (
    <>
      <div className="a-bar"><p role="status">{save.isSuccess && !save.isPending ? 'Saved.' : saved.draft ? 'You are editing an unpublished draft.' : changed.length ? `${changed.length} unpublished change${changed.length > 1 ? 's' : ''}` : 'Everything here is live.'}</p><div className="a-actions"><button type="button" className="a-btn" onClick={preview}>Preview</button><button type="button" className="a-btn" disabled={save.isPending} onClick={() => save.mutate('draft')}>Save draft</button><button type="button" className="a-btn a-primary" disabled={save.isPending} onClick={() => setAsking(true)}>Publish</button></div></div>
      {!asking && <ErrorNote error={save.error} />}
      {groups.map((g) => <fieldset className="a-panel" key={g}><legend>{words(g)}</legend>{Object.keys(defaults).filter((k) => k.startsWith(`${g}.`)).map((k) => (
        <label className="a-field" key={k}>{words(k.split('.').slice(1).join(' '))}{(defaults[k]!.length > 70 || defaults[k]!.includes('\n')) ? <textarea rows={defaults[k]!.length > 200 ? 6 : 2} maxLength={3000} value={text[k]} onChange={(e) => setText((t) => ({ ...t, [k]: e.target.value }))} /> : <input maxLength={3000} value={text[k]} onChange={(e) => setText((t) => ({ ...t, [k]: e.target.value }))} />}</label>))}</fieldset>)}
      <fieldset className="a-panel"><legend>Search engines and sharing</legend>
        <label className="a-field">Page title ({seo.seoTitle.length} characters)<input maxLength={120} value={seo.seoTitle} onChange={(e) => setSeo({ ...seo, seoTitle: e.target.value })} /></label>
        <label className="a-field">Description ({seo.seoDescription.length} characters)<textarea rows={3} maxLength={320} value={seo.seoDescription} onChange={(e) => setSeo({ ...seo, seoDescription: e.target.value })} /></label>
        <div className="a-field">Social sharing image<p className="a-text">{seo.ogImage || 'Using the standard image'}</p><div className="a-actions"><button type="button" className="a-btn" onClick={() => setPicking(true)}>Choose image</button>{seo.ogImage && <button type="button" className="a-btn" onClick={() => setSeo({ ...seo, ogImage: '' })}>Use the standard image</button>}</div></div>
      </fieldset>
      {picking && <MediaPicker type="image" onPick={(m) => { setSeo({ ...seo, ogImage: m.secureUrl }); setPicking(false); }} onClose={() => setPicking(false)} />}
      {asking && <Confirm title="Publish changes" action="Publish" text={<><p>This replaces the live text of the {PAGES.find(([p]) => p === page)![1]} page.</p>{changed.length > 0 && <ul>{changed.map((k) => <li key={k}>{words(k.replace(/\./g, ' '))}</li>)}</ul>}</>} busy={save.isPending} error={save.error} onConfirm={() => save.mutate('publish')} onClose={() => setAsking(false)} />}
    </>
  );
}

export default function ContentManager() {
  const [page, setPage] = useState<PageSlug>('home'), q = useQuery({ queryKey: ['admin', 'content'], queryFn: () => getData<AdminPageContent[]>('/admin/content') });
  const saved = q.data?.find((d) => d.pageSlug === page);
  useEffect(() => () => { PAGES.forEach(([p]) => localStorage.removeItem(`${PREVIEW_KEY}:${p}`)); }, []);
  return <><PageHead title="Website Content" /><div className="a-tabs" role="group" aria-label="Page">{PAGES.map(([p, l]) => <button type="button" key={p} aria-pressed={p === page} onClick={() => setPage(p)}>{l}</button>)}</div><ErrorNote error={q.error} />{saved && <PageEditor key={page} page={page} saved={saved} />}</>;
}

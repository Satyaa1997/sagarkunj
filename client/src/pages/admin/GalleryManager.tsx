import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { MediaPicker, Thumb } from '@/components/admin/MediaPicker';
import { Confirm, Empty, ErrorNote, Modal, PageHead, Pager } from '@/components/admin/ui';
import { CATEGORIES } from '@/config/content';
import { getList, http, mediaSrc } from '@/services/api';
import type { GalleryItem, MediaItem } from '@/types';

/** Natural size, so the public grid can give the item the right shape. */
const measure = (m: MediaItem) => new Promise<{ width?: number; height?: number }>((done) => {
  const give = (width: number, height: number) => done(width && height ? { width, height } : {});
  if (m.mediaType === 'video') { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => give(v.videoWidth, v.videoHeight); v.onerror = () => done({}); v.src = mediaSrc(m.secureUrl); }
  else { const i = new Image(); i.onload = () => give(i.naturalWidth, i.naturalHeight); i.onerror = () => done({}); i.src = mediaSrc(m.secureUrl); }
});
type Draft = Partial<GalleryItem>;

function Editor({ item, nextOrder, onClose }: { item: Draft; nextOrder: number; onClose: () => void }) {
  const [d, setD] = useState<Draft>({ category: 'Architecture', isConceptual: true, isFeatured: false, isPublished: false, description: '', displayOrder: nextOrder, ...item }), [picking, setPicking] = useState<'media' | 'thumb' | null>(null), client = useQueryClient();
  const put = (x: Draft) => setD((p) => ({ ...p, ...x }));
  const save = useMutation({
    mutationFn: () => { const body = { title: d.title, description: d.description, category: d.category, mediaType: d.mediaType, mediaUrl: d.mediaUrl, thumbnailUrl: d.thumbnailUrl ?? '', altText: d.altText, ...(d.width && { width: d.width }), ...(d.height && { height: d.height }), isConceptual: d.isConceptual, isFeatured: d.isFeatured, isPublished: d.isPublished, displayOrder: d.displayOrder }; return d._id ? http.patch(`/admin/gallery/${d._id}`, body) : http.post('/admin/gallery', body); },
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin'] }); void client.invalidateQueries({ queryKey: ['gallery'] }); onClose(); },
  });
  const pick = async (m: MediaItem) => {
    if (picking === 'thumb') put({ thumbnailUrl: m.secureUrl });
    else { put({ mediaUrl: m.secureUrl, mediaType: m.mediaType, thumbnailUrl: m.thumbnailUrl ?? '', altText: d.altText || m.altText, width: undefined, height: undefined, ...(m.mediaType === 'video' && { category: 'Videos' }) }); void measure(m).then(put); }
    setPicking(null);
  };
  if (picking) return <MediaPicker type={picking === 'thumb' ? 'image' : undefined} onPick={(m) => void pick(m)} onClose={() => setPicking(null)} />;
  return (
    <Modal title={d._id ? 'Edit gallery item' : 'New gallery item'} onClose={onClose}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }}>
        <div className="a-pick">{d.mediaUrl ? <Thumb m={{ mediaType: d.mediaType!, secureUrl: d.mediaUrl, thumbnailUrl: d.thumbnailUrl }} /> : <p>No media chosen</p>}<div><button type="button" className="a-btn" onClick={() => setPicking('media')}>{d.mediaUrl ? 'Replace media' : 'Choose media'}</button>{d.mediaType === 'video' && <button type="button" className="a-btn" onClick={() => setPicking('thumb')}>Choose cover image</button>}</div></div>
        <label className="a-field">Title<input required maxLength={120} value={d.title ?? ''} onChange={(e) => put({ title: e.target.value })} /></label>
        <label className="a-field">Category<select value={d.category} onChange={(e) => put({ category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="a-field">Description<textarea rows={2} maxLength={600} value={d.description} onChange={(e) => put({ description: e.target.value })} /></label>
        <label className="a-field">Alt text (describes the picture for people who cannot see it)<input required maxLength={240} value={d.altText ?? ''} onChange={(e) => put({ altText: e.target.value })} /></label>
        <div className="a-checks">
          <label><input type="checkbox" checked={d.isConceptual} onChange={(e) => put({ isConceptual: e.target.checked })} />Conceptual imagery (adds the illustrative label)</label>
          <label><input type="checkbox" checked={d.isFeatured} onChange={(e) => put({ isFeatured: e.target.checked })} />Featured on the home page</label>
          <label><input type="checkbox" checked={d.isPublished} onChange={(e) => put({ isPublished: e.target.checked })} />Published</label>
        </div>
        {!d.isConceptual && <p className="a-warn">Turn this off only for a real photograph of a real, verified project.</p>}
        <ErrorNote error={save.error} /><div className="a-modal-foot"><button type="button" className="a-btn" onClick={onClose}>Cancel</button><button className="a-btn a-primary" disabled={!d.mediaUrl || save.isPending}>Save</button></div>
      </form>
    </Modal>
  );
}

export default function GalleryManager() {
  const [category, setCategory] = useState(''), [page, setPage] = useState(1), [edit, setEdit] = useState<Draft | null>(null), [remove, setRemove] = useState<GalleryItem | null>(null), client = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'gallery', category, page], queryFn: () => getList<GalleryItem>('/admin/gallery', { page, limit: 50, ...(category && { category }) }) });
  const refresh = () => { void client.invalidateQueries({ queryKey: ['admin'] }); void client.invalidateQueries({ queryKey: ['gallery'] }); };
  const patch = useMutation({ mutationFn: ({ id, ...body }: Draft & { id: string }) => http.patch(`/admin/gallery/${id}`, body), onSuccess: refresh });
  const del = useMutation({ mutationFn: (id: string) => http.delete(`/admin/gallery/${id}`), onSuccess: () => { setRemove(null); refresh(); } });
  const items = q.data?.items ?? [];
  // Rewrites the visible positions, which also repairs items that share the same order number.
  const move = useMutation({
    mutationFn: async ({ from, to }: { from: number; to: number }) => {
      const list = [...items], slots = items.map((i) => i.displayOrder).sort((a, b) => a - b).reduce<number[]>((a, n) => [...a, a.length ? Math.max(n, a.at(-1)! + 1) : n], []);
      list.splice(to, 0, ...list.splice(from, 1));
      await Promise.all(list.flatMap((g, i) => (g.displayOrder === slots[i] ? [] : [http.patch(`/admin/gallery/${g._id}`, { displayOrder: slots[i] })])));
    }, onSettled: refresh,
  });
  return (
    <>
      <PageHead title="Gallery Management"><button type="button" className="a-btn a-primary" onClick={() => setEdit({})}>Add item</button></PageHead>
      <div className="a-filters"><label>Category<select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label></div>
      <ErrorNote error={q.error ?? patch.error ?? move.error} />
      <section className="a-panel a-flush">
        {items.length ? <div className="a-table"><table><thead><tr><th>Order</th><th>Item</th><th>Category</th><th>Featured</th><th>Published</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
          {items.map((g, i) => <tr key={g._id}>
            <td><span className="a-order"><button type="button" aria-label={`Move ${g.title} up`} disabled={!i || move.isPending} onClick={() => move.mutate({ from: i, to: i - 1 })}>↑</button><button type="button" aria-label={`Move ${g.title} down`} disabled={i === items.length - 1 || move.isPending} onClick={() => move.mutate({ from: i, to: i + 1 })}>↓</button></span></td>
            <td><div className="a-item"><Thumb m={{ mediaType: g.mediaType, secureUrl: g.mediaUrl, thumbnailUrl: g.thumbnailUrl }} /><div><b>{g.title}</b><small>{g.isConceptual ? 'Conceptual' : 'Actual photograph'}</small></div></div></td><td>{g.category}</td>
            <td><input type="checkbox" aria-label={`${g.title} featured`} checked={g.isFeatured} onChange={(e) => patch.mutate({ id: g._id, isFeatured: e.target.checked })} /></td>
            <td><input type="checkbox" aria-label={`${g.title} published`} checked={g.isPublished} onChange={(e) => patch.mutate({ id: g._id, isPublished: e.target.checked })} /></td>
            <td className="a-right"><button type="button" className="a-link" onClick={() => setEdit(g)}>Edit</button><button type="button" className="a-link a-red" onClick={() => setRemove(g)}>Delete</button></td></tr>)}
        </tbody></table></div> : q.isSuccess && <Empty>No gallery items here yet.</Empty>}
      </section>
      <Pager meta={q.data?.meta} onPage={setPage} />
      {edit && <Editor item={edit} nextOrder={q.data?.meta.total ?? 0} onClose={() => setEdit(null)} />}
      {remove && <Confirm title="Delete gallery item" danger action="Delete" text={<p>“{remove.title}” will be removed from the gallery. The file stays in the media library.</p>} busy={del.isPending} error={del.error} onConfirm={() => del.mutate(remove._id)} onClose={() => setRemove(null)} />}
    </>
  );
}

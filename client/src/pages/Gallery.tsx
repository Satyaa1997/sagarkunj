import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GalleryFilters } from '@/components/gallery/GalleryFilters';
import { GalleryHall } from '@/components/gallery/GalleryHall';
import { GalleryGrid } from '@/components/gallery/GalleryGrid';
import { Lightbox } from '@/components/gallery/Lightbox';
import { Seo } from '@/components/layout/Seo';
import { CATEGORIES } from '@/config/content';
import { usePageContent } from '@/hooks/useSite';
import { track } from '@/services/analytics';
import { fetchGallery, getData } from '@/services/api';
import type { GalleryItem } from '@/types';

export default function Gallery() {
  const { t, seo } = usePageContent('gallery');
  const [params, setParams] = useSearchParams();
  const wanted = params.get('category') ?? 'All', category = (CATEGORIES as readonly string[]).includes(wanted) ? wanted : 'All', openId = params.get('item');
  const q = useInfiniteQuery({
    queryKey: ['gallery', 'list', category], initialPageParam: 1, retry: 1,
    queryFn: ({ pageParam }) => fetchGallery({ page: pageParam, limit: 12, ...(category !== 'All' && { category }) }),
    getNextPageParam: (last) => (last.meta.page < last.meta.pages ? last.meta.page + 1 : undefined),
  });
  const items = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  const inList = items.findIndex((i) => i._id === openId);
  // A shared link may point at an item that is not on a loaded page yet.
  const single = useQuery({ queryKey: ['gallery', openId], queryFn: () => getData<GalleryItem>(`/gallery/${openId}`), enabled: Boolean(openId && /^[a-f\d]{24}$/.test(openId) && q.isSuccess && inList < 0), retry: false });

  const setParam = useCallback((key: string, value: string | null) => setParams((prev) => { const n = new URLSearchParams(prev); if (value) n.set(key, value); else n.delete(key); return n; }, { replace: true, preventScrollReset: true }), [setParams]);
  const close = useCallback(() => setParam('item', null), [setParam]);
  const show = useCallback((i: number) => { const g = items[i]; if (g) { setParam('item', g._id); track('gallery_item_open', { item: g.title, category: g.category }); } }, [items, setParam]);
  /** Opens the gallery item of a picture on the wall. */
  const openPhoto = useCallback(async (photo: string) => {
    const url = `/images/photos/${photo}.webp`, item = items.find((i) => i.mediaUrl === url) ?? (await fetchGallery({ limit: 48 }).catch(() => null))?.items.find((i) => i.mediaUrl === url);
    // An unpublished picture has nothing to open; the visitor is taken to the published ones instead.
    if (!item) document.querySelector('.gallery')?.scrollIntoView(); else { setParam('item', item._id); track('gallery_item_open', { item: item.title, category: item.category }); }
  }, [items, setParam]);
  useEffect(() => track('gallery_view', { category }), [category]);

  return (
    <>
      <Seo {...seo} />
      <GalleryHall eyebrow={t('hero.eyebrow')} heading={t('hero.heading')} text={t('hero.description')} onOpen={openPhoto} />
      <section className="gallery ivory" aria-label="Gallery">
        <div className="wrap">
          <GalleryFilters value={category} onChange={(c) => setParam('category', c === 'All' ? null : c)} />
          <p className="sr-only" role="status">{q.isSuccess ? `${q.data.pages[0]!.meta.total} items` : ''}</p>
          {q.isPending && <ul className="masonry" aria-hidden="true">{[7, 5, 4, 4, 4].map((s, i) => <li key={i} data-span={s}><span className="tile tile-wait" /></li>)}</ul>}
          {q.isError && <div className="notice" role="alert"><p>The gallery could not be loaded.</p><button type="button" className="btn btn-navy" onClick={() => void q.refetch()}>Try again</button></div>}
          {q.isSuccess && !items.length && <p className="notice">Nothing has been published in this category yet.</p>}
          {items.length > 0 && <GalleryGrid key={category} items={items} onOpen={show} />}
          {q.hasNextPage && <div className="more"><button type="button" className="btn btn-navy" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>{q.isFetchingNextPage ? 'Loading' : 'Load more'}</button></div>}
        </div>
      </section>
      {inList >= 0 ? <Lightbox items={items} index={inList} onIndex={show} onClose={close} /> : single.data ? <Lightbox items={[single.data]} index={0} onIndex={() => {}} onClose={close} /> : null}
    </>
  );
}

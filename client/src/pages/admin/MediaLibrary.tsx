import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ACCEPT, Thumb, useUpload } from '@/components/admin/MediaPicker';
import { Confirm, Empty, ErrorNote, Modal, PageHead, Pager, fmtDate, fmtSize } from '@/components/admin/ui';
import { getList, http, mediaSrc } from '@/services/api';
import type { MediaItem } from '@/types';

export default function MediaLibrary() {
  const [search, setSearch] = useState(''), [type, setType] = useState(''), [page, setPage] = useState(1), [open, setOpen] = useState<MediaItem | null>(null), [asking, setAsking] = useState(false), [copied, setCopied] = useState(false), client = useQueryClient(), upload = useUpload();
  const q = useQuery({ queryKey: ['admin', 'media', search, type, page], queryFn: () => getList<MediaItem>('/admin/media', { page, limit: 24, ...(search && { search }), ...(type && { type }) }), placeholderData: keepPreviousData });
  const close = () => { setOpen(null); setAsking(false); setCopied(false); };
  const del = useMutation({ mutationFn: (id: string) => http.delete(`/admin/media/${id}`), onSuccess: () => { close(); void client.invalidateQueries({ queryKey: ['admin', 'media'] }); } });
  const all = async (files: FileList) => { for (const f of [...files]) await upload.mutateAsync(f).catch(() => {}); };
  const full = open && new URL(mediaSrc(open.secureUrl), location.origin).href;
  return (
    <>
      <PageHead title="Media Library"><label className="a-btn a-primary a-file">{upload.isPending ? `Uploading ${upload.progress}%` : 'Upload files'}<input type="file" multiple accept={ACCEPT} disabled={upload.isPending} onChange={(e) => { if (e.target.files?.length) void all(e.target.files).then(() => { e.target.value = ''; }); }} /></label></PageHead>
      <div className="a-filters"><label>Search<input type="search" placeholder="File name" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></label><label>Type<select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}><option value="">All</option><option value="image">Images</option><option value="video">Videos</option></select></label></div>
      <ErrorNote error={upload.error ?? q.error} />
      {q.data?.items.length ? <ul className="a-media">{q.data.items.map((m) => <li key={m._id}><button type="button" onClick={() => setOpen(m)}><Thumb m={m} /><span>{m.fileName}</span><small>{fmtSize(m.fileSize)}{m.usedIn.length ? ', in use' : ''}</small></button></li>)}</ul> : q.isSuccess && <section className="a-panel"><Empty>{search || type ? 'No files match.' : 'No files yet. JPG, PNG, WebP and AVIF images up to 12 MB, MP4 and WebM videos up to 80 MB.'}</Empty></section>}
      <Pager meta={q.data?.meta} onPage={setPage} />
      {open && !asking && <Modal title={open.fileName} onClose={close} wide>
        <div className="a-preview">{open.mediaType === 'video' ? <video src={mediaSrc(open.secureUrl)} controls /> : <img src={mediaSrc(open.secureUrl)} alt={open.altText} />}</div>
        <dl className="a-dl"><dt>Size</dt><dd>{fmtSize(open.fileSize)}</dd><dt>Uploaded</dt><dd>{fmtDate(open.createdAt, true)}</dd><dt>Used in</dt><dd>{open.usedIn.join(', ') || 'Not used'}</dd><dt>URL</dt><dd>{full}</dd></dl>
        <div className="a-modal-foot"><button type="button" className="a-btn a-danger-line" disabled={open.usedIn.length > 0} title={open.usedIn.length ? 'Remove it from the pages listed above first' : undefined} onClick={() => setAsking(true)}>Delete</button><button type="button" className="a-btn a-primary" onClick={() => void navigator.clipboard.writeText(full!).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy URL'}</button></div></Modal>}
      {open && asking && <Confirm title="Delete file" danger action="Delete" text={<p>{open.fileName} will be permanently deleted. This cannot be undone.</p>} busy={del.isPending} error={del.error} onConfirm={() => del.mutate(open._id)} onClose={() => setAsking(false)} />}
    </>
  );
}

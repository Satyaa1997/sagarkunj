import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { getList, http, mediaSrc } from '@/services/api';
import type { MediaItem } from '@/types';
import { Empty, ErrorNote, Modal, Pager } from './ui';

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm';
export function useUpload(onDone?: (m: MediaItem) => void) {
  const client = useQueryClient(), [progress, setProgress] = useState(0);
  const m = useMutation({
    mutationFn: async (file: File) => { const f = new FormData(); f.append('file', file); setProgress(0); return (await http.post<{ data: MediaItem }>('/admin/media/upload', f, { timeout: 0, onUploadProgress: (e) => setProgress(Math.round((e.progress ?? 0) * 100)) })).data.data; },
    onSuccess: (item) => { void client.invalidateQueries({ queryKey: ['admin', 'media'] }); onDone?.(item); },
  });
  return { ...m, progress };
}
export const Thumb = ({ m }: { m: Pick<MediaItem, 'mediaType' | 'secureUrl' | 'thumbnailUrl'> & { altText?: string } }) =>
  m.mediaType === 'video' && !m.thumbnailUrl ? <video src={mediaSrc(m.secureUrl)} preload="metadata" muted /> : <img src={mediaSrc(m.thumbnailUrl || m.secureUrl)} alt={m.altText ?? ''} loading="lazy" />;

export function MediaPicker({ type, onPick, onClose }: { type?: 'image' | 'video'; onPick: (m: MediaItem) => void; onClose: () => void }) {
  const [page, setPage] = useState(1), upload = useUpload(onPick);
  const q = useQuery({ queryKey: ['admin', 'media', 'pick', type, page], queryFn: () => getList<MediaItem>('/admin/media', { type, page, limit: 12 }) });
  return (
    <Modal title="Choose media" onClose={onClose} wide>
      <label className="a-btn a-primary a-file">{upload.isPending ? `Uploading ${upload.progress}%` : 'Upload a new file'}<input type="file" accept={ACCEPT} disabled={upload.isPending} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ''; }} /></label>
      <ErrorNote error={upload.error ?? q.error} />
      {q.data?.items.length ? <ul className="a-media">{q.data.items.map((m) => <li key={m._id}><button type="button" onClick={() => onPick(m)}><Thumb m={m} /><span>{m.fileName}</span></button></li>)}</ul> : q.isSuccess && <Empty>The library is empty. Upload a file to begin.</Empty>}
      <Pager meta={q.data?.meta} onPage={setPage} />
    </Modal>
  );
}

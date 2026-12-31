import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Confirm, Empty, ErrorNote, Modal, PageHead, Pager, Status, fmtDate } from '@/components/admin/ui';
import { useAuth } from '@/context/AuthContext';
import { getData, getList, http } from '@/services/api';
import { STATUSES, type Enquiry } from '@/types';

function Details({ id, onClose }: { id: string; onClose: () => void }) {
  const client = useQueryClient(), { admin } = useAuth();
  const { data: e, error } = useQuery({ queryKey: ['admin', 'enquiry', id], queryFn: () => getData<Enquiry>(`/admin/enquiries/${id}`) });
  const [status, setStatus] = useState(''), [notes, setNotes] = useState(''), [asking, setAsking] = useState(false);
  useEffect(() => { if (e) { setStatus(e.status); setNotes(e.internalNotes); } }, [e]);
  const done = () => { void client.invalidateQueries({ queryKey: ['admin'] }); onClose(); };
  const save = useMutation({ mutationFn: () => http.patch(`/admin/enquiries/${id}`, { status, internalNotes: notes }), onSuccess: done });
  const remove = useMutation({ mutationFn: () => http.delete(`/admin/enquiries/${id}`), onSuccess: done });
  if (asking) return <Confirm title="Delete enquiry" danger action="Delete" text={<p>The enquiry from {e?.fullName} will be permanently deleted. This cannot be undone.</p>} busy={remove.isPending} error={remove.error} onConfirm={() => remove.mutate()} onClose={() => setAsking(false)} />;
  const utm = e && [e.utmSource, e.utmMedium, e.utmCampaign, e.utmContent].filter(Boolean).join(', ');
  return (
    <Modal title={e?.fullName ?? 'Enquiry'} onClose={onClose}><ErrorNote error={error ?? save.error} />
      {e && <><dl className="a-dl"><dt>Mobile</dt><dd><a href={`tel:${e.mobileNumber.replace(/[^\d+]/g, '')}`}>{e.mobileNumber}</a></dd><dt>Email</dt><dd><a href={`mailto:${e.email}`}>{e.email}</a></dd><dt>Interested in</dt><dd>{e.interestedIn}</dd><dt>Received</dt><dd>{fmtDate(e.createdAt, true)}</dd><dt>Source</dt><dd>{e.source}{utm && ` (${utm})`}</dd><dt>Message</dt><dd className="pre">{e.message || 'No message'}</dd></dl>
        <label className="a-field">Status<select value={status} onChange={(x) => setStatus(x.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="a-field">Internal notes<textarea rows={4} maxLength={5000} value={notes} onChange={(x) => setNotes(x.target.value)} /></label>
        <div className="a-modal-foot">{admin?.role === 'admin' && <button type="button" className="a-btn a-danger-line" onClick={() => setAsking(true)}>Delete</button>}<button type="button" className="a-btn a-primary" disabled={save.isPending} onClick={() => save.mutate()}>Save changes</button></div></>}
    </Modal>
  );
}

export default function Enquiries() {
  const [params, setParams] = useSearchParams(), { admin } = useAuth(), open = params.get('open');
  const filters = Object.fromEntries(['search', 'status', 'from', 'to', 'sort'].flatMap((k) => { const v = params.get(k); return v ? [[k, v]] : []; })), page = Number(params.get('page') ?? 1) || 1;
  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); if (k !== 'page' && k !== 'open') n.delete('page'); return n; }, { replace: true });
  const q = useQuery({ queryKey: ['admin', 'enquiries', filters, page], queryFn: () => getList<Enquiry>('/admin/enquiries', { ...filters, page, limit: 20 }), placeholderData: keepPreviousData });
  const csv = useMutation({ mutationFn: async () => {
    const { data } = await http.get<Blob>('/admin/enquiries/export', { params: filters, responseType: 'blob' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = `sagar-kunj-enquiries-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } });
  return (
    <>
      <PageHead title="Enquiries">{admin?.role === 'admin' && <button type="button" className="a-btn" disabled={csv.isPending} onClick={() => csv.mutate()}>Export CSV</button>}</PageHead>
      <form className="a-filters" onSubmit={(e) => { e.preventDefault(); set('search', String(new FormData(e.currentTarget).get('search')).trim()); }}>
        <label>Search<input name="search" type="search" placeholder="Name, email or mobile" defaultValue={filters.search} onBlur={(e) => set('search', e.target.value.trim())} /></label>
        <label>Status<select value={filters.status ?? ''} onChange={(e) => set('status', e.target.value)}><option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>From<input type="date" value={filters.from ?? ''} max={filters.to} onChange={(e) => set('from', e.target.value)} /></label><label>To<input type="date" value={filters.to ?? ''} min={filters.from} onChange={(e) => set('to', e.target.value)} /></label>
        <label>Sort<select value={filters.sort ?? '-createdAt'} onChange={(e) => set('sort', e.target.value)}><option value="-createdAt">Newest first</option><option value="createdAt">Oldest first</option><option value="fullName">Name</option></select></label>
      </form>
      <ErrorNote error={q.error ?? csv.error} />
      <section className="a-panel a-flush">
        {q.data?.items.length ? <div className="a-table"><table><thead><tr><th>Name</th><th>Contact</th><th>Interested in</th><th>Status</th><th>Received</th></tr></thead>
          <tbody>{q.data.items.map((e) => <tr key={e._id}><td><button type="button" className="a-link" onClick={() => set('open', e._id)}>{e.fullName}</button></td><td>{e.mobileNumber}<br /><small>{e.email}</small></td><td>{e.interestedIn}</td><td><Status value={e.status} /></td><td>{fmtDate(e.createdAt, true)}</td></tr>)}</tbody></table></div>
          : q.isSuccess && <Empty>No enquiries match these filters.</Empty>}
      </section>
      <Pager meta={q.data?.meta} onPage={(p) => set('page', String(p))} />
      {open && <Details id={open} onClose={() => set('open', '')} />}
    </>
  );
}

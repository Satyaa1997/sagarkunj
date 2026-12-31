import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Empty, ErrorNote, PageHead, Status, fmtDate } from '@/components/admin/ui';
import { getData } from '@/services/api';
import { STATUSES, type Enquiry, type Status as S } from '@/types';

interface Data { total: number; counts: Record<S, number>; publishedGallery: number; recent: Enquiry[]; trend: { date: string; count: number }[] }
const short = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

function Trend({ data }: { data: Data['trend'] }) {
  const max = Math.max(4, ...data.map((d) => d.count)), W = 720, H = 200, step = W / data.length;
  return (
    <figure><svg viewBox={`-28 -8 ${W + 32} ${H + 34}`} role="img" aria-label={`Enquiries per day for the last 30 days, ${data.reduce((a, b) => a + b.count, 0)} in total`}>
      {[0, 0.5, 1].map((t) => <g key={t}><line x1="0" x2={W} y1={H - t * H} y2={H - t * H} stroke="#e3e6ea" /><text x="-8" y={H - t * H + 4} textAnchor="end">{Math.round(max * t)}</text></g>)}
      {data.map((d, i) => { const h = (d.count / max) * H; return <g key={d.date}><rect x={i * step} y="0" width={step} height={H} fill="transparent"><title>{`${short(d.date)}: ${d.count}`}</title></rect>{d.count > 0 && <rect x={i * step + 3} y={H - h} width={step - 6} height={h} rx="2" fill="#2f5578" pointerEvents="none" />}</g>; })}
      {[0, 10, 20, 29].map((i) => <text key={i} x={i * step + step / 2} y={H + 20} textAnchor={i === 29 ? 'end' : i ? 'middle' : 'start'}>{short(data[i]!.date)}</text>)}
    </svg></figure>
  );
}

export default function Dashboard() {
  const { data, error } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: () => getData<Data>('/admin/dashboard') });
  if (!data) return <><PageHead title="Dashboard" /><ErrorNote error={error} /></>;
  const top = Math.max(1, ...Object.values(data.counts));
  const tiles: [string, number, string][] = [['Total enquiries', data.total, '/admin/enquiries'], ...(['New', 'Follow-up', 'Qualified', 'Converted'] as S[]).map((s) => [s === 'New' ? 'New enquiries' : s, data.counts[s], `/admin/enquiries?status=${s}`] as [string, number, string]), ['Published gallery items', data.publishedGallery, '/admin/gallery']];
  return (
    <>
      <PageHead title="Dashboard"><Link className="a-btn" to="/admin/media">Upload media</Link><Link className="a-btn" to="/admin/content">Edit content</Link><Link className="a-btn a-primary" to="/admin/enquiries?status=New">Review new enquiries</Link></PageHead>
      <ul className="a-tiles">{tiles.map(([k, v, to]) => <li key={k}><Link to={to}><span>{k}</span><b>{v}</b></Link></li>)}</ul>
      <div className="a-cols">
        <section className="a-panel"><h2>Enquiries, last 30 days</h2><Trend data={data.trend} /></section>
        <section className="a-panel"><h2>By status</h2><ul className="a-bars">{STATUSES.map((s) => <li key={s}><span>{s}</span><i><u style={{ transform: `scaleX(${data.counts[s] / top})` }} /></i><b>{data.counts[s]}</b></li>)}</ul></section>
      </div>
      <section className="a-panel"><h2>Recent enquiries</h2>
        {data.recent.length ? <div className="a-table"><table><thead><tr><th>Name</th><th>Interested in</th><th>Status</th><th>Received</th></tr></thead><tbody>{data.recent.map((e) => <tr key={e._id}><td><Link to={`/admin/enquiries?open=${e._id}`}>{e.fullName}</Link></td><td>{e.interestedIn}</td><td><Status value={e.status} /></td><td>{fmtDate(e.createdAt, true)}</td></tr>)}</tbody></table></div> : <Empty>No enquiries yet. They will appear here as soon as someone uses the contact form.</Empty>}
      </section>
    </>
  );
}

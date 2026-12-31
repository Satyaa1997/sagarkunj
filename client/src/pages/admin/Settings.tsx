import { Logo } from '@/components/ui/Logo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { ErrorNote, PageHead } from '@/components/admin/ui';
import { getData, http, mediaSrc } from '@/services/api';
import type { Settings as Data } from '@/types';

const SOCIAL = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['linkedin', 'LinkedIn'], ['youtube', 'YouTube'], ['x', 'X']] as const;
const TRACK = [['ga4Id', 'Google Analytics 4 ID', 'G-XXXXXXX'], ['gtmId', 'Google Tag Manager ID', 'GTM-XXXXXXX'], ['metaPixelId', 'Meta Pixel ID', 'Digits only']] as const;
type Flat = 'companyName' | 'tagline' | 'officeAddress' | 'contactNumber' | 'whatsappNumber' | 'email' | 'businessHours' | 'mapEmbedUrl';

export default function Settings() {
  const client = useQueryClient(), q = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => getData<Data>('/admin/settings') }), [d, setD] = useState<Data | null>(null), [picking, setPicking] = useState(false);
  useEffect(() => { if (q.data) setD(q.data); }, [q.data]);
  const save = useMutation({
    mutationFn: (s: Data) => http.patch('/admin/settings', {
      companyName: s.companyName, tagline: s.tagline, logoUrl: s.logoUrl, officeAddress: s.officeAddress, contactNumber: s.contactNumber, whatsappNumber: s.whatsappNumber, email: s.email, businessHours: s.businessHours, mapEmbedUrl: s.mapEmbedUrl,
      socialLinks: Object.fromEntries(SOCIAL.map(([k]) => [k, s.socialLinks[k] ?? ''])), analyticsSettings: Object.fromEntries(TRACK.map(([k]) => [k, s.analyticsSettings[k] ?? ''])),
    }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'settings'] }); void client.invalidateQueries({ queryKey: ['settings'] }); },
  });
  if (!d) return <><PageHead title="Website Settings" /><ErrorNote error={q.error} /></>;
  const field = (k: Flat, label: string, o: { area?: boolean; type?: string; hint?: string } = {}) => (
    <label className="a-field">{label}{o.area ? <textarea rows={3} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /> : <input type={o.type ?? 'text'} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} />}{o.hint && <small>{o.hint}</small>}</label>);
  // People usually copy the whole <iframe> code from Google Maps; keep only its address.
  const clean = (s: Data): Data => ({ ...s, mapEmbedUrl: (s.mapEmbedUrl.match(/src="([^"]+)"/)?.[1] ?? s.mapEmbedUrl).trim() });
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); const next = clean(d); setD(next); save.mutate(next); }}>
      <PageHead title="Website Settings"><button className="a-btn a-primary" disabled={save.isPending}>Save settings</button></PageHead>
      <ErrorNote error={save.error} />{save.isSuccess && <p className="a-ok" role="status">Settings saved.</p>}
      <p className="a-text">Anything left empty is hidden on the public website. Enter verified details only.</p>
      <fieldset className="a-panel"><legend>Brand</legend>{field('companyName', 'Company name')}{field('tagline', 'Tagline')}
        <div className="a-field">Logo<div className="a-logo">{d.logoUrl ? <img src={mediaSrc(d.logoUrl)} alt="Current logo" /> : <Logo alt="Current logo" sizes="168px" />}</div><div className="a-actions"><button type="button" className="a-btn" onClick={() => setPicking(true)}>Replace logo</button>{d.logoUrl && <button type="button" className="a-btn" onClick={() => setD({ ...d, logoUrl: '' })}>Use the original logo</button>}</div></div></fieldset>
      <fieldset className="a-panel"><legend>Contact details</legend>{field('contactNumber', 'Contact number', { type: 'tel' })}{field('whatsappNumber', 'WhatsApp number', { type: 'tel', hint: 'Include the country code, for example 91 followed by the number' })}{field('email', 'Email', { type: 'email' })}{field('officeAddress', 'Office address', { area: true })}{field('businessHours', 'Business hours', { area: true })}{field('mapEmbedUrl', 'Google Maps', { area: true, hint: 'In Google Maps choose Share, then Embed a map, and paste the code here' })}</fieldset>
      <fieldset className="a-panel"><legend>Social media</legend>{SOCIAL.map(([k, l]) => <label className="a-field" key={k}>{l}<input type="url" placeholder="https://" value={d.socialLinks[k] ?? ''} onChange={(e) => setD({ ...d, socialLinks: { ...d.socialLinks, [k]: e.target.value } })} /></label>)}</fieldset>
      <fieldset className="a-panel"><legend>Analytics</legend><p className="a-text">Tracking starts only after a visitor accepts the cookie notice.</p>{TRACK.map(([k, l, p]) => <label className="a-field" key={k}>{l}<input placeholder={p} value={d.analyticsSettings[k] ?? ''} onChange={(e) => setD({ ...d, analyticsSettings: { ...d.analyticsSettings, [k]: e.target.value.trim() } })} /></label>)}</fieldset>
      {picking && <MediaPicker type="image" onPick={(m) => { setD({ ...d, logoUrl: m.secureUrl }); setPicking(false); }} onClose={() => setPicking(false)} />}
    </form>
  );
}

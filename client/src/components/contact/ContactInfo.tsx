import type { ReactNode } from 'react';
import { useSettings } from '@/hooks/useSite';
import { EmailLink, PhoneLink, SocialLinks, WhatsAppLink } from './links';

export function ContactInfo() {
  const s = useSettings();
  const rows: [string, ReactNode][] = [];
  if (s.officeAddress) rows.push(['Corporate office', <span className="pre">{s.officeAddress}</span>]);
  if (s.contactNumber) rows.push(['Phone', <PhoneLink s={s} />]);
  if (s.whatsappNumber) rows.push(['WhatsApp', <WhatsAppLink s={s} />]);
  if (s.email) rows.push(['Email', <EmailLink s={s} />]);
  if (s.businessHours) rows.push(['Business hours', <span className="pre">{s.businessHours}</span>]);
  return (
    <>
      {rows.length ? <dl className="contact-list">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        : <p className="body">Share a few details in the enquiry form and our team will get back to you.</p>}
      <SocialLinks s={s} />
    </>
  );
}

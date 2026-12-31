import type { ReactNode } from 'react';
import { track } from '@/services/analytics';
import type { Settings } from '@/types';

export const telHref = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`;
export const waHref = (n: string) => `https://wa.me/${n.replace(/\D/g, '')}`;
export const PhoneLink = ({ s, children, className }: { s: Settings; children?: ReactNode; className?: string }) =>
  <a className={className} href={telHref(s.contactNumber)} onClick={() => track('contact_click', { method: 'phone' })}>{children ?? s.contactNumber}</a>;
export const WhatsAppLink = ({ s, children, className }: { s: Settings; children?: ReactNode; className?: string }) =>
  <a className={className} href={waHref(s.whatsappNumber)} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click')}>{children ?? s.whatsappNumber}</a>;
export const EmailLink = ({ s, children, className }: { s: Settings; children?: ReactNode; className?: string }) =>
  <a className={className} href={`mailto:${s.email}`} onClick={() => track('contact_click', { method: 'email' })}>{children ?? s.email}</a>;

const NAMES = { instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube', x: 'X' } as const;
export function SocialLinks({ s }: { s: Settings }) {
  const list = (Object.keys(NAMES) as (keyof typeof NAMES)[]).filter((k) => s.socialLinks[k]);
  return list.length ? <ul className="socials">{list.map((k) => <li key={k}><a href={s.socialLinks[k]} target="_blank" rel="noopener noreferrer">{NAMES[k]}</a></li>)}</ul> : null;
}
export const PhoneIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M6 3h3l2 5-2.5 1.8a12 12 0 0 0 5.700 5.700L16 13l5 2v3a3 3 0 0 1-3.300 3A16 16 0 0 1 3 6.300 3 3 0 0 1 6 3Z" /></svg>;
export const ChatIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3.500 20.500l1.300-4.200A8.500 8.500 0 1 1 8 19.400ZM9 8.500c-.6 3 3.500 7 6.500 6.500l.7-1.700-2-1.200-1 .9c-1-.4-1.900-1.300-2.300-2.300l.9-1-1.100-2Z" /></svg>;

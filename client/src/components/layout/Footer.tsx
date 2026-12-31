import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NAV } from '@/config/content';
import { useReveal } from '@/hooks/useReveal';
import { useSettings } from '@/hooks/useSite';
import { mediaSrc } from '@/services/api';
import { EmailLink, PhoneLink, SocialLinks } from '../contact/links';
import { Logo } from '../ui/Logo';

export function Footer() {
  const s = useSettings(), ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const contact = s.officeAddress || s.contactNumber || s.email;
  return (
    <footer className="footer" ref={ref}>
      <div className="wrap footer-in">
        <div className="footer-brand">
          {s.logoUrl ? <img src={mediaSrc(s.logoUrl)} alt={s.companyName} loading="lazy" /> : <Logo alt={s.companyName} sizes="216px" />}
          <p className="footer-tagline">{s.tagline}</p>
        </div>
        <nav aria-label="Footer"><ul>{NAV.map((n) => <li key={n.to}><Link to={n.to}>{n.label}</Link></li>)}</ul></nav>
        {contact && <address>{s.officeAddress && <p>{s.officeAddress}</p>}{s.contactNumber && <p><PhoneLink s={s} /></p>}{s.email && <p><EmailLink s={s} /></p>}</address>}
        <SocialLinks s={s} />
      </div>
      <p className="footer-word" aria-hidden="true">Sagar Kunj</p>
      <div className="wrap footer-base">
        <p suppressHydrationWarning>© {new Date().getFullYear()} {s.companyName}. All rights reserved.</p>
        <ul><li><Link to="/privacy-policy">Privacy Policy</Link></li><li><Link to="/terms-and-conditions">Terms and Conditions</Link></li><li><Link to="/disclaimer">Disclaimer</Link></li></ul>
      </div>
    </footer>
  );
}

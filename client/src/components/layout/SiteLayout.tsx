import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useReducedMotion, useSettings } from '@/hooks/useSite';
import { readConsent, saveConsent, startAnalytics } from '@/services/analytics';
import { startSmoothScroll } from '@/services/smoothScroll';
import { captureUtm } from '@/utils/utm';
import { ChatIcon, PhoneIcon, PhoneLink, WhatsAppLink } from '../contact/links';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { PageTransition } from './PageTransition';
import { Preloader } from './Preloader';

function QuickContact() {
  const s = useSettings();
  if (!s.whatsappNumber && !s.contactNumber) return null;
  return (
    <div className="quick" role="group" aria-label="Quick contact">
      {s.whatsappNumber && <WhatsAppLink s={s}><ChatIcon /><span className="sr-only">Chat on WhatsApp (opens in a new tab)</span></WhatsAppLink>}
      {s.contactNumber && <PhoneLink s={s}><PhoneIcon /><span className="sr-only">Call {s.contactNumber}</span></PhoneLink>}
    </div>
  );
}

/** Appears only when an administrator has configured a tracking ID. */
function Consent() {
  const { analyticsSettings: ids } = useSettings(), [open, setOpen] = useState(false);
  const any = Boolean(ids.ga4Id || ids.gtmId || ids.metaPixelId);
  useEffect(() => { if (!any) return; startAnalytics(ids); setOpen(readConsent() === null); }, [any, ids]);
  if (!open) return null;
  const answer = (v: 'yes' | 'no') => { saveConsent(v); setOpen(false); startAnalytics(ids); };
  return (
    <section className="consent" aria-label="Cookie choice">
      <p>May we use analytics cookies to understand how this website is used?</p>
      <div><button type="button" onClick={() => answer('no')}>Decline</button><button type="button" onClick={() => answer('yes')}>Accept</button></div>
    </section>
  );
}

const SOLID = new Set(['/', '/privacy-policy', '/terms-and-conditions', '/disclaimer']);
export function SiteLayout() {
  const { pathname } = useLocation(), reduced = useReducedMotion();
  useEffect(() => captureUtm(), []);
  useEffect(() => (reduced ? undefined : startSmoothScroll()), [reduced]);
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Preloader />
      <Navbar solid={SOLID.has(pathname)} />
      <main id="main" tabIndex={-1}><Suspense fallback={<div className="page-wait" />}><PageTransition><Outlet /></PageTransition></Suspense></main>
      <Footer />
      <QuickContact />
      <Consent />
    </>
  );
}

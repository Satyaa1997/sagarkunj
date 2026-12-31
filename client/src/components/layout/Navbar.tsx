import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { NAV } from '@/config/content';
import { BrandMark } from './Brand';
import { MobileMenu } from './MobileMenu';

export function Navbar({ solid }: { solid?: boolean }) {
  const [scrolled, setScrolled] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(scrollY > 40);
    on(); addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  return (
    <header className="navbar" data-solid={solid || scrolled}>
      <div className="wrap navbar-in">
        <Link to="/" aria-label="Sagar Kunj Infra Private Limited, home"><BrandMark /></Link>
        <nav aria-label="Main" className="nav-links"><ul>{NAV.map((n) => <li key={n.to}><NavLink to={n.to} end>{n.label}</NavLink></li>)}</ul></nav>
        <Link to="/contact" className="nav-cta">Get in Touch</Link>
        <button type="button" className="hamburger" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}><i /><i /></button>
      </div>
      <MobileMenu open={open} onClose={close} />
    </header>
  );
}

import { Logo } from '@/components/ui/Logo';
import { Suspense, lazy, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Seo } from '@/components/layout/Seo';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import Login from './Login';

const Dashboard = lazy(() => import('./Dashboard')), Enquiries = lazy(() => import('./Enquiries')), GalleryManager = lazy(() => import('./GalleryManager'));
const ContentManager = lazy(() => import('./ContentManager')), MediaLibrary = lazy(() => import('./MediaLibrary')), Settings = lazy(() => import('./Settings'));

const LINKS = [['', 'Dashboard'], ['enquiries', 'Enquiries'], ['gallery', 'Gallery Management'], ['content', 'Website Content'], ['media', 'Media Library'], ['settings', 'Website Settings']] as const;

function Shell() {
  const { admin, ready, signOut } = useAuth(), [open, setOpen] = useState(false), { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  if (!ready) return <div className="admin a-wait" role="status">Loading</div>;
  if (!admin) return <Login />;
  return (
    <div className="admin a-shell">
      <aside data-open={open}>
        <div className="a-brand"><Logo alt="" sizes="72px" /><span>Sagar Kunj Infra<small>Administration</small></span><button type="button" className="a-menu" aria-expanded={open} aria-controls="a-nav" onClick={() => setOpen((v) => !v)}>Menu</button></div>
        <nav id="a-nav" aria-label="Administration"><ul>{LINKS.filter(([to]) => to !== 'settings' || admin.role === 'admin').map(([to, label]) => <li key={to}><NavLink to={`/admin/${to}`} end={!to}>{label}</NavLink></li>)}</ul>
          <div className="a-user"><a href="/" target="_blank" rel="noreferrer">View website</a><p>{admin.email}</p><button type="button" onClick={() => void signOut()}>Logout</button></div></nav>
      </aside>
      <main><Suspense fallback={<p role="status">Loading</p>}>
        <Routes><Route index element={<Dashboard />} /><Route path="enquiries" element={<Enquiries />} /><Route path="gallery" element={<GalleryManager />} /><Route path="content" element={<ContentManager />} /><Route path="media" element={<MediaLibrary />} />
          <Route path="settings" element={admin.role === 'admin' ? <Settings /> : <Navigate to="/admin" replace />} /><Route path="*" element={<Navigate to="/admin" replace />} /></Routes>
      </Suspense></main>
    </div>
  );
}
export default function AdminApp() { return <AuthProvider><Seo title="Admin | Sagar Kunj Infra" description="" path="/admin" noindex /><Shell /></AuthProvider>; }

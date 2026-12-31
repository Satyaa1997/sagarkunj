import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { SiteLayout } from '@/components/layout/SiteLayout';

const Home = lazy(() => import('@/pages/Home'));
const About = lazy(() => import('@/pages/About'));
const Gallery = lazy(() => import('@/pages/Gallery'));
const Contact = lazy(() => import('@/pages/Contact'));
const Privacy = lazy(() => import('@/pages/Privacy'));
const Terms = lazy(() => import('@/pages/Terms'));
const Disclaimer = lazy(() => import('@/pages/Disclaimer'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const AdminApp = lazy(() => import('@/pages/admin/AdminApp'));
const Capture = import.meta.env.DEV ? lazy(() => import('@/pages/Capture')) : null;

export function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} /><Route path="/about" element={<About />} /><Route path="/gallery" element={<Gallery />} /><Route path="/contact" element={<Contact />} />
        <Route path="/privacy-policy" element={<Privacy />} /><Route path="/terms-and-conditions" element={<Terms />} /><Route path="/disclaimer" element={<Disclaimer />} /><Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/admin/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
      {Capture && <Route path="/__capture" element={<Suspense fallback={null}><Capture /></Suspense>} />}
    </Routes>
  );
}

import { motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollToY } from '@/services/smoothScroll';
import { useReducedMotion } from '@/hooks/useSite';

/** The new page is usable at once; panels only sweep away above it. */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation(), kind = useNavigationType(), reduced = useReducedMotion();
  const first = useRef(pathname), [moved, setMoved] = useState(false);
  useEffect(() => {
    if (first.current === pathname && !moved) return;
    setMoved(true);
    if (kind !== 'POP') scrollToY(0, true);
    document.getElementById('main')?.focus({ preventScroll: true });
    const id = setTimeout(() => ScrollTrigger.refresh(), 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return (
    <>
      {moved && !reduced && (
        <div className="sweep" aria-hidden="true" key={pathname}>
          {[0, 1, 2, 3].map((i) => <motion.i key={i} initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ duration: 0.6, delay: i * 0.05, ease: [0.76, 0, 0.24, 1] }} />)}
        </div>
      )}
      <motion.div key={`p${pathname}`} initial={moved && !reduced ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>{children}</motion.div>
    </>
  );
}

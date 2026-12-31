import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { NAV } from '@/config/content';
import { useReducedMotion, useSettings } from '@/hooks/useSite';
import { useDialog } from '../ui/useDialog';
import { PillarLines } from '../ui/LineArt';

function Panel({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null), reduced = useReducedMotion(), s = useSettings();
  useDialog(ref, true, onClose);
  const t = reduced ? { duration: 0 } : { duration: 0.6, ease: [0.76, 0, 0.24, 1] as const };
  return (
    <motion.div ref={ref} id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="mobile-menu"
      initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ clipPath: 'inset(0% 0% 100% 0%)' }} transition={t}>
      <button type="button" className="menu-close" onClick={onClose} aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="1.4" /></svg></button>
      <nav aria-label="Mobile">
        <ul>
          {NAV.map((n, i) => (
            <li key={n.to}><motion.div initial={reduced ? false : { y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: reduced ? 0 : 0.2 + i * 0.06, duration: 0.5 }}><NavLink to={n.to} end onClick={onClose}>{n.label}</NavLink></motion.div></li>
          ))}
        </ul>
      </nav>
      <p>{s.tagline}</p>
      <PillarLines />
    </motion.div>
  );
}
export const MobileMenu = ({ open, onClose }: { open: boolean; onClose: () => void }) => <AnimatePresence>{open && <Panel onClose={onClose} />}</AnimatePresence>;

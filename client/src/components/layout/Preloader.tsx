import { Logo } from '../ui/Logo';

/** A short brand opening, driven only by CSS. It shows once per visit, never blocks clicks and clears itself without scripts. */
export const Preloader = () => (
  <div className="preloader" aria-hidden="true">
    <svg viewBox="0 0 400 220" fill="none" stroke="currentColor" strokeWidth="1">
      <path pathLength={1} d="M20 200H380" /><path pathLength={1} d="M130 200a70 70 0 0 1 140 0" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = Math.PI * (0.08 + i * 0.14), c = Math.cos(a), s = Math.sin(a); return <path key={i} pathLength={1} d={`M${(200 - c * 88).toFixed(1)} ${(200 - s * 88).toFixed(1)}L${(200 - c * 128).toFixed(1)} ${(200 - s * 128).toFixed(1)}`} />; })}
    </svg>
    <span className="preloader-logo"><Logo alt="" sizes="(max-width: 700px) 52vw, 270px" eager /></span>
  </div>
);

/** Architectural line drawings built from the logo's motifs: rising sun, fluted pillar and waves. Decorative. */
const p = { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 0 } as const;

export function PillarLines({ className = '' }: { className?: string }) {
  const rays = Array.from({ length: 13 }, (_, i) => { const a = (Math.PI * i) / 12, c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 150 : 185; return `M${(300 - c * 98).toFixed(1)} ${(208 - s * 98).toFixed(1)}L${(300 - c * l).toFixed(1)} ${(208 - s * l).toFixed(1)}`; });
  const flutes = [252, 268, 284, 300, 316, 332, 348];
  const waves = [0, 16, 32, 48, 64].map((d) => `M-300 ${640 + d}C-150 ${560 + d} -60 ${700 + d} 90 ${640 + d}S330 ${540 + d} 450 ${620 + d}S700 ${690 + d} 900 ${600 + d}`);
  return (
    <svg className={`line-art ${className}`} viewBox="-300 0 1200 720" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true" data-reveal="draw">
      <path {...p} d="M218 208a82 82 0 0 1 164 0Z" />
      {rays.map((d) => <path {...p} key={d} d={d} />)}
      <path {...p} d="M205 214H395V232H205ZM218 232H382L370 256H230Z" />
      {flutes.map((x) => <path {...p} key={x} d={`M${x} 256V${640 - Math.abs(x - 300) * 0.3}`} />)}
      <path {...p} d="M240 256V636M360 256V612" />
      {waves.map((d) => <path {...p} key={d} d={d} />)}
    </svg>
  );
}

export function Skyline({ className = '' }: { className?: string }) {
  return (
    <svg className={`line-art ${className}`} viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true" data-reveal="draw">
      <path {...p} d="M0 199H1440" />
      <path {...p} d="M60 199V110H200V199M60 132H200M60 154H200M60 176H200M95 110V199M130 110V199M165 110V199" />
      <path {...p} d="M240 199V60H330V199M240 60L285 34L330 60M258 74V199M276 74V199M294 74V199M312 74V199" />
      <path {...p} d="M372 199V128H560V199M352 128H580M372 150H560M420 150V199M466 150V199M512 150V199" />
      <path {...p} d="M620 199V88M650 199V88M680 199V88M710 199V88M740 199V88M770 199V88M800 199V88M604 88H816V74H604ZM628 74H792V62H628Z" />
      <path {...p} d="M670 62a40 40 0 0 1 80 0M710 14V4M676 27L669 19M744 27L751 19M656 46L645 42M764 46L775 42" />
      <path {...p} d="M860 199V120H1040V199M840 120H1060M860 144H1040M905 144V199M950 144V199M995 144V199" />
      <path {...p} d="M1090 199V44H1170V199M1090 70H1170M1090 96H1170M1090 122H1170M1090 148H1170M1090 174H1170M1130 44V199" />
      <path {...p} d="M1210 199V100H1390V199M1210 100L1390 78V100M1246 96V199M1282 91V199M1318 87V199M1354 82V199" />
    </svg>
  );
}

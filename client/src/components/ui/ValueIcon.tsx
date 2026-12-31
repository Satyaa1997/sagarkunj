/** Thin-line icons drawn from building elements, one per core value. */
const PATHS = [
  'M8 54H56M12 54V26M52 54V26M12 26a20 20 0 0 1 40 0M20 54V26a12 12 0 0 1 24 0V54M32 6V14',            // arch: integrity
  'M14 14H50M18 14V20H46V14M22 20V48M28 20V48M36 20V48M42 20V48M18 48H46V54H18ZM10 54H54',               // column: excellence
  'M10 54V30L32 10L54 30V54ZM10 30H54M32 10V54M21 20V54M43 20V54M10 42H54',                               // folded facade: innovation
  'M8 46H56M8 46V54M56 46V54M8 46C18 20 46 20 56 46M20 46V31M32 46V27M44 46V31',                          // bridge: trust
  'M8 52H56M32 52V24M32 34C20 34 16 26 16 16C28 16 32 24 32 34ZM32 28C32 18 38 12 48 12C48 22 42 28 32 28Z', // planting: responsibility
  'M8 54H56V44H8ZM14 44H50V34H14ZM20 34H44V24H20ZM26 24H38V14H26Z',                                       // foundation: commitment
];
export const ValueIcon = ({ index }: { index: number }) => (
  <svg viewBox="0 0 64 64" className="value-icon" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true" data-reveal="draw"><path d={PATHS[index % PATHS.length]} pathLength={1} strokeDasharray={1} /></svg>
);

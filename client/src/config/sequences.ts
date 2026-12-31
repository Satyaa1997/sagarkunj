/** Scroll-driven frame sequences, rendered by scripts/sequences.mjs. `small` has a version for phones, `tall` is the frame count of a separate portrait one. */
export const SEQUENCES = {
  arrival: { frames: 200, small: false, tall: 110 },
  hall: { frames: 120, small: false, tall: 80 },
} as const;
export type SequenceName = keyof typeof SEQUENCES;

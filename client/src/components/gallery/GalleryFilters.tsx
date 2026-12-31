import { motion } from 'motion/react';
import { CATEGORIES } from '@/config/content';

export function GalleryFilters({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="filters" role="group" aria-label="Filter by category">
      {['All', ...CATEGORIES].map((c) => (
        <button type="button" key={c} aria-pressed={value === c} onClick={() => onChange(c)}>{c}{value === c && <motion.i layoutId="filter" transition={{ duration: 0.35 }} />}</button>
      ))}
    </div>
  );
}

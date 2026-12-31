/** Licensed reference photographs in public/images/photos (sources: docs/PHOTO-CREDITS.md). They never show a company project, and say so. */
export type PhotoName = 'balconies' | 'courtyard-house' | 'crane-dawn' | 'daylight-room' | 'drawing-hands' | 'facade-lines' | 'garden-night' | 'plan-tools' | 'river-pavilion' | 'rumi-darwaza' | 'timber-house';

export const Photo = ({ name, alt, sizes = '100vw', className }: { name: PhotoName; alt: string; sizes?: string; className?: string }) => (
  <img className={className} src={`/images/photos/${name}-900.webp`} srcSet={`/images/photos/${name}-900.webp 900w, /images/photos/${name}.webp 1920w`} sizes={sizes} alt={alt} loading="lazy" decoding="async" />
);

export const PHOTO_LABEL = 'Reference photo';

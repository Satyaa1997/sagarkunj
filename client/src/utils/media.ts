import type { GalleryItem } from '@/types';

/** What a picture is, said openly: a stock photograph, an illustration, or (only when an administrator confirms it) a real project. */
export const mediaLabel = (g: Pick<GalleryItem, 'isConceptual' | 'mediaUrl' | 'category'>) =>
  !g.isConceptual ? g.category : g.mediaUrl.startsWith('/images/photos/') ? 'Reference photo' : g.category === 'Architecture' ? 'Architectural Concept' : 'Illustrative Visualization';

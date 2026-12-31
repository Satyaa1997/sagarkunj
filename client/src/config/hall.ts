import type { PhotoName } from '@/components/ui/Photo';

/** The pictures on the walls of the 3D gallery hall, in walking order. The last one hangs on the end wall. `p` is the point of the walk at which it is looked at. */
export const HALL_PICTURES: { photo: PhotoName; title: string; side: -1 | 0 | 1; ratio: number; p: number }[] = [
  { photo: 'balconies', title: 'Evening Balconies', side: -1, ratio: 1.5, p: 0.2 },
  { photo: 'daylight-room', title: 'A Room Full of Daylight', side: 1, ratio: 1.5, p: 0.32 },
  { photo: 'rumi-darwaza', title: 'Rumi Darwaza, Lucknow', side: -1, ratio: 1.333, p: 0.44 },
  { photo: 'plan-tools', title: 'The Working Plan', side: 1, ratio: 1.486, p: 0.56 },
  { photo: 'river-pavilion', title: 'Pavilion on the Water', side: -1, ratio: 1.5, p: 0.68 },
  { photo: 'garden-night', title: 'Garden After Dark', side: 1, ratio: 1.5, p: 0.8 },
  { photo: 'courtyard-house', title: 'Timber and Glass', side: 0, ratio: 1.778, p: 0.97 },
];

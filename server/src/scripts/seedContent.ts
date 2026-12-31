import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { Gallery, WebsiteSettings } from '../models/index.js';

/**
 * Adds the pictures that ship with the site: licensed stock photographs for reference, and renders of the
 * site's own 3D model. None of them shows a company project, so all are marked as conceptual.
 */
const photo = (file: string, title: string, category: string, altText: string, height: number, by: string, isFeatured = false) => ({
  title, category, altText, width: 1920, height, isFeatured, mediaType: 'image' as const,
  mediaUrl: `/images/photos/${file}.webp`, thumbnailUrl: `/images/photos/${file}-900.webp`,
  description: `Shown for reference. It is not a project of Sagar Kunj Infra. Photo: ${by} on Unsplash.`,
});
const render = (file: string, title: string, altText: string) => ({
  title, category: '3D Visuals', altText, width: 1600, height: 900, isFeatured: false, mediaType: 'image' as const,
  mediaUrl: `/images/concepts/${file}.webp`, thumbnailUrl: `/images/concepts/${file}-900.webp`,
  description: 'A computer-generated design study. It does not show a completed development.',
});

const items = [
  photo('courtyard-house', 'Timber and Glass', 'Architecture', 'A house of timber and glass opening onto a lawn', 1080, 'Alef Morais', true),
  photo('balconies', 'Evening Balconies', 'Architecture', 'Balconies of an apartment building against a pink evening sky', 1282, 'Tobias Wilden', true),
  photo('daylight-room', 'A Room Full of Daylight', 'Architecture', 'A bright living room with a tall window and a stone fireplace', 1280, 'Zac Gudakov', true),
  photo('rumi-darwaza', 'Rumi Darwaza, Lucknow', 'Architecture', 'The Rumi Darwaza gateway in Lucknow under a blue sky', 1440, 'Sourabh Pandey', true),
  photo('river-pavilion', 'Pavilion on the Water', 'Landscapes', 'A red sandstone pavilion at the end of a bridge over a lake in Lucknow', 1280, 'Sushant Chitransh', true),
  photo('plan-tools', 'The Working Plan', 'Master Planning', 'A floor plan with pencils, a scale and drawing tools on it', 1292, 'Lucas Kepner', true),
  photo('timber-house', 'Carved Timber Front', 'Architecture', 'A house with a carved timber upper floor above a stone wall', 822, 'Alef Morais', true),
  photo('garden-night', 'Garden After Dark', 'Landscapes', 'A stone house at night, lit from inside, behind a lawn and a palm', 1280, 'Lissete Laverde'),
  photo('drawing-hands', 'First Lines', 'Master Planning', 'Hands drawing a plan with a pencil and a wooden ruler', 1080, 'Daniel McCullough'),
  photo('facade-lines', 'Folded Facade', 'Architecture', 'Angled balconies crossing the front of a modern building', 1280, 'Anders Jildén'),
  photo('crane-dawn', 'Work at Dawn', 'Master Planning', 'A tower crane above rooftops at dawn', 1280, 'Julian Gojani'),
  render('glass-pavilion', 'The Glass Entrance', 'Illustration of a glass and timber building in the evening with its lights on'),
  render('reception', 'The Reception', 'Illustration of a reception hall with timber walls and a marble desk'),
  render('work-hall', 'The Work Hall', 'Illustration of a hall with timber screens and a herringbone floor'),
  render('boardroom', 'The Boardroom', 'Illustration of a boardroom with a long marble table and hanging brass lamps'),
  {
    title: 'Walk Through the Building', category: 'Videos', mediaType: 'video' as const, width: 1280, height: 720, isFeatured: false,
    mediaUrl: '/videos/walkthrough.mp4', thumbnailUrl: '/images/concepts/glass-pavilion-900.webp',
    altText: 'Illustrated walk from the street through the entrance and the hall to a boardroom', description: 'A short computer-generated camera study. It does not show a completed development.',
  },
];

await connectDatabase();
await WebsiteSettings.updateOne({ key: 'site' }, { $setOnInsert: { key: 'site' } }, { upsert: true, setDefaultsOnInsert: true });
let added = 0;
for (const [displayOrder, item] of items.entries()) {
  const r = await Gallery.updateOne({ mediaUrl: item.mediaUrl }, { $setOnInsert: { ...item, displayOrder, isConceptual: true, isPublished: true } }, { upsert: true });
  added += r.upsertedCount;
}
console.log(`${added} conceptual gallery items added, ${items.length - added} already present.`);
await disconnectDatabase();
process.exit(0);

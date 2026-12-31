import { useSettings } from '@/hooks/useSite';
import { Heading } from '../ui';

/** Rendered only after an administrator has saved a Google Maps embed address. */
export function LocationMap() {
  const { mapEmbedUrl, officeAddress } = useSettings();
  if (!mapEmbedUrl.startsWith('https://www.google.com/maps/embed')) return null;
  return <section className="location ivory" aria-labelledby="location-title"><div className="wrap"><Heading id="location-title" text="Location" />{officeAddress && <p className="body pre">{officeAddress}</p>}<iframe src={mapEmbedUrl} title="Map showing our office" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></div></section>;
}

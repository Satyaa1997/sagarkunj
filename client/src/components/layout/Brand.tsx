import { useSettings } from '@/hooks/useSite';
import { mediaSrc } from '@/services/api';
import { Logo } from '../ui/Logo';

/** The logo hangs from the top edge at a readable size, and shrinks to the bar's height after scrolling. */
export function BrandMark() {
  const { logoUrl, companyName } = useSettings();
  if (logoUrl) return <img src={mediaSrc(logoUrl)} alt={companyName} className="brand-custom" />;
  return <span className="brand"><Logo alt={companyName} sizes="132px" eager /></span>;
}

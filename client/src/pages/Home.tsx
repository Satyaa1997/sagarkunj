import { BrandIntro } from '@/components/home/BrandIntro';
import { ContactCTA } from '@/components/home/ContactCTA';
import { Experience } from '@/components/home/Experience';
import { GalleryPreview } from '@/components/home/GalleryPreview';
import { Hero } from '@/components/home/Hero';
import { OurApproach } from '@/components/home/OurApproach';
import { Seo } from '@/components/layout/Seo';
import { usePageContent } from '@/hooks/useSite';

export default function Home() {
  const { t, seo } = usePageContent('home');
  return (
    <>
      <Seo {...seo} />
      <Hero t={t} /><BrandIntro t={t} /><OurApproach t={t} /><Experience t={t} /><GalleryPreview t={t} />
      <ContactCTA heading={t('cta.heading')} text={t('cta.description')} button={t('cta.button')} />
    </>
  );
}

import { SplitOpen } from '../motion/SplitOpen';

export const Experience = ({ t }: { t: (k: string) => string }) => (
  <SplitOpen id="experience-title" heading={t('experience.heading')} text={t('experience.description')} photo="garden-night" alt="A stone house at night, lit from inside, behind a lawn and a palm" />
);

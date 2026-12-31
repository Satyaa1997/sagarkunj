export type PageSlug = 'home' | 'about' | 'gallery' | 'contact';

/**
 * The supplied copy. Everything here can be edited in Admin > Website Content;
 * what an administrator publishes there replaces the matching key.
 */
export const defaultContent: Record<PageSlug, Record<string, string>> = {
  home: {
    'hero.eyebrow': 'Sagar Kunj Infra Private Limited',
    'hero.heading': 'Beyond Spaces.\nTowards Tomorrow.',
    'hero.description': 'Creating meaningful spaces, inspiring lifestyles and building a vision for tomorrow.',
    'hero.primaryCta': 'Explore Our World',
    'hero.secondaryCta': 'Get in Touch',
    'hero.stop1.eyebrow': 'Stop 01: The entrance',
    'hero.stop1.heading': 'Made to Welcome.',
    'hero.stop1.text': 'Glass, timber and warm light draw you in from the street.',
    'hero.stop2.eyebrow': 'Stop 02: The lobby',
    'hero.stop2.heading': 'Step Into Tomorrow.',
    'hero.stop2.text': 'Light, height and natural materials, considered together.',
    'hero.stop3.eyebrow': 'Stop 03: The boardroom',
    'hero.stop3.heading': 'Where Ideas Meet.',
    'hero.stop3.text': 'Spaces shaped around the people who will use them.',
    'intro.eyebrow': 'Welcome to Sagar Kunj',
    'intro.heading': 'A New Horizon in Real Estate.',
    'intro.description': 'Sagar Kunj Infra Private Limited is driven by a vision to redefine real estate through thoughtful planning, contemporary architecture and purposeful development.\n\nWe believe every space holds the potential to inspire a better way of living.',
    'intro.cta': 'Discover Our Story',
    'approach.eyebrow': 'The way we think',
    'approach.heading': 'From Vision to Reality.',
    'approach.description': 'Every meaningful development begins with a clear vision, thoughtful planning and attention to detail.',
    'approach.principle1.title': 'Thoughtful Planning',
    'approach.principle1.text': 'Every space begins with purpose.',
    'approach.principle2.title': 'Architectural Excellence',
    'approach.principle2.text': 'Design that enhances everyday experiences.',
    'approach.principle3.title': 'Commitment to Quality',
    'approach.principle3.text': 'Attention to detail at every stage.',
    'approach.principle4.title': 'Responsible Development',
    'approach.principle4.text': 'Creating with tomorrow in mind.',
    'approach.principle5.title': 'Customer-Centric Approach',
    'approach.principle5.text': 'People at the heart of every decision.',
    'experience.heading': 'Great Spaces Begin With Great Vision.',
    'experience.description': 'We envision a future where architecture, thoughtful planning and human aspirations come together.',
    'gallery.eyebrow': 'Visual perspectives',
    'gallery.heading': 'Ideas That Take Shape.',
    'gallery.description': 'Explore architectural expressions, thoughtful designs and the possibilities of modern development.',
    'gallery.cta': 'Explore Gallery',
    'cta.heading': 'Your Future Begins With a Vision.',
    'cta.description': 'Discover new possibilities with Sagar Kunj Infra.',
    'cta.button': 'Connect With Us',
  },
  about: {
    'hero.eyebrow': 'Our story',
    'hero.heading': 'Building With Purpose.\nGrowing With Vision.',
    'hero.description': 'A progressive vision for creating meaningful spaces and shaping better environments.',
    'company.heading': 'The Vision Behind the Spaces.',
    'company.description': 'Sagar Kunj Infra Pvt. Ltd., registered under the Companies Act, 1956, was incorporated with a vision to excel. Its main object is property development and the construction of apartments, commercial complexes and residential housing projects, in response to the growing need for quality housing and commercial space in the metropolitan city of Lucknow.\n\nSince then the group has grown to be among the leading real estate developers of Lucknow, serving the needs of discerning customers. The company has residential housing projects in Lucknow and offers a comprehensive list of residential investments in the best places of Lucknow and other districts.\n\nOur philosophy brings together thoughtful planning, modern design and a commitment to excellence. We aspire to create developments that reflect evolving lifestyles while delivering enduring value.',
    'philosophy.heading': 'More Than Structures.\nMeaningful Spaces.',
    'philosophy.description': 'We believe that the value of real estate extends beyond physical structures. It lies in the experiences, opportunities and possibilities that thoughtfully designed environments can create.\n\nOur approach is guided by a vision of purposeful development, contemporary design and long-term value.',
    'vision.heading': 'Our Vision',
    'vision.description': 'To become a trusted name in real estate by creating thoughtfully designed spaces that inspire growth, enrich lives and contribute to a better tomorrow.',
    'mission.heading': 'Our Mission',
    'mission.description': 'To transform aspirations into meaningful developments through innovative thinking, responsible planning, quality and transparency.',
    'values.heading': 'What Defines Us.',
    'values.value1.title': 'Integrity',
    'values.value1.text': 'Building relationships through honesty and transparency.',
    'values.value2.title': 'Excellence',
    'values.value2.text': 'Striving for quality in every detail.',
    'values.value3.title': 'Innovation',
    'values.value3.text': 'Exploring better ways to design and develop.',
    'values.value4.title': 'Trust',
    'values.value4.text': 'Creating confidence through responsible commitments.',
    'values.value5.title': 'Responsibility',
    'values.value5.text': 'Considering the long-term impact of every decision.',
    'values.value6.title': 'Commitment',
    'values.value6.text': 'Staying focused on meaningful outcomes.',
    'closing.heading': 'Creating Today.\nEnvisioning Tomorrow.',
    'closing.description': 'Our ambition is to contribute to a future defined by thoughtful spaces, meaningful experiences and enduring value.',
    'closing.button': 'Connect With Us',
  },
  gallery: {
    'hero.eyebrow': 'Our visual world',
    'hero.heading': 'A Glimpse Into Our World.',
    'hero.description': 'Explore architecture, design and the possibilities of thoughtfully developed spaces.',
  },
  contact: {
    'hero.eyebrow': "Let's connect",
    'hero.heading': "Let's Build Tomorrow, Together.",
    'hero.description': 'Whether you are exploring real estate opportunities or looking to connect with our team, we would love to hear from you.',
    'info.heading': 'Get in Touch.',
    'form.heading': 'Send Us an Enquiry.',
    'form.button': 'Submit Enquiry',
  },
};

export const defaultSeo: Record<PageSlug, { path: string; title: string; description: string }> = {
  home: {
    path: '/', title: 'Sagar Kunj Infra Private Limited | Beyond Spaces. Towards Tomorrow.',
    description: 'Discover Sagar Kunj Infra Private Limited, a real estate brand with a vision for thoughtful planning, contemporary architecture and meaningful development.',
  },
  about: {
    path: '/about', title: 'About Us | Sagar Kunj Infra Private Limited',
    description: 'The vision, mission and values that guide Sagar Kunj Infra Private Limited: thoughtful planning, modern design and a commitment to excellence.',
  },
  gallery: {
    path: '/gallery', title: 'Architectural Gallery | Sagar Kunj Infra Private Limited',
    description: 'Architectural concepts, master planning studies, landscapes and 3D visualizations from Sagar Kunj Infra Private Limited.',
  },
  contact: {
    path: '/contact', title: 'Contact Us | Sagar Kunj Infra Private Limited',
    description: 'Send an enquiry to Sagar Kunj Infra Private Limited about residential property, commercial property or investment opportunities.',
  },
};

export const legalSeo = {
  '/privacy-policy': { title: 'Privacy Policy | Sagar Kunj Infra Private Limited', description: 'How Sagar Kunj Infra Private Limited handles information sent through this website.' },
  '/terms-and-conditions': { title: 'Terms and Conditions | Sagar Kunj Infra Private Limited', description: 'The terms that apply to the use of the Sagar Kunj Infra Private Limited website.' },
  '/disclaimer': { title: 'Disclaimer | Sagar Kunj Infra Private Limited', description: 'Important information about the illustrative content on the Sagar Kunj Infra Private Limited website.' },
} as const;

export const COMPANY = 'Sagar Kunj Infra Private Limited';
export const TAGLINE = 'Beyond Spaces. Towards Tomorrow.';
export const NAV = [
  { to: '/', label: 'Home' }, { to: '/about', label: 'About Us' }, { to: '/gallery', label: 'Gallery' }, { to: '/contact', label: 'Contact Us' },
] as const;
export const INTERESTS = ['Residential Property', 'Commercial Property', 'Investment Opportunities', 'General Enquiry'] as const;
export const CATEGORIES = ['Architecture', 'Master Planning', 'Landscapes', '3D Visuals', 'Videos'] as const;

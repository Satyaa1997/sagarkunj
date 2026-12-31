import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContactForm } from '@/components/contact/ContactForm';
import { ContactInfo } from '@/components/contact/ContactInfo';
import { LocationMap } from '@/components/contact/LocationMap';
import { Lightbox } from '@/components/gallery/Lightbox';
import { Navbar } from '@/components/layout/Navbar';
import { SceneFrame } from '@/components/three/SceneFrame';
import { http } from '@/services/api';
import type { GalleryItem } from '@/types';
import { captureUtm, readUtm } from '@/utils/utm';

const wrap = (ui: ReactNode, seed?: [unknown[], unknown]) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (seed) client.setQueryData(seed[0], seed[1]);
  return render(<QueryClientProvider client={client}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);
};
const item = (n: number, x: Partial<GalleryItem> = {}): GalleryItem => ({ _id: String(n), title: `Item ${n}`, description: '', category: 'Landscapes', mediaType: 'image', mediaUrl: '/a.webp', thumbnailUrl: '', altText: `alt ${n}`, isConceptual: true, isFeatured: false, isPublished: true, displayOrder: n, ...x });

beforeEach(() => { vi.restoreAllMocks(); sessionStorage.clear(); vi.spyOn(http, 'get').mockRejectedValue(new Error('offline')); });

describe('enquiry form', () => {
  const fill = async () => {
    const u = userEvent.setup();
    await u.type(screen.getByLabelText('Full Name'), 'Test Person'); await u.type(screen.getByLabelText('Mobile Number'), '+91 90000 00000'); await u.type(screen.getByLabelText('Email Address'), 'person@example.test');
    await u.selectOptions(screen.getByLabelText('Interested In'), 'General Enquiry'); await u.click(screen.getByRole('checkbox')); return u;
  };
  it('explains what is missing and sends nothing', async () => {
    const post = vi.spyOn(http, 'post'); wrap(<ContactForm button="Submit Enquiry" />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit Enquiry' }));
    expect(await screen.findByText('Enter your full name')).toBeInTheDocument();
    expect(screen.getByText(/Please agree/)).toBeInTheDocument(); expect(screen.getByLabelText('Full Name')).toHaveAttribute('aria-invalid', 'true'); expect(post).not.toHaveBeenCalled();
  });
  it('confirms only after the server accepts, and sends campaign data', async () => {
    captureUtm('?utm_source=google&utm_campaign=launch');
    let answer!: (v: unknown) => void; const post = vi.spyOn(http, 'post').mockReturnValue(new Promise((r) => { answer = r; }));
    wrap(<ContactForm button="Submit Enquiry" />); const u = await fill(); await u.click(screen.getByRole('button', { name: 'Submit Enquiry' }));
    await waitFor(() => expect(post).toHaveBeenCalled()); expect(screen.queryByText(/has been received/)).toBeNull();
    expect(post.mock.calls[0]![1]).toMatchObject({ utmSource: 'google', utmCampaign: 'launch', consent: true });
    answer({ data: { data: { message: 'Your enquiry has been received.' } } }); expect(await screen.findByText(/has been received/)).toBeInTheDocument();
  });
  it('shows an error and keeps the text when sending fails', async () => {
    vi.spyOn(http, 'post').mockRejectedValue(new Error('down')); wrap(<ContactForm button="Submit Enquiry" />); const u = await fill(); await u.click(screen.getByRole('button', { name: 'Submit Enquiry' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/went wrong/)); expect(screen.getByLabelText('Full Name')).toHaveValue('Test Person');
  });
});

describe('contact details', () => {
  it('shows nothing that has not been configured', () => {
    const { container } = wrap(<><ContactInfo /><LocationMap /></>);
    expect(container.querySelector('a[href^="tel:"], a[href^="mailto:"], a[href*="wa.me"], iframe')).toBeNull();
  });
  it('shows configured details and refuses other map addresses', () => {
    const { container } = wrap(<><ContactInfo /><LocationMap /></>, [['settings'], { contactNumber: '+91 90000 00000', whatsappNumber: '+91 90000 00000', mapEmbedUrl: 'https://evil.test' }]);
    expect(container.querySelector('a[href="tel:+919000000000"]')).toBeInTheDocument(); expect(container.querySelector('a[href="https://wa.me/919000000000"]')).toBeInTheDocument(); expect(container.querySelector('iframe')).toBeNull();
  });
});

describe('lightbox', () => {
  it('moves with the arrow keys, labels concepts and closes with Escape', async () => {
    const onIndex = vi.fn(), onClose = vi.fn(); wrap(<Lightbox items={[item(1), item(2), item(3)]} index={0} onIndex={onIndex} onClose={onClose} />); const u = userEvent.setup();
    expect(within(screen.getByRole('dialog')).getByText(/Illustrative Visualization/)).toBeInTheDocument();
    await u.keyboard('{ArrowRight}'); expect(onIndex).toHaveBeenLastCalledWith(1); await u.keyboard('{ArrowLeft}'); expect(onIndex).toHaveBeenLastCalledWith(2);
    await u.keyboard('{Escape}'); expect(onClose).toHaveBeenCalled();
  });
  it('plays videos with controls', () => { wrap(<Lightbox items={[item(1, { mediaType: 'video', mediaUrl: '/v.mp4' })]} index={0} onIndex={() => {}} onClose={() => {}} />); expect(document.querySelector('video[controls]')).toBeInTheDocument(); });
});

describe('navigation', () => {
  it('has exactly the four public links', () => { wrap(<Navbar />); expect(within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link').map((l) => l.textContent)).toEqual(['Home', 'About Us', 'Gallery', 'Contact Us']); });
  it('traps focus in the mobile menu and returns it on close', async () => {
    wrap(<Navbar />); const u = userEvent.setup(), burger = screen.getByRole('button', { name: 'Open menu' }); await u.click(burger);
    const dialog = screen.getByRole('dialog', { name: 'Menu' }); for (let i = 0; i < 8; i++) { await u.tab(); expect(dialog).toContainElement(document.activeElement as HTMLElement); }
    await u.keyboard('{Escape}'); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); expect(burger).toHaveFocus();
  });
});

describe('3D fallback and attribution', () => {
  it('shows the still image when 3D is unavailable', () => { const { container } = wrap(<SceneFrame scene="hero" still="entrance" alt="A residence" />); expect(screen.getByAltText('A residence')).toBeInTheDocument(); expect(container.querySelector('canvas')).toBeNull(); });
  it('keeps the campaign when later pages have none', () => { captureUtm('?utm_source=meta'); captureUtm(''); expect(readUtm()).toEqual({ utmSource: 'meta' }); });
});

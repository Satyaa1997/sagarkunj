import { expect, test, type Page } from '@playwright/test';

const PAGES = ['/', '/about', '/gallery', '/contact', '/privacy-policy', '/terms-and-conditions', '/disclaimer'];
const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390, 360];
/** Scenes have their own test; everything else uses the still images and stays fast. */
const flat = (p: string) => `${p}?3d=off`;

function watch(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  return errors;
}

test('every page loads cleanly, with its own title and one main heading', async ({ page }) => {
  const errors = watch(page), titles = new Set<string>();
  for (const p of PAGES) {
    await page.goto(flat(p)); await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toHaveCount(1); titles.add(await page.title());
  }
  expect(titles.size).toBe(PAGES.length); expect(errors).toEqual([]);
});

test('nothing scrolls sideways at any supported width', async ({ page }) => {
  const bad: string[] = [];
  for (const p of ['/', '/about', '/gallery', '/contact']) {
    await page.goto(flat(p));
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) bad.push(`${p} at ${width}: ${over}px`);
    }
  }
  expect(bad).toEqual([]);
});

test('text and metadata are in the HTML itself', async ({ request }) => {
  const html = await (await request.get('/about')).text();
  // No part of the page may depend on an inline script: the production security policy blocks those.
  expect(html).not.toContain('$RC'); expect(html).not.toMatch(/<div hidden/);
  expect(html).toContain('data-route="/about"'); expect(html).toMatch(/<h1[\s>]/); expect(html).toContain('application/ld+json'); expect(html.match(/<title>/g)).toHaveLength(1);
});

test('internal links lead somewhere', async ({ page }) => {
  const known = new Set(PAGES);
  for (const p of PAGES) {
    await page.goto(flat(p));
    for (const href of await page.locator('a[href^="/"]').evaluateAll((els) => els.map((a) => new URL((a as HTMLAnchorElement).href).pathname))) expect(known, `${p} links to ${href}`).toContain(href);
    expect(await page.locator('a[href="#"], a[href=""]').count()).toBe(0);
  }
});

test('an unknown address shows the not found page', async ({ page }) => { await page.goto(flat('/no-such-page')); await expect(page.locator('h1')).toContainText(/not found|does not exist|find/i); });

test('the gallery filters and the lightbox work from the keyboard', async ({ page }) => {
  await page.goto(flat('/gallery'));
  const open = page.getByRole('button', { name: /^Open / }); await expect(open.first()).toBeVisible(); const all = await open.count();
  await page.getByRole('group', { name: 'Filter by category' }).getByRole('button', { name: 'Videos' }).click();
  await expect.poll(() => open.count()).toBeLessThan(all);
  await open.first().focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('dialog').locator('video')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(open.first()).toBeFocused();
});

test('the menu works on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(flat('/'));
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'About Us' }).click();
  await expect(page).toHaveURL(/\/about/); await expect(page.getByRole('dialog', { name: 'Menu' })).toHaveCount(0);
});

test('an enquiry reaches the administrator, who can update, export and delete it', async ({ page }) => {
  await page.goto('/contact?3d=off&utm_source=e2e');
  await page.getByLabel('Full Name').fill('Playwright Visitor'); await page.getByLabel('Mobile Number').fill('+91 90000 00000'); await page.getByLabel('Email Address').fill('visitor@example.test');
  await page.getByLabel('Interested In').selectOption({ index: 1 }); await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Submit Enquiry' }).click(); await expect(page.locator('.form-done')).toBeVisible();

  await page.goto('/admin/enquiries'); await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByLabel('Email').fill(process.env.E2E_EMAIL!); await page.getByLabel('Password').fill('wrong-password-here'); await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD!); await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'Playwright Visitor' }).click();
  const dialog = page.getByRole('dialog'); await expect(dialog).toContainText('e2e');
  await dialog.getByLabel('Status').selectOption('Qualified'); await dialog.getByLabel('Internal notes').fill('Called back'); await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('td .a-status')).toHaveText('Qualified');
  const download = page.waitForEvent('download'); await page.getByRole('button', { name: 'Export CSV' }).click(); expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  await page.getByRole('button', { name: 'Playwright Visitor' }).click(); await dialog.getByRole('button', { name: 'Delete' }).click(); await dialog.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No enquiries match these filters.')).toBeVisible();
  await page.getByRole('button', { name: 'Logout' }).click(); await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('settings and published text appear on the website', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/admin'); await page.getByLabel('Email').fill(process.env.E2E_EMAIL!); await page.getByLabel('Password').fill(process.env.E2E_PASSWORD!); await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Website Settings' }).click(); await page.getByLabel('Contact number').fill('+91 90000 00000'); await page.getByRole('button', { name: 'Save settings' }).click(); await expect(page.getByText('Settings saved.')).toBeVisible();
  await page.getByRole('link', { name: 'Website Content' }).click(); await page.getByRole('button', { name: 'Contact Us', exact: true }).click();
  const first = page.locator('fieldset input').first(); await first.fill('Edited heading'); await page.getByRole('button', { name: 'Publish' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Publish' }).click(); await expect(page.getByText('Saved.')).toBeVisible();
  await page.goto(flat('/contact')); await expect(page.getByText('Edited heading').first()).toBeVisible(); await expect(page.locator('main a[href="tel:+919000000000"]').first()).toBeVisible(); expect(errors).toEqual([]);
});

test('reduced motion shows still images and no canvas', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(); await page.goto('/'); await page.waitForLoadState('networkidle');
  await expect(page.locator('.hero img').first()).toBeVisible(); expect(await page.locator('canvas').count()).toBe(0); await page.context().close();
});

test('the hero walk changes its words with scrolling, and hidden stops cannot be focused', async ({ page }) => {
  await page.goto('/?3d=off');
  const go = (v: number) => page.evaluate((p) => { const e = document.querySelector<HTMLElement>('.hero')!; scrollTo({ top: p * (e.offsetHeight - 2 * innerHeight), behavior: 'instant' }); }, v);
  const stops = page.locator('.hero-stop');
  // Exactly one text is shown; the others are transparent and inert, so neither the keyboard nor a screen reader reaches them.
  const only = async (n: number) => { await expect.poll(() => stops.evaluateAll((l) => l.map((e) => `${(e as HTMLElement).inert ? 'inert' : 'open'} ${Math.round(Number(getComputedStyle(e).opacity))}`))).toEqual([0, 1, 2, 3].map((i) => (i === n ? 'open 1' : 'inert 0'))); };
  await only(0); await go(0.4); await only(1);
  await go(1); await only(3); await expect(stops.nth(3).getByRole('link', { name: 'Get in Touch' })).toBeVisible();
  await go(0); await only(0);
});

test('the Home sections move with scrolling: panels cover one another, the picture opens, the cards slide', async ({ page }) => {
  await page.goto('/');
  const go = (sel: string, v: number) => page.evaluate(([q, p]) => { const e = document.querySelector<HTMLElement>(q as string)!; scrollTo({ top: e.getBoundingClientRect().top + scrollY + (p as number) * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [sel, v] as const);
  await go('.panels', 1); const panels = page.locator('.panels > li');
  await expect(panels).toHaveCount(5); await expect(panels.nth(4).locator('h3')).toBeInViewport(); await expect(panels.nth(0).locator('.panel')).toHaveCSS('visibility', 'hidden');
  await go('.panels', 0); await expect(panels.nth(0).locator('h3')).toBeInViewport(); await expect(panels.nth(0).locator('.panel')).toHaveCSS('visibility', 'visible');
  await go('.split', 0.98); await expect.poll(() => page.locator('.split').evaluate((e) => Number(e.style.getPropertyValue('--open')))).toBe(1);
  await expect(page.locator('.rail li')).toHaveCount(7); await go('.preview', 1);
  await expect(page.locator('.rail li').last()).toBeInViewport(); await expect(page.locator('.preview-end a')).toBeInViewport();
});

test('every stock photograph is labelled, and none is offered as a company project', async ({ page }) => {
  for (const p of ['/', '/about', '/contact']) {
    await page.goto(flat(p));
    expect(await page.locator('figure:has(img[src*="/images/photos/"])').evaluateAll((l) => l.filter((f) => !f.querySelector('figcaption')?.textContent?.trim()).length)).toBe(0);
  }
  await page.goto(flat('/gallery')); await expect(page.locator('.masonry img[src*="/images/photos/"]').first()).toBeVisible();
  expect(await page.locator('.masonry li:has(img[src*="/images/photos/"]) .tile-cap').evaluateAll((l) => l.every((c) => c.textContent?.includes('Reference photo')))).toBe(true);
});

test('the closing heading of About rises into view, and the walk on Contact is ready', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('.company')).toContainText('Companies Act, 1956');
  await page.evaluate(() => scrollTo({ top: document.querySelector<HTMLElement>('.cta')!.offsetTop - 100, behavior: 'instant' }));
  await expect.poll(() => page.locator('#cta-title .line > span').evaluateAll((l) => l.map((s) => Math.round(new DOMMatrix(getComputedStyle(s).transform).f)))).toEqual([0, 0]);
  await page.goto('/contact'); await expect(page.locator(".contact-hero .scene[data-scene='arrival']")).toHaveAttribute('data-state', 'ready');
});

test('walking through the gallery hall names each picture and opens it', async ({ page }) => {
  await page.goto('/gallery'); await expect(page.locator('.hall .scene')).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  const go = (v: number) => page.evaluate((p) => { const e = document.querySelector<HTMLElement>('.hall')!; scrollTo({ top: p * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, v);
  const caption = page.locator('.hall-caption');
  // In the entrance only the page title shows, and the hidden button cannot be focused.
  await expect(caption).toHaveAttribute('data-on', 'false'); expect(await caption.evaluate((e) => (e as HTMLElement).inert)).toBe(true);
  await go(0.44); await expect(caption).toHaveAttribute('data-on', 'true'); await expect(caption).toContainText('Rumi Darwaza, Lucknow'); await expect(caption).toContainText('Reference photo');
  await caption.getByRole('button', { name: 'View picture' }).click(); await expect(page.getByRole('dialog').locator('img[src*="rumi-darwaza"]')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  await go(1); await expect(caption).toContainText('Timber and Glass');
});

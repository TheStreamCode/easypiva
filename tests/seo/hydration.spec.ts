import { expect, test, type Page } from '@playwright/test';

import { NOT_FOUND_META, ROUTES, canonicalUrl, getRoute } from '../../src/seo/routes';

async function acceptDisclaimer(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'easypiva-disclaimer-storage',
      JSON.stringify({ state: { hasAcceptedDisclaimer: true }, version: 0 }),
    );
  });
}

async function waitForHydration(page: Page) {
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true', null, {
    timeout: 15_000,
  });
}

function collectConsole(page: Page) {
  const messages: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      messages.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => messages.push(`pageerror: ${error.message}`));
  return messages;
}

async function readHead(page: Page) {
  return page.evaluate(() => {
    const structuredData = Array.from(
      document.head.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]'),
    );
    let webPageUrl: unknown = null;
    if (structuredData.length === 1) {
      try {
        const parsed = JSON.parse(structuredData[0].textContent ?? '{}') as {
          '@graph'?: Array<Record<string, unknown>>;
        };
        webPageUrl = parsed['@graph']?.find((node) => node['@type'] === 'WebPage')?.url ?? null;
      } catch {
        webPageUrl = 'parse-error';
      }
    }
    return {
      title: document.title,
      description:
        document.head.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
      robots: document.head.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
      canonical: document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
      ogTitle:
        document.head.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? null,
      ogUrl:
        document.head.querySelector('meta[property="og:url"]')?.getAttribute('content') ?? null,
      twitterCard:
        document.head.querySelector('meta[name="twitter:card"]')?.getAttribute('content') ?? null,
      counts: {
        title: document.head.querySelectorAll('title').length,
        description: document.head.querySelectorAll('meta[name="description"]').length,
        canonical: document.head.querySelectorAll('link[rel="canonical"]').length,
        ogTitle: document.head.querySelectorAll('meta[property="og:title"]').length,
        ogUrl: document.head.querySelectorAll('meta[property="og:url"]').length,
        twitterCard: document.head.querySelectorAll('meta[name="twitter:card"]').length,
        jsonLd: structuredData.length,
      },
      jsonLdCount: document.head.querySelectorAll('script[type="application/ld+json"]').length,
      webPageUrl,
      h1: Array.from(document.querySelectorAll('h1')).map((element) =>
        (element.textContent ?? '').trim(),
      ),
    };
  });
}

test.describe('hydration and client-side metadata', () => {
  test('hydrates every prerendered route without console errors or metadata drift', async ({
    page,
  }) => {
    await acceptDisclaimer(page);
    const messages = collectConsole(page);

    for (const route of ROUTES) {
      const messagesBefore = messages.length;
      const response = await page.goto(route.path, { waitUntil: 'load' });
      expect(response?.status(), route.path).toBe(200);
      await waitForHydration(page);

      const head = await readHead(page);
      const canonical = canonicalUrl(route.path);
      expect(head.title, route.path).toBe(route.title);
      expect(head.description, route.path).toBe(route.description);
      expect(head.robots, route.path).toBe('index, follow');
      expect(head.canonical, route.path).toBe(canonical);
      expect(head.ogTitle, route.path).toBe(route.title);
      expect(head.ogUrl, route.path).toBe(canonical);
      expect(head.twitterCard, route.path).toBe('summary_large_image');
      expect(head.webPageUrl, route.path).toBe(canonical);
      expect(head.counts, route.path).toEqual({
        title: 1,
        description: 1,
        canonical: 1,
        ogTitle: 1,
        ogUrl: 1,
        twitterCard: 1,
        jsonLd: 1,
      });
      expect(head.h1, route.path).toHaveLength(1);
      expect(messages.slice(messagesBefore), route.path).toEqual([]);

      // The visible trust block is present after hydration as well.
      await expect(page.locator('main time').first(), route.path).toHaveAttribute(
        'datetime',
        route.lastReviewed,
      );
      await expect(page.locator('main')).toContainText('Michael Gasperini');
      await expect(page.locator('main')).toContainText('Metodo, fonti e limiti');
    }
  });

  test('a first visit shows the disclaimer after hydration without metadata drift', async ({
    page,
  }) => {
    const messages = collectConsole(page);
    await page.goto('/', { waitUntil: 'load' });
    await waitForHydration(page);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('button', { name: /Ho compreso, inizia/i })).toBeVisible();

    const home = getRoute('/')!;
    expect(await page.title()).toBe(home.title);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
      canonicalUrl('/'),
    );
    expect(await page.locator('h1').count()).toBe(1);
    expect(messages).toEqual([]);

    await page.getByRole('button', { name: /Ho compreso, inizia/i }).click();
    await expect(dialog).toBeHidden();
  });

  test('client-side navigation updates title, canonical, social tags and JSON-LD in place', async ({
    page,
  }) => {
    await acceptDisclaimer(page);
    const messages = collectConsole(page);
    await page.goto('/', { waitUntil: 'load' });
    await waitForHydration(page);

    const nav = page.getByRole('navigation');
    await nav.getByRole('link', { name: 'Calcolatore Forfettario', exact: true }).click();
    await expect(page).toHaveURL(/\/calcolatore$/);
    await expect(page).toHaveTitle(getRoute('/calcolatore')!.title);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Calcolatore Forfettario' }),
    ).toBeVisible();

    const calculator = getRoute('/calcolatore')!;
    const canonical = canonicalUrl('/calcolatore');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      calculator.title,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
      'content',
      calculator.title,
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      calculator.description,
    );

    const head = await readHead(page);
    expect(head.counts.canonical).toBe(1);
    expect(head.counts.description).toBe(1);
    expect(head.counts.ogTitle).toBe(1);
    expect(head.counts.ogUrl).toBe(1);
    expect(head.counts.jsonLd).toBe(1);
    expect(head.webPageUrl).toBe(canonical);
    expect(head.h1).toEqual(['Calcolatore Forfettario']);

    // Navigate onward to the quote builder: still a single page H1.
    await nav.getByRole('link', { name: 'Preventivo', exact: true }).click();
    await expect(page).toHaveURL(/\/preventivo$/);
    await expect(page).toHaveTitle(getRoute('/preventivo')!.title);
    await expect(page.getByRole('heading', { level: 1, name: 'Crea Preventivo' })).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      canonicalUrl('/preventivo'),
    );

    // Back navigation restores the previous route metadata without duplicates.
    await page.goBack();
    await expect(page).toHaveURL(/\/calcolatore$/);
    await expect(page).toHaveTitle(calculator.title);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Calcolatore Forfettario' }),
    ).toBeVisible();
    const afterBack = await readHead(page);
    expect(afterBack.canonical).toBe(canonical);
    expect(afterBack.counts).toMatchObject({ canonical: 1, description: 1, jsonLd: 1 });
    expect(messages).toEqual([]);
  });

  test('client-side unknown routes switch to noindex metadata and recover on navigation', async ({
    page,
  }) => {
    await acceptDisclaimer(page);
    const messages = collectConsole(page);
    await page.goto('/', { waitUntil: 'load' });
    await waitForHydration(page);

    await page.evaluate(() => {
      window.history.pushState({}, '', '/client-side-unknown');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await expect(page.getByRole('heading', { level: 1, name: 'Pagina non trovata' })).toBeVisible();
    await expect(page).toHaveTitle(NOT_FOUND_META.title);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('meta[property^="og:"]')).toHaveCount(0);
    await expect(page.locator('meta[name^="twitter:"]')).toHaveCount(0);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      NOT_FOUND_META.description,
    );

    await page
      .getByRole('navigation')
      .getByRole('link', { name: 'Calcolatore Forfettario', exact: true })
      .click();
    await expect(page).toHaveURL(/\/calcolatore$/);
    await expect(page).toHaveTitle(getRoute('/calcolatore')!.title);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      canonicalUrl('/calcolatore'),
    );
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    expect(messages).toEqual([]);
  });

  test('/preventivo has one H1, demoted quote-preview headings and an aria-hidden export copy', async ({
    page,
  }) => {
    await acceptDisclaimer(page);
    const response = await page.goto('/preventivo', { waitUntil: 'load' });
    expect(response?.status()).toBe(200);
    await waitForHydration(page);

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Crea Preventivo');

    const preview = page.getByTestId('quote-preview-root');
    await expect(preview).toBeVisible();
    await expect(preview.locator('h1')).toHaveCount(0);
    expect(await preview.locator('h2').count()).toBeGreaterThan(0);

    await page.locator('#title').fill('Sviluppo sito web e consulenza SEO');
    await expect(
      preview.getByRole('heading', { level: 2, name: 'Sviluppo sito web e consulenza SEO' }),
    ).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Crea Preventivo');

    const exportRoot = page.locator('#quote-export-root');
    await expect(exportRoot).toHaveAttribute('aria-hidden', 'true');
    await expect(exportRoot.locator('h1')).toHaveCount(0);
    expect(await exportRoot.locator('h2').count()).toBeGreaterThan(0);
    // The export copy is aria-hidden, so role queries intentionally exclude it.
    await expect(
      exportRoot.locator('h2', { hasText: 'Sviluppo sito web e consulenza SEO' }),
    ).toHaveCount(1);

    const exportPosition = await exportRoot.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return { position: style.position, left: style.left };
    });
    expect(exportPosition.position).toBe('absolute');
    expect(Number.parseFloat(exportPosition.left)).toBeLessThan(-5000);

    // The preview remains a visible A4 sheet.
    await expect(preview.locator('.quote-a4-page').first()).toBeVisible();
  });

  test('a trailing-slash URL lands on the clean route with a self-canonical', async ({ page }) => {
    await acceptDisclaimer(page);
    const response = await page.goto('/calcolatore/?utm_source=test', { waitUntil: 'load' });
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/calcolatore');
    await waitForHydration(page);

    await expect(page).toHaveTitle(getRoute('/calcolatore')!.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      canonicalUrl('/calcolatore'),
    );
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('an unknown URL returns HTTP 404 and hydrates the not-found page with noindex', async ({
    page,
  }) => {
    await acceptDisclaimer(page);
    const messages = collectConsole(page);
    const response = await page.goto('/seo-audit-nonexistent-2026-12-17', { waitUntil: 'load' });

    expect(response?.status()).toBe(404);
    await waitForHydration(page);

    await expect(page).toHaveTitle(NOT_FOUND_META.title);
    await expect(page.getByRole('heading', { level: 1, name: 'Pagina non trovata' })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/calcolatore"]')).toBeVisible();
    await expect(page.locator('main a[href="/informativa"]')).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);

    // The only console error is the browser logging the failed document request.
    expect(messages.filter((message) => !message.includes('Failed to load resource'))).toEqual([]);
  });
});

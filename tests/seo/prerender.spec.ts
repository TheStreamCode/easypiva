import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type APIRequestContext } from '@playwright/test';

import {
  CONTENT_REVIEWED_AT,
  NOT_FOUND_META,
  ROUTES,
  SITE_URL,
  SOCIAL_IMAGE_PATH,
  canonicalUrl,
  type RouteMeta,
} from '../../src/seo/routes';

const EXPECTED_PATHS = [
  '/',
  '/calcolatore',
  '/confronto',
  '/contributi',
  '/quanto-fatturare',
  '/pianificazione',
  '/preventivo',
  '/informativa',
] as const;

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&apos;': "'",
};

function decodeHtml(value: string) {
  // Single pass: decoded entity values are never scanned again, so this cannot
  // double-unescape something like &amp;lt;.
  return value.replace(/&(?:amp|lt|gt|quot|#39|#x27|apos);/g, (entity) => {
    return HTML_ENTITIES[entity] ?? entity;
  });
}

function stripTags(value: string) {
  return decodeHtml(value.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function metaContent(html: string, attribute: 'name' | 'property', key: string) {
  const match = new RegExp(`<meta ${attribute}="${key}" content="([^"]*)"`).exec(html);
  return match ? decodeHtml(match[1]) : null;
}

function canonicalFrom(html: string) {
  return /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1] ?? null;
}

function h1Count(html: string) {
  return (html.match(/<h1[\s>]/g) ?? []).length;
}

function mainText(html: string) {
  const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0];
  expect(main, 'main element is present in the initial HTML').toBeTruthy();
  return stripTags(main!);
}

function jsonLdFrom(html: string) {
  const match = /<script type="application\/ld\+json" data-seo="jsonld">([\s\S]*?)<\/script>/.exec(
    html,
  );
  expect(match, 'JSON-LD data block is present').not.toBeNull();
  return JSON.parse(match![1]) as { '@graph': Array<Record<string, unknown>> };
}

async function fetchDocument(request: APIRequestContext, path: string) {
  const response = await request.get(path, { maxRedirects: 0 });
  return { response, html: await response.text() };
}

test.describe('prerendered route documents (initial HTML, no JavaScript)', () => {
  test('the registry matches the eight public routes under test', () => {
    expect(ROUTES.map((route) => route.path)).toEqual([...EXPECTED_PATHS]);
  });

  for (const route of ROUTES) {
    test(`${route.path} returns unique metadata, one H1 and crawlable content`, async ({
      request,
    }) => {
      const { response, html } = await fetchDocument(request, route.path);
      const canonical = canonicalUrl(route.path);

      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('text/html');

      // Head tags are already in the raw response.
      expect(html).not.toContain('<!--seo-head-->');
      expect(html).toContain(`<title>${route.title}</title>`);
      expect(metaContent(html, 'name', 'description')).toBe(route.description);
      expect(metaContent(html, 'name', 'robots')).toBe('index, follow');
      expect(canonicalFrom(html)).toBe(canonical);
      expect(html.match(/rel="canonical"/g)).toHaveLength(1);

      // Open Graph and Twitter cards are complete and self-referencing.
      expect(metaContent(html, 'property', 'og:locale')).toBe('it_IT');
      expect(metaContent(html, 'property', 'og:type')).toBe('website');
      expect(metaContent(html, 'property', 'og:site_name')).toBe('EasyPIVA');
      expect(metaContent(html, 'property', 'og:title')).toBe(route.title);
      expect(metaContent(html, 'property', 'og:description')).toBe(route.description);
      expect(metaContent(html, 'property', 'og:url')).toBe(canonical);
      expect(metaContent(html, 'property', 'og:image')).toBe(`${SITE_URL}${SOCIAL_IMAGE_PATH}`);
      expect(metaContent(html, 'property', 'og:image:width')).toBe('1280');
      expect(metaContent(html, 'property', 'og:image:height')).toBe('640');
      expect(metaContent(html, 'name', 'twitter:card')).toBe('summary_large_image');
      expect(metaContent(html, 'name', 'twitter:title')).toBe(route.title);
      expect(metaContent(html, 'name', 'twitter:description')).toBe(route.description);
      expect(metaContent(html, 'name', 'twitter:image')).toBe(`${SITE_URL}${SOCIAL_IMAGE_PATH}`);

      // The page body is fully rendered before JavaScript runs.
      expect(html.match(/<div id="root"><\/div>/)).toBeNull();
      expect(html).toMatch(/<div id="root"><div /);
      expect(h1Count(html)).toBe(1);
      expect(html).not.toContain('Caricamento...');

      const text = mainText(html);
      expect(text.length).toBeGreaterThan(1200);
      expect(text).toContain('Metodo, fonti e limiti');
      expect(text).toContain('Ultima revisione');
      expect(text).toContain('Michael Gasperini');
      expect(text).toContain('Mikesoft');
      expect(text).toContain('non costituiscono consulenza fiscale');
      expect(html).toContain(`<time dateTime="${route.lastReviewed}"`);
      expect(html).toContain('>17 dicembre 2026</time>');

      // Official primary sources are linked from the page content.
      const main = /<main[\s\S]*?<\/main>/.exec(html)![0];
      expect(main).toMatch(/https:\/\/(www\.normattiva\.it|www\.inps\.it)/);

      // JSON-LD parses and mirrors the visible page.
      const data = jsonLdFrom(html);
      const graph = data['@graph'];
      const types = graph.map((node) => node['@type']);
      expect(types).toEqual(
        expect.arrayContaining(['WebApplication', 'WebPage', 'WebSite', 'Person', 'Organization']),
      );
      const webPage = graph.find((node) => node['@type'] === 'WebPage');
      expect(webPage?.url).toBe(canonical);
      expect(webPage?.name).toBe(route.title);
      expect(webPage?.description).toBe(route.description);
      expect(webPage?.dateModified).toBe(route.lastReviewed);
      const app = graph.find((node) => node['@type'] === 'WebApplication');
      expect(app?.offers).toEqual({ '@type': 'Offer', price: '0', priceCurrency: 'EUR' });
      expect(JSON.stringify(data)).not.toContain('aggregateRating');
      expect(JSON.stringify(data)).not.toContain('ratingValue');
    });
  }

  test('titles, descriptions and canonicals are unique across the eight routes', async ({
    request,
  }) => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const canonicals = new Set<string>();

    for (const route of ROUTES) {
      const { html } = await fetchDocument(request, route.path);
      titles.add(/<title>([^<]+)<\/title>/.exec(html)![1]);
      descriptions.add(metaContent(html, 'name', 'description') ?? '');
      canonicals.add(canonicalFrom(html) ?? '');
    }

    expect(titles.size).toBe(8);
    expect(descriptions.size).toBe(8);
    expect(canonicals.size).toBe(8);
    expect(titles.has('EasyPIVA 2026 | Mikesoft')).toBe(false);
  });

  test('sitemap.xml is generated from the route registry and every URL is self-canonical', async ({
    request,
  }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('xml');
    const xml = await response.text();

    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locs).toEqual(ROUTES.map((route) => canonicalUrl(route.path)));
    expect(new Set(locs).size).toBe(8);
    const lastmods = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((match) => match[1]);
    expect(lastmods).toEqual(Array(8).fill(CONTENT_REVIEWED_AT));
    expect(xml).not.toContain('404');
    expect(xml).not.toContain('utm_');

    for (const loc of locs) {
      const path = new URL(loc).pathname;
      const route = ROUTES.find((candidate) => candidate.path === path)!;
      const { response: pageResponse, html } = await fetchDocument(request, path);
      expect(pageResponse.status(), loc).toBe(200);
      expect(canonicalFrom(html), loc).toBe(loc);
      expect(metaContent(html, 'property', 'og:url')).toBe(loc);
      expect(h1Count(html)).toBe(1);
      expect(route.path).toBe(path);
    }
  });

  test('robots.txt allows crawling and points to the generated sitemap', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain('User-agent: *');
    expect(body).toContain('Allow: /');
    expect(body).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  test('the social preview image is served byte-identical to the repository asset', async ({
    request,
  }) => {
    const response = await request.get(SOCIAL_IMAGE_PATH);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
    const served = await response.body();
    const source = readFileSync(resolve(process.cwd(), 'docs/assets/easypiva-social-preview.png'));
    const hash = (value: Buffer) => createHash('sha256').update(value).digest('hex');
    expect(hash(served)).toBe(hash(source));
  });
});

test.describe('HTTP semantics for variants and unknown routes', () => {
  test('query-string variants return 200 with the clean canonical URL', async ({ request }) => {
    const { response, html } = await fetchDocument(
      request,
      '/calcolatore?utm_source=seo-audit&utm_medium=test',
    );

    expect(response.status()).toBe(200);
    expect(canonicalFrom(html)).toBe(`${SITE_URL}/calcolatore`);
    expect(metaContent(html, 'property', 'og:url')).toBe(`${SITE_URL}/calcolatore`);
    expect(metaContent(html, 'name', 'description')).toBe(ROUTES[1].description);
    expect(jsonLdFrom(html)['@graph'].find((node) => node['@type'] === 'WebPage')?.url).toBe(
      `${SITE_URL}/calcolatore`,
    );
  });

  test('trailing-slash, .html and index variants redirect to clean URLs', async ({ request }) => {
    const cases: Array<[string, string]> = [
      ['/calcolatore/', '/calcolatore'],
      ['/calcolatore/?utm_source=seo-audit', '/calcolatore?utm_source=seo-audit'],
      ['/preventivo/', '/preventivo'],
      ['/calcolatore.html', '/calcolatore'],
      ['/index.html', '/'],
    ];

    for (const [input, location] of cases) {
      const response = await request.get(input, { maxRedirects: 0 });
      expect(response.status(), input).toBe(308);
      expect(response.headers()['location'], input).toBe(location);
    }

    // Following the redirect lands on the canonical 200 document.
    const followed = await request.get('/calcolatore/', { maxRedirects: 5 });
    expect(followed.status()).toBe(200);
    expect(followed.url()).toBe('http://127.0.0.1:4174/calcolatore');
    expect(canonicalFrom(await followed.text())).toBe(`${SITE_URL}/calcolatore`);
  });

  test('case variants are not served as routes', async ({ request }) => {
    for (const path of ['/CALCOLATORE', '/Calcolatore', '/Preventivo']) {
      const { response, html } = await fetchDocument(request, path);
      expect(response.status(), path).toBe(404);
      expect(h1Count(html), path).toBe(1);
      expect(metaContent(html, 'name', 'robots'), path).toContain('noindex');
      expect(canonicalFrom(html), path).toBeNull();
    }
  });

  test('unknown routes return a real 404 with a noindex, canonical-free not-found document', async ({
    request,
  }) => {
    for (const path of ['/seo-audit-nonexistent-2026-12-17', '/calcolatore/extra', '/nope']) {
      const { response, html } = await fetchDocument(request, path);

      expect(response.status(), path).toBe(404);
      expect(response.headers()['content-type']).toContain('text/html');
      expect(html).toContain(`<title>${NOT_FOUND_META.title}</title>`);
      expect(metaContent(html, 'name', 'robots')).toBe('noindex, follow');
      expect(canonicalFrom(html)).toBeNull();
      expect(html).not.toContain('rel="canonical"');
      expect(html).not.toContain('og:');
      expect(html).not.toContain('application/ld+json');
      expect(h1Count(html)).toBe(1);
      expect(html).toMatch(/<h1[^>]*>Pagina non trovata<\/h1>/);

      const text = mainText(html);
      expect(text).toContain("L'indirizzo che hai inserito non esiste");
      // Practical recovery links are in the raw 404 document.
      for (const href of [
        '/calcolatore',
        '/confronto',
        '/contributi',
        '/preventivo',
        '/informativa',
        '/',
      ]) {
        expect(html).toContain(`href="${href}"`);
      }
      expect(html).not.toContain('Caricamento...');
    }
  });

  test('the not-found document is not referenced by the sitemap', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain('404');
    expect(sitemap).not.toContain('nonexistent');
  });

  test('security headers from vercel.json are applied to documents and 404 responses', async ({
    request,
  }) => {
    for (const path of ['/', '/calcolatore', '/seo-audit-nonexistent-2026-12-17']) {
      const response = await request.get(path, { maxRedirects: 0 });
      const headers = response.headers();
      const csp = headers['content-security-policy'];
      expect(csp, path).toContain("default-src 'self'");
      expect(csp, path).toContain("frame-ancestors 'none'");
      expect(csp, path).toContain("script-src 'self'");
      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(headers['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
    }
  });
});

// Keep the imported type referenced so the helper signatures stay checked.
export type SeoRoute = RouteMeta;

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { renderHeadTags } from '../head';
import {
  NOT_FOUND_META,
  ROUTES,
  SITE_URL,
  SOCIAL_IMAGE_ALT,
  SOCIAL_IMAGE_HEIGHT,
  SOCIAL_IMAGE_PATH,
  SOCIAL_IMAGE_WIDTH,
  canonicalUrl,
  escapeHtml,
  type RouteMeta,
} from '../routes';
import { buildStructuredData } from '../structured-data';

function metaContent(
  head: string,
  attribute: 'name' | 'property',
  key: string,
): string | undefined {
  const pattern = new RegExp(`<meta ${attribute}="${key}" content="([^"]*)"`);
  return pattern.exec(head)?.[1]?.replaceAll('&#39;', "'").replaceAll('&quot;', '"');
}

function jsonLdFrom(head: string) {
  const match = /<script type="application\/ld\+json" data-seo="jsonld">([\s\S]*?)<\/script>/.exec(
    head,
  );
  expect(match).not.toBeNull();
  return JSON.parse(match![1]) as {
    '@context': string;
    '@graph': Array<Record<string, unknown>>;
  };
}

describe('prerender head tags', () => {
  for (const route of ROUTES) {
    describe(route.path, () => {
      const head = renderHeadTags(route);

      it('emits one title, description, canonical and robots tag', () => {
        expect(head.match(/<title>/g)).toHaveLength(1);
        expect(head).toContain(`<title>${escapeHtml(route.title)}</title>`);
        expect(metaContent(head, 'name', 'description')).toBe(route.description);
        expect(metaContent(head, 'name', 'robots')).toBe('index, follow');
        expect(head.match(/rel="canonical"/g)).toHaveLength(1);
        expect(head).toContain(
          `<link rel="canonical" href="${canonicalUrl(route.path)}" data-seo="canonical" />`,
        );
        expect(head.match(/data-seo="description"/g)).toHaveLength(1);
      });

      it('emits complete Open Graph and Twitter metadata', () => {
        const image = `${SITE_URL}${SOCIAL_IMAGE_PATH}`;
        expect(metaContent(head, 'property', 'og:locale')).toBe('it_IT');
        expect(metaContent(head, 'property', 'og:type')).toBe('website');
        expect(metaContent(head, 'property', 'og:site_name')).toBe('EasyPIVA');
        expect(metaContent(head, 'property', 'og:title')).toBe(route.title);
        expect(metaContent(head, 'property', 'og:description')).toBe(route.description);
        expect(metaContent(head, 'property', 'og:url')).toBe(canonicalUrl(route.path));
        expect(metaContent(head, 'property', 'og:image')).toBe(image);
        expect(metaContent(head, 'property', 'og:image:type')).toBe('image/png');
        expect(metaContent(head, 'property', 'og:image:width')).toBe(String(SOCIAL_IMAGE_WIDTH));
        expect(metaContent(head, 'property', 'og:image:height')).toBe(String(SOCIAL_IMAGE_HEIGHT));
        expect(metaContent(head, 'property', 'og:image:alt')).toBe(SOCIAL_IMAGE_ALT);
        expect(metaContent(head, 'name', 'twitter:card')).toBe('summary_large_image');
        expect(metaContent(head, 'name', 'twitter:title')).toBe(route.title);
        expect(metaContent(head, 'name', 'twitter:description')).toBe(route.description);
        expect(metaContent(head, 'name', 'twitter:image')).toBe(image);
        expect(metaContent(head, 'name', 'twitter:image:alt')).toBe(SOCIAL_IMAGE_ALT);
      });

      it('emits truthful JSON-LD that mirrors visible content', () => {
        const data = jsonLdFrom(head);
        expect(data['@context']).toBe('https://schema.org');
        const graph = data['@graph'];
        const byType = (type: string) => graph.find((node) => node['@type'] === type);

        const app = byType('WebApplication');
        expect(app).toBeDefined();
        expect(app?.name).toBe('EasyPIVA');
        expect(app?.url).toBe(`${SITE_URL}/`);
        expect(app?.applicationCategory).toBe('FinanceApplication');
        expect(app?.operatingSystem).toBe('Any');
        expect(app?.inLanguage).toBe('it-IT');
        expect(app?.isAccessibleForFree).toBe(true);
        expect(app?.offers).toEqual({ '@type': 'Offer', price: '0', priceCurrency: 'EUR' });
        expect(app?.creator).toEqual({ '@id': `${SITE_URL}/#maintainer` });
        expect(app?.publisher).toEqual({ '@id': `${SITE_URL}/#organization` });
        expect(app?.maintainer).toEqual({ '@id': `${SITE_URL}/#maintainer` });

        const person = byType('Person');
        expect(person?.name).toBe('Michael Gasperini');
        const organization = byType('Organization');
        expect(organization?.name).toBe('Mikesoft');

        const webPage = byType('WebPage');
        expect(webPage?.url).toBe(canonicalUrl(route.path));
        expect(webPage?.name).toBe(route.title);
        expect(webPage?.description).toBe(route.description);
        expect(webPage?.dateModified).toBe(route.lastReviewed);
        expect(webPage?.inLanguage).toBe('it-IT');

        const serialized = JSON.stringify(data);
        expect(serialized).not.toContain('aggregateRating');
        expect(serialized).not.toContain('reviewCount');
        expect(serialized).not.toContain('ratingValue');
        expect(serialized).not.toContain('FAQPage');
        expect(graph.some((node) => node['@type'] === 'Review')).toBe(false);
      });

      it('keeps the head unique per route', () => {
        const other = ROUTES.find((candidate) => candidate.path !== route.path)!;
        const otherHead = renderHeadTags(other);
        expect(head).not.toBe(otherHead);
        expect(head).not.toContain(`<title>${escapeHtml(other.title)}</title>`);
      });
    });
  }

  it('publishes the social preview image declared in og:image', () => {
    const imagePath = resolve(process.cwd(), 'public/og/easypiva-social-preview.png');
    const bytes = readFileSync(imagePath);
    // PNG signature followed by the IHDR width/height (big-endian uint32).
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(bytes.readUInt32BE(16)).toBe(SOCIAL_IMAGE_WIDTH);
    expect(bytes.readUInt32BE(20)).toBe(SOCIAL_IMAGE_HEIGHT);
  });

  it('renders a noindex not-found head without canonical or social tags', () => {
    const head = renderHeadTags(null);

    expect(head).toContain(`<title>${NOT_FOUND_META.title}</title>`);
    expect(metaContent(head, 'name', 'description')).toBe(NOT_FOUND_META.description);
    expect(metaContent(head, 'name', 'robots')).toBe('noindex, follow');
    expect(head).not.toContain('rel="canonical"');
    expect(head).not.toContain('og:');
    expect(head).not.toContain('twitter:');
    expect(head).not.toContain('application/ld+json');
    expect(head).not.toContain(SITE_URL);
  });

  it('escapes HTML characters in metadata', () => {
    const route: RouteMeta = {
      path: '/',
      navLabel: 'Dashboard',
      title: 'A & B "quote" <tag>',
      description: 'Descrizione con apostrofo e <b>',
      lastReviewed: '2026-12-17',
    };
    const head = renderHeadTags(route);
    expect(head).toContain('<title>A &amp; B &quot;quote&quot; &lt;tag&gt;</title>');
    expect(head).not.toContain('<tag>');
    expect(escapeHtml("d'uso")).toBe('d&#39;uso');
  });

  it('builds structured data as a plain object for every route', () => {
    for (const route of ROUTES) {
      const data = buildStructuredData(route);
      expect(data['@context']).toBe('https://schema.org');
      expect(data['@graph'].length).toBe(5);
    }
  });
});

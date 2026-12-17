import { describe, expect, it } from 'vitest';

import {
  CONTENT_REVIEWED_AT,
  CONTENT_REVIEWED_LABEL,
  NOT_FOUND_META,
  ROUTES,
  SITE_URL,
  buildSitemapXml,
  canonicalUrl,
  formatItalianDate,
  getRoute,
  normalizePathname,
  resolveRoute,
} from '../routes';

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

describe('route metadata registry', () => {
  it('lists the eight canonical public routes exactly once', () => {
    expect(ROUTES.map((route) => route.path)).toEqual([...EXPECTED_PATHS]);
    expect(new Set(ROUTES.map((route) => route.path)).size).toBe(8);
    for (const route of ROUTES) {
      expect(route.navLabel.length).toBeGreaterThan(2);
      expect(route.lastReviewed).toBe(CONTENT_REVIEWED_AT);
    }
  });

  it('gives every route a unique title and a unique meta description', () => {
    expect(new Set(ROUTES.map((route) => route.title)).size).toBe(ROUTES.length);
    expect(new Set(ROUTES.map((route) => route.description)).size).toBe(ROUTES.length);

    for (const route of ROUTES) {
      expect(route.title.length).toBeGreaterThanOrEqual(40);
      expect(route.title.length).toBeLessThanOrEqual(65);
      expect(route.description.length).toBeGreaterThanOrEqual(90);
      expect(route.description.length).toBeLessThanOrEqual(160);
    }
  });

  it('builds clean absolute self-canonical URLs', () => {
    expect(canonicalUrl('/')).toBe(`${SITE_URL}/`);
    for (const route of ROUTES) {
      const canonical = canonicalUrl(route.path);
      expect(canonical.startsWith(`${SITE_URL}/`)).toBe(true);
      expect(canonical).not.toContain('?');
      expect(canonical).not.toContain('#');
      if (route.path !== '/') {
        expect(canonical.endsWith('/')).toBe(false);
        expect(canonical).toBe(`${SITE_URL}${route.path}`);
      }
    }
    expect(new Set(ROUTES.map((route) => canonicalUrl(route.path))).size).toBe(ROUTES.length);
  });

  it('resolves only canonical clean paths as indexable routes', () => {
    for (const route of ROUTES) {
      expect(getRoute(route.path)?.path).toBe(route.path);
    }

    expect(getRoute('/calcolatore/')).toBeUndefined();
    expect(getRoute('/CALCOLATORE')).toBeUndefined();
    expect(getRoute('/Calcolatore')).toBeUndefined();
    expect(getRoute('/seo-audit-nonexistent-2026-12-17')).toBeUndefined();
    expect(getRoute('')).toBeUndefined();

    // Client-side resolution tolerates a trailing slash only; case and unknown
    // paths still fall through to the not-found document.
    expect(resolveRoute('/calcolatore/')?.path).toBe('/calcolatore');
    expect(resolveRoute('/CALCOLATORE')).toBeUndefined();
    expect(resolveRoute('/calcolatore/extra')).toBeUndefined();
    expect(normalizePathname('/calcolatore/')).toBe('/calcolatore');
    expect(normalizePathname('/')).toBe('/');
  });

  it('describes the not-found document without a canonical', () => {
    expect(NOT_FOUND_META.title).toBe('Pagina non trovata | EasyPIVA');
    expect(NOT_FOUND_META.robots).toContain('noindex');
    expect(NOT_FOUND_META.description.length).toBeGreaterThan(60);
    expect(NOT_FOUND_META.title).not.toBe(ROUTES[0].title);
  });

  it('builds the sitemap from the registry with a real lastmod and no 404', () => {
    const sitemap = buildSitemapXml();

    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap).toContain('</urlset>');

    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locs).toEqual(ROUTES.map((route) => canonicalUrl(route.path)));
    expect(new Set(locs).size).toBe(8);
    expect(locs).toHaveLength(8);

    const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((match) => match[1]);
    expect(lastmods).toEqual(Array(8).fill(CONTENT_REVIEWED_AT));
    expect(sitemap).not.toContain('404');
    expect(sitemap).not.toContain('trailing');
    expect(sitemap).not.toContain('utm_');
  });

  it('formats Italian review dates deterministically', () => {
    expect(CONTENT_REVIEWED_LABEL).toBe('17 dicembre 2026');
    expect(formatItalianDate('2026-10-25')).toBe('25 ottobre 2026');
    expect(formatItalianDate('2026-01-01')).toBe('1 gennaio 2026');
  });
});

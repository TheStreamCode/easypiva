import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { applyRouteMetadata } from '../client-metadata';
import { NOT_FOUND_META, ROUTES, canonicalUrl, getRoute } from '../routes';

function meta(selector: string) {
  return document.head.querySelector<HTMLMetaElement>(selector)?.getAttribute('content') ?? null;
}

function canonical() {
  return (
    document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.getAttribute('href') ??
    null
  );
}

function jsonLd() {
  const text = document.head.querySelector('script[data-seo="jsonld"]')?.textContent;
  return text ? (JSON.parse(text) as { '@graph': Array<Record<string, unknown>> }) : null;
}

describe('client-side route metadata', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.title = '';
  });

  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('applies title, canonical, social tags and JSON-LD for a valid route', () => {
    const route = getRoute('/calcolatore')!;

    applyRouteMetadata('/calcolatore');

    expect(document.title).toBe(route.title);
    expect(meta('meta[name="description"]')).toBe(route.description);
    expect(meta('meta[name="robots"]')).toBe('index, follow');
    expect(canonical()).toBe(canonicalUrl('/calcolatore'));
    expect(meta('meta[property="og:title"]')).toBe(route.title);
    expect(meta('meta[property="og:description"]')).toBe(route.description);
    expect(meta('meta[property="og:url"]')).toBe(canonicalUrl('/calcolatore'));
    expect(meta('meta[property="og:image"]')).toBe(
      'https://easypiva.vercel.app/og/easypiva-social-preview.png',
    );
    expect(meta('meta[name="twitter:card"]')).toBe('summary_large_image');
    expect(jsonLd()?.['@graph'].find((node) => node['@type'] === 'WebPage')?.url).toBe(
      canonicalUrl('/calcolatore'),
    );
  });

  it('updates the existing tags in place on navigation without duplicates', () => {
    applyRouteMetadata('/');

    for (const path of ['/calcolatore', '/preventivo', '/informativa', '/'] as const) {
      applyRouteMetadata(path);
      applyRouteMetadata(path);
    }

    const home = getRoute('/')!;
    expect(document.title).toBe(home.title);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('meta[property="og:url"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('meta[name="twitter:card"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('[data-seo="jsonld"]')).toHaveLength(1);
    expect(canonical()).toBe(canonicalUrl('/'));
    expect(meta('meta[property="og:url"]')).toBe(canonicalUrl('/'));
    expect(jsonLd()?.['@graph'].find((node) => node['@type'] === 'WebPage')?.url).toBe(
      canonicalUrl('/'),
    );
  });

  it('removes canonical, social tags and JSON-LD for unknown routes', () => {
    applyRouteMetadata('/calcolatore');

    const result = applyRouteMetadata('/seo-audit-nonexistent-2026-12-17');

    expect(result).toBeNull();
    expect(document.title).toBe(NOT_FOUND_META.title);
    expect(meta('meta[name="description"]')).toBe(NOT_FOUND_META.description);
    expect(meta('meta[name="robots"]')).toBe(NOT_FOUND_META.robots);
    expect(canonical()).toBeNull();
    expect(document.head.querySelectorAll('meta[property^="og:"]')).toHaveLength(0);
    expect(document.head.querySelectorAll('meta[name^="twitter:"]')).toHaveLength(0);
    expect(document.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(0);
    expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(1);
  });

  it('restores indexable metadata when navigating back from a not-found route', () => {
    applyRouteMetadata('/unknown-route');
    expect(canonical()).toBeNull();

    const route = applyRouteMetadata('/confronto');

    expect(route?.path).toBe('/confronto');
    expect(document.title).toBe(ROUTES[2].title);
    expect(meta('meta[name="robots"]')).toBe('index, follow');
    expect(canonical()).toBe(canonicalUrl('/confronto'));
    expect(meta('meta[property="og:url"]')).toBe(canonicalUrl('/confronto'));
    expect(document.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
  });

  it('treats a trailing slash as the canonical route for dev-server navigation', () => {
    const route = applyRouteMetadata('/calcolatore/');

    expect(route?.path).toBe('/calcolatore');
    expect(canonical()).toBe('https://easypiva.vercel.app/calcolatore');
    expect(meta('meta[property="og:url"]')).toBe('https://easypiva.vercel.app/calcolatore');
  });

  it('does not confuse case variants with known routes', () => {
    const route = applyRouteMetadata('/CALCOLATORE');

    expect(route).toBeNull();
    expect(document.title).toBe(NOT_FOUND_META.title);
    expect(meta('meta[name="robots"]')).toBe('noindex, follow');
    expect(canonical()).toBeNull();
  });
});

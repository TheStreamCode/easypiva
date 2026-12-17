import {
  INDEXABLE_ROBOTS,
  NOT_FOUND_META,
  SITE_NAME,
  SOCIAL_IMAGE_ALT,
  SOCIAL_IMAGE_HEIGHT,
  SOCIAL_IMAGE_PATH,
  SOCIAL_IMAGE_WIDTH,
  absoluteSiteUrl,
  canonicalUrl,
  resolveRoute,
  type RouteMeta,
} from './routes';
import { serializeStructuredData } from './structured-data';

const OPEN_GRAPH_LOCALE = 'it_IT';

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[data-seo="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    element.setAttribute('data-seo', key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[data-seo="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    element.setAttribute('data-seo', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

function upsertJsonLd(text: string) {
  let element = document.head.querySelector<HTMLScriptElement>('script[data-seo="jsonld"]');
  if (!element) {
    element = document.createElement('script');
    element.setAttribute('type', 'application/ld+json');
    element.setAttribute('data-seo', 'jsonld');
    document.head.appendChild(element);
  }
  element.textContent = text;
}

function removeAll(selector: string) {
  document.head.querySelectorAll(selector).forEach((element) => element.remove());
}

/** Applies the same metadata the prerender emits for a valid route. */
export function applyRouteHead(route: RouteMeta) {
  const canonical = canonicalUrl(route.path);
  const image = absoluteSiteUrl(SOCIAL_IMAGE_PATH);

  document.title = route.title;
  upsertMeta('name', 'description', route.description);
  upsertMeta('name', 'robots', INDEXABLE_ROBOTS);
  upsertCanonical(canonical);

  upsertMeta('property', 'og:locale', OPEN_GRAPH_LOCALE);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', route.title);
  upsertMeta('property', 'og:description', route.description);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('property', 'og:image', image);
  upsertMeta('property', 'og:image:type', 'image/png');
  upsertMeta('property', 'og:image:width', String(SOCIAL_IMAGE_WIDTH));
  upsertMeta('property', 'og:image:height', String(SOCIAL_IMAGE_HEIGHT));
  upsertMeta('property', 'og:image:alt', SOCIAL_IMAGE_ALT);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', route.title);
  upsertMeta('name', 'twitter:description', route.description);
  upsertMeta('name', 'twitter:image', image);
  upsertMeta('name', 'twitter:image:alt', SOCIAL_IMAGE_ALT);

  upsertJsonLd(serializeStructuredData(route));
}

/** Removes canonical, social tags and JSON-LD for the not-found document. */
export function applyNotFoundHead() {
  document.title = NOT_FOUND_META.title;
  upsertMeta('name', 'description', NOT_FOUND_META.description);
  upsertMeta('name', 'robots', NOT_FOUND_META.robots);

  removeAll('link[rel="canonical"], link[data-seo="canonical"]');
  removeAll(
    'meta[data-seo^="og:"], meta[data-seo^="twitter:"], meta[property^="og:"], meta[name^="twitter:"]',
  );
  removeAll('script[data-seo="jsonld"], script[type="application/ld+json"]');
}

/**
 * Keeps the document head in sync with the current client-side route. The
 * produced tags are identical to the prerendered head for the same pathname.
 */
export function applyRouteMetadata(pathname: string): RouteMeta | null {
  const route = resolveRoute(pathname);
  if (route) {
    applyRouteHead(route);
    return route;
  }
  applyNotFoundHead();
  return null;
}

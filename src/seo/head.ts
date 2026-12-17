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
  escapeHtml,
  type RouteMeta,
} from './routes';
import { serializeStructuredData } from './structured-data';

export const SEO_HEAD_PLACEHOLDER = '<!--seo-head-->';

const OPEN_GRAPH_LOCALE = 'it_IT';

function metaTag(attribute: 'name' | 'property', key: string, content: string): string {
  // Every generated tag carries a data-seo marker so the client can update it
  // in place without creating duplicates.
  return `<meta ${attribute}="${key}" content="${escapeHtml(content)}" data-seo="${key}" />`;
}

function renderNotFoundHead(): string {
  return [
    `<title>${escapeHtml(NOT_FOUND_META.title)}</title>`,
    metaTag('name', 'description', NOT_FOUND_META.description),
    metaTag('name', 'robots', NOT_FOUND_META.robots),
  ].join('\n    ');
}

/**
 * Route-specific head fragment: title, description, robots, canonical, social
 * metadata and JSON-LD. `null` renders the not-found document head (noindex,
 * no canonical and no structured data).
 */
export function renderHeadTags(route: RouteMeta | null): string {
  if (!route) {
    return renderNotFoundHead();
  }

  const canonical = canonicalUrl(route.path);
  const image = absoluteSiteUrl(SOCIAL_IMAGE_PATH);

  return [
    `<title>${escapeHtml(route.title)}</title>`,
    metaTag('name', 'description', route.description),
    metaTag('name', 'robots', INDEXABLE_ROBOTS),
    `<link rel="canonical" href="${escapeHtml(canonical)}" data-seo="canonical" />`,
    metaTag('property', 'og:locale', OPEN_GRAPH_LOCALE),
    metaTag('property', 'og:type', 'website'),
    metaTag('property', 'og:site_name', SITE_NAME),
    metaTag('property', 'og:title', route.title),
    metaTag('property', 'og:description', route.description),
    metaTag('property', 'og:url', canonical),
    metaTag('property', 'og:image', image),
    metaTag('property', 'og:image:type', 'image/png'),
    metaTag('property', 'og:image:width', String(SOCIAL_IMAGE_WIDTH)),
    metaTag('property', 'og:image:height', String(SOCIAL_IMAGE_HEIGHT)),
    metaTag('property', 'og:image:alt', SOCIAL_IMAGE_ALT),
    metaTag('name', 'twitter:card', 'summary_large_image'),
    metaTag('name', 'twitter:title', route.title),
    metaTag('name', 'twitter:description', route.description),
    metaTag('name', 'twitter:image', image),
    metaTag('name', 'twitter:image:alt', SOCIAL_IMAGE_ALT),
    `<script type="application/ld+json" data-seo="jsonld">\n${serializeStructuredData(route)}\n</script>`,
  ].join('\n    ');
}

import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { SEO_HEAD_PLACEHOLDER, renderHeadTags } from '../src/seo/head';
import {
  ROUTES,
  buildSitemapXml,
  canonicalUrl,
  escapeHtml,
  type RouteMeta,
} from '../src/seo/routes';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = resolve(ROOT, 'dist');
const SSR_ENTRY = resolve(ROOT, '.ssr/entry-server.js');
const ROOT_MARKER = '<div id="root"></div>';

type ServerEntry = {
  renderRoute: (pathname: string) => string;
  renderNotFound: () => string;
};

function fail(message: string): never {
  throw new Error(`[prerender] ${message}`);
}

function countMatches(value: string, pattern: RegExp): number {
  return value.match(pattern)?.length ?? 0;
}

function outputFileForRoute(route: RouteMeta): string {
  if (route.path === '/') return 'index.html';
  const relative = route.path.slice(1);
  if (relative.includes('/')) {
    fail(`Nested route "${route.path}" is not supported by the flat prerender output`);
  }
  return `${relative}.html`;
}

function assertValidRouteHtml(route: RouteMeta, html: string) {
  const canonical = canonicalUrl(route.path);
  const title = `<title>${escapeHtml(route.title)}</title>`;

  if (!html.includes(title)) fail(`${route.path}: title tag missing`);
  if (!html.includes(`<link rel="canonical" href="${escapeHtml(canonical)}"`)) {
    fail(`${route.path}: canonical link missing or wrong`);
  }
  if (countMatches(html, /<h1[\s>]/gi) !== 1) {
    fail(`${route.path}: expected exactly one <h1>, found ${countMatches(html, /<h1[\s>]/gi)}`);
  }
  if (!html.includes('<main')) fail(`${route.path}: main content is missing`);
  if (!html.includes('data-seo="jsonld"')) fail(`${route.path}: JSON-LD block missing`);
  if (!html.includes('og:url" content="' + escapeHtml(canonical) + '"')) {
    fail(`${route.path}: og:url does not match canonical`);
  }
  if (!html.includes('<time dateTime="' + route.lastReviewed + '"')) {
    fail(`${route.path}: visible review date missing`);
  }
  if (!html.includes('Michael Gasperini')) fail(`${route.path}: maintainer name missing`);
  if (html.includes(SEO_HEAD_PLACEHOLDER)) fail(`${route.path}: head placeholder not replaced`);

  const jsonLdMatch =
    /<script type="application\/ld\+json" data-seo="jsonld">([\s\S]*?)<\/script>/.exec(html);
  if (!jsonLdMatch) fail(`${route.path}: JSON-LD script not found`);
  const structuredData = JSON.parse(jsonLdMatch[1]) as {
    '@graph'?: Array<Record<string, unknown>>;
  };
  const graph = structuredData['@graph'];
  if (!Array.isArray(graph)) fail(`${route.path}: JSON-LD @graph missing`);
  const types = graph.map((node) => node['@type']);
  for (const requiredType of ['WebApplication', 'WebPage', 'WebSite', 'Person', 'Organization']) {
    if (!types.includes(requiredType)) fail(`${route.path}: JSON-LD ${requiredType} missing`);
  }
  const webPage = graph.find((node) => node['@type'] === 'WebPage');
  if (webPage?.url !== canonical)
    fail(`${route.path}: JSON-LD WebPage url does not match canonical`);
  if (JSON.stringify(graph).includes('aggregateRating')) {
    fail(`${route.path}: unexpected aggregateRating in JSON-LD`);
  }
}

function assertNotFoundHtml(html: string) {
  if (countMatches(html, /<h1[\s>]/gi) !== 1) {
    fail('404: expected exactly one <h1>');
  }
  if (/<link[^>]+rel="canonical"/i.test(html)) fail('404: canonical must not be present');
  if (!html.includes('<meta name="robots" content="noindex, follow"')) {
    fail('404: noindex robots meta missing');
  }
  if (html.includes('application/ld+json')) fail('404: JSON-LD must not be present');
  if (html.includes('og:url')) fail('404: Open Graph URL must not be present');
  if (html.includes(SEO_HEAD_PLACEHOLDER)) fail('404: head placeholder not replaced');
  if (!html.includes('Pagina non trovata')) fail('404: not-found copy missing');
  if (!html.includes('href="/calcolatore"')) fail('404: practical recovery links missing');
  if (html.includes('<title>EasyPIVA')) fail('404: home title leaked into not-found document');
}

async function main() {
  if (!existsSync(resolve(DIST_DIR, 'index.html'))) {
    fail('dist/index.html not found. Run `npm run build` instead of this script directly.');
  }
  if (!existsSync(SSR_ENTRY)) {
    fail('.ssr/entry-server.js not found. Run the full `npm run build` script.');
  }

  const template = await readFile(resolve(DIST_DIR, 'index.html'), 'utf8');
  if (countMatches(template, new RegExp(SEO_HEAD_PLACEHOLDER, 'g')) !== 1) {
    fail(`expected exactly one ${SEO_HEAD_PLACEHOLDER} marker in dist/index.html`);
  }
  if (countMatches(template, new RegExp(ROOT_MARKER, 'g')) !== 1) {
    fail(`expected exactly one ${ROOT_MARKER} marker in dist/index.html`);
  }

  const serverEntry = (await import(pathToFileURL(SSR_ENTRY).href)) as ServerEntry;
  if (
    typeof serverEntry.renderRoute !== 'function' ||
    typeof serverEntry.renderNotFound !== 'function'
  ) {
    fail('SSR entry does not export renderRoute/renderNotFound');
  }

  const seenTitles = new Set<string>();

  for (const route of ROUTES) {
    const appHtml = serverEntry.renderRoute(route.path);
    if (!appHtml.trim()) fail(`${route.path}: server render returned empty markup`);

    const html = template
      .replace(SEO_HEAD_PLACEHOLDER, () => renderHeadTags(route))
      .replace(ROOT_MARKER, () => `<div id="root">${appHtml}</div>`);

    assertValidRouteHtml(route, html);
    if (seenTitles.has(route.title)) fail(`${route.path}: duplicated title`);
    seenTitles.add(route.title);

    const outputPath = resolve(DIST_DIR, outputFileForRoute(route));
    await writeFile(outputPath, html, 'utf8');
    console.log(
      `prerendered ${route.path} -> dist/${outputFileForRoute(route)} (${html.length} bytes)`,
    );
  }

  const notFoundHtml = template
    .replace(SEO_HEAD_PLACEHOLDER, () => renderHeadTags(null))
    .replace(ROOT_MARKER, () => `<div id="root">${serverEntry.renderNotFound()}</div>`);
  assertNotFoundHtml(notFoundHtml);
  await writeFile(resolve(DIST_DIR, '404.html'), notFoundHtml, 'utf8');
  console.log(`prerendered /404 -> dist/404.html (${notFoundHtml.length} bytes)`);

  const sitemap = buildSitemapXml();
  for (const route of ROUTES) {
    if (!sitemap.includes(`<loc>${escapeHtml(canonicalUrl(route.path))}</loc>`)) {
      fail(`sitemap.xml misses ${route.path}`);
    }
  }
  if (sitemap.includes('404')) fail('sitemap.xml must not list the not-found document');
  await writeFile(resolve(DIST_DIR, 'sitemap.xml'), sitemap, 'utf8');
  console.log(`generated dist/sitemap.xml (${ROUTES.length} canonical URLs)`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

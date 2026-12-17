# SEO rendering, routing and layout stability

Technical notes for the December 2026 SEO work on EasyPIVA (audit: 17 December 2026). The public site remains a static Vite build deployed to Vercel; there is no runtime server or new dependency.

## What changed

| Area              | Implementation                                                                                                                                                                                                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route metadata    | `src/seo/routes.ts` is the single source of truth for path, navigation label, title, meta description and review date of the eight public routes. It also builds the sitemap and canonical URLs.                                                                                                                                      |
| Initial HTML      | `scripts/prerender.ts` writes one complete HTML document per route (`dist/index.html`, `dist/calcolatore.html`, …), a `dist/404.html` and a generated `dist/sitemap.xml`. Each document already contains title, description, robots, self-canonical, Open Graph, Twitter Card, JSON-LD, the single page H1 and the full main content. |
| Hydration         | `src/main.tsx` preloads the current route chunk and hydrates the prerendered markup. The dev server (`npm run dev`) still renders client-side without hydration warnings.                                                                                                                                                             |
| Client navigation | `src/seo/client-metadata.ts` updates title, description, canonical, social tags and JSON-LD from the same registry on every client-side navigation. Unknown client-side routes switch to `noindex` and remove canonical/JSON-LD; valid routes restore them.                                                                           |
| HTTP semantics    | `vercel.json` enables `cleanUrls` and `trailingSlash: false` and no longer rewrites every path to `index.html`. Known routes are real static files, unknown paths reach `404.html` with HTTP 404.                                                                                                                                     |
| Content and trust | `src/content/route-guides.ts` + `src/components/RouteGuide.tsx` add route-specific Italian explanations, worked examples checked against the calculation engine, method/assumptions/limits, official sources, a visible review date and the named maintainer.                                                                         |
| Structured data   | `src/seo/structured-data.ts` emits a truthful `@graph` with `WebApplication`, `WebPage`, `WebSite`, `Person` and `Organization`, a free `Offer` in EUR and no ratings, reviews or FAQ.                                                                                                                                                |
| Quote heading     | `src/components/quote/renderPageContent.tsx` renders the document title as `<h2>`; `/preventivo` keeps a single page H1 and the off-screen export copy stays `aria-hidden="true"`.                                                                                                                                                    |
| Social image      | `public/og/easypiva-social-preview.png` is a byte-identical copy of `docs/assets/easypiva-social-preview.png` (1280×640), served at `/og/easypiva-social-preview.png`.                                                                                                                                                                |

## Build and runtime flow

`npm run build` runs three steps:

1. `vite build` builds the client bundle into `dist/`.
2. `vite build --ssr src/seo/entry-server.tsx --outDir .ssr --emptyOutDir` builds the server entry used only for rendering. `.ssr/` is ignored by Git and is not deployed.
3. `tsx scripts/prerender.ts` imports the SSR entry, renders each canonical path with `renderToString` (server pages are imported eagerly), injects the route head and `#root` markup into the Vite template and writes the per-route files, `404.html` and `sitemap.xml`. The script asserts the invariants it writes: one H1, correct canonical/`og:url`, JSON-LD parses, review date and maintainer are present, 404 has no canonical/social/JSON-LD and is `noindex`.

The client keeps code splitting: `src/seo/route-loaders.ts` still lazy-loads the seven non-home pages. `main.tsx` dynamically imports the current route module **before** calling `hydrateRoot`, and `App` renders that preloaded component instead of the lazy wrapper on the first pass. This is what keeps the prerendered HTML on screen while JavaScript loads; the audit's desktop layout shift came from the lazy chunk replacing the `Caricamento...` Suspense fallback.

Hydration determinism details:

- Motion `initial` animations on prerendered elements are disabled with `initial={false}` so the initial HTML is immediately visible and the first client render matches the server markup. Route transitions and client-only steps keep their animations.
- `DisclaimerModal` mounts only after the first client effect (it depends on `localStorage`), so prerendered HTML and the first hydration pass match. The modal still appears on a first visit.
- `Layout` renders the light theme labels on the first pass and applies the persisted/system theme after mount; the `dark` class on `<html>` is still set before paint by the existing theme bootstrap.
- `QuoteBuilder` starts with a deterministic empty draft and loads the `localStorage` draft (and the local issue date) in a `useEffect` after hydration. Draft persistence behaviour is unchanged after mount.

## Route registry and metadata

`src/seo/routes.ts` exposes `ROUTES`, `getRoute`, `canonicalUrl`, `buildSitemapXml` and the maintained-by constants. `src/seo/head.ts` renders the head fragment for a route (or `null` for the 404 document); `src/seo/structured-data.ts` builds the JSON-LD object. Build, Vite dev head injection, client navigation and the tests all read the same registry.

Canonical URLs are absolute and clean: `https://easypiva.vercel.app/` and `https://easypiva.vercel.app/<route>` with no trailing slash, query or fragment. `sitemap.xml` is generated from `ROUTES` with `lastmod` 2026-12-17 (the actual content review date); there is no static `public/sitemap.xml` anymore.

## HTTP behaviour

`vercel.json`:

```json
{
  "cleanUrls": true,
  "trailingSlash": false
}
```

The catch-all rewrite to `/index.html` was removed. The global security headers are unchanged.

| Request                                                           | Result                                               |
| ----------------------------------------------------------------- | ---------------------------------------------------- |
| `/calcolatore`                                                    | 200, `dist/calcolatore.html`, self-canonical         |
| `/calcolatore?utm_source=…`                                       | 200, same document, canonical without query          |
| `/calcolatore/`                                                   | 308 to `/calcolatore` (query string preserved)       |
| `/calcolatore.html`                                               | 308 to `/calcolatore`                                |
| `/CALCOLATORE`, `/Calcolatore`                                    | 404 `404.html` (`noindex`, no canonical, no JSON-LD) |
| `/seo-audit-nonexistent-2026-12-17`                               | 404 `404.html`                                       |
| `/404`                                                            | 404 `404.html`                                       |
| `/sitemap.xml`, `/robots.txt`, `/fiscal-profile.json`, `/og/…png` | static files from `public/`                          |

Vercel serves `404.html` with status 404 for paths that match no file or route; with `cleanUrls`, `calcolatore.html` is served at `/calcolatore`. Local verification uses `scripts/serve-static.mjs`, which emulates these rules, applies the `vercel.json` security headers and performs case-sensitive path matching even on Windows. It is not deployed.

## Structured data and social metadata

Every valid route emits: `title`, `description`, `robots` (`index, follow`), self-referencing canonical, `og:locale=it_IT`, `og:type=website`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` (absolute), `og:image:type/width/height/alt`, `twitter:card=summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt` and one `application/ld+json` block.

The JSON-LD `@graph` contains:

- `WebApplication` (`#app`): name EasyPIVA, URL `https://easypiva.vercel.app/`, category `FinanceApplication`, OS `Any`, `inLanguage: it-IT`, `isAccessibleForFree: true`, `offers` price `0` EUR, MIT license, creator/maintainer Michael Gasperini, publisher Mikesoft, feature list matching the visible tools.
- `WebPage`: per-route URL, title, description, `dateModified` (17 dicembre 2026), in language, author and publisher, `isPartOf` the WebSite and `about` the WebApplication.
- `WebSite`, `Person` (Michael Gasperini) and `Organization` (Mikesoft).

No `aggregateRating`, `review`, `FAQPage`, download counts or invented credentials are emitted. The 404 document emits no JSON-LD, no Open Graph and no canonical.

## Content and trust signals

Every route renders `RouteGuide` below the interactive tool. Each guide has two or three unique sections (total 300–450 words of guide text before the shared trust block), a route-specific "Metodo, fonti e limiti" block, assumptions/exclusions bullets, links to the official sources used by the profile (TUIR 2026, TU-IVA 2026, INPS circulars 8/2026 and 14/2026, filtered per route), a link to `/informativa`, the visible review date (`<time datetime="2026-12-17">17 dicembre 2026</time>`), the named maintainer (Michael Gasperini, Mikesoft) and the existing no-advice disclaimer. The footer also names the maintainer, and the professional-advice warning is unchanged.

Worked examples are checked by unit tests against the actual calculation functions:

- forfettario: 50.000 € revenue, 78% coefficient, Gestione Separata → 39.000,00 € gross income, 10.167,30 € INPS, 28.832,70 € taxable, 4.324,91 € substitute tax, 35.507,80 € net;
- INPS at 30.000 € taxable: 7.821,00 € Gestione Separata, 7.207,44 € Artigiani, 7.351,44 € Commercianti;
- comparison: 50.000 € revenue, 10.000 € real costs, 78%, Gestione Separata → 25.507,80 € vs 22.486,07 € net, 3.021,72 € delta;
- target net: 2.000 €/month → about 33.795 € revenue, 2.923 € taxes, 6.872 € INPS, 7.435 € flat-rate costs;
- planning: 7.000 €/month = 84.000 € (below 85.000 €), 7.100 €/month = 85.200 € (over the 85.000 € threshold), 8.400 €/month = 100.800 € (over the 100.000 € immediate-exit threshold).

## SITE-06 layout-shift measurements

Method: headless Chromium through Playwright (`scripts/measure-performance.mjs`), CPU throttling 1x, no network throttling, fresh browser context per trace, disclaimer accepted, 2.500 ms settle after load. Values are laboratory observations, not field data.

Baseline and after-change were measured on the same machine and local network: baseline is the `main` build at commit `5f8dd12` served with `vite preview`; after is this branch's `dist/` served by `scripts/serve-static.mjs`. The audit's live baseline (17 December 2026) is shown for context.

| Viewport              | Route                   | Audit baseline CLS (live) | Local baseline CLS | Local after CLS | Local baseline LCP | Local after LCP |
| --------------------- | ----------------------- | ------------------------: | -----------------: | --------------: | -----------------: | --------------: |
| mobile 390×844 dpr3   | `/`                     |                      0.00 |               0.00 |          0.0000 |             156 ms |          108 ms |
| mobile 390×844 dpr3   | `/calcolatore`          |                      0.00 |               0.00 |          0.0000 |              88 ms |           96 ms |
| mobile 390×844 dpr3   | `/preventivo`           |                      0.00 |               0.00 |          0.0000 |              96 ms |          100 ms |
| desktop 1440×900 dpr1 | `/`                     |                      0.00 |               0.00 |          0.0005 |             116 ms |           52 ms |
| desktop 1440×900 dpr1 | `/calcolatore`          |                      0.09 |             0.0202 |          0.0001 |              92 ms |           64 ms |
| desktop 1440×900 dpr1 | `/calcolatore` (repeat) |                         — |             0.0202 |          0.0001 |              88 ms |           68 ms |
| desktop 1440×900 dpr1 | `/preventivo`           |                      0.16 |             0.1575 |          0.0002 |              88 ms |          104 ms |
| desktop 1440×900 dpr1 | `/preventivo` (repeat)  |                      0.16 |             0.1575 |          0.0002 |              92 ms |           92 ms |

### Cause (before)

The baseline traces recorded one layout-shift cluster at about 385–407 ms after navigation, sourced by `FOOTER`:

- desktop `/preventivo`: `FOOTER` top moved from 694 px to outside the viewport (value 0.15745), because the Suspense fallback ("Caricamento...") kept the page short and the lazy `QuoteBuilder` chunk then replaced it with a 2 000+ px page;
- desktop `/calcolatore`: `FOOTER` top moved from 694 px to 873 px (value 0.02023 locally; the live audit measured 0.0904 with slower network);
- mobile: the footer was already far below the 844 px viewport, so the same replacement did not produce a counted shift (0.00).

### Fix (evidence-led, no speculative CSS)

No CSS workaround was added. The prerender plus the initial-route chunk preload in `src/main.tsx` mean the full page layout is present before first paint and is not replaced by a fallback, so the footer no longer moves. Motion's `initial={false}` prevents prerendered content from starting at `opacity: 0`.

After the change, the only remaining shift is the self-hosted webfont swap (Geist/Newsreader `font-display: swap`): the largest single shift on desktop `/` is 0.00054 (text 5 px); `/preventivo` measures 0.0002 and `/calcolatore` 0.0001; mobile is 0.00. These are far below the 0.1 "good" threshold and are not the footer shift.

LCP after the change is 48–152 ms across the final local runs (52–108 ms and 48–152 ms; the table shows one representative run) against 88–156 ms for the local baseline, with 163–268 ms on the audit's live baseline. The differences are within run-to-run and local-network noise; no material LCP regression was measured. The added HTML increases the document size (for example 87 KB for `/preventivo` with the A4 preview) but removes the client-render jump.

Reproduce:

```bash
npm run build
npm run serve:dist          # http://127.0.0.1:4173
# in another terminal
npm run perf:measure
# optional: save raw results
node scripts/measure-performance.mjs --json perf-results.json
```

`tests/seo/layout-stability.spec.ts` guards the result in CI: repeated desktop and mobile traces for `/preventivo` and `/calcolatore` must keep CLS ≤ 0.1 and LCP below 2.500 ms.

## Tests and verification

- `src/seo/__tests__/routes.test.ts`: registry uniqueness, canonical URLs, variant lookup, sitemap, review date.
- `src/seo/__tests__/head.test.ts`: title/description/canonical/OG/Twitter tags, JSON-LD truthfulness and absence of ratings/FAQ, PNG dimensions, 404 head, escaping.
- `src/seo/__tests__/client-metadata.test.ts`: in-place metadata updates, no duplicates, 404 removal and restore.
- `src/content/__tests__/route-guides.test.ts`: guide coverage, uniqueness, source ids, worked examples against the engine, profile dates.
- `src/components/__tests__/RouteGuide.test.tsx`: visible sections, date, maintainer, sources, disclaimer and no H1 in the guide.
- `src/components/quote/__tests__/QuotePreview.test.tsx` and `src/pages/__tests__/QuoteBuilder.test.tsx`: quote headings are H2, one H1, export copy `aria-hidden`.
- `tests/seo/prerender.spec.ts`: raw HTTP checks for all eight routes, sitemap, robots, social image, query/trailing-slash/case variants, real 404, security headers.
- `tests/seo/hydration.spec.ts`: hydration without console errors on all routes, metadata stability, client navigation, fresh-visit disclaimer, `/preventivo` H1 structure, redirects, browser 404.
- `tests/seo/layout-stability.spec.ts`: desktop/mobile CLS and LCP guard.

Commands:

```bash
npm ci
npm run ci          # format:check, typecheck, lint, fiscal:check, test, build, e2e, e2e:seo
npm run test:e2e:seo  # requires a prior npm run build
```

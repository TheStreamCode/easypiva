# EasyPIVA Architecture

## Overview

EasyPIVA is a single-page React application built with Vite and TypeScript. The app is designed to run tax simulations and generate quotes directly in the browser, without an application backend, user accounts, or server-side persistence.

The architecture cleanly separates the UI, pure fiscal logic, client-side state, and quote generation. Fiscal assumptions remain centralized in code and documented through a dedicated ADR.

## Application runtime

- Declarative routing is handled with `react-router` in `src/App.tsx`.
- Main pages are lazy-loaded to reduce initial load; the current route chunk is preloaded before hydration.
- The production build is generated in `dist/` through `npm run build`: Vite client bundle, SSR bundle of `src/seo/entry-server.tsx`, and static prerendering of all routes with `scripts/prerender.ts`.
- `vercel.json` enables `cleanUrls` and `trailingSlash: false`, serves prerendered files for canonical routes, `404.html` with status 404 for others, and applies an HTTP header policy verified by tests (Content-Security-Policy, anti-framing, anti-MIME-sniffing, referrer, and permissions policy). There is no longer a catch-all rewrite to `index.html`.
- `src/seo/routes.ts` is the single source of metadata, canonical URLs, navigation entries, and sitemap; `src/seo/head.ts`, `src/seo/structured-data.ts`, and `src/seo/client-metadata.ts` build head tags, JSON-LD, and client-side updates from the same source.
- `src/content/route-guides.ts` and `src/components/RouteGuide.tsx` add explanatory content per route, sources, review date, and maintainer, included in the prerendered HTML.
- `MotionConfig` and the CSS fallback respect `prefers-reduced-motion`; the animated theme transition is skipped when the user requests reduced motion.
- GitHub CI uses Node.js 24 LTS, defined in `.nvmrc`, and runs `npm run ci` from `package.json`.

## Route map

| Route               | Page                          | Responsibility                                                     |
| ------------------- | ----------------------------- | ------------------------------------------------------------------ |
| `/`                 | `src/pages/Home.tsx`          | Dashboard and navigation to calculators                            |
| `/calcolatore`      | `src/pages/Calculator.tsx`    | Flat-rate regime simulation                                        |
| `/confronto`        | `src/pages/Comparison.tsx`    | Flat-rate vs ordinary regime comparison                            |
| `/contributi`       | `src/pages/Contributions.tsx` | INPS contribution simulator                                        |
| `/quanto-fatturare` | `src/pages/TargetNet.tsx`     | Reverse revenue calculation for a target net income                |
| `/pianificazione`   | `src/pages/Planning.tsx`      | Monthly revenue planning                                           |
| `/preventivo`       | `src/pages/QuoteBuilder.tsx`  | Quote editor, A4 preview, local autosave, and PDF export           |
| `/informativa`      | `src/pages/Sources.tsx`       | Disclaimer, privacy, and legal sources                             |
| `*`                 | `src/pages/NotFound.tsx`      | `404.html` document with status 404, `noindex`, and recovery links |

Every indexable route produces a static file of the same name (`index.html`, `calcolatore.html`, ...) with metadata and content already present; `sitemap.xml` and `404.html` are generated in the same phase. Operational details are in [seo-rendering.md](seo-rendering.md).

## Code layout

```text
src/
  App.tsx                  # Router, routes shared with SSR, and lazy loading
  pages/                   # Public routes
  components/              # Shared layout and application components
  content/
    route-guides.ts        # Explanatory content, sources, and assumptions per route
  seo/
    routes.ts              # Metadata, canonical, and sitemap registry
    head.ts                # Head tags and JSON-LD
    structured-data.ts     # JSON-LD graph
    client-metadata.ts     # Head updates on client navigation
    route-loaders.ts       # Lazy page chunks
    entry-server.tsx       # SSR entry for prerendering
  lib/
    calculations/          # Pure, tested fiscal logic
    quote/                 # Quote model, pagination, and PDF export
    fiscal-data.ts         # 2026 fiscal constants
    number-input.ts        # Non-negative numeric input normalization
    public-copy.ts         # Centralized public warnings and messages
    theme.ts               # Theme initialization and persistence
  store/                   # Zustand stores for disclaimer and theme
  test/                    # Vitest setup
components/ui/             # Shared UI primitives
scripts/
  prerender.ts             # Generates route HTML, 404.html, and sitemap.xml
  serve-static.mjs         # Local server emulating Vercel rules and headers
  measure-performance.mjs  # Lab CLS/LCP measurements
tests/e2e/                 # Playwright end-to-end tests (dev server)
tests/seo/                 # Static build, HTTP, hydration, and CLS tests
```

## Data flow

### Tax calculators

1. The page collects user inputs.
2. Data is passed to helpers in `src/lib/calculations/`.
3. Logic returns typed results, regime availability, and any warnings.
4. The UI renders results, charts, and copy without server round trips.

Operational notes:

- In the flat-rate calculator, `contributiVersati` works as an optional override; when it is `0`, the domain uses the INPS estimate for the selected fund as the contribution deducted and shown in the UI.
- The `Calculator`, `Comparison`, and `TargetNet` views use the `available` state to distinguish a valid simulation from a case above the immediate-exit threshold.

### Quote builder

1. `src/pages/QuoteBuilder.tsx` manages the form with React Hook Form and `zodResolver`.
2. The draft is autosaved to `localStorage` with debounce.
3. The A4 preview derives from the current form state.
4. PDF export uses the rendered DOM as the source of truth, but always passes through form validation.

Operational notes:

- If local storage is unavailable or runs out of space, the UI shows an explicit warning instead of failing silently.
- The quote logo is saved in the draft only within a conservative size limit to reduce persistence errors.
- The initial disclaimer is modeled as a non-dismissible dialog: it closes only after explicit confirmation.

## Client-side persistence

The app saves no data on a server, but uses `localStorage` for three specific cases.

| Key                           | Responsible module                               | Content                                                                                        |
| ----------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `easypiva-disclaimer-storage` | `src/store/useStore.ts`                          | Disclaimer acceptance state                                                                    |
| `easypiva-theme-mode`         | `src/store/useThemeStore.ts`, `src/lib/theme.ts` | `light` or `dark` theme preference                                                             |
| `easypiva.quote-draft`        | `src/pages/QuoteBuilder.tsx`                     | Quote draft, including supplier and customer details, rows, payments, notes, and optional logo |

The legacy `easypiva-storage` key is read only to migrate old disclaimer data and is no longer used as primary storage.

## Quality and tests

- Unit and UI integration tests use Vitest; they cover the metadata registry, head tags, JSON-LD, sitemap, client metadata, and guide content.
- End-to-end tests live in `tests/e2e/` with Playwright and run on `http://127.0.0.1:4173` through `npm run dev:e2e`.
- SEO tests in `tests/seo/` run against the static build served by `scripts/serve-static.mjs` on `http://127.0.0.1:4174` (`npm run test:e2e:seo`, after `npm run build`): they verify prerendered HTML, canonical URLs, redirects, 404, hydration, heading structure, and CLS/LCP stability.
- The reference command for full local verification is `npm run ci`, which includes format check, TypeScript, ESLint, `fiscal:check`, Vitest, build, Playwright E2E, and static SEO tests.
- GitHub Actions installs Chromium before CI, so E2E tests are part of automatic verification on push and pull requests.

## GitHub automation

- `.github/workflows/ci.yml` runs the application pipeline with minimal permissions.
- `.github/workflows/dependency-review.yml` checks pull requests that change dependencies.
- `.github/dependabot.yml` maintains weekly grouped updates for npm and github-actions with `open-pull-requests-limit: 5`.
- `.github/ISSUE_TEMPLATE/` and `.github/PULL_REQUEST_TEMPLATE.md` standardize triage and review while keeping the maintainers-only workflow.

## Architectural constraints

- No application backend or authentication system.
- All fiscal formulas must remain pure and verifiable.
- Privacy and storage documentation must reflect the actual `localStorage` behavior.
- Every change to fiscal assumptions requires coordinated updates across code, ADR, and public copy.

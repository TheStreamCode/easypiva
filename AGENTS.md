# AGENTS.md - EasyPIVA

Operating guide for AI agents and maintainers working in this repository. The rules below take precedence over generic habits: EasyPIVA is a tax tool used by real people, and an error in a threshold or rate has concrete consequences.

## Overview and purpose

EasyPIVA is a client-side single-page application that provides **indicative tax simulations** for the Italian VAT number (Partita IVA): flat-rate regime (regime forfettario), INPS contributions, comparison with the ordinary regime, reverse revenue calculation, revenue planning, and a quote generator with PDF export.

- **Public** repository, MIT license, maintainers-only workflow (see `CONTRIBUTING.md`).
- No application backend, no user accounts, no telemetry: everything runs in the browser.
- Distribution: static Vite build published on Vercel (<https://easypiva.vercel.app>).
- It is not an npm package (`"private": true`) and not a VS Code extension: no `npm publish`, no `.vsix`.

## Stack and runtime

- React 19, React Router 8, TypeScript 6, Vite 6.
- Tailwind CSS v4 through `@tailwindcss/vite` (no PostCSS pipeline: do not add `postcss.config.*` or `autoprefixer`).
- Base UI / shadcn primitives in `components/ui/`; `src/index.css` imports `shadcn/tailwind.css`, so `shadcn` is a real build dependency, not just a CLI.
- Zustand for client state, React Hook Form + Zod for forms.
- Recharts, motion, jsPDF, and html2canvas for charts, animations, and PDF export.
- Vitest (jsdom) for unit/UI tests, Playwright (chromium) for E2E tests.
- **Required runtime:** Node.js 24 LTS (`.nvmrc`, `engines.node >= 24`) and npm 11 (`packageManager`).
- **Mandatory package manager:** npm. Do not introduce pnpm, yarn, or bun, and do not add a second lockfile.

## Repository layout

```text
src/
  App.tsx                  # Router, routes shared with SSR, and lazy page loading
  pages/                   # Public routes
  components/              # Layout, disclaimer, quote components, RouteGuide
  content/
    route-guides.ts        # Explanatory content, assumptions, and sources per route
  seo/
    routes.ts              # Single registry of paths, titles, descriptions, canonical URLs, sitemap
    head.ts                # Head tags (title, description, canonical, OG, Twitter, JSON-LD)
    structured-data.ts     # Truthful JSON-LD graph (no invented ratings/FAQ)
    client-metadata.ts     # Head updates on client navigation
    route-loaders.ts       # Lazy page loaders (shared by App and main)
    entry-server.tsx       # SSR entry used only by prerendering
  lib/
    calculations/          # Pure fiscal logic (flat-rate, inps, comparison, targetNet, planning)
    quote/                 # Quote model, pagination, PDF export
    fiscal/                # Versioned fiscal profiles (types, profiles, rounding, checksum, artifacts)
    fiscal-data.ts         # Compatibility facade over the current fiscal profile
    number-input.ts        # Non-negative numeric input normalization
    public-copy.ts         # Centralized fiscal warning copy
    browser-storage.ts     # Only allowed access to localStorage
    theme.ts               # Theme initialization and persistence
  store/                   # Zustand stores (disclaimer, theme)
  test/                    # Vitest setup and storage mocks
components/ui/             # Shared UI primitives (alias @/components/)
scripts/
  prerender.ts             # Writes per-route HTML, 404.html, and sitemap.xml into the build
  serve-static.mjs         # Local server with Vercel rules (cleanUrls, 404, headers)
  measure-performance.mjs  # Lab CLS/LCP measurement
tests/e2e/                 # Playwright against the dev server
tests/seo/                 # Playwright against the static build (HTTP, hydration, CLS)
docs/                      # architecture.md, seo-rendering.md, privacy-and-storage.md, ADRs/
.github/                   # CI, dependency review, Dependabot, CODEOWNERS, templates
```

## Commands (verified)

```bash
npm ci                # Reproducible install (always use this, not ad-hoc npm install)
npm run dev           # Dev server on http://127.0.0.1:3000
npm run dev:e2e       # Dedicated E2E dev server on http://127.0.0.1:4173
npm run build         # Client + SSR build and prerender of routes, 404.html, sitemap.xml in dist/
npm run preview       # Preview the build with Vercel rules (port 4173)
npm run serve:dist    # Local static server (Vercel rules, headers, 404) on port 4173
npm run clean         # Remove dist/ and .ssr/
npm run typecheck     # tsc --noEmit
npm run lint          # eslint .
npm run format        # prettier . --write
npm run format:check  # prettier . --check
npm run test          # vitest run
npm run test:watch    # vitest in watch mode
npm run test:e2e      # playwright test against the dev server (requires installed chromium)
npm run test:e2e:seo  # playwright test against the static build (requires npm run build)
npm run perf:measure  # Lab CLS/LCP measurements against serve:dist (port 4173)
npm run fiscal:write  # Regenerate public/fiscal-profile.json and docs/fiscal/assumption-changelog.md
npm run fiscal:check  # Verify fiscal checksum and artifacts (also run in CI)
npm run fiscal:checksum # Recalculate and write the profile checksum
npm run fiscal:recalc -- --list # Recalculation with an archived profile
npm run ci            # format:check + typecheck + lint + fiscal:check + test + build + test:e2e + test:e2e:seo
```

If Playwright reports missing browsers: `npx playwright install chromium`.
There is no deploy script in the repository: deployment is managed by Vercel from `main`.
`npm run build` also generates `.ssr/` (server bundle used only by prerendering) and `dist/sitemap.xml`, `dist/404.html`: do not edit them by hand. The static build requires `cleanUrls` and `trailingSlash: false` in `vercel.json`; do not reintroduce the catch-all rewrite to `index.html`. Details are in `docs/seo-rendering.md`.

## Fiscal rules (critical area)

- **Do not change rates, coefficients, thresholds, or formulas without a verifiable primary source** (Agenzia delle Entrate, INPS circulars, budget law). Cite the source in the commit and in the ADR.
- All fiscal constants live in the current profile under `src/lib/fiscal/` (`profiles/<version>.ts`); `src/lib/fiscal-data.ts` is only the compatibility facade. Do not duplicate them in pages or components.
- Every fiscal change requires a **new versioned profile** and coordinated updates to: `src/lib/fiscal/`, logic in `src/lib/calculations/`, corresponding tests, `src/lib/fiscal/assumption-changes.ts`, `docs/ADRs/0001-fiscal-assumptions.md`, public copy (`src/lib/public-copy.ts`, `src/pages/Sources.tsx`), and `CHANGELOG.md`.
- After a fiscal change, run `npm run fiscal:checksum`, `npm run fiscal:write`, and verify `npm run fiscal:check` (CI runs it). The full procedure is in `docs/fiscal/versioning.md`; a released profile is never edited.
- Logic in `src/lib/calculations/` must stay **pure**: no access to `window`, storage, network, or the current date.
- User-facing warnings go through the `DomainWarning` + `warningCopy` pattern; do not write fiscal messages inline in pages.
- The disclaimer ("indicative estimates, not tax advice") is part of the product: it appears in the initial modal, on `/informativa`, and in the README. **Do not remove or soften it.**
- If inconsistencies emerge between code, tests, and fiscal documentation, **report them** instead of fixing them by guesswork.

## Code conventions

- UI copy is in Italian; code, names, and technical comments are in English or technical Italian, consistent with the file.
- Imports: `@/` for `src/`, `@/components/` for UI primitives. Use `import type` for types.
- Use `cn()` to merge Tailwind classes.
- Normalize numeric inputs with `parseNonNegativeNumber` instead of ad-hoc `Number(...)`.
- Every `localStorage` access goes through `src/lib/browser-storage.ts` (handles SSR, exhausted quota, and disabled storage).
- Prettier is the source of truth for formatting: do not reformat by hand, run `npm run format`.
- Sparse, useful comments; no comments that repeat the code.

## Testing

- Add or update Vitest tests for **every** fiscal behavior change.
- Add UI tests when form validation or user-visible copy changes.
- Keep Playwright on dedicated port 4173 (`npm run dev:e2e`); do not reuse 3000.
- SEO tests in `tests/seo/` run against the static build served by `scripts/serve-static.mjs` on port 4174: they verify prerendered HTML, canonical URLs, redirects, 404, hydration, heading structure, and CLS/LCP stability.
- `npm run ci` must be green before considering work complete.
- When changing titles, descriptions, canonical URLs, navigation entries, or adding a route, update `src/seo/routes.ts` (single source) and `src/content/route-guides.ts`; do not duplicate metadata in components.

## Generated files and files not to edit by hand

- `package-lock.json`: update only through npm.
- `dist/`, `.ssr/`, `test-results/`, `playwright-report/`, `tsconfig.tsbuildinfo`, `node_modules/`: generated, ignored by Git.
- `public/og/easypiva-social-preview.png` is a byte-identical copy of `docs/assets/easypiva-social-preview.png` used by Open Graph/Twitter: do not replace it separately; update both and the provenance record.
- `docs/assets/easypiva-dashboard.png`: product asset. Do not replace, resize, or recompress it (provenance in `docs/asset-provenance.md`).
- `components/ui/`: primitives generated by shadcn. Prefer upstream extension over invasive modification.
- The `DISABLE_HMR` comment in `vite.config.ts` is intentional: do not remove it.

## Security and environment variables

- The project **uses no application environment variables** and has no `.env.example`: do not introduce them without a real need. Any value placed in a Vite bundle (`VITE_*`) is public.
- `.env*` is already in `.gitignore`. Never commit tokens, keys, or customer data.
- GitHub Actions are pinned to full commit SHAs with the tag in a comment: keep this convention.
- HTTP headers in `vercel.json` are part of the public security surface and are covered by `src/test/deployment-security.test.ts`: do not weaken them without a verified reason.
- Animations must respect `prefers-reduced-motion`; keep both `MotionConfig reducedMotion="user"` and the global CSS fallback.
- `allowScripts` in `package.json` is the npm 11 install-script allowlist: add entries only after reviewing the script (`npm approve-scripts --allow-scripts-pending` lists pending entries).
- Dependabot opens weekly grouped updates for npm and github-actions with `open-pull-requests-limit: 5`; auto-merge covers patch and minor updates only, while majors remain for manual review. Do not raise limits without an explicit maintainer decision.
- Vulnerabilities are reported privately according to `SECURITY.md`, never through public issues.

## Anti-breaking-change and compatibility

- Do not change `localStorage` keys (`easypiva-disclaimer-storage`, `easypiva-theme-mode`, `easypiva.quote-draft`) without a migration: users would lose real quote drafts.
- Do not change route paths (`/calcolatore`, `/confronto`, `/contributi`, `/quanto-fatturare`, `/pianificazione`, `/preventivo`, `/informativa`): they are public links.
- Preserve the local-first architecture: no backend, no analytics, no runtime network requests.
- Do not change the signature of results exported by `src/lib/calculations/` without updating all consumers and tests.

## Versioning, release, and publication

- SemVer. The version is replicated in `package.json`, `package-lock.json`, and `CITATION.cff`, and the corresponding release is recorded in `CHANGELOG.md`: **update them together**. `README.md` does not carry the version: use dynamic badges.
- The `main` branch is protected: pull request required, 1 approval, resolved conversations, up-to-date branch, linear history, required `build` and `dependency-review` checks. No direct pushes, no force pushes, no history rewrites.
- Release flow: dedicated branch -> green `npm run ci` -> PR with completed template -> squash merge -> `vX.Y.Z` tag -> GitHub Release. See `CONTRIBUTING.md` for contribution rules.
- There is no registry publication: the package is `private` and distribution happens only through the Vercel deployment of `main`.

## Mandatory validation criteria

Before declaring work complete:

1. `npm ci` (or `npm install` if you changed dependencies, so the lockfile stays consistent);
2. `npm run ci` fully green;
3. `npm audit` without new vulnerabilities;
4. documentation, changelog, and version aligned with the actual changes;
5. no secrets, artifacts, or local files in the diff.

## Instructions for AI agents

- Since this is a public repository, assume every line of code, commit, and document can be read by anyone.
- Do not invent regulatory sources, badges, statistics, or command results: report actual output.
- Do not disable tests, lint, or checks to make them pass.
- Prefer small, justified diffs; avoid cosmetic refactors without benefit.
- If fiscal information cannot be verified with a primary source, flag it in the summary instead of changing it.

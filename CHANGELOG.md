# Changelog

All notable changes to EasyPIVA are tracked in this file.

## [Unreleased]

- SEO and rendering: added a single metadata registry for the eight public routes (`src/seo/routes.ts`) and a static build prerender (`scripts/prerender.ts` + SSR entry) that generates a document for each route with title, description, self-canonical, Open Graph, Twitter Card, JSON-LD, H1, and main content already present before JavaScript runs; the client hydrates the markup by preloading the current route chunk, while client navigation updates the same tags from the same source.
- routing: removed the catch-all rewrite from `vercel.json`; enabled `cleanUrls` and `trailingSlash: false`, generated `404.html` with status 404 and `sitemap.xml` from the registry. Canonical routes answer 200 with a clean canonical URL, query strings and slashes produce redirects or canonical URLs, and case variants and unknown URLs answer 404 `noindex` with no canonical or JSON-LD. Added a 404 page with recovery links.
- content: added Italian route-specific guides under each tool (explanation, example verified against the calculations, assumptions, limits, primary sources, review date, and maintainer Michael Gasperini / Mikesoft) and kept the existing disclaimer; updated footers and information page content.
- structured data and social: added truthful JSON-LD (`WebApplication`, `WebPage`, `WebSite`, `Person`, `Organization`, free offer in EUR) with no ratings, reviews, or invented FAQ; completed Open Graph and Twitter Card with the existing 1280x640 image, copied to `public/og/`.
- `/preventivo`: the quote document title becomes an H2 in preview and export, keeping a single page H1 and the off-screen `aria-hidden` export copy.
- performance: eliminated the desktop footer layout shift caused by the Suspense fallback being replaced by the lazy chunk; desktop CLS for `/preventivo` from 0.16 to 0.0002, `/calcolatore` from 0.09 to 0.0001, mobile 0.00; LCP unchanged in the local comparison. Added reproducible measurements (`npm run perf:measure`) and Playwright stability tests.
- tests and documentation: new unit tests for metadata, head, JSON-LD, sitemap, canonical URLs, guides, H1 structure, and 404; new static Playwright suite (`tests/seo/`, `npm run test:e2e:seo`) against the build served with Vercel rules; updated documentation (`docs/seo-rendering.md`, architecture, AGENTS, README, asset provenance).

## [1.2.0] - 2026-10-25

- fixed the employment and similar income limit for access to the flat-rate regime: EUR 30,000 (article 233, paragraph 1, letter f, TUIR 2026 - Legislative Decree 117/2026) instead of EUR 35,000, with tests on the threshold values (29,999/30,000/30,001) and updates to public copy and the fiscal ADR.
- updated public legal sources to the current framework: TUIR 2026 (Legislative Decree 117/2026, articles 11, 13, 232-243 and Annex D) and TU-IVA 2026 (Legislative Decree 10/2026) on the Information page, in the fiscal ADR, in the READMEs, and in constant comments, replacing Law 190/2014 whose paragraphs 54-89 are repealed; added a test that verifies the primary source links.
- made the quote builder recoverable: added a global ErrorBoundary and a page-specific one with a draft restore action, protected pagination with an accessible message instead of a crash, length limits on title, notes, rows, and personal details, and automatic truncation of saved drafts that can no longer be paginated.
- removed demo data insertion in the quote builder: empty optional fields are no longer replaced with fictitious VAT number, tax code, city, and contact details that ended up in the exported document; added an end-to-end test that exports a PDF by filling only required fields.
- fixed the vertical layout budget of A4 pagination: content is sized on the real box (257 mm) and accounts for the 4 mm between blocks, avoiding clipped sections in preview and PDF; added an end-to-end test that verifies there is no overflow.
- made fiscal figures consistent and transparent: the calculator pie chart adds to revenue, the regime comparison subtracts the same actual costs from both regimes, the delta is not shown when the flat-rate regime is not applicable, and IRAP/INAIL/fund/advance payments excluded are spelled out; clarified that the displayed "net" does not subtract actual costs.
- prorated the fixed INPS contribution for partial years of activity and blocked ineligible simulations (employee expenses above EUR 20,000, employment income above EUR 30,000); aligned ATECO labels to Annex D of TUIR 2026.
- added a note in the quote builder about flat-rate VAT rules (no VAT charging, exemption rationale, electronic invoicing).
- improved mobile experience and accessibility: A4 preview always fully visible with pinch-zoom and non-passive wheel zoom, CTA bar below the header, 44 px touch targets, contrast of secondary text in dark mode, readable chart palette with foreground-colored legend, scrollable mobile menu, headings that wrap with text enlarged at 200%, and numeric inputs with a decimal keyboard.
- introduced a numeric input that preserves text while typing: amounts can now be entered with a comma or decimal point in calculator, comparison, contributions, target net, and planning, with normalization on blur.
- improved form accessibility: errors associated with fields through `aria-invalid`/`aria-describedby`, focus on the first invalid field, wizard with announced progressbar, announced calculator results, autofill hints in the quote builder, and a keyboard-visible "Zoom in" button.
- refined Italian copy ("Città", "Validità", "Unità", "non è più disponibile", theme toggle and dialog close in Italian) and completed `llms.txt` with the three missing routes (quanto fatturare, pianificazione, preventivo).
- updated transitive dependencies with the non-breaking fixes from `npm audit` (now no known vulnerabilities) and added the `npm audit` check to the CI pipeline.
- calculator PDF export loads `jsPDF` only when the user exports, removing the library from the initial page bundle.
- excluded local working directories (`.review`, `.tmp`, coverage, test reports) from ESLint and Prettier so unversioned artifacts cannot fail checks.
- removed the differently colored background box around the "Ho compreso, inizia" button in the initial disclaimer: the modal footer is now transparent and aligned with the content.
- introduced fiscal assumption versioning (`FISCAL_PROFILE`, version 2026.1): the version is shown on the Information page, in calculator results, and in the exported PDF title, so every estimate remains tied to the rule set that produced it; the update rule is documented in the fiscal ADR and covered by tests.
- completed assumption versioning: immutable per-version profiles under `src/lib/fiscal/profiles/` with validity interval, SHA-256 checksum, `PROFILES` registry, and calculations executable with an explicit profile; `fiscal-data.ts` remains the compatibility facade.
- added `assumption-changes.ts`, `public/fiscal-profile.json`, and `docs/fiscal/assumption-changelog.md` generated by deterministic scripts, with `npm run fiscal:check` in CI blocking constant changes without version, checksum, and artifact updates.
- added `docs/fiscal/versioning.md` and `npm run fiscal:recalc` to recalculate an estimate with an archived profile; `/informativa` shows version, checksum, public JSON link, update history, and available profiles.
- reproducibility metadata: app version and fiscal profile in the calculator PDF with generation date, app version in the quote footer; rounding rules declared in the profile and shared with currency formatting and quote calculation.
- release 1.2.0: versions aligned in `package.json`, `package-lock.json`, and `CITATION.cff`, with ADR, README, and AGENTS updated to the new fiscal profile structure.

## [1.1.1] - 2026-08-08

- fixed the 2026 INPS calculation for Artisans and Merchants by distinguishing the EUR 93,707 cap for those with contribution seniority as of 31 December 1995 from the EUR 122,295 cap applicable in other cases, with an explicit choice in the three simulators and in the regime comparison;
- documented the two cap tiers in the fiscal ADR and Information page, now linked directly to primary legal sources;
- fixed the default quote date to use the local day and the persistence of the last debounced change when the page closes;
- limited logo upload to PNG, JPEG, and WebP within 1 MB, also sanitizing already stored drafts and showing accessible error messages;
- added an accessible message when PDF generation fails;
- improved accessibility with a skip link, per-route document titles, modal mobile menu with native focus and Escape handling, text label for the calculator chart, and corrected contrast in the hero;
- eliminated the first-load layout shift by making the small home page eager and keeping lazy loading for heavier application routes;
- added axe end-to-end tests on the eight public routes and unit tests for INPS caps, local date, logo, and error handling;
- added static `robots.txt`, `sitemap.xml`, and `llms.txt` to make public routes and the project's informational nature explicit;
- reorganized the README in a product-first way, clarified the scope of issues, and added a dedicated GitHub social preview with documented provenance;
- updated transitive dependencies affected by npm advisories; `npm audit` reports no known vulnerabilities.

## [1.1.0] - 2026-08-02

- removed the unused devDependencies `@types/express` (no Express usage in the project) and `autoprefixer` (the project has no PostCSS pipeline: Tailwind CSS v4 runs through `@tailwindcss/vite`), removing 14 packages from the install tree;
- added `bugs` and `keywords` metadata in `package.json`, aligned with the repository GitHub topics;
- added `repository-code` and `date-released` to `CITATION.cff` and aligned the citable version;
- ignored `.playwright-mcp/` and `.vercel/` so local tooling artifacts do not land in the main branch;
- extended the README with a link to the published web app, a Vercel deployment section, and the repository layout;
- rewrote `AGENTS.md` as a complete operating guide for agents and maintainers (architecture, verified commands, generated files, sensitive fiscal areas, versioning, release, and deployment);
- added `CITATION.cff` to the release checklist;
- updated the development and CI runtime from end-of-life Node.js 20 to Node.js 24 LTS, with `.nvmrc`, `engines` constraints, declared npm, and aligned Node types;
- migrated declarative routing from `react-router-dom` 7 to `react-router` 8, removing the security alert related to unused RSC paths;
- fixed the reverse revenue calculation so it respects the INPS cap also for high targets;
- fixed the warning for new businesses with annualized revenue above EUR 85,000 but actual revenue below the immediate-exit threshold;
- added `.gitattributes`, CODEOWNERS, Actions SHA pins, and the npm install-script allowlist; realigned the Dependabot policy to security-only updates;
- removed the runtime request to Google Fonts by self-hosting Newsreader in the bundle, consistent with the local-first architecture;
- restored type safety after dependency and TypeScript 6 updates (explicit Motion variant typing, nullable Base UI Select callback handling, Recharts formatters tolerant of undefined values, correct narrowing in quote pagination, type declaration for side-effect CSS imports, and Zustand persist generics aligned with the partial state);
- updated TypeScript 5.8 to 6.0, ESLint 9 to 10, and `@eslint/js` 9 to 10; migrated `eslint-plugin-import` to `eslint-plugin-import-x` (ESLint 10 support), adjusting `eslint.config.js`;
- updated artisan and merchant INPS contributions to 2026 values (minimum EUR 18,808, fixed contribution EUR 4,521.36 / EUR 4,611.64) per INPS Circular 14/2026;
- introduced the additional +1% IVS rate on income above EUR 56,224 and the annual contribution cap;
- improved the ordinary regime comparison by adding the self-employment income deduction (article 13 TUIR) and documenting the average surtax rate;
- fixed the calculator chart inconsistency when contributions paid are entered manually;
- fixed the third fixed INPS installment date on the contributions page (16 November 2026);
- made the E2E smoke test deterministic by scoping links to navigation and removing ambiguity with home cards;
- aligned documentation (fiscal assumptions ADR) and the information page with 2026 data;
- standardized source formatting with Prettier;
- resolved 12 local `npm audit` vulnerabilities by updating dependencies within allowed ranges;
- added HTTP security headers to the Vercel deployment (CSP, anti-framing, anti-MIME-sniffing, referrer, and permissions policy), with regression tests on the configuration;
- improved navigation and quote preview accessibility with an accessible name for the mobile theme toggle, `aria-current` on active routes, and explicit scopes on table headers;
- respected `prefers-reduced-motion` in Motion animations, the theme transition, and the CSS fallback.

## [1.0.0] - 2026-05-03

- added GitHub governance with Dependabot, Dependency Review, issue templates, pull request template, and Code of Conduct;
- hardened CI with minimal permissions, concurrency, and Playwright tests included in `npm run ci`;
- updated official GitHub Actions to majors compatible with Node 24 runtime;
- updated README, CONTRIBUTING, SECURITY, architecture, and AGENTS to document the npm workflow, E2E tests, and supply-chain maintenance;
- fixed the 2026 INPS deadlines shown on the contributions page;
- centralized non-negative numeric input normalization in the calculators;
- updated npm dependencies within the project's allowed patch/minor ranges.

## [0.1.0] - 2026-04-17

First documented release of the repository on `main`.

- aligned release metadata and package versioning to `0.1.0`;
- verified project packaging: EasyPIVA is a client-side Vite/React web app, not a VS Code extension, so it has no Marketplace icons or `.vsix` artifacts;
- updated README and repository notes to clarify branding, project status, verification process, and the absence of open branches or pull requests to integrate;
- ignored `tsconfig.tsbuildinfo` to avoid noise in the main branch from local TypeScript artifacts;
- fixed contribution semantics in the flat-rate calculation, with consistent results across calculator, regime comparison, and target net;
- made explicit when the flat-rate regime is no longer available above the threshold, blocking PDF export of an invalid simulation;
- hardened the quote flow: mandatory validation before export, visible warning when autosave fails, and explicit `html2canvas` dependency declaration;
- improved exported quote rendering with readable date and VAT regime labels, adding test coverage for fiscal regressions, preview, and initial disclaimer.

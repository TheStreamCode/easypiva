# 0001 - Fiscal assumptions

## Status

Accepted

## Context

EasyPIVA provides indicative tax simulations for users with an Italian VAT number (Partita IVA). The app must stay transparent about the assumptions behind every calculation.

## Legal framework

- Since 4 July 2026, the flat-rate regime is governed by the Consolidated Text on Income Taxes (TUIR), Legislative Decree No. 117 of 19 June 2026 (Official Gazette No. 152 of 3 July 2026), articles 232-243 and Annex D; paragraphs 54-89 of article 1 of Law 190/2014 are repealed.
- Since 31 January 2026, VAT is governed by the Consolidated Text on Value Added Tax (TU-IVA), Legislative Decree No. 10 of 19 January 2026 (Official Gazette No. 24 of 30 January 2026).
- The 2026 social security values are in INPS Circulars No. 8/2026 (Gestione Separata) and No. 14/2026 (Artisans and Merchants).
- Sources must be cited with their current references: Normattiva for TUIR 2026 and TU-IVA 2026, inps.it for the circulars.

## Decision

- Use 2026 thresholds and fixed rates in a versioned fiscal profile under `src/lib/fiscal/` (`fiscal-data.ts` remains the compatibility facade).
- Treat results as estimates, not professional advice.
- Keep all calculations client-side.
- Persist only non-sensitive preferences, such as the disclaimer acceptance and the theme.
- The quote builder uses the same local-first principle: draft in `localStorage`, PDF export from the rendered DOM.

## Assumption versioning

- The set of thresholds, rates, coefficients, formulas, and rounding rules used by the simulations is an immutable fiscal profile in `src/lib/fiscal/profiles/<version>.ts`; the `PROFILES` registry and the active `CURRENT_PROFILE` live in `src/lib/fiscal/index.ts`.
- `FiscalProfile` contains the year, version (`YEAR.N`), status (`current`/`archived`), validity interval (`validFrom`/`validTo`), review date, primary sources with URLs, rounding rules, constants, and a SHA-256 `checksum` of the canonical representation.
- A released profile is not edited: a fiscal change creates a new version, closes the previous one with `validTo`, and updates `src/lib/fiscal/assumption-changes.ts`, this ADR, `CHANGELOG.md`, and the tests.
- `npm run fiscal:checksum` recalculates and writes the checksum, `npm run fiscal:write` regenerates `public/fiscal-profile.json` and `docs/fiscal/assumption-changelog.md`, and `npm run fiscal:check` verifies that code and artifacts are aligned. CI runs `fiscal:check`.
- The version is shown on the `/informativa` page, in calculator results, and in the PDF title; the calculator PDF also reports the app version and generation date. Past estimates are recalculated with `npm run fiscal:recalc -- --profile <version>`; the full procedure is in `docs/fiscal/versioning.md`.
- The assumption version is independent from the app version: a release may not touch fiscal rules, but a fiscal change must appear in both.

## 2026 IRPEF rates (article 11 TUIR 2026)

- Up to EUR 28,000: 23%
- From EUR 28,001 to EUR 50,000: 33%
- Above EUR 50,000: 43%

## INPS contributions (2026 values)

- Gestione Separata: 26.07% (INPS Circular 8/2026), up to the EUR 122,295 cap.
- Artisans: minimum income EUR 18,808, fixed contribution EUR 4,521.36, rate 24% above the minimum.
- Merchants: minimum income EUR 18,808, fixed contribution EUR 4,611.64, rate 24.48% above the minimum.
- Additional +1% rate on income above EUR 56,224 (25% / 25.48%), up to the applicable cap (INPS Circular 14/2026).
- Artisan/Merchant cap: EUR 93,707 for those with contribution seniority as of 31 December 1995; EUR 122,295 for those without seniority on that date. The interface asks for this information and uses the second case as the default compatible with previous simulations.
- 35% reduction for flat-rate taxpayers with business activity (artisans/merchants), article 241 TUIR 2026.

## Ordinary regime (comparison)

- 2026 IRPEF brackets (see above).
- Deduction for self-employment income (article 13, paragraphs 5 and 7, TUIR 2026), decreasing and zero above EUR 50,000.
- Regional and municipal surtaxes estimated with a representative average rate of 2% (actual rates vary by region and municipality).
- The comparison is a simplified estimate: it does not consider further deductions or credits, IRAP, ISA, or the specific place of residence.

## Flat-rate regime

- Revenue limit: EUR 85,000 (article 232, paragraph 1, letter a, TUIR 2026; prorated by year for new businesses).
- Immediate exit: EUR 100,000 on revenue actually collected, not prorated (article 238, paragraph 1, TUIR 2026).
- Prior-year employment or pension income limit: EUR 30,000 (article 233, paragraph 1, letter f, TUIR 2026, Legislative Decree 117/2026).
- Substitute tax: 15%, or 5% for the starting year and the following four years in the cases provided (article 235, paragraphs 1-2, TUIR 2026).
- The regime does not apply VAT charging on domestic transactions (article 234, paragraph 1, letter a, TUIR 2026).

## Consequences

- Public copy must state that results are indicative.
- The sources page must list current assumptions and storage behavior.
- Every fiscal update requires a coordinated change across data constants, UI copy, and documentation.
- Threshold warnings are centralized in `public-copy.ts` to avoid duplication across calculators.
- Primary sources to cite are TUIR 2026 (Legislative Decree 117/2026) and TU-IVA 2026 (Legislative Decree 10/2026): Law 190/2014, paragraphs 54-89, is repealed.

# Fiscal assumption history

Generated from `src/lib/fiscal/assumption-changes.ts`. Do not edit by hand.

## 2026.1 - 2026-10-25

App release: 1.2.0

Introduction of the versioned profile: 2026 assumptions consolidated and aligned with TUIR 2026 and TU-IVA 2026.

- `limits.redditoDipendente`: 35.000 € -> 30.000 € (source: tuir-2026)
- `sources.forfettario`: L. 190/2014, paragraphs 54-89 -> D.Lgs. 117/2026, articles 232-243 and Annex D (source: tuir-2026)
- `constants.ateco`: labels for macro-categories 45-47 -> Annex D (45, 46.2-46.9, 47.1-47.7, 47.9 and 46.1 separately) (source: tuir-2026)
- `constants.detrazioneLavoroAutonomo`: fixed values in code -> article 13, paragraphs 5 and 7, TUIR 2026 (source: tuir-2026)
- `rounding`: implicit values in code -> currency 0 decimals; quote scale 6 decimals

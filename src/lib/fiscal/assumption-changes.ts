export type AssumptionChangeItem = {
  field: string;
  from: string;
  to: string;
  /** Fiscal source id from the profile, when the change comes from a norm. */
  sourceId?: string;
};

export type AssumptionChange = {
  version: string;
  date: string;
  appRelease: string;
  summary: string;
  changes: readonly AssumptionChangeItem[];
};

// One entry per assumption-set version. The first version records the baseline
// and the corrections that were previously undocumented, so the history starts
// with an honest diff instead of an empty section.
export const ASSUMPTION_CHANGES: readonly AssumptionChange[] = [
  {
    version: '2026.1',
    date: '2026-10-25',
    appRelease: '1.2.0',
    summary:
      'Introduction of the versioned profile: 2026 assumptions consolidated and aligned with TUIR 2026 and TU-IVA 2026.',
    changes: [
      {
        field: 'limits.redditoDipendente',
        from: '35.000 €',
        to: '30.000 €',
        sourceId: 'tuir-2026',
      },
      {
        field: 'sources.forfettario',
        from: 'L. 190/2014, paragraphs 54-89',
        to: 'D.Lgs. 117/2026, articles 232-243 and Annex D',
        sourceId: 'tuir-2026',
      },
      {
        field: 'constants.ateco',
        from: 'labels for macro-categories 45-47',
        to: 'Annex D (45, 46.2-46.9, 47.1-47.7, 47.9 and 46.1 separately)',
        sourceId: 'tuir-2026',
      },
      {
        field: 'constants.detrazioneLavoroAutonomo',
        from: 'fixed values in code',
        to: 'article 13, paragraphs 5 and 7, TUIR 2026',
        sourceId: 'tuir-2026',
      },
      {
        field: 'rounding',
        from: 'implicit values in code',
        to: 'currency 0 decimals; quote scale 6 decimals',
      },
    ],
  },
];

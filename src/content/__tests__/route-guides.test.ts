import { describe, expect, it } from 'vitest';

import {
  GUIDE_SOURCE_IDS,
  ROUTE_GUIDES,
  SITE_DISCLAIMER,
  TRUST_SECTION_HEADING,
  guideText,
} from '../route-guides';
import {
  buildPlanningProjection,
  calculateForfettario,
  calculateInps,
  calculateTargetNet,
  compareRegimes,
} from '@/lib/calculations';
import { FISCAL_PROFILE } from '@/lib/fiscal-data';
import { formatCurrency } from '@/lib/format';
import { ROUTES } from '@/seo/routes';

function normalized(value: string) {
  return value.replaceAll('\u00a0', ' ');
}

function words(value: string) {
  return value.split(/\s+/).filter(Boolean).length;
}

/**
 * Compare an amount written in the guides with the engine output. The copy
 * uses the conventional thousands dot for four-digit amounts (e.g. 2.923 €)
 * while Intl.NumberFormat('it-IT') leaves them ungrouped (2923 €); both are
 * the same value, so grouping dots are stripped before comparing.
 */
function expectAmount(text: string, value: number, decimals = 0) {
  const expected = normalized(formatCurrency(value, decimals)).replaceAll('.', '');
  expect(text.replaceAll('.', '')).toContain(expected);
}

describe('route guides', () => {
  it('covers every indexable route with a substantive guide', () => {
    for (const route of ROUTES) {
      const guide = ROUTE_GUIDES[route.path];
      expect(guide, route.path).toBeDefined();
      expect(guide.sections.length, route.path).toBeGreaterThanOrEqual(2);
      expect(guide.method.length, route.path).toBeGreaterThanOrEqual(1);
      expect(guide.assumptions.length, route.path).toBeGreaterThanOrEqual(3);
      expect(guide.sourceIds.length, route.path).toBeGreaterThanOrEqual(1);
      expect(words(guideText(route.path)), route.path).toBeGreaterThanOrEqual(300);
    }
  });

  it('uses unique section headings and does not repeat paragraphs across routes', () => {
    const headings = new Map<string, string>();
    const paragraphs = new Map<string, string>();

    for (const route of ROUTES) {
      const guide = ROUTE_GUIDES[route.path];
      for (const section of guide.sections) {
        expect(headings.has(section.heading), `duplicated heading ${section.heading}`).toBe(false);
        headings.set(section.heading, route.path);
        for (const paragraph of section.paragraphs) {
          expect(paragraphs.has(paragraph), `duplicated paragraph in ${route.path}`).toBe(false);
          paragraphs.set(paragraph, route.path);
        }
      }
      for (const paragraph of [...guide.method, ...guide.assumptions]) {
        expect(paragraphs.has(paragraph), `duplicated method text in ${route.path}`).toBe(false);
        paragraphs.set(paragraph, route.path);
      }
    }
  });

  it('references real official sources from the fiscal profile', () => {
    const sourceIds = FISCAL_PROFILE.sources.map((source) => source.id);
    expect([...GUIDE_SOURCE_IDS].sort()).toEqual([...sourceIds].sort());

    for (const route of ROUTES) {
      for (const sourceId of ROUTE_GUIDES[route.path].sourceIds) {
        expect(sourceIds).toContain(sourceId);
      }
    }

    // Every calculation page links at least one official source section.
    for (const path of [
      '/calcolatore',
      '/confronto',
      '/contributi',
      '/quanto-fatturare',
      '/pianificazione',
      '/preventivo',
    ] as const) {
      expect(ROUTE_GUIDES[path].sourceIds.length).toBeGreaterThan(0);
    }
  });

  it('keeps the disclaimer wording and trust section title in sync with the site', () => {
    expect(SITE_DISCLAIMER).toContain('non costituiscono consulenza fiscale');
    expect(SITE_DISCLAIMER).toContain('non sostituiscono il parere di un commercialista');
    expect(TRUST_SECTION_HEADING).toBe('Metodo, fonti e limiti');
  });

  it('matches the worked example of the forfettario calculator to the engine', () => {
    const result = calculateForfettario({
      atecoId: '8',
      ricavi: 50000,
      mesiAttivita: 12,
      nuovaAttivita: false,
      contributiVersati: 0,
      speseDipendenti: 0,
      redditoDipendente: 0,
      tipoInps: 'gestioneSeparata',
      riduzioneInps: false,
      contributionHistory: 'post1995',
    });
    const text = normalized(guideText('/calcolatore'));

    expect(result.coefficiente).toBe(0.78);
    expect(result.impostaSostitutiva).toBeCloseTo(4324.905, 6);
    expect(text).toContain('50.000 €');
    expect(text).toContain('78%');
    for (const value of [
      result.redditoLordo,
      result.contributiConsiderati,
      result.redditoNettoImponibile,
      result.impostaSostitutiva,
      result.nettoStimato,
    ]) {
      expectAmount(text, value, 2);
    }
    expect(text).toContain('15%');
    expect(text).toContain('5%');
    expect(text).toContain('85.000 €');
    expect(text).toContain('100.000 €');
  });

  it('matches the worked example of the INPS contributions page to the engine', () => {
    const text = normalized(guideText('/contributi'));
    const gestioneSeparata = calculateInps(30000, 'gestioneSeparata');
    const artigiani = calculateInps(30000, 'artigiani');
    const commercianti = calculateInps(30000, 'commercianti');

    expect(gestioneSeparata.totale).toBeCloseTo(7821, 6);
    expect(artigiani.totale).toBeCloseTo(7207.44, 6);
    expect(commercianti.totale).toBeCloseTo(7351.4416, 6);

    for (const value of [gestioneSeparata.totale, artigiani.totale, commercianti.totale]) {
      expectAmount(text, value, 2);
    }
    for (const claim of [
      '26,07%',
      '18.808 €',
      '4.521,36 €',
      '4.611,64 €',
      '24%',
      '24,48%',
      '56.224 €',
      '93.707 €',
      '122.295 €',
      '35%',
    ]) {
      expect(text, claim).toContain(claim);
    }
  });

  it('matches the worked example of the regime comparison to the engine', () => {
    const result = compareRegimes({
      ricavi: 50000,
      costiReali: 10000,
      atecoId: '8',
      nuovaAttivita: false,
      tipoInps: 'gestioneSeparata',
      riduzioneInps: false,
      contributionHistory: 'post1995',
    });
    const text = normalized(guideText('/confronto'));

    expect(result.winner).toBe('forfettario');
    expect(result.deltaNetto).toBeCloseTo(3021.7222727, 4);
    for (const value of [result.forfettario.netto, result.ordinario.netto, result.deltaNetto]) {
      expectAmount(text, value, 2);
    }
    expect(text).toContain('23%');
    expect(text).toContain('33%');
    expect(text).toContain('43%');
    expect(text).toContain('2%');
    expect(text).toContain('IRAP');
    expect(text).toContain('INAIL');
  });

  it('matches the worked example of the target-net calculator to the engine', () => {
    const result = calculateTargetNet({
      nettoMensile: 2000,
      atecoId: '8',
      nuovaAttivita: false,
      tipoInps: 'gestioneSeparata',
      riduzioneInps: false,
      contributionHistory: 'post1995',
    });
    const text = normalized(guideText('/quanto-fatturare'));

    expect(result.nettoAnnuo).toBe(24000);
    expect(result.ricaviNecessari).toBeCloseTo(33795.3962, 2);
    for (const value of [
      result.ricaviNecessari,
      result.tasseStimate,
      result.inpsStimato,
      result.costiForfettari,
    ]) {
      expectAmount(text, value);
    }
    expect(text).toContain('2.000 €');
    expect(text).toContain('24.000 €');
    expect(text).toContain('85.000 €');
    expect(text).toContain('100.000 €');
  });

  it('matches the worked examples of the planning page to the engine', () => {
    const below = buildPlanningProjection(Array(12).fill(7000));
    const over = buildPlanningProjection(Array(12).fill(7100));
    const exit = buildPlanningProjection(Array(12).fill(8400));
    const text = normalized(guideText('/pianificazione'));

    expect(below.totaleAnnuo).toBe(84000);
    expect(below.warnings).toEqual([]);
    expect(over.totaleAnnuo).toBe(85200);
    expect(over.warnings.map((warning) => warning.code)).toEqual(['revenue-over-85000']);
    expect(exit.totaleAnnuo).toBe(100800);
    expect(exit.warnings.map((warning) => warning.code)).toEqual(['revenue-over-100000']);

    expect(text).toContain('84.000 €');
    expect(text).toContain('85.200 €');
    expect(text).toContain('100.800 €');
    expect(text).toContain('85.000 €');
    expect(text).toContain('100.000 €');
  });

  it('keeps the fiscal profile dates quoted in the guides aligned with the profile', () => {
    expect(FISCAL_PROFILE.year).toBe(2026);
    expect(FISCAL_PROFILE.version).toBe('2026.1');
    expect(FISCAL_PROFILE.reviewedAt).toBe('2026-10-25');
    expect(FISCAL_PROFILE.validFrom).toBe('2026-01-01');

    expect(guideText('/informativa')).toContain('2026.1');
    expect(guideText('/informativa')).toContain('25 ottobre 2026');
    expect(guideText('/informativa')).toContain('17 dicembre 2026');
  });

  it('keeps the preventivo guide factual about local-only data and VAT limits', () => {
    const text = guideText('/preventivo');

    expect(text).toContain('localStorage');
    expect(text).toContain('non una fattura');
    expect(text).toContain('TU-IVA 2026');
    expect(text).toContain('art. 234 TUIR 2026');
    expect(text).toContain('nessun server');
  });
});

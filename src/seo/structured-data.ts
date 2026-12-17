import {
  LICENSE_URL,
  MAINTAINER_NAME,
  MAINTAINER_ORGANIZATION,
  MAINTAINER_URL,
  ROUTES,
  SITE_NAME,
  SITE_URL,
  canonicalUrl,
  type RouteMeta,
} from './routes';

// Truthful structured data only: every top-level claim mirrors content that is
// visible on the site (free and open source app, named maintainer, 2026 sources,
// review date). No ratings, reviews or FAQ entries are emitted.

export const APPLICATION_CATEGORY = 'FinanceApplication';
export const APPLICATION_OPERATING_SYSTEM = 'Any';
export const APPLICATION_LANGUAGE = 'it-IT';

export const APPLICATION_FEATURES = [
  'Calcolatore del regime forfettario 2026',
  'Confronto tra regime forfettario e ordinario',
  'Simulazione dei contributi INPS 2026',
  'Calcolo inverso del fatturato per un netto obiettivo',
  'Pianificazione dei ricavi mensili e limite di 85.000 euro',
  'Creazione di preventivi con anteprima A4 ed export PDF',
] as const;

export function buildStructuredData(route: RouteMeta) {
  const canonical = canonicalUrl(route.path);
  const home = ROUTES[0];
  const homeDescription = home?.description ?? route.description;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: MAINTAINER_ORGANIZATION,
        url: MAINTAINER_URL,
      },
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#maintainer`,
        name: MAINTAINER_NAME,
        url: MAINTAINER_URL,
        worksFor: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        inLanguage: APPLICATION_LANGUAGE,
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}/#app`,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        description: homeDescription,
        applicationCategory: APPLICATION_CATEGORY,
        operatingSystem: APPLICATION_OPERATING_SYSTEM,
        inLanguage: APPLICATION_LANGUAGE,
        isAccessibleForFree: true,
        license: LICENSE_URL,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
        },
        creator: { '@id': `${SITE_URL}/#maintainer` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        maintainer: { '@id': `${SITE_URL}/#maintainer` },
        featureList: [...APPLICATION_FEATURES],
      },
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: route.title,
        description: route.description,
        inLanguage: APPLICATION_LANGUAGE,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#app` },
        dateModified: route.lastReviewed,
        author: { '@id': `${SITE_URL}/#maintainer` },
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  };
}

/** Serialized JSON-LD, safe to embed inside a <script> data block. */
export function serializeStructuredData(route: RouteMeta): string {
  return JSON.stringify(buildStructuredData(route), null, 2).replaceAll('<', '\\u003c');
}

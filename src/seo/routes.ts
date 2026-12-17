// Single source of truth for public route metadata, navigation labels and
// sitemap entries. It is shared by the build-time prerender, the Vite dev
// head injection, the client-side metadata updates and the tests.

export const SITE_URL = 'https://easypiva.vercel.app';
export const SITE_NAME = 'EasyPIVA';

const ITALIAN_MONTHS = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
] as const;

/** Deterministic Italian date label for an ISO date (e.g. 17 dicembre 2026). */
export function formatItalianDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const monthLabel = ITALIAN_MONTHS[(month ?? 1) - 1] ?? '';
  return `${day} ${monthLabel} ${year}`;
}

export const CONTENT_REVIEWED_AT = '2026-12-17';
export const CONTENT_REVIEWED_LABEL = formatItalianDate(CONTENT_REVIEWED_AT);

export const SOCIAL_IMAGE_PATH = '/og/easypiva-social-preview.png';
export const SOCIAL_IMAGE_WIDTH = 1280;
export const SOCIAL_IMAGE_HEIGHT = 640;
export const SOCIAL_IMAGE_ALT =
  'EasyPIVA: simulazioni fiscali indicative per la Partita IVA italiana';

export const MAINTAINER_NAME = 'Michael Gasperini';
export const MAINTAINER_ORGANIZATION = 'Mikesoft';
export const MAINTAINER_URL = 'https://mikesoft.it';
export const REPOSITORY_URL = 'https://github.com/TheStreamCode/easypiva';
export const LICENSE_URL = 'https://opensource.org/license/mit';

export type RoutePath =
  | '/'
  | '/calcolatore'
  | '/confronto'
  | '/contributi'
  | '/quanto-fatturare'
  | '/pianificazione'
  | '/preventivo'
  | '/informativa';

export type RouteMeta = {
  path: RoutePath;
  /** Label shown in the persistent sidebar navigation. */
  navLabel: string;
  /** Unique document title for the route. */
  title: string;
  /** Unique meta description for the route. */
  description: string;
  /** Visible content review date, ISO 8601 (YYYY-MM-DD). */
  lastReviewed: string;
};

export const ROUTES: readonly RouteMeta[] = [
  {
    path: '/',
    navLabel: 'Dashboard',
    title: 'EasyPIVA 2026: calcolatori fiscali per la Partita IVA',
    description:
      'Strumenti gratuiti e open source per stimare regime forfettario, contributi INPS, confronto regimi e preventivi nel 2026.',
    lastReviewed: CONTENT_REVIEWED_AT,
  },
  {
    path: '/calcolatore',
    navLabel: 'Calcolatore Forfettario',
    title: 'Calcolatore forfettario 2026: tasse e netto | EasyPIVA',
    description:
      'Calcola imposta sostitutiva, contributi INPS e netto nel regime forfettario 2026 con una simulazione gratuita e senza registrazione.',
    lastReviewed: CONTENT_REVIEWED_AT,
  },
  {
    path: '/confronto',
    navLabel: 'Confronto Regimi',
    title: 'Forfettario o ordinario: confronto 2026 | EasyPIVA',
    description:
      'Confronta regime forfettario e ordinario nel 2026: stima tasse, contributi e netto annuo partendo da ricavi e costi reali.',
    lastReviewed: CONTENT_REVIEWED_AT,
  },
  {
    path: '/contributi',
    navLabel: 'Contributi INPS',
    title: 'Contributi INPS 2026: simulazione per cassa | EasyPIVA',
    description:
      'Simula i contributi INPS 2026 per Gestione Separata, Artigiani e Commercianti in base a reddito imponibile e cassa previdenziale.',
    lastReviewed: CONTENT_REVIEWED_AT,
  },
  {
    path: '/quanto-fatturare',
    navLabel: 'Quanto Fatturare',
    title: 'Quanto fatturare per il netto desiderato | EasyPIVA',
    description:
      'Scopri quanto fatturare per ottenere il netto mensile desiderato nel 2026, con stima di tasse, contributi e costi forfettari.',
    lastReviewed: CONTENT_REVIEWED_AT,
  },
  {
    path: '/pianificazione',
    navLabel: 'Pianificazione',
    title: 'Pianificazione ricavi e limite 85.000 € | EasyPIVA',
    description:
      'Pianifica i ricavi mensili del 2026 e monitora il limite degli 85.000 euro del regime forfettario con una proiezione cumulata.',
    lastReviewed: CONTENT_REVIEWED_AT,
  },
  {
    path: '/preventivo',
    navLabel: 'Preventivo',
    title: 'Crea preventivi con PDF: gratuito e local-first | EasyPIVA',
    description:
      'Crea preventivi con anteprima A4 ed export PDF direttamente nel browser. Gratuito, open source e senza account.',
    lastReviewed: CONTENT_REVIEWED_AT,
  },
  {
    path: '/informativa',
    navLabel: 'Informativa',
    title: 'Fonti, metodo e privacy delle simulazioni | EasyPIVA',
    description:
      "Fonti normative 2026, metodo di calcolo, privacy e limiti delle simulazioni fiscali di EasyPIVA. Leggi condizioni d'uso e disclaimer.",
    lastReviewed: CONTENT_REVIEWED_AT,
  },
] as const;

export const NOT_FOUND_META = {
  title: 'Pagina non trovata | EasyPIVA',
  description:
    'La pagina richiesta non esiste su EasyPIVA. Torna alla dashboard o scegli uno strumento per simulazioni fiscali e preventivi.',
  robots: 'noindex, follow',
} as const;

export const INDEXABLE_ROBOTS = 'index, follow';

const ROUTES_BY_PATH = new Map<string, RouteMeta>(ROUTES.map((route) => [route.path, route]));

/** Strict lookup: only canonical clean paths match. */
export function getRoute(path: string): RouteMeta | undefined {
  return ROUTES_BY_PATH.get(path);
}

/**
 * Removes trailing slashes from a pathname (except for the root). Used only to
 * pick the initial page chunk and to resolve dev-server URLs; Vercel redirects
 * trailing-slash variants to the canonical clean URL before serving the app.
 */
export function normalizePathname(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
}

/**
 * Route lookup used while the app is running. Trailing slashes are tolerated
 * only so that dev-server matches and client navigation agree; Vercel
 * redirects them to the canonical clean URL before serving the app.
 */
export function resolveRoute(pathname: string): RouteMeta | undefined {
  return getRoute(normalizePathname(pathname));
}

export function canonicalUrl(path: RoutePath): string {
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

export function absoluteSiteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildSitemapXml(routes: readonly RouteMeta[] = ROUTES): string {
  const urls = routes
    .map((route) => {
      const lastmod = route.lastReviewed ? `<lastmod>${route.lastReviewed}</lastmod>` : '';
      return `  <url><loc>${escapeHtml(canonicalUrl(route.path))}</loc>${lastmod}</url>`;
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    '</urlset>',
    '',
  ].join('\n');
}

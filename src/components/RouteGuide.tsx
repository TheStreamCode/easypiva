import { ExternalLink } from 'lucide-react';

import {
  MAINTAINER_ROLE,
  SITE_DISCLAIMER,
  TRUST_SECTION_HEADING,
  getRouteGuide,
  type GuideSourceId,
} from '@/content/route-guides';
import { FISCAL_PROFILE } from '@/lib/fiscal-data';
import { formatFiscalProfileValidity } from '@/lib/fiscal-profile';
import {
  MAINTAINER_NAME,
  MAINTAINER_ORGANIZATION,
  MAINTAINER_URL,
  formatItalianDate,
  getRoute,
  type RoutePath,
} from '@/seo/routes';

/**
 * Crawlable, route-specific explanatory content and trust signals rendered
 * below the interactive tool. It is static markup, so it is part of the
 * prerendered HTML and does not depend on client state.
 */
export function RouteGuide({ path }: { path: RoutePath }) {
  const route = getRoute(path);
  const guide = getRouteGuide(path);

  if (!route) return null;

  const slug = path === '/' ? 'home' : path.slice(1).replaceAll('/', '-');
  const sources = FISCAL_PROFILE.sources.filter((source) =>
    guide.sourceIds.includes(source.id as GuideSourceId),
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 border-t border-zinc-200 pt-10 dark:border-zinc-800">
      <div className="flex flex-col gap-8">
        {guide.sections.map((section, index) => {
          const headingId = `guida-${slug}-${index + 1}`;
          return (
            <section
              key={section.heading}
              aria-labelledby={headingId}
              className="flex flex-col gap-3"
            >
              <h2
                id={headingId}
                className="text-xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100"
              >
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph, paragraphIndex) => (
                <p
                  key={paragraphIndex}
                  className="leading-relaxed text-zinc-600 dark:text-zinc-400"
                >
                  {paragraph}
                </p>
              ))}
              {section.bullets ? (
                <ul className="ml-2 list-inside list-disc space-y-2 text-zinc-700 dark:text-zinc-300">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>

      <section
        aria-labelledby={`metodo-fonti-${slug}`}
        className="flex flex-col gap-6 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 text-sm dark:border-zinc-800 dark:bg-zinc-900/40 md:p-8"
      >
        <div className="flex flex-col gap-3">
          <h2
            id={`metodo-fonti-${slug}`}
            className="text-xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            {TRUST_SECTION_HEADING}
          </h2>
          {guide.method.map((paragraph, index) => (
            <p key={index} className="leading-relaxed text-zinc-600 dark:text-zinc-400">
              {paragraph}
            </p>
          ))}
          <p className="leading-relaxed text-zinc-600 dark:text-zinc-400">
            Riferimento: assunzioni fiscali {FISCAL_PROFILE.year}, versione {FISCAL_PROFILE.version}{' '}
            ({formatFiscalProfileValidity()}), riviste il{' '}
            {formatItalianDate(FISCAL_PROFILE.reviewedAt)}. Il profilo completo, lo storico e il
            checksum sono pubblicati nella{' '}
            <a
              href="/informativa"
              className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              pagina Informativa e Privacy
            </a>
            .
          </p>
          <ul className="ml-2 list-inside list-disc space-y-2 text-zinc-700 dark:text-zinc-300">
            {guide.assumptions.map((assumption) => (
              <li key={assumption}>{assumption}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-medium text-zinc-900 dark:text-zinc-100">Fonti primarie</h3>
          <ul className="flex flex-col gap-2">
            {sources.map((source) => (
              <li key={source.id}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1.5 font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  <span>{source.label}</span>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-6 border-t border-zinc-200 pt-5 dark:border-zinc-800 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <h3 className="font-medium text-zinc-900 dark:text-zinc-100">Ultima revisione</h3>
            <p className="text-zinc-600 dark:text-zinc-400">
              Contenuti rivisti il{' '}
              <time
                dateTime={route.lastReviewed}
                className="font-medium text-zinc-900 dark:text-zinc-100"
              >
                {formatItalianDate(route.lastReviewed)}
              </time>
              . Le assunzioni fiscali sono state riviste il{' '}
              {formatItalianDate(FISCAL_PROFILE.reviewedAt)}.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-medium text-zinc-900 dark:text-zinc-100">Manutenzione</h3>
            <p className="text-zinc-600 dark:text-zinc-400">
              <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                {MAINTAINER_NAME}, {MAINTAINER_ORGANIZATION}
              </strong>{' '}
              — {MAINTAINER_ROLE}. Cura il codice, le assunzioni fiscali documentate e la revisione
              editoriale dei contenuti.{' '}
              <a
                href={MAINTAINER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                mikesoft.it
              </a>
            </p>
          </div>
        </div>

        <p className="border-t border-zinc-200 pt-5 text-xs leading-relaxed text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          {SITE_DISCLAIMER}
        </p>
      </section>
    </div>
  );
}

export default RouteGuide;

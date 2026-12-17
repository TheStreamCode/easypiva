import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  ROUTE_GUIDES,
  SITE_DISCLAIMER,
  TRUST_SECTION_HEADING,
  getRouteGuide,
} from '@/content/route-guides';
import { FISCAL_PROFILE } from '@/lib/fiscal-data';
import { ROUTES, formatItalianDate, type RoutePath } from '@/seo/routes';
import { RouteGuide } from '../RouteGuide';

describe('RouteGuide', () => {
  for (const route of ROUTES) {
    it(`renders unique guide sections, sources, review date and maintainer for ${route.path}`, () => {
      const guide = getRouteGuide(route.path);
      const { container } = render(<RouteGuide path={route.path} />);

      // The page keeps its own H1; the guide only contributes H2/H3 headings.
      expect(container.querySelectorAll('h1')).toHaveLength(0);

      for (const section of guide.sections) {
        expect(
          screen.getByRole('heading', { level: 2, name: section.heading }),
          `${route.path}: ${section.heading}`,
        ).toBeInTheDocument();
      }

      expect(
        screen.getByRole('heading', { level: 2, name: TRUST_SECTION_HEADING }),
      ).toBeInTheDocument();

      const time = container.querySelector('time');
      expect(time).toHaveAttribute('datetime', route.lastReviewed);
      expect(time).toHaveTextContent(formatItalianDate(route.lastReviewed));

      expect(container.textContent).toContain('Michael Gasperini, Mikesoft');
      expect(container.textContent).toContain('Ideatore e maintainer di EasyPIVA');
      expect(container.textContent).toContain(`versione ${FISCAL_PROFILE.version}`);
      expect(container.textContent).toContain(formatItalianDate(FISCAL_PROFILE.reviewedAt));

      expect(screen.getByText(SITE_DISCLAIMER)).toBeInTheDocument();
      expect(container.querySelector('a[href="/informativa"]')).not.toBeNull();

      for (const sourceId of guide.sourceIds) {
        const source = FISCAL_PROFILE.sources.find((candidate) => candidate.id === sourceId)!;
        const sourceLinks = container.querySelectorAll(`a[href="${source.url}"]`);
        expect(sourceLinks.length, `${route.path}: ${sourceId}`).toBeGreaterThan(0);
        for (const link of sourceLinks) {
          expect(link).toHaveAttribute('target', '_blank');
          expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        }
      }
    });
  }

  it('rejects no route gracefully', () => {
    const { container } = render(<RouteGuide path={'/not-a-route' as RoutePath} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps guide source references bounded to the fiscal profile', () => {
    for (const route of ROUTES) {
      const guide = ROUTE_GUIDES[route.path];
      for (const sourceId of guide.sourceIds) {
        expect(FISCAL_PROFILE.sources.some((source) => source.id === sourceId)).toBe(true);
      }
    }
  });
});

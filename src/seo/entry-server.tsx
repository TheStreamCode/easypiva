import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { MotionConfig } from 'motion/react';

import { AppRoutes, type PreloadedPages } from '@/App';
import { ErrorBoundary } from '../components/ErrorBoundary';
import Calculator from '@/pages/Calculator';
import Comparison from '@/pages/Comparison';
import Contributions from '@/pages/Contributions';
import Planning from '@/pages/Planning';
import QuoteBuilder from '@/pages/QuoteBuilder';
import Sources from '@/pages/Sources';
import TargetNet from '@/pages/TargetNet';

// The SSR entry imports every page eagerly, so renderToString produces the
// complete page markup on the first pass. The client keeps code-splitting via
// route-loaders.ts and preloads the current route chunk before hydrating.
const SERVER_PAGES: PreloadedPages = {
  '/calcolatore': Calculator,
  '/confronto': Comparison,
  '/contributi': Contributions,
  '/quanto-fatturare': TargetNet,
  '/pianificazione': Planning,
  '/preventivo': QuoteBuilder,
  '/informativa': Sources,
};

function renderWithLocation(location: string): string {
  return renderToString(
    <StaticRouter location={location}>
      <MotionConfig reducedMotion="user">
        <ErrorBoundary>
          <AppRoutes pages={SERVER_PAGES} />
        </ErrorBoundary>
      </MotionConfig>
    </StaticRouter>,
  );
}

/** Renders the full application HTML for a canonical route or any unknown path. */
export function renderRoute(pathname: string): string {
  return renderWithLocation(pathname);
}

/** Renders the not-found document body (no canonical, no structured data). */
export function renderNotFound(): string {
  return renderWithLocation('/__not-found__');
}

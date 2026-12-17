import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import App, { type PreloadedPages } from './App.tsx';
import { normalizePathname } from './seo/routes';
import { ROUTE_LOADERS, type LazyRoutePath } from './seo/route-loaders';
import './index.css';

async function bootstrap() {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Elemento root non trovato');
  }

  // Load the current route chunk before hydrating so the prerendered page is
  // never swapped for the Suspense fallback on first load.
  const pathname = normalizePathname(window.location.pathname);
  const loader = ROUTE_LOADERS[pathname as LazyRoutePath];
  let initialPages: PreloadedPages | undefined;

  if (loader) {
    try {
      const module = await loader();
      initialPages = { [pathname as LazyRoutePath]: module.default };
    } catch (error) {
      console.error('Preload della pagina iniziale non riuscito:', error);
    }
  }

  const app = (
    <StrictMode>
      <MotionConfig reducedMotion="user">
        <App initialPages={initialPages} />
      </MotionConfig>
    </StrictMode>
  );

  if (rootElement.hasChildNodes()) {
    hydrateRoot(rootElement, app);
  } else {
    // Development server and client-only fallbacks have no prerendered HTML.
    createRoot(rootElement).render(app);
  }
}

void bootstrap();

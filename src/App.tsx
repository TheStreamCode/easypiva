import { Suspense, useEffect, type ComponentType } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router';
import Layout from './components/Layout';
import NotFound from './pages/NotFound';
import Home from './pages/Home';
import { DisclaimerModal } from './components/DisclaimerModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { applyRouteMetadata } from './seo/client-metadata';
import { LAZY_ROUTE_PAGES, LAZY_ROUTE_PATHS, type LazyRoutePath } from './seo/route-loaders';

/**
 * Pages that the client preloaded before hydration. When present, the eager
 * component is rendered instead of the lazy wrapper, so the first client
 * render matches the prerendered HTML without suspending.
 */
export type PreloadedPages = Partial<Record<LazyRoutePath, ComponentType>>;

function RouteFallback() {
  return <div className="p-6 text-sm text-zinc-500">Caricamento...</div>;
}

function RoutePage({ path, pages }: { path: LazyRoutePath; pages?: PreloadedPages }) {
  const Page = pages?.[path] ?? LAZY_ROUTE_PAGES[path];
  return <Page />;
}

/**
 * Route tree shared by the browser app and the build-time renderer. The
 * preloaded pages map is only provided by the client bootstrap and the SSR
 * entry; normal client-side navigation uses the lazy chunks.
 */
export function AppRoutes({ pages }: { pages?: PreloadedPages }) {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        {LAZY_ROUTE_PATHS.map((path) => (
          <Route
            key={path}
            path={path.slice(1)}
            element={
              <Suspense fallback={<RouteFallback />}>
                <RoutePage path={path} pages={pages} />
              </Suspense>
            }
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

/** Keeps title, canonical, social tags and JSON-LD in sync on client navigation. */
function RouteMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    applyRouteMetadata(pathname);
  }, [pathname]);

  return null;
}

function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = 'true';
  }, []);

  return null;
}

export default function App({ initialPages }: { initialPages?: PreloadedPages } = {}) {
  return (
    <Router>
      <RouteMetadata />
      <HydrationMarker />
      <DisclaimerModal />
      <ErrorBoundary>
        <AppRoutes pages={initialPages} />
      </ErrorBoundary>
    </Router>
  );
}

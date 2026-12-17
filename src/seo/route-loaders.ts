import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

// Home stays in the main bundle (it is small and it is the landing page); the
// other routes keep their own chunks. main.tsx preloads the chunk of the
// current route before hydrating, so the prerendered HTML is never replaced by
// the Suspense fallback on first load.
export const ROUTE_LOADERS = {
  '/calcolatore': () => import('../pages/Calculator'),
  '/confronto': () => import('../pages/Comparison'),
  '/contributi': () => import('../pages/Contributions'),
  '/quanto-fatturare': () => import('../pages/TargetNet'),
  '/pianificazione': () => import('../pages/Planning'),
  '/preventivo': () => import('../pages/QuoteBuilder'),
  '/informativa': () => import('../pages/Sources'),
} as const;

export type LazyRoutePath = keyof typeof ROUTE_LOADERS;

export const LAZY_ROUTE_PATHS = Object.keys(ROUTE_LOADERS) as LazyRoutePath[];

export const LAZY_ROUTE_PAGES: Record<LazyRoutePath, LazyExoticComponent<ComponentType>> = {
  '/calcolatore': lazy(ROUTE_LOADERS['/calcolatore']),
  '/confronto': lazy(ROUTE_LOADERS['/confronto']),
  '/contributi': lazy(ROUTE_LOADERS['/contributi']),
  '/quanto-fatturare': lazy(ROUTE_LOADERS['/quanto-fatturare']),
  '/pianificazione': lazy(ROUTE_LOADERS['/pianificazione']),
  '/preventivo': lazy(ROUTE_LOADERS['/preventivo']),
  '/informativa': lazy(ROUTE_LOADERS['/informativa']),
};

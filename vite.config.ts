import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { SEO_HEAD_PLACEHOLDER, renderHeadTags } from './src/seo/head';
import { getRoute, type RouteMeta } from './src/seo/routes';

const homeRoute = getRoute('/');
if (!homeRoute) {
  throw new Error('Route metadata for / is missing');
}
const homeMeta: RouteMeta = homeRoute;

/**
 * The production document head is generated for every route by
 * scripts/prerender.ts, which replaces HEAD_PLACEHOLDER after `vite build`.
 * During development the app is rendered client-side, so the dev server gets
 * the home metadata immediately and src/seo/client-metadata.ts updates it on
 * navigation.
 */
function seoDevHeadPlugin(): Plugin {
  return {
    name: 'easypiva-seo-dev-head',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (ctx.server) {
          return html.replace(SEO_HEAD_PLACEHOLDER, () => renderHeadTags(homeMeta));
        }
        return html;
      },
    },
  };
}

export default defineConfig(() => ({
  plugins: [react(), tailwindcss(), seoDevHeadPlugin()],
  resolve: {
    alias: [
      { find: /^@\/components\//, replacement: `${path.resolve(__dirname, './components')}/` },
      { find: /^@\//, replacement: `${path.resolve(__dirname, './src')}/` },
    ],
  },
  server: {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify - file watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
  },
}));

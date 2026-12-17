import { describe, expect, it } from 'vitest';

import configJson from '../../vercel.json';

type VercelHeader = {
  key: string;
  value: string;
};

type VercelConfig = {
  cleanUrls?: boolean;
  trailingSlash?: boolean;
  headers?: Array<{
    source: string;
    headers: VercelHeader[];
  }>;
  rewrites?: Array<{
    source: string;
    destination: string;
  }>;
  routes?: unknown[];
};

const config = configJson as VercelConfig;

describe('Vercel deployment policy', () => {
  it('serves prerendered route files with clean URLs and no trailing slash', () => {
    expect(config.cleanUrls).toBe(true);
    expect(config.trailingSlash).toBe(false);
  });

  it('does not rewrite unknown routes to the SPA shell', () => {
    // Every canonical route is a real HTML file and unknown paths must reach
    // the 404.html document with an actual 404 status.
    const catchAllRewrites = (config.rewrites ?? []).filter(
      ({ source, destination }) => source === '/(.*)' && destination === '/index.html',
    );
    expect(catchAllRewrites).toEqual([]);
    expect(config.routes ?? []).toEqual([]);
  });

  it('applies the required security headers to every route', () => {
    const routePolicy = config.headers?.find(({ source }) => source === '/(.*)');
    const headers = new Map(routePolicy?.headers.map(({ key, value }) => [key, value]));

    expect(headers.get('Content-Security-Policy')).toContain("default-src 'self'");
    expect(headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect(headers.get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=()');
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('X-Frame-Options')).toBe('DENY');
  });
});

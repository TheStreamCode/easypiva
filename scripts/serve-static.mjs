// Minimal local server for the production build. It mirrors the Vercel
// runtime behaviour configured in vercel.json (cleanUrls, trailingSlash: false,
// custom 404.html, security headers) so the prerendered output and the SEO
// tests can be verified without deploying.
//
// Usage: node scripts/serve-static.mjs [--port 4174] [--dir dist]

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const PORT = Number(readArg('--port', process.env.PORT ?? '4173'));
const DIST_DIR = resolve(ROOT, readArg('--dir', 'dist'));
const HOST = '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function loadConfiguredHeaders() {
  try {
    const config = JSON.parse(readFileSync(resolve(ROOT, 'vercel.json'), 'utf8'));
    const headers = {};
    for (const rule of config.headers ?? []) {
      // The project only uses a catch-all header rule; apply it to every path.
      for (const header of rule.headers ?? []) {
        headers[header.key] = header.value;
      }
    }
    return headers;
  } catch {
    return {};
  }
}

const configuredHeaders = loadConfiguredHeaders();

/**
 * Resolves a URL path to a file inside dist using exact, case-sensitive
 * segment matching. This matters on case-insensitive filesystems (Windows,
 * macOS) where a plain existsSync() would wrongly serve /CALCOLATORE.
 */
function resolveExactFile(relativePath) {
  const segments = relativePath.split('/').filter(Boolean);

  if (segments.some((segment) => segment === '.' || segment === '..')) {
    return null;
  }

  let current = DIST_DIR;
  for (const segment of segments) {
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return null;
    }
    const match = entries.find((entry) => entry.name === segment);
    if (!match) return null;
    current = resolve(current, segment);
  }

  try {
    return statSync(current).isFile() ? current : null;
  } catch {
    return null;
  }
}

function sendHeaders(response, status, contentType, length) {
  response.writeHead(status, {
    ...configuredHeaders,
    'Content-Type': contentType,
    'Content-Length': length,
    'Cache-Control': 'no-store',
  });
}

function redirect(response, location) {
  response.writeHead(308, { Location: location, 'Cache-Control': 'no-store' });
  response.end();
}

function sendFile(request, response, filePath, status = 200) {
  const body = readFileSync(filePath);
  const contentType = MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  sendHeaders(response, status, contentType, body.length);
  if (request.method === 'HEAD') {
    response.end();
  } else {
    response.end(body);
  }
}

function sendNotFound(request, response) {
  const notFoundFile = resolveExactFile('/404.html');
  if (notFoundFile) {
    sendFile(request, response, notFoundFile, 404);
    return;
  }
  const body = Buffer.from('404 Not Found', 'utf8');
  sendHeaders(response, 404, 'text/plain; charset=utf-8', body.length);
  if (request.method === 'HEAD') {
    response.end();
  } else {
    response.end(body);
  }
}

function handleRequest(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end();
    return;
  }

  let url;
  try {
    url = new URL(request.url ?? '/', `http://${HOST}:${PORT}`);
  } catch {
    response.writeHead(400);
    response.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400);
    response.end();
    return;
  }

  if (pathname.includes('\0') || pathname.includes('\\')) {
    sendNotFound(request, response);
    return;
  }

  // trailingSlash: false
  if (pathname.length > 1 && pathname.endsWith('/')) {
    redirect(response, `${pathname.replace(/\/+$/, '') || '/'}${url.search}`);
    return;
  }

  // cleanUrls: true
  if (pathname.endsWith('.html')) {
    const clean = pathname === '/index.html' ? '/' : pathname.slice(0, -'.html'.length);
    redirect(response, `${clean}${url.search}`);
    return;
  }

  // Exact static asset (assets, images, robots.txt, sitemap.xml, ...).
  const staticFile = resolveExactFile(pathname);
  if (staticFile) {
    sendFile(request, response, staticFile);
    return;
  }

  // Clean route file: /calcolatore -> calcolatore.html.
  if (pathname !== '/') {
    const routeFile = resolveExactFile(`${pathname}.html`);
    if (routeFile) {
      // /404 and /404.html are handled by the not-found path below.
      if (pathname === '/404') {
        sendNotFound(request, response);
        return;
      }
      sendFile(request, response, routeFile);
      return;
    }
  }

  if (pathname === '/') {
    const homeFile = resolveExactFile('/index.html');
    if (homeFile) {
      sendFile(request, response, homeFile);
      return;
    }
  }

  sendNotFound(request, response);
}

if (!existsSync(DIST_DIR) || !existsSync(resolve(DIST_DIR, 'index.html'))) {
  console.error('dist/index.html not found. Run `npm run build` before serving dist.');
  process.exit(1);
}

const server = createServer(handleRequest);

server.listen(PORT, HOST, () => {
  console.log(`Serving ${DIST_DIR} on http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Laboratory CLS/LCP measurement for the public routes (SITE-06).
//
// Mirrors the audit method: headless Chromium via Playwright, CPU throttling
// 1x, no network throttling, a fresh browser context per trace and the
// disclaimer already accepted. Each trace waits `--settle-ms` after load so
// late layout shifts are captured.
//
// Usage:
//   npm run build
//   npm run serve:dist                       (in another terminal, port 4173)
//   npm run perf:measure                     (defaults to http://127.0.0.1:4173)
//   node scripts/measure-performance.mjs --base-url https://easypiva.vercel.app
//   node scripts/measure-performance.mjs --json perf-results.json

import { chromium } from '@playwright/test';

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const baseUrl = readArg('--base-url', 'http://127.0.0.1:4173').replace(/\/+$/, '');
const settleMs = Number(readArg('--settle-ms', '2500'));
const jsonPath = readArg('--json', '');
const disclaimer = readArg('--disclaimer', 'accepted');

const desktop = {
  label: 'desktop 1440x900 dpr1',
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  isMobile: false,
  hasTouch: false,
};

const mobile = {
  label: 'mobile 390x844 dpr3',
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

const scenarios = [
  { viewport: mobile, route: '/' },
  { viewport: mobile, route: '/calcolatore' },
  { viewport: mobile, route: '/preventivo' },
  { viewport: desktop, route: '/' },
  { viewport: desktop, route: '/calcolatore' },
  { viewport: desktop, route: '/calcolatore', repeat: true },
  { viewport: desktop, route: '/preventivo' },
  { viewport: desktop, route: '/preventivo', repeat: true },
];

async function measure(browser, scenario) {
  const { viewport } = scenario;
  const context = await browser.newContext({
    viewport: viewport.viewport,
    deviceScaleFactor: viewport.deviceScaleFactor,
    isMobile: viewport.isMobile,
    hasTouch: viewport.hasTouch,
  });
  await context.addInitScript(
    ({ accept }) => {
      if (accept) {
        localStorage.setItem(
          'easypiva-disclaimer-storage',
          JSON.stringify({ state: { hasAcceptedDisclaimer: true }, version: 0 }),
        );
      }
      window.__perf = { cls: 0, shifts: [], lcp: null, fcp: null };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__perf.cls += entry.value;
            window.__perf.shifts.push({
              value: Number(entry.value.toFixed(5)),
              startTime: Math.round(entry.startTime),
              sources: (entry.sources ?? []).map((source) => ({
                node: source.node
                  ? `${source.node.tagName}${source.node.id ? '#' + source.node.id : ''}.${String(
                      source.node.className ?? '',
                    )
                      .split(' ')
                      .slice(0, 3)
                      .join('.')}`
                  : null,
                top: Math.round(source.previousRect.top),
                nextTop: Math.round(source.currentRect.top),
              })),
            });
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__perf.lcp = {
            ms: Math.round(entry.startTime),
            element: entry.element
              ? `${entry.element.tagName}.${String(entry.element.className ?? '')
                  .split(' ')
                  .slice(0, 3)
                  .join('.')}`
              : null,
            size: entry.size,
          };
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            window.__perf.fcp = Math.round(entry.startTime);
          }
        }
      }).observe({ type: 'paint', buffered: true });
    },
    { accept: disclaimer === 'accepted' },
  );

  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  const started = Date.now();
  await page.goto(`${baseUrl}${scenario.route}`, { waitUntil: 'load', timeout: 60_000 });
  const loadMs = Date.now() - started;
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {});
  await page.waitForTimeout(settleMs);

  const metrics = await page.evaluate(() => window.__perf);
  await context.close();

  return {
    viewport: viewport.label,
    url: `${baseUrl}${scenario.route}${scenario.repeat ? ' (repeat)' : ''}`,
    lcp_ms: metrics.lcp?.ms ?? null,
    lcp_element: metrics.lcp?.element ?? null,
    fcp_ms: metrics.fcp,
    cls: Number(metrics.cls.toFixed(4)),
    shifts: metrics.shifts,
    load_ms: loadMs,
    console_errors: consoleErrors,
  };
}

const browser = await chromium.launch();
const results = [];
try {
  for (const scenario of scenarios) {
    const result = await measure(browser, scenario);
    results.push(result);
    console.log(
      `${result.url} | ${result.viewport} | LCP ${result.lcp_ms} ms | FCP ${result.fcp_ms} ms | CLS ${result.cls}`,
    );
  }
} finally {
  await browser.close();
}

const report = {
  measured_at: new Date().toISOString(),
  method:
    'Headless Chromium (Playwright), CPU throttling 1x, no network throttling, fresh context per trace, disclaimer ' +
    disclaimer +
    ', settle ' +
    settleMs +
    ' ms. Laboratory observations only, not field data.',
  base_url: baseUrl,
  results,
};

console.log('\n| Viewport | Route | LCP (ms) | CLS |');
console.log('| --- | --- | ---: | ---: |');
for (const result of results) {
  const route = result.url.replace(baseUrl, '');
  console.log(
    `| ${result.viewport} | \`${route}\` | ${result.lcp_ms} | ${result.cls.toFixed(2)} |`,
  );
}

if (jsonPath) {
  const { writeFile } = await import('node:fs/promises');
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`\nJSON written to ${jsonPath}`);
}

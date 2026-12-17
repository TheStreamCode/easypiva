import { expect, test } from '@playwright/test';

// Laboratory guard for SITE-06: after prerendering, the desktop quote page and
// calculator must no longer shift the footer when the lazy route chunk arrives.
// Measurements mirror the audit method: CPU throttling 1x, no network
// throttling, one fresh context per trace, disclaimer already accepted.
const BASE_URL = 'http://127.0.0.1:4174';

type LayoutMetrics = {
  cls: number;
  shifts: Array<{ value: number; startTime: number }>;
  lcp: number | null;
};

type Scenario = {
  name: string;
  path: string;
  viewport: { width: number; height: number };
  deviceScaleFactor: number;
  isMobile: boolean;
  hasTouch: boolean;
};

const desktop = {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  isMobile: false,
  hasTouch: false,
};

const mobile = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

const scenarios: Scenario[] = [
  { name: 'desktop /preventivo', path: '/preventivo', ...desktop },
  { name: 'desktop /preventivo (repeat)', path: '/preventivo', ...desktop },
  { name: 'mobile /preventivo', path: '/preventivo', ...mobile },
  { name: 'desktop /calcolatore', path: '/calcolatore', ...desktop },
  { name: 'desktop /calcolatore (repeat)', path: '/calcolatore', ...desktop },
  { name: 'mobile /calcolatore', path: '/calcolatore', ...mobile },
];

test.describe.configure({ mode: 'serial' });

test.describe('layout stability after prerendering', () => {
  for (const scenario of scenarios) {
    test(`${scenario.name}: CLS <= 0.1 and LCP within lab budget`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: scenario.viewport,
        deviceScaleFactor: scenario.deviceScaleFactor,
        isMobile: scenario.isMobile,
        hasTouch: scenario.hasTouch,
      });
      await context.addInitScript(() => {
        localStorage.setItem(
          'easypiva-disclaimer-storage',
          JSON.stringify({ state: { hasAcceptedDisclaimer: true }, version: 0 }),
        );

        const metrics: LayoutMetrics = { cls: 0, shifts: [], lcp: null };
        (window as unknown as { __layoutMetrics: LayoutMetrics }).__layoutMetrics = metrics;

        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const shift = entry as PerformanceEntry & {
              value: number;
              hadRecentInput: boolean;
            };
            if (!shift.hadRecentInput) {
              metrics.cls += shift.value;
              metrics.shifts.push({
                value: shift.value,
                startTime: Math.round(shift.startTime),
              });
            }
          }
        }).observe({ type: 'layout-shift', buffered: true });

        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            metrics.lcp = Math.round(entry.startTime);
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      });

      const page = await context.newPage();
      const response = await page.goto(`${BASE_URL}${scenario.path}`, { waitUntil: 'load' });
      expect(response?.status()).toBe(200);
      await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true', null, {
        timeout: 15_000,
      });
      // Layout shifts are recorded for the whole window; wait past the
      // 0.5-1.5 s window where the old lazy-chunk shift used to happen.
      await page.waitForTimeout(2_000);

      const metrics = await page.evaluate(
        () => (window as unknown as { __layoutMetrics: LayoutMetrics }).__layoutMetrics,
      );
      const h1Count = await page.locator('h1').count();

      // Reported as annotations so a failing CI run shows the actual numbers.
      test.info().annotations.push({
        type: 'layout-metrics',
        description: JSON.stringify({ ...metrics, h1Count, viewport: scenario.name }),
      });

      expect(h1Count).toBe(1);
      expect(metrics.cls, `CLS ${JSON.stringify(metrics.shifts)}`).toBeLessThanOrEqual(0.1);
      expect(metrics.lcp).not.toBeNull();
      expect(metrics.lcp ?? 0).toBeGreaterThan(0);
      expect(metrics.lcp ?? 0).toBeLessThan(2500);

      await context.close();
    });
  }
});

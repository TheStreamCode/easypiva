import { expect, test, type Page } from '@playwright/test';

async function dismissWelcomeModal(page: Page) {
  // The disclaimer is mounted client-side after hydration (it is not part of
  // the prerendered HTML), so wait for the app to be ready before checking it.
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
  const acceptButton = page.getByRole('button', { name: /Ho compreso, inizia/i });
  await acceptButton.waitFor({ state: 'visible', timeout: 3_000 }).catch(() => {});
  if (await acceptButton.isVisible().catch(() => false)) {
    await acceptButton.click();
    await acceptButton.waitFor({ state: 'hidden' });
  }
}

test('renders the main public pages', async ({ page }) => {
  await page.goto('/');
  await dismissWelcomeModal(page);

  // Scope ai link della navigazione: i nomi delle voci (es. "Preventivo")
  // coincidono con le card della home, quindi senza scope il match è ambiguo.
  const nav = page.getByRole('navigation');
  await expect(nav.getByRole('link', { name: 'Calcolatore Forfettario' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Confronto Regimi' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Contributi INPS' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Pianificazione', exact: true })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Preventivo' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Informativa' })).toBeVisible();

  const routes = [
    ['/calcolatore', /Calcolatore Forfettario/i],
    ['/confronto', /Confronto Regimi 2026/i],
    ['/contributi', /Contributi INPS 2026/i],
    ['/quanto-fatturare', /Quanto Fatturare/i],
    ['/pianificazione', /Pianificazione Previsionale/i],
    ['/informativa', /Informativa e Privacy/i],
  ] as const;

  for (const [route, heading] of routes) {
    await page.goto(route);
    await dismissWelcomeModal(page);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
});

test('exports a preventivo pdf from the preview page', async ({ page }) => {
  await page.goto('/preventivo');
  await dismissWelcomeModal(page);

  await expect(page.getByTestId('quote-preview-root')).toBeVisible();
  await expect(page.getByTestId('quote-export-button')).toBeVisible();

  await page.locator('#providerName').fill('Studio Smoke');
  await page.locator('#providerEmail').fill('smoke@example.com');
  await page.locator('#providerAddress').fill('Via Smoke 1');
  await page.locator('#providerCity').fill('Roma');
  await page.locator('#providerVatNumber').fill('IT12345678901');
  await page.locator('#clientName').fill('Cliente Smoke');
  await page.locator('#clientEmail').fill('cliente-smoke@example.com');
  await page.locator('#clientAddress').fill('Via Cliente 2');
  await page.locator('#quoteNumber').fill('SMOKE-001');
  await page.locator('#title').fill('Preventivo smoke');
  await page.locator('#lineItems\\.0\\.description').fill('Servizio smoke test');
  await page.locator('#lineItems\\.0\\.unitPrice').fill('100');

  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('quote-export-button').click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/^preventivo.*\.pdf$/i);
});

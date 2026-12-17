import { expect, test } from '@playwright/test';

async function dismissWelcomeModal(page: import('@playwright/test').Page) {
  // The disclaimer is mounted client-side after hydration, so wait for the
  // app to be ready before dismissing it.
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === 'true');
  const acceptButton = page.getByRole('button', { name: /Ho compreso, inizia/i });
  await acceptButton.waitFor({ state: 'visible', timeout: 3_000 }).catch(() => {});
  if (await acceptButton.isVisible().catch(() => false)) {
    await acceptButton.click();
    await acceptButton.waitFor({ state: 'hidden' });
  }
}

test('the preventivo page fits inside mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/preventivo');
  await dismissWelcomeModal(page);

  const previewPage = page.locator('[data-testid="quote-preview-root"] .quote-a4-page').first();
  await expect(previewPage).toBeVisible();

  const box = await previewPage.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.width).toBeLessThanOrEqual(390);
  expect(box!.height).toBeLessThanOrEqual(844);
});

test('the preventivo sheet is not clipped horizontally on a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/preventivo');
  await dismissWelcomeModal(page);

  const previewSurface = page
    .locator('[data-testid="quote-preview-root"] .quote-preview-surface')
    .first();
  const previewPage = page.locator('[data-testid="quote-preview-root"] .quote-a4-page').first();
  await expect(previewPage).toBeVisible();

  const surfaceBox = await previewSurface.boundingBox();
  const pageBox = await previewPage.boundingBox();
  expect(surfaceBox).toBeTruthy();
  expect(pageBox).toBeTruthy();
  expect(pageBox!.width).toBeLessThanOrEqual(surfaceBox!.width + 1);
});

test('the full-screen preventivo modal fits inside mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/preventivo');
  await dismissWelcomeModal(page);

  await page.getByRole('button', { name: /ingrandisci/i }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  const modalPage = dialog.locator('.quote-a4-page').first();
  const box = await modalPage.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.width).toBeLessThanOrEqual(390);
  expect(box!.height).toBeLessThanOrEqual(844);
});

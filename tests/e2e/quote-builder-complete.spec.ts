import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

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

test('completes a preventivo with logo and exports a pdf', async ({ page }) => {
  await page.goto('/preventivo');
  await dismissWelcomeModal(page);

  await page.locator('#providerName').fill('Studio Gamma');
  await page.locator('#providerEmail').fill('info@studiogamma.it');
  await page.locator('#providerAddress').fill('Via Roma 10');
  await page.locator('#providerCity').fill('Milano');
  await page.locator('#providerVatNumber').fill('IT12345678901');
  await page.locator('#providerTaxCode').fill('STDGMM80A01F205X');
  await page.locator('#providerPhone').fill('+39 02 1234567');
  await page.locator('#providerWebsite').fill('https://studiogamma.it');

  await page.locator('#clientName').fill('Cliente Demo');
  await page.locator('#clientEmail').fill('cliente@example.com');
  await page.locator('#clientAddress').fill('Via Torino 20');
  await page.locator('#clientCity').fill('Torino');
  await page.locator('#clientVatNumber').fill('IT10987654321');
  await page.locator('#clientTaxCode').fill('CLNDMO80A01F205X');

  await page.locator('#quoteNumber').fill('PREV-2026-001');
  await page.locator('#title').fill('Sviluppo sito responsive');
  await page.locator('#offerValidity').fill('30 giorni');
  await page.locator('#deliveryTiming').fill('3 settimane');

  const logoInput = page.locator('input[type="file"]');
  await logoInput.setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  });

  const description = page.locator('#lineItems\\.0\\.description');
  await description.fill(
    'Progettazione e sviluppo front-end responsive con componenti riutilizzabili',
  );
  await page.locator('#lineItems\\.0\\.quantity').fill('1');
  await page.locator('#lineItems\\.0\\.unitPrice').fill('3200');

  await page.getByRole('button', { name: 'Aggiungi voce' }).click();
  const secondDescription = page.locator('#lineItems\\.1\\.description');
  await secondDescription.fill('Ottimizzazione accessibilità e test end-to-end');
  await page.locator('#lineItems\\.1\\.quantity').fill('1');
  await page.locator('#lineItems\\.1\\.unitPrice').fill('900');

  await page.locator('#discount').fill('5');
  await page.locator('#vatExemptionReason').fill('Regime IVA ordinario');
  await page.locator('#paymentBeneficiary').fill('Studio Gamma SRL');
  await page.locator('#paymentIban').fill('IT60X0542811101000000123456');
  await page.locator('#paymentBankName').fill('Banca Demo');
  await page.locator('#paymentInstructions').fill('50% anticipo, saldo a consegna');
  await page.locator('#causale').fill('Sviluppo preventivo demo');
  await page.locator('#notes').fill('Test e2e con logo e export finale.');

  await expect(page.getByTestId('quote-preview-root')).toBeVisible();

  // Every rendered A4 page must keep its blocks inside the real content box,
  // which is inset by 16mm at the top and 24mm at the bottom.
  const contentOverflows = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#quote-export-root .quote-a4-content')).map((element) =>
      Math.max(0, element.scrollHeight - element.clientHeight),
    ),
  );
  expect(contentOverflows.length).toBeGreaterThan(0);
  expect(Math.max(...contentOverflows)).toBeLessThanOrEqual(2);

  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('quote-export-button').click();
  const download = await downloadPromise;

  const pdfPath = await download.path();
  expect(pdfPath).toBeTruthy();
  const pdfBytes = await readFile(pdfPath!);
  const pdfText = pdfBytes.toString('latin1');

  expect(pdfText).toContain('Studio Gamma');
  expect(pdfText).toContain('Cliente Demo');
  expect(pdfText).toContain('PREV-2026-001');
  expect(pdfText).not.toContain('EasyPIVA Studio Creativo');
  expect(pdfText).not.toContain('Atelier Luce Srl');

  expect(download.suggestedFilename()).toMatch(/^preventivo.*\.pdf$/i);
});

test('exports only the data entered, without demo placeholders', async ({ page }) => {
  await page.goto('/preventivo');
  await dismissWelcomeModal(page);

  await page.locator('#providerName').fill('Studio Solo Dati');
  await page.locator('#providerEmail').fill('info@studiosolodati.it');
  await page.locator('#providerAddress').fill('Via Reale 1');
  await page.locator('#providerCity').fill('Bologna');
  await page.locator('#providerVatNumber').fill('IT11122233344');
  await page.locator('#clientName').fill('Cliente Reale');
  await page.locator('#clientEmail').fill('cliente@reale.it');
  await page.locator('#clientAddress').fill('Via Cliente 9');
  await page.locator('#quoteNumber').fill('PREV-REAL-001');
  await page.locator('#title').fill('Preventivo con dati reali');
  await page.locator('#lineItems\\.0\\.description').fill('Consulenza');

  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('quote-export-button').click();
  const download = await downloadPromise;

  const pdfPath = await download.path();
  expect(pdfPath).toBeTruthy();
  const pdfText = (await readFile(pdfPath!)).toString('latin1');

  expect(pdfText).toContain('Studio Solo Dati');
  expect(pdfText).toContain('Cliente Reale');
  expect(pdfText).not.toContain('EasyPIVA Studio Creativo');
  expect(pdfText).not.toContain('Atelier Luce Srl');
  expect(pdfText).not.toContain('IT10987654321');
  expect(pdfText).not.toContain('RSSMRA90A01F205X');
  expect(pdfText).not.toContain('00186 Roma RM');
});

import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/'); });

test('typical: live font preview, simulated suggestion, submit and download', async ({ page }, testInfo) => {
  await page.screenshot({ path: testInfo.outputPath('desktop.png'), fullPage: true });
  await page.getByLabel('Embroidery text').fill('AM');
  await page.locator('input[name="font"][value="modern"]').check();
  await expect(page.locator('#embroidery')).toHaveText('AM');
  await expect(page.locator('#embroidery')).toHaveAttribute('font-family', 'Arial, sans-serif');
  await page.getByLabel('What are you dressing for?').selectOption('formal');
  await page.getByRole('button', { name: 'Suggest a font' }).click();
  await expect(page.locator('#suggestion')).toContainText('not a live AI response');
  await page.getByRole('button', { name: 'Use this font' }).click();
  await expect(page.locator('#embroidery')).toHaveAttribute('font-family', 'Georgia, serif');
  await page.getByRole('button', { name: 'Submit my design' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#receipt-details')).toContainText('AM');
  await expect(page.locator('#receipt-details')).toContainText('Classic Serif');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download design receipt' }).click();
  const download = await downloadEvent;
  const stream = await download.createReadStream();
  let contents = ''; for await (const chunk of stream) contents += chunk;
  const receipt = JSON.parse(contents);
  expect(receipt.text).toBe('AM');
  expect(receipt.font).toBe('classic');
  expect(receipt.status).toBe('prototype-only');
  await page.getByRole('button', { name: 'Back to my design' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByLabel('Embroidery text')).toHaveValue('AM');
});

test('challenge: long name fits embroidery area and receipt matches', async ({ page }) => {
  const text = 'ALEXANDER & CO. 12';
  await page.getByLabel('Embroidery text').fill(text);
  await page.locator('input[name="font"][value="varsity"]').check();
  await page.locator('input[name="polo"][value="forest"]').check();
  await page.locator('input[name="thread"][value="ivory"]').check();
  await expect(page.locator('#character-count')).toHaveText('18 / 18');
  await expect(page.locator('#polo-body')).toHaveAttribute('fill', '#244b40');
  await expect(page.locator('#embroidery')).toHaveAttribute('fill', '#f6f1e5');
  const box = await page.locator('#embroidery').evaluate(el => { const b = el.getBBox(); return { width: b.width, x: b.x }; });
  expect(box.width).toBeLessThan(115);
  expect(box.x).toBeGreaterThan(300);
  await page.getByRole('button', { name: 'Submit my design' }).click();
  await expect(page.locator('#receipt-details')).toContainText(text);
  await expect(page.locator('#receipt-details')).toContainText('Varsity Block');
  await expect(page.locator('#receipt-details')).toContainText('Forest / Ivory');
});

test('invalid: empty, whitespace, and unsupported input show errors and allow recovery', async ({ page }) => {
  for (const text of ['', '   ', '🎓']) {
    await page.getByLabel('Embroidery text').fill(text);
    await page.getByRole('button', { name: 'Submit my design' }).click();
    await expect(page.locator('#design-error')).not.toBeEmpty();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByLabel('Embroidery text')).toBeFocused();
  }
  await page.getByLabel('Embroidery text').fill('ND');
  await page.getByRole('button', { name: 'Submit my design' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('low contrast blocks submission; reset restores a valid starting design', async ({ page }) => {
  await page.locator('input[name="thread"][value="navy"]').check();
  await page.getByRole('button', { name: 'Submit my design' }).click();
  await expect(page.getByRole('alert')).toContainText('lighter thread');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('#embroidery')).toHaveText('ND');
  await expect(page.locator('#embroidery')).toHaveAttribute('fill', '#d9b66b');
  await page.getByRole('button', { name: 'Submit my design' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('mobile: no overflow and the full task is usable at 390px', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel('Embroidery text').fill('JD');
  await page.locator('input[name="font"][value="script"]').check();
  await page.screenshot({ path: testInfo.outputPath('mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Submit my design' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#receipt-details')).toContainText('JD');
  await expect(page.locator('#receipt-details')).toContainText('Signature Script');
});

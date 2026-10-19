import { test, expect } from '@playwright/test';

// These tests exercise the deployed UI. Write requests never reach its server.
// Synthetic responses verify the confirmation experience, not real fulfillment.
test.beforeEach(async ({ page }) => {
  await page.route('**/*', async route => {
    const request = route.request();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
      if (new URL(request.url()).pathname === '/api/design-requests') {
        const data = request.postDataJSON();
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ...data, id: 'ND-TEST-ONLY', status: 'queued' }),
        });
      } else await route.abort();
    } else await route.continue();
  });
  await page.goto('/');
  await expect(page.getByLabel('Embroidery text')).toBeVisible();
});

async function enterTestContact(page) {
  await page.getByLabel('Your name').fill('Prototype Test');
  await page.getByLabel('Email address').fill('prototype-test@example.com');
}

test('typical: live preview and confirmation with a simulated server response', async ({ page }) => {
  await page.getByLabel('Embroidery text').fill('ND CLASS OF 2027');
  await page.locator('#polo-navy').check();
  await expect(page.locator('.embroidery-preview')).toHaveText('ND CLASS OF 2027');
  await expect(page.locator('.preview-caption')).toContainText('Navy');
  await enterTestContact(page);
  const outgoing = page.waitForRequest(r => new URL(r.url()).pathname === '/api/design-requests' && r.method() === 'POST');
  await page.getByRole('button', { name: 'Send to the design team' }).click();
  expect((await outgoing).postDataJSON()).toMatchObject({
    embroideryText: 'ND CLASS OF 2027', poloColor: 'navy', threadColor: 'gold',
  });
  await expect(page.getByTestId('status-request-success')).toContainText('Request received.');
  await expect(page.getByTestId('status-request-success')).toContainText('ND CLASS OF 2027');
  await expect(page.getByTestId('status-request-success')).toContainText('ND-TEST-ONLY');
  await page.getByRole('button', { name: 'Create another design' }).click();
  await expect(page.getByLabel('Embroidery text')).toHaveValue('NOTRE DAME');
});

test('challenge: 24 characters and back/front view preserve the design', async ({ page }) => {
  const text = 'CLASS OF 2027 & FRIENDS!';
  expect(text.length).toBe(24);
  await page.getByLabel('Embroidery text').fill(text);
  await expect(page.getByTestId('text-character-count')).toHaveText('24 / 24');
  await expect(page.locator('.embroidery-preview')).toHaveText(text);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Front', exact: true }).click();
  await expect(page.locator('.embroidery-preview')).toHaveText(text);
  await enterTestContact(page);
  await page.getByRole('button', { name: 'Send to the design team' }).click();
  await expect(page.getByTestId('status-request-success')).toContainText(text);
});

test('invalid: missing, whitespace-only text and malformed email block requests', async ({ page }) => {
  let posts = 0;
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/design-requests') posts++;
  });
  const submit = page.getByRole('button', { name: 'Send to the design team' });
  await expect(submit).toBeDisabled();
  await enterTestContact(page);
  for (const text of ['', '   ']) {
    await page.getByLabel('Embroidery text').fill(text);
    await expect(submit).toBeDisabled();
  }
  await page.getByLabel('Embroidery text').fill('ND');
  await page.getByLabel('Email address').fill('not-an-email');
  await submit.click();
  expect(await page.getByLabel('Email address').evaluate(el => el.validity.typeMismatch)).toBe(true);
  await expect(page.getByTestId('status-request-success')).toHaveCount(0);
  expect(posts).toBe(0);
});

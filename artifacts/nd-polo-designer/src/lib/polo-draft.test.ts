import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { DRAFT_VERSION, emptyDraft, formatMoney, isSafeCheckoutUrl, parseDraft, saveDraft, loadDraft } from './polo-draft.ts';

test('valid draft preserves design, contact, view, size, and quantity', () => {
  const draft = { ...emptyDraft, name: 'Test Buyer', email: 'buyer@example.com', embroideryText: 'RWANDA', notes: 'Sample', poloColor: 'maroon' as const, view: 'back' as const, size: 'XXXXL' as const, quantity: 3 };
  assert.deepEqual(parseDraft({ v: DRAFT_VERSION, d: draft }), draft);
});
test('corrupt, outdated and tampered drafts do not restore', () => {
  for (const raw of [null, {}, { v: 0, d: emptyDraft }, { v: DRAFT_VERSION, d: { ...emptyDraft, quantity: 0 } }, { v: DRAFT_VERSION, d: { ...emptyDraft, size: 'XS' } }, { v: DRAFT_VERSION, d: { ...emptyDraft, embroideryText: 'x'.repeat(25) } }]) {
    assert.equal(parseDraft(raw), null);
  }
});
test('checkout redirects reject unsafe destinations', () => {
  assert.equal(isSafeCheckoutUrl('https://example.myshopify.com/checkouts/123'), true);
  for (const url of ['javascript:alert(1)', 'http://example.myshopify.com/x', 'https://shopify.com.evil.com/x', 'https://evil.com', 'https://example.myshopify.com:8000/x', 'https://user:pass@shopify.com/x']) assert.equal(isSafeCheckoutUrl(url), false);
});
test('money formatting uses actual amount and currency', () => {
  assert.equal(formatMoney('35.00', 'USD'), '$35.00');
  assert.equal(formatMoney(70, 'USD'), '$70.00');
});
test('blocked browser storage fails safely without a redirect', () => {
  // Node has no window; both helpers must catch unavailable storage.
  assert.equal(saveDraft(emptyDraft), false);
  assert.equal(loadDraft(), null);
});

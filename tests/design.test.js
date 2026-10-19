import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DESIGN, validateDesign, suggestFont, createSubmission } from '../design.js';

test('typical: formal suggestion produces a matching submission', () => {
  const suggestion = suggestFont('formal');
  const design = { ...INITIAL_DESIGN, text: 'AM', font: suggestion.font };
  const receipt = createSubmission(design, 'test-typical', new Date('2026-10-19T10:00:00Z'));
  assert.equal(receipt.text, 'AM');
  assert.equal(receipt.font, 'classic');
  assert.equal(receipt.status, 'prototype-only');
  assert.equal(receipt.id, 'ND-test-typical');
});

test('challenge: maximum-length name, punctuation, and varsity font survive submission', () => {
  const design = { ...INITIAL_DESIGN, text: 'ALEXANDER & CO. 12', font: 'varsity' };
  assert.equal(design.text.length, 18);
  assert.equal(validateDesign(design), '');
  assert.equal(createSubmission(design).text, design.text);
});

test('invalid: empty and whitespace-only embroidery cannot submit', () => {
  for (const text of ['', '   ']) {
    const design = { ...INITIAL_DESIGN, text };
    assert.match(validateDesign(design), /Add your embroidery/);
    assert.throws(() => createSubmission(design), /Add your embroidery/);
  }
});

test('unsupported, overlong, and tampered values are rejected', () => {
  for (const text of ['🎓', '<script>', 'a'.repeat(19)]) {
    assert.notEqual(validateDesign({ ...INITIAL_DESIGN, text }), '');
  }
  assert.notEqual(validateDesign({ ...INITIAL_DESIGN, font: 'unknown' }), '');
});

test('matching low-contrast colors must be corrected', () => {
  assert.match(validateDesign({ ...INITIAL_DESIGN, thread: 'navy' }), /lighter thread/);
  assert.match(validateDesign({ ...INITIAL_DESIGN, polo: 'cream', thread: 'ivory' }), /darker thread/);
});

test('each supported occasion gives an actionable recommendation', () => {
  for (const occasion of ['formal', 'everyday', 'personal', 'team']) {
    const suggestion = suggestFont(occasion);
    assert.equal(validateDesign({ ...INITIAL_DESIGN, font: suggestion.font }), '');
    assert.ok(suggestion.reason.length > 20);
  }
  assert.equal(suggestFont('unknown'), null);
});

test('receipts trim surrounding spaces and remain independent of later edits', () => {
  const design = { ...INITIAL_DESIGN, text: ' AM ' };
  const receipt = createSubmission(design);
  design.text = 'BC';
  assert.equal(receipt.text, 'AM');
});

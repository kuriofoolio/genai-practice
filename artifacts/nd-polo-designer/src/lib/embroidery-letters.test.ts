import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { embroideryLetters } from './embroidery-letters.ts';

test('only the first N becomes the logo, including lowercase n', () => {
  for (const text of ['NANN', 'ANN', 'NIGERIAN', 'nAnN', 'KENYA', '🇰🇪 NANN']) {
    const letters = embroideryLetters(text);
    assert.equal(letters.filter((letter) => letter.isLogo).length, 1, text);
    assert.equal(letters.findIndex((letter) => letter.isLogo), Array.from(text).findIndex((letter) => /n/i.test(letter)), text);
    assert.equal(letters.map((letter) => letter.character).join(''), text);
  }
  assert.equal(embroideryLetters('NANN').map((letter) => letter.isLogo ? '[ND]' : letter.character).join(''), '[ND]ANN');
});

test('empty text and text without N never show a logo', () => {
  for (const text of ['', '   ', 'ARMÉIA', 'TOKYO']) {
    assert.ok(embroideryLetters(text).every((letter) => !letter.isLogo), text);
  }
});

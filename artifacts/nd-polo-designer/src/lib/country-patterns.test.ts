import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { countryPatterns, detectCountryPattern } from './country-patterns.ts';

test('requested countries and their cities select their flag palettes', () => {
  for (const [text, name, colors] of [
    ['RWANDA', 'Rwanda', ['#00a1de', '#fad201', '#20603d']],
    ['Kigali', 'Rwanda', ['#00a1de', '#fad201', '#20603d']],
    ['Burundi', 'Burundi', ['#ce1126', '#ffffff', '#1eb53a']],
    ['Bujumbura', 'Burundi', ['#ce1126', '#ffffff', '#1eb53a']],
    ['Gitega', 'Burundi', ['#ce1126', '#ffffff', '#1eb53a']],
    ['Switzerland', 'Switzerland', ['#ff0000', '#ffffff']],
    ['Zürich', 'Switzerland', ['#ff0000', '#ffffff']],
    ['Swiss alumni', 'Switzerland', ['#ff0000', '#ffffff']],
    ['ARMENIA', 'Armenia', ['#d90012', '#0033a0', '#f2a800']],
    ['Yerevan', 'Armenia', ['#d90012', '#0033a0', '#f2a800']],
    ['KAZAKHSTAN', 'Kazakhstan', ['#00afca', '#fec50c']],
    ['Astana', 'Kazakhstan', ['#00afca', '#fec50c']],
    ['Almaty', 'Kazakhstan', ['#00afca', '#fec50c']],
  ] as const) {
    const pattern = detectCountryPattern(text);
    assert.equal(pattern?.name, name);
    assert.deepEqual(pattern?.colors, colors);
  }
});

test('every prepared alias selects its own country and has valid colors', () => {
  assert.equal(countryPatterns.length, 195, '195 country palettes stay available');
  assert.equal(new Set(countryPatterns.map((country) => country.name)).size, countryPatterns.length);
  const aliases = new Set<string>();
  for (const country of countryPatterns) {
    assert.ok(country.colors.length >= 2);
    for (const color of country.colors) assert.match(color, /^#[a-f0-9]{6}$/i);
    for (const alias of country.aliases) {
      assert.ok(!aliases.has(alias), `Duplicate alias: ${alias}`);
      aliases.add(alias);
      assert.equal(detectCountryPattern(alias)?.name, country.name, alias);
    }
  }
});

test('longer country phrases win over overlapping shorter names', () => {
  for (const [text, name] of [
    ['SOUTH SUDAN', 'South Sudan'],
    ['Sudan', 'Sudan'],
    ['Guinea-Bissau', 'Guinea-Bissau'],
    ['Equatorial Guinea', 'Equatorial Guinea'],
    ['Guinea', 'Guinea'],
    ['DR CONGO', 'Democratic Republic of the Congo'],
    ['Republic of the Congo', 'Republic of the Congo'],
    ['Democratic Republic of the Congo', 'Democratic Republic of the Congo'],
    ["Côte d’Ivoire", 'Ivory Coast'],
    ['São Tomé and Príncipe', 'São Tomé and Príncipe'],
    ['Papua New Guinea', 'Papua New Guinea'],
    ['Dominican Republic', 'Dominican Republic'],
    ['North Korea', 'North Korea'],
    ['TRINIDAD AND TOBAGO', 'Trinidad and Tobago'],
  ]) assert.equal(detectCountryPattern(text)?.name, name);
});

test('existing embroidery matches remain supported without substring guesses', () => {
  assert.equal(detectCountryPattern('INIA')?.name, 'India');
  assert.equal(detectCountryPattern('NAIROBI')?.name, 'Kenya');
  assert.equal(detectCountryPattern('HOUSTON')?.name, 'United States');
  for (const text of ['', '   ', 'ANN', 'UKULELE', 'MALIBU', 'NIGERIAN', 'CONGO']) {
    assert.equal(detectCountryPattern(text), undefined, text);
  }
});

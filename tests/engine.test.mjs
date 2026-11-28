import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deck } from '../docs/deck.mjs';
import { drawCards, localIso, localizedCard, validBirth } from '../docs/engine.mjs';
import { strings, positions, focusKeys } from '../docs/copy.mjs';

const ids = cards => cards.map(card => card.id);
const today = '2027-01-01';

test('22 distinct original Arcana emblems with sequential IDs', () => {
  assert.deepEqual(ids(deck), Array.from({length:22}, (_, i) => i));
  for (const key of ['roman','path']) assert.equal(new Set(deck.map(card => card[key])).size, 22);
  assert.ok(deck.every(card => /^M[\d\s]/.test(card.path)));
});

test('every position has its own meaningful English and Korean wording', () => {
  for (const lang of ['en','ko']) {
    const lines = deck.flatMap(card => positions.map((_, i) => {
      const { name, text } = localizedCard(card, i, lang);
      assert.ok(name.length > 0);
      assert.ok(text.length > 18);
      return text;
    }));
    assert.equal(new Set(lines).size, 66);
    if (lang === 'ko') assert.ok(lines.every(text => /[가-힣]/.test(text)));
  }
});

test('date parser rejects rolled, future, malformed, and out-of-range birthdays', () => {
  for (const bad of ['1900-02-29','2024-02-30','2024-13-01','1899-12-31','2027-01-02','','2/3/1990','2024-2-09']) {
    assert.equal(validBirth(bad, today), false, bad);
    assert.throws(() => drawCards(bad,'',today), RangeError);
  }
});

test('date parser accepts leap day and date bounds', () => {
  for (const good of ['1900-01-01','2000-02-29','2024-02-29',today]) assert.equal(validBirth(good,today),true,good);
  assert.equal(localIso(new Date(2027,0,3,23,59)), '2027-01-03');
});

test('same birth and focus reproduce stable draws', () => {
  for (let i = 0; i < 12; i++) assert.deepEqual(ids(drawCards('1994-02-03','',today)),[1,16,7]);
  assert.notDeepEqual(ids(drawCards('1994-02-04','',today)),[1,16,7]);
});

test('all focus values are handled and an unsupported value is rejected', () => {
  for (const [focus, expected] of Object.entries({love:[7,3,21],wealth:[21,3,12],turning:[11,2,13]})) {
    assert.deepEqual(ids(drawCards('1994-02-03',focus,today)), expected);
    assert.ok(strings.en[focusKeys[focus]]);
    assert.ok(strings.ko[focusKeys[focus]]);
  }
  assert.throws(() => drawCards('1994-02-03','career',today), RangeError);
});

test('every valid spread has three distinct cards from the deck', () => {
  const observed = new Set();
  for (let year = 1900; year < 2027; year++) {
    const draws = ids(drawCards(year + '-06-13','turning',today));
    assert.equal(new Set(draws).size, 3);
    for (const id of draws) observed.add(id);
  }
  assert.equal(observed.size, 22);
});

test('all static labels and dynamic keys have bilingual coverage', () => {
  const html = readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
  const keys = [...html.matchAll(/data-t="([^"]+)"/g)].map(match => match[1]);
  assert.ok(keys.length > 30);
  assert.match(html,/<html lang="en">/);
  assert.deepEqual(Object.keys(strings.en).sort(),Object.keys(strings.ko).sort());
  for (const key of keys) {
    assert.ok(strings.en[key],key);
    assert.match(strings.ko[key],/[가-힣]/, key);
  }
});

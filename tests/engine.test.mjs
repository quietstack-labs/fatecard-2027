import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { deck } from '../docs/deck.mjs';
import { drawCards, localIso, localizedCard, validBirth } from '../docs/engine.mjs';
import { strings, positions, focusKeys } from '../docs/copy.mjs';
import { PREVIEW_MONTHS, WORKBOOK_PREVIEW_ROWS, buildReadingPitch } from '../docs/preview.mjs';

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
  assert.ok(keys.length > 45);
  assert.match(html,/<html lang="en">/);
  assert.deepEqual(Object.keys(strings.en).sort(),Object.keys(strings.ko).sort());
  for (const key of keys) {
    assert.ok(strings.en[key],key);
    assert.match(strings.ko[key],/[가-힣]/, key);
  }
});

test('preview months cover 4 quarterly samples with full EN/KO copy and valid 2027 dates', () => {
  assert.equal(PREVIEW_MONTHS.length, 4);
  assert.equal(new Set(PREVIEW_MONTHS.map(m => m.id)).size, 4);
  for (const m of PREVIEW_MONTHS) {
    assert.match(m.loveDate, /^2027-\d{2}-\d{2}$/);
    assert.match(m.moneyDate, /^2027-\d{2}-\d{2}$/);
    for (const field of ['month','short','arcana','theme','love','money','question','ritual']) {
      assert.ok(m[field].en.length > 2, `${m.id}.${field}.en`);
      assert.match(m[field].ko, /[가-힣]/, `${m.id}.${field}.ko`);
    }
  }
});

test('workbook preview rows have bilingual fields and valid 2027 dates', () => {
  assert.equal(WORKBOOK_PREVIEW_ROWS.length, 4);
  for (const row of WORKBOOK_PREVIEW_ROWS) {
    assert.match(row.date, /^2027-\d{2}-\d{2}$/);
    for (const field of ['track','arcana','prompt','status']) {
      assert.ok(row[field].en.length > 1);
      assert.match(row[field].ko, /[가-힣]/);
    }
  }
});

test('buildReadingPitch tailors post-reading CTA copy to all 3 drawn cards in EN and KO', () => {
  const sampleDraw = drawCards('1994-02-03', 'wealth', today);
  const en = buildReadingPitch(sampleDraw, 'en');
  assert.ok(en.title.includes(sampleDraw[0].name.en));
  assert.ok(en.title.includes(sampleDraw[1].name.en));
  assert.ok(en.body.includes(sampleDraw[2].name.en));
  const ko = buildReadingPitch(sampleDraw, 'ko');
  assert.ok(ko.title.includes(sampleDraw[0].name.ko));
  assert.ok(ko.title.includes(sampleDraw[1].name.ko));
  assert.ok(ko.body.includes(sampleDraw[2].name.ko));
  assert.throws(() => buildReadingPitch(sampleDraw.slice(0, 2), 'en'), RangeError);
});

test('dual CTA Gumroad links (CYBER40 + PWYW $0+ Starter) and Umami events are wired', () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('https://playmaster72.gumroad.com/l/fatecard-2027?offer_code=CYBER40'));
  assert.ok(html.includes('https://playmaster72.gumroad.com/l/cashcode-starter-2027'));
  for (const ev of ['instant-draw','card-download','share-x','share-threads','gumroad-click','pwyw-starter-click','peek-tab']) {
    assert.ok(html.includes(`data-umami-event="${ev}"`), `missing umami event ${ev}`);
  }
});

test('cover.png exists in docs for interactive kit preview', () => {
  const coverUrl = new URL('../docs/cover.png', import.meta.url);
  assert.equal(existsSync(coverUrl), true);
  assert.ok(statSync(coverUrl).size > 50000);
});

test('brand separation hygiene: zero CipherHouse, Binance, x402, or personal email leaks in docs', () => {
  for (const file of ['index.html','app.mjs','copy.mjs','preview.mjs','style.css','aura.mjs']) {
    const content = readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8').toLowerCase();
    for (const forbidden of ['cipherhouse','tokenguard','binance','vv7nyw90','x402','alborotv','alborotar']) {
      assert.equal(content.includes(forbidden), false, `Found forbidden "${forbidden}" in docs/${file}`);
    }
  }
});

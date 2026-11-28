import { deck } from './deck.mjs';

export function localIso(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function validBirth(value, today = localIso()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > today) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

export function drawCards(birth, focus = '', today) {
  if (!validBirth(birth, today)) throw new RangeError('Invalid birth date');
  if (!['', 'love', 'wealth', 'turning'].includes(focus)) throw new RangeError('Invalid focus');
  let state = 2166136261;
  for (const code of 'FateCard|2027|' + birth + '|' + focus) {
    state = Math.imul(state ^ code.charCodeAt(0), 16777619) >>> 0;
  }
  const pool = [...deck];
  for (let index = pool.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const pick = Math.floor(state / 4294967296 * (index + 1));
    [pool[index], pool[pick]] = [pool[pick], pool[index]];
  }
  return pool.slice(0, 3);
}

export function localizedCard(card, index, lang) {
  return { name: card.name[lang], text: card.readings[lang][index] };
}

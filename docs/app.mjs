import { drawCards, localIso, localizedCard, validBirth } from './engine.mjs';
import { strings, positions, focusKeys } from './copy.mjs';
import { downloadAura } from './aura.mjs';
import { PREVIEW_MONTHS, WORKBOOK_PREVIEW_ROWS, buildReadingPitch } from './preview.mjs';

const $ = id => document.getElementById(id);
const form = $('draw-form');
const birth = $('birth');
const focus = $('focus');
const status = $('draw-status');
const reading = $('reading');
const share = $('share');
const buttons = [...document.querySelectorAll('.card')];
const peekTabs = [...document.querySelectorAll('.peek-tab')];
const shareStatus = $('share-status');
const site = document.querySelector('link[rel=canonical]').href;
let lang = 'en';
let draw = [];
let selected = '';
let revealed = new Set();
let activePeekTab = 'playbook';
let activeMonthId = PREVIEW_MONTHS[0].id;
let dealTimer;

function cardFace(card) {
  return '<span class="roman">' + card.roman + '</span>' +
    '<svg aria-hidden="true" viewBox="0 0 120 120" fill="none" stroke="#70502c">' +
    '<circle cx="60" cy="62" r="44" stroke-width=".8"/><circle cx="60" cy="62" r="48" stroke-width=".5" stroke-dasharray="1 3"/>' +
    '<path d="' + card.path + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg><strong>' + card.name[lang] + '</strong>';
}

function summary() {
  const copy = strings[lang];
  return [copy.readingTitle, ...draw.map((card, index) => copy[positions[index]] + ' · ' + card.name[lang]), site].join('\n');
}

function renderPeek() {
  const copy = strings[lang];
  peekTabs.forEach(tab => {
    const isActive = tab.dataset.peekTab === activePeekTab;
    tab.setAttribute('aria-selected', String(isActive));
  });
  $('peek-panel-playbook').hidden = activePeekTab !== 'playbook';
  $('peek-panel-workbook').hidden = activePeekTab !== 'workbook';
  $('peek-panel-files').hidden = activePeekTab !== 'files';

  const monthsWrap = $('peek-months');
  monthsWrap.replaceChildren(...PREVIEW_MONTHS.map(item => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'month-pill';
    btn.setAttribute('aria-pressed', String(item.id === activeMonthId));
    btn.dataset.umamiEvent = 'peek-month';
    btn.textContent = item.num + ' · ' + item.short[lang];
    btn.addEventListener('click', () => {
      activeMonthId = item.id;
      renderPeek();
    });
    return btn;
  }));

  const current = PREVIEW_MONTHS.find(item => item.id === activeMonthId) || PREVIEW_MONTHS[0];
  const monthBody = $('peek-month-body');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = current.num + ' / ' + current.month[lang].toUpperCase() + ' — ' + current.theme[lang];
  const heading = document.createElement('h3');
  heading.textContent = current.arcana[lang];

  const loveP = document.createElement('p');
  const loveStrong = document.createElement('strong');
  loveStrong.textContent = current.loveDate + ' · ' + copy.peekLoveTag + ' — ';
  loveP.append(loveStrong, current.love[lang]);

  const moneyP = document.createElement('p');
  const moneyStrong = document.createElement('strong');
  moneyStrong.textContent = current.moneyDate + ' · ' + copy.peekMoneyTag + ' — ';
  moneyP.append(moneyStrong, current.money[lang]);

  const qP = document.createElement('p');
  qP.className = 'peek-meta';
  const qStrong = document.createElement('strong');
  qStrong.textContent = copy.peekQuestionTag + ': ';
  qP.append(qStrong, current.question[lang]);

  const rP = document.createElement('p');
  rP.className = 'peek-meta';
  const rStrong = document.createElement('strong');
  rStrong.textContent = copy.peekRitualTag + ': ';
  rP.append(rStrong, current.ritual[lang]);

  monthBody.replaceChildren(eyebrow, heading, loveP, moneyP, qP, rP);

  const wbBody = $('peek-wb-rows');
  wbBody.replaceChildren(...WORKBOOK_PREVIEW_ROWS.map(row => {
    const tr = document.createElement('tr');
    const cells = [row.date, row.track[lang], row.arcana[lang], row.prompt[lang], row.status[lang]];
    cells.forEach(val => {
      const td = document.createElement('td');
      td.textContent = val;
      tr.append(td);
    });
    return tr;
  }));
}

function render() {
  const copy = strings[lang];
  const complete = revealed.size === 3;
  buttons.forEach((button, index) => {
    const turned = revealed.has(index);
    button.disabled = draw.length === 0;
    button.setAttribute('aria-pressed', String(turned));
    button.setAttribute('aria-label', turned ? copy[positions[index]] + ' · ' + draw[index].name[lang] : copy.turn + ' ' + copy[positions[index]]);
    button.querySelector('.front').innerHTML = draw[index] ? cardFace(draw[index]) : '';
  });
  status.textContent = copy[complete ? 'done' : draw.length ? 'ready' : 'waiting'];
  reading.hidden = revealed.size === 0;
  share.hidden = !complete;
  $('focus-note').hidden = !selected;
  $('focus-note').textContent = selected ? copy.focus.replace(/\s*\(.+\)/, '') + ' · ' + copy[focusKeys[selected]] : '';
  $('interpretations').replaceChildren(...draw.flatMap((card, index) => {
    if (!revealed.has(index)) return [];
    const localized = localizedCard(card, index, lang);
    const article = document.createElement('article');
    const position = document.createElement('p');
    position.className = 'eyebrow';
    position.textContent = copy[positions[index]];
    const heading = document.createElement('h3');
    heading.textContent = localized.name;
    const text = document.createElement('p');
    text.textContent = localized.text;
    article.append(position, heading, text);
    return [article];
  }));
  if (complete) {
    const encoded = encodeURIComponent(summary());
    $('share-x').href = 'https://twitter.com/intent/tweet?text=' + encoded;
    $('share-threads').href = 'https://www.threads.net/intent/post?text=' + encoded;
    const pitch = buildReadingPitch(draw, lang);
    $('pitch-eyebrow').textContent = pitch.eyebrow;
    $('pitch-title').textContent = pitch.title;
    $('pitch-body').textContent = pitch.body;
  } else {
    $('share-x').removeAttribute('href');
    $('share-threads').removeAttribute('href');
  }
  renderPeek();
}

function setLanguage(value) {
  lang = value;
  document.documentElement.lang = value;
  $('lang-en').setAttribute('aria-pressed', String(value === 'en'));
  $('lang-ko').setAttribute('aria-pressed', String(value === 'ko'));
  document.querySelectorAll('[data-t]').forEach(node => {
    const text = strings[lang][node.dataset.t];
    if (node.id === 'hero-title') {
      const [first, second] = text.split('\n');
      node.replaceChildren(first, document.createElement('br'), second);
    } else {
      node.textContent = text;
    }
  });
  birth.setCustomValidity('');
  shareStatus.textContent = '';
  render();
}

birth.max = localIso();
birth.addEventListener('input', () => birth.setCustomValidity(''));
$('lang-en').addEventListener('click', () => setLanguage('en'));
$('lang-ko').addEventListener('click', () => setLanguage('ko'));

peekTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    activePeekTab = tab.dataset.peekTab;
    renderPeek();
  });
});

function startDeal(seedDate, autoReveal = false) {
  selected = focus.value;
  draw = drawCards(seedDate, selected);
  revealed = autoReveal ? new Set([0, 1, 2]) : new Set();
  shareStatus.textContent = '';
  const spread = $('spread');
  clearTimeout(dealTimer);
  spread.classList.remove('is-shuffling');
  render();
  void spread.offsetWidth;
  spread.classList.add('is-shuffling');
  dealTimer = setTimeout(() => spread.classList.remove('is-shuffling'), 515);
  buttons[0].focus({ preventScroll: true });
  $('spread-panel').scrollIntoView({ block:'nearest', behavior:'instant' });
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!validBirth(birth.value)) {
    birth.setCustomValidity(strings[lang].invalid);
    birth.reportValidity();
    return;
  }
  startDeal(birth.value, false);
});

const quickDrawBtn = $('quick-draw');
if (quickDrawBtn) {
  quickDrawBtn.addEventListener('click', () => {
    const seed = validBirth(birth.value) ? birth.value : localIso();
    startDeal(seed, true);
  });
}

buttons.forEach((button, index) => button.addEventListener('click', () => {
  if (!draw.length || revealed.has(index)) return;
  $('spread').classList.remove('is-shuffling');
  revealed.add(index);
  render();
}));

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(summary());
    shareStatus.textContent = strings[lang].copied;
  } catch {
    shareStatus.textContent = strings[lang].copyManual;
    const field = document.createElement('textarea');
    field.value = summary();
    field.readOnly = true;
    field.rows = 5;
    field.setAttribute('aria-label', strings[lang].copy);
    shareStatus.append(document.createElement('br'), field);
    field.select();
  }
});

$('download').addEventListener('click', async () => {
  try {
    await downloadAura(draw, strings[lang], lang);
  } catch {
    shareStatus.textContent = strings[lang].pngError;
  }
});

setLanguage('en');

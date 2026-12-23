// Кирпичики интерфейса: кнопки, персонаж, звёздочки, клавиатура.

// Создаёт элемент: el('button', { class: 'btn', onclick }, 'Текст').
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

// Пример не должен рваться на две строки: ставим неразрывные пробелы.
export const keepTogether = (text) => text.replace(/ ([−+×=]) /g, '\u00a0$1\u00a0');

export const button = (label, onclick, extra = '') =>
  el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);

// Верхняя строка: назад и название экрана.
export function topBar(title, onBack) {
  const back = el('button', { type: 'button', class: 'back', 'aria-label': 'Назад', onclick: onBack });
  back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  return el('header', { class: 'top' }, back, el('h1', { tabindex: '-1' }, title));
}

// Персонаж-помощник: кубик единицы. mood: 'hi', 'happy' или 'think'.
export function mascot(mood = 'hi') {
  const mouths = { hi: 'M38 66 Q50 76 62 66', happy: 'M34 62 Q50 84 66 62', think: 'M40 70 H60' };
  const box = el('div', { class: `mascot ${mood}`, 'aria-hidden': 'true' });
  box.innerHTML = `<svg viewBox="0 0 100 100">
    <rect class="body" x="10" y="14" width="80" height="76" rx="22"/>
    <circle class="eye" cx="36" cy="46" r="6"/><circle class="eye" cx="64" cy="46" r="6"/>
    <path class="mouth" d="${mouths[mood]}"/></svg>`;
  return box;
}

export function stars(solved, total) {
  const row = el('div', { class: 'stars', role: 'img', 'aria-label': `Решено ${solved} из ${total}` });
  for (let i = 0; i < total; i++) row.append(el('span', { class: i < solved ? 'on' : '' }, '★'));
  return row;
}

export function listenButton(onclick) {
  const showProblem = () => {
    node.disabled = true;
    node.textContent = 'Здесь звук не работает. Открой ссылку в Chrome';
  };
  const node = button('', () => onclick(showProblem), 'quiet listen');
  node.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="wave" d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/></svg>Послушать';
  return node;
}

// Экранная клавиатура: цифры, стереть и готово.
export function keypad({ onDigit, onErase, onDone }) {
  const key = (label, onclick, extra = '') => button(label, onclick, `key ${extra}`);
  const erase = key('⌫', onErase, 'quiet');
  erase.setAttribute('aria-label', 'Стереть');
  const done = key('Готово', onDone, 'done');
  done.disabled = true;
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key(String(n), () => onDigit(String(n)), 'quiet'));
  const pad = el('div', { class: 'keypad' }, ...digits, erase, key('0', () => onDigit('0'), 'quiet'), done);
  return { pad, done };
}

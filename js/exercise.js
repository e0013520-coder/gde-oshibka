// Один пример на экране: запись, клетки для ответа и клавиатура.
import { createAnswer } from './answer.js';
import { el, keypad } from './ui.js';

const PLACES = [
  { short: 'ед.', full: 'Единицы' },
  { short: 'дес.', full: 'Десятки' },
  { short: 'сот.', full: 'Сотни' },
];

export function exercise(topic, task, onAnswer) {
  const { boxes } = topic;
  const isColumn = topic.layout === 'column';
  // Клеток столько, сколько цифр в ответе. Если ввести больше, появится ещё одна:
  // без этого нельзя узнать ошибку, где получилось лишнее число цифр.
  const needed = String(topic.answer(task)).length;
  const answer = createAnswer({ boxes, needed, isColumn });

  const change = (action) => () => {
    action();
    draw();
  };
  const place = (i) => PLACES[boxes - 1 - i];
  const cells = Array.from({ length: boxes }, (_, i) =>
    el('button', { type: 'button', class: 'digit', onclick: change(() => answer.select(i)) }),
  );
  const labels = cells.map((_, i) => el('small', { class: `p${boxes - 1 - i}` }, place(i).short));
  // Строка под клетками говорит, что делать прямо сейчас.
  const tip = el('p', { class: 'tip', role: 'status' });
  const { pad, done, erase } = keypad({
    onDigit: (digit) => change(() => answer.add(digit))(),
    onErase: change(() => answer.erase()),
    onDone: submit,
  });

  function draw() {
    cells.forEach((cell, i) => {
      const digit = answer.digits[i];
      const name = isColumn ? place(i).full : `Цифра ${i + 1}`;
      cell.textContent = digit;
      cell.setAttribute('aria-label', `${name}: ${digit || 'пусто'}`);
      cell.classList.toggle('off', !answer.isVisible(i));
      cell.classList.toggle('next', answer.isVisible(i) && i === answer.cursor);
      labels[i].classList.toggle('off', !answer.isVisible(i));
    });
    const isFull = cells.every((_, i) => !answer.isVisible(i) || answer.digits[i] !== '');
    if (isFull) tip.textContent = 'Проверь и нажми «Готово»';
    else tip.textContent = isColumn ? `Напиши ${place(answer.cursor).full.toLowerCase()}` : 'Напиши ответ';
    done.disabled = answer.value === null;
    erase.disabled = answer.digits.every((digit) => digit === '');
  }

  function submit() {
    if (answer.value === null) return;
    pad.remove();
    tip.remove();
    cells.forEach((cell) => {
      cell.disabled = true;
      cell.classList.remove('next');
    });
    onAnswer(answer.value);
  }

  function rowSheet() {
    const question = `${task.a} ${topic.sign(task)} ${task.b} =`;
    return el('div', { class: 'sheet row' }, el('b', {}, question), el('div', { class: 'answer' }, ...cells), tip);
  }

  function columnSheet() {
    const digits = (n) => String(n).padStart(boxes, ' ').split('').map((d) => el('b', {}, d.trim()));
    return el(
      'div',
      { class: 'sheet column', style: `--boxes: ${boxes}` },
      el('span'), ...labels,
      el('span'), ...digits(task.a),
      el('span', {}, topic.sign(task)), ...digits(task.b),
      el('hr'),
      el('span'), ...cells,
      tip,
    );
  }

  // Обычная клавиатура тоже работает.
  function onKey(event) {
    if (/^[0-9]$/.test(event.key)) change(() => answer.add(event.key))();
    else if (event.key === 'Backspace') change(() => answer.erase())();
    else if (event.key === 'Enter' && !event.target.closest?.('.back')) submit();
    else return;
    event.preventDefault();
  }

  const sheet = isColumn ? columnSheet() : rowSheet();
  draw();
  return { sheet, pad, onKey };
}

// Один пример на экране: запись, поля для ответа и клавиатура.
import { el, keypad } from './ui.js';

const PLACES = ['ед.', 'дес.', 'сот.'];

// В столбике ответ пишут справа налево, в строчку — слева направо.
export function exercise(topic, task, onAnswer) {
  const { boxes } = topic;
  const isColumn = topic.layout === 'column';
  // Клеток столько, сколько цифр в ответе. Если ввести больше, появится ещё одна:
  // без этого нельзя узнать ошибку, где получилось лишнее число цифр.
  const needed = String(topic.answer(task)).length;
  let value = '';

  const cells = Array.from({ length: boxes }, () => el('span', { class: 'digit' }));
  const answer = el('div', { class: 'answer', role: 'status', 'aria-label': 'Ответ пока пустой' }, ...cells);

  const { pad, done } = keypad({ onDigit: addDigit, onErase: erase, onDone: submit });

  function draw() {
    const shown = isColumn ? value.padStart(boxes, ' ') : value.padEnd(boxes, ' ');
    const visible = Math.max(needed, value.length);
    const next = isColumn ? boxes - 1 - value.length : value.length;
    cells.forEach((cell, i) => {
      cell.textContent = shown[i].trim();
      const isVisible = isColumn ? i >= boxes - visible : i < visible;
      cell.classList.toggle('off', !isVisible);
      cell.classList.toggle('next', isVisible && i === next);
    });
    answer.setAttribute('aria-label', value ? `Ответ: ${value}` : 'Ответ пока пустой');
    done.disabled = !value;
  }
  function addDigit(digit) {
    if (value.length === boxes) return;
    value = isColumn ? digit + value : value + digit;
    draw();
  }
  function erase() {
    value = isColumn ? value.slice(1) : value.slice(0, -1);
    draw();
  }
  function submit() {
    if (!value) return;
    pad.remove();
    cells.forEach((cell) => cell.classList.remove('next'));
    onAnswer(Number(value));
  }

  const sheet = isColumn ? columnSheet() : rowSheet();
  draw();

  function rowSheet() {
    const question = `${task.a} ${topic.sign(task)} ${task.b} =`;
    return el('div', { class: 'sheet row' }, el('b', {}, question), answer);
  }

  function columnSheet() {
    const digits = (n) => String(n).padStart(boxes, ' ').split('').map((d) => el('b', {}, d.trim()));
    const labels = PLACES.slice(0, boxes).reverse().map((name, i) => el('small', { class: `p${boxes - 1 - i}` }, name));
    const sheet = el(
      'div',
      { class: 'sheet column', style: `--boxes: ${boxes}` },
      el('span'), ...labels,
      el('span'), ...digits(task.a),
      el('span', {}, topic.sign(task)), ...digits(task.b),
      el('hr'),
      el('span'), answer,
    );
    return sheet;
  }

  // Обычная клавиатура тоже работает.
  function onKey(event) {
    if (/^[0-9]$/.test(event.key)) addDigit(event.key);
    else if (event.key === 'Backspace') erase();
    else if (event.key === 'Enter' && !event.target.closest?.('.back')) submit();
    else return;
    event.preventDefault();
  }

  return { sheet, pad, onKey };
}


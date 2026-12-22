import { makeTask, diagnose, explain, lessonSteps, tens, units } from './subtraction.js';

const TASKS_IN_ROUND = 5;

const GRADES = [
  { grade: 1, topic: 'Сложение и вычитание до 20' },
  { grade: 2, topic: 'Вычитание в столбик', start: showTopic },
  { grade: 3, topic: 'Таблица умножения' },
  { grade: 4, topic: 'Умножение и деление в столбик' },
];

const screen = document.getElementById('screen');

// Создаёт элемент: el('button', { class: 'btn', onclick }, 'Текст').
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

function show(...nodes) {
  window.speechSynthesis?.cancel();
  screen.replaceChildren(...nodes);
}

function speak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(text.replaceAll('−', ' минус '));
  phrase.lang = 'ru-RU';
  phrase.rate = 0.9;
  window.speechSynthesis.speak(phrase);
}

const button = (label, onclick, extra = '') =>
  el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);

function showMenu() {
  const cards = GRADES.map(({ grade, topic, start }) => {
    const card = button('', start ?? (() => {}), 'card');
    card.append(el('b', {}, `${grade} класс`), el('span', {}, topic), el('small', {}, start ? 'Начать' : 'Скоро'));
    card.disabled = !start;
    return card;
  });
  show(el('h1', {}, 'Где ошибка?'), el('p', {}, 'Выбери свой класс'), el('div', { class: 'grid' }, ...cards));
}

function showTopic() {
  show(
    el('h1', {}, 'Вычитание в столбик'),
    button('Мини-урок', () => showLesson(makeTask(), 0)),
    button('Решать примеры', startRound),
    button('Назад', showMenu, 'quiet'),
  );
}

function blocks(rods, cubes) {
  const box = el('div', { class: 'blocks', role: 'img', 'aria-label': `Десятков: ${rods}, единиц: ${cubes}` });
  for (let i = 0; i < rods; i++) box.append(el('i', { class: 'rod' }));
  for (let i = 0; i < cubes; i++) box.append(el('i', { class: 'cube' }));
  return box;
}

function showLesson(task, index, onDone = showTopic) {
  const steps = lessonSteps(task);
  const step = steps[index];
  const last = index === steps.length - 1;
  show(
    el('p', { class: 'muted' }, `Шаг ${index + 1} из ${steps.length}`),
    el('p', { class: 'lesson' }, step.text),
    blocks(step.rods, step.cubes),
    button('Прочитать вслух', () => speak(step.text), 'quiet'),
    button(last ? 'Понятно' : 'Дальше', () => (last ? onDone() : showLesson(task, index + 1, onDone))),
  );
}

function startRound() {
  const queue = Array.from({ length: TASKS_IN_ROUND }, () => makeTask());
  showTask({ queue, solved: 0, mistakes: 0 });
}

function showTask(round) {
  const task = round.queue[0];
  if (!task) return showResult(round);

  const digit = (label) =>
    el('input', { class: 'digit', inputmode: 'numeric', maxlength: '1', pattern: '[0-9]', required: '', 'aria-label': label });
  const inTens = digit('Десятки');
  const inUnits = digit('Единицы');
  const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
  const check = el('button', { type: 'submit', class: 'btn' }, 'Проверить');

  const form = el(
    'form',
    {
      class: 'column',
      onsubmit: (event) => {
        event.preventDefault();
        const kind = diagnose(task, Number(inTens.value), Number(inUnits.value));
        check.disabled = true;
        round.queue.shift();
        if (kind === 'correct') {
          round.solved += 1;
        } else {
          round.mistakes += 1;
          // Интервальное повторение: пример с ошибкой вернётся через два других.
          round.queue.splice(2, 0, task);
        }
        feedback.classList.toggle('ok', kind === 'correct');
        feedback.replaceChildren(
          el('p', {}, explain(kind, task)),
          ...(kind === 'correct' ? [] : [button('Показать на кубиках', () => showLesson(task, 0, () => showTask(round)), 'quiet')]),
          button('Дальше', () => showTask(round)),
        );
      },
    },
    el('span'), el('b', {}, String(tens(task.a))), el('b', {}, String(units(task.a))),
    el('span', {}, '−'), el('b', {}, String(tens(task.b))), el('b', {}, String(units(task.b))),
    el('hr'),
    el('span'), inTens, inUnits,
    check,
  );

  show(el('p', { class: 'muted' }, `Осталось примеров: ${round.queue.length}`), form, feedback, button('Выйти', showTopic, 'quiet'));
  // В столбике первыми считают единицы.
  inUnits.focus();
}

function showResult({ solved, mistakes }) {
  show(
    el('h1', {}, 'Готово!'),
    el('p', {}, `Решено примеров: ${solved}. Ошибок по пути: ${mistakes}.`),
    button('Ещё раз', startRound),
    button('В меню', showMenu, 'quiet'),
  );
}

showMenu();

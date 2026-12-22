import { makeTask, diagnose, explain, lessonSteps, tens, units, LESSON_TASKS } from './subtraction.js';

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

let audio = null;
let nextLesson = 0;

function stopSound() {
  window.speechSynthesis?.cancel();
  audio?.pause();
}

// Играем записанную фразу; если файла нет, читает голос браузера.
function playStep(task, index, text) {
  stopSound();
  audio = new Audio(`audio/${task.a}-${task.b}-${index + 1}.mp3`);
  audio.play().catch(() => speak(text));
}

function show(...nodes) {
  stopSound();
  screen.replaceChildren(...nodes);
}

// Из русских голосов устройства выбираем самый «живой»: сначала нейронные
// (в Edge они называются Natural), потом голоса Google, потом любой.
function bestVoice() {
  const russian = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('ru'));
  return (
    russian.find((v) => v.name.includes('Natural')) ??
    russian.find((v) => v.name.includes('Google')) ??
    russian[0] ??
    null
  );
}
// Список голосов загружается не сразу, поэтому запрашиваем его заранее.
window.speechSynthesis?.getVoices();

function speak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(text.replaceAll('−', ' минус '));
  phrase.lang = 'ru-RU';
  phrase.voice = bestVoice();
  phrase.rate = 0.9;
  window.speechSynthesis.speak(phrase);
}

// Персонаж-помощник: кубик единицы. mood: 'hi', 'happy' или 'think'.
function mascot(mood = 'hi') {
  const mouths = { hi: 'M38 66 Q50 76 62 66', happy: 'M34 62 Q50 84 66 62', think: 'M40 70 H60' };
  const box = el('div', { class: `mascot ${mood}`, 'aria-hidden': 'true' });
  box.innerHTML = `<svg viewBox="0 0 100 100">
    <rect class="body" x="10" y="14" width="80" height="76" rx="22"/>
    <circle class="eye" cx="36" cy="46" r="6"/><circle class="eye" cx="64" cy="46" r="6"/>
    <path class="mouth" d="${mouths[mood]}"/></svg>`;
  return box;
}

// Звёздочки: сколько примеров из раунда уже решено.
function stars(solved) {
  const row = el('div', { class: 'stars', role: 'img', 'aria-label': `Решено ${solved} из ${TASKS_IN_ROUND}` });
  for (let i = 0; i < TASKS_IN_ROUND; i++) row.append(el('span', { class: i < solved ? 'on' : '' }, '★'));
  return row;
}

const button = (label, onclick, extra = '') =>
  el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);

function showMenu() {
  const cards = GRADES.map(({ grade, topic, start }) => {
    const card = button('', start ?? (() => {}), `card g${grade}`);
    card.append(el('b', {}, String(grade)), el('strong', {}, 'класс'), el('span', {}, topic), el('small', {}, start ? 'Начать' : 'Скоро'));
    card.disabled = !start;
    return card;
  });
  show(mascot('hi'), el('h1', {}, 'Где ошибка?'), el('p', { class: 'muted' }, 'Привет! Выбери свой класс'), el('div', { class: 'grid' }, ...cards));
}

function showTopic() {
  show(
    mascot('hi'),
    el('h1', {}, 'Вычитание в столбик'),
    button('Мини-урок', () => showLesson(LESSON_TASKS[nextLesson++ % LESSON_TASKS.length], 0)),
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
    button('Прочитать вслух', () => playStep(task, index, step.text), 'quiet'),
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
          mascot(kind === 'correct' ? 'happy' : 'think'),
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

  show(stars(round.solved), form, feedback, button('Выйти', showTopic, 'link'));
  // В столбике первыми считают единицы.
  inUnits.focus();
}

function showResult({ solved, mistakes }) {
  show(
    mascot('happy'),
    stars(solved),
    el('h1', {}, 'Молодец!'),
    el('p', {}, `Решено примеров: ${solved}. Ошибок по пути: ${mistakes}.`),
    button('Ещё раз', startRound),
    button('В меню', showMenu, 'quiet'),
  );
}

showMenu();

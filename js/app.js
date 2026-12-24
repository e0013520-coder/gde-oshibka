// Экраны тренажёра и переходы между ними.
import { addition } from './addition.js';
import { subtraction } from './subtraction.js';
import { multiplication } from './multiplication.js';
import { columnMultiplication } from './column-multiplication.js';
import { diagnose, explain, lessonChoices, lessonSound, makeTasks, mistakeName, mistakeSound } from './tools.js';
import { answerCurrent, createRound, isRetry } from './round.js';
import { addChild, loadTrials, saveTrials, summary } from './trial.js';
import { exercise } from './exercise.js';
import { changedPicture, picture } from './pictures.js';
import { play, stopSound } from './sound.js';
import { button, el, keepTogether, listenButton, mascot, stars, topBar } from './ui.js';

const TASKS_IN_ROUND = 5;
const TOPICS = [addition, subtraction, multiplication, columnMultiplication];

const screen = document.getElementById('screen');
let onKey = null;

// Дети часто нажимают дважды. Второе нажатие попадает уже в новую кнопку
// и пропускает объяснение, поэтому сразу после смены экрана нажатия не считаем.
const DOUBLE_TAP_MS = 400;
let changedAt = 0;
const screenChanged = () => { changedAt = performance.now(); };

document.addEventListener('click', (event) => {
  if (!event.isTrusted || performance.now() - changedAt > DOUBLE_TAP_MS) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

function show(...nodes) {
  stopSound();
  onKey = null;
  screenChanged();
  screen.replaceChildren(...nodes);
  window.scrollTo(0, 0);
  // Программа чтения с экрана должна заметить, что экран сменился.
  screen.querySelector('h1')?.focus({ preventScroll: true });
}

document.addEventListener('keydown', (event) => {
  // Удерживаемый Enter не должен пролистывать экраны.
  if (event.repeat && event.key === 'Enter') return event.preventDefault();
  if (!event.ctrlKey && !event.metaKey && !event.altKey) onKey?.(event);
});

// Кнопка «назад» на телефоне возвращает в меню, а не закрывает тренажёр.
function leaveMenu() {
  if (!history.state?.inside) history.pushState({ inside: true }, '');
}
function goMenu() {
  if (history.state?.inside) history.back();
  else showMenu();
}
window.addEventListener('popstate', showMenu);

/* ---------- меню ---------- */

function showMenu() {
  const cards = TOPICS.map((topic) => {
    const card = button('', () => showTopic(topic), `card g${topic.grade}`);
    card.append(el('b', {}, String(topic.grade)), el('strong', {}, 'класс'), el('span', {}, topic.title));
    return card;
  });
  show(
    mascot('hi'),
    el('h1', { tabindex: '-1' }, 'Где ошибка?'),
    el('p', { class: 'muted' }, 'Привет! Выбери свой класс'),
    el('div', { class: 'grid' }, ...cards),
    button('Для учителя и родителей', showTeacher, 'link'),
  );
}

function showTopic(topic) {
  leaveMenu();
  show(
    topBar(topic.title, goMenu),
    mascot('hi'),
    el('p', { class: 'lead' }, 'Сначала посмотри мини-урок, а потом решай примеры.'),
    button('Мини-урок', () => startLesson(topic)),
    button('Решать примеры', () => startRound(topic), 'quiet'),
  );
}

/* ---------- мини-урок ---------- */

const lessonNumber = new Map();

function startLesson(topic) {
  const number = lessonNumber.get(topic.id) ?? 0;
  lessonNumber.set(topic.id, number + 1);
  const task = topic.lessonTasks[number % topic.lessonTasks.length];
  showLesson(topic, task, 0, {
    onExit: () => showTopic(topic),
    onDone: () => startRound(topic),
    doneLabel: 'К примерам',
  });
}

// Шаг урока. Если на нём нужно действие или ответ, сначала показываем прежнюю
// картинку и ждём ребёнка (done = false), а потом объяснение.
function showLesson(topic, task, index, exits, done = false) {
  const steps = topic.lesson(task);
  const step = steps[index];
  const before = steps[index - 1]?.picture;
  const isLast = index === steps.length - 1;
  const back = () => (index ? showLesson(topic, task, index - 1, exits, true) : exits.onExit());
  const open = () => showLesson(topic, task, index, exits, 'now');
  const header = [
    topBar(`Шаг ${index + 1} из ${steps.length}`, back),
    el('progress', { max: steps.length, value: index + 1, 'aria-label': 'Прогресс урока' }),
  ];

  if (step.action && !done) {
    const image = picture(before);
    image.addEventListener('click', open); // можно нажать и на саму картинку
    return show(...header, image, el('p', { class: 'lesson' }, 'Теперь твой ход!'), button(step.action, open, 'your-turn'));
  }
  if (step.ask && !done) return show(...header, picture(before), ...question(topic, task, open));

  // Если меняешь тексты урока, запиши звук заново (audio/phrases.txt).
  const listen = (onFail) => play(lessonSound(topic, task, index + 1), step.text, onFail);
  show(
    ...header,
    done === 'now' ? changedPicture(step.picture, before) : picture(step.picture),
    ...(step.ask && done === 'now' ? [el('div', { class: 'praise' }, mascot('happy'), 'Точно!')] : []),
    el('p', { class: 'lesson', 'aria-live': 'polite' }, keepTogether(step.text)),
    listenButton(listen),
    button(isLast ? exits.doneLabel : 'Дальше', () => (isLast ? exits.onDone() : showLesson(topic, task, index + 1, exits))),
  );
}

// «Какой будет ответ?» и три варианта. На неверный отвечаем, в чём ошибка.
function question(topic, task, onCorrect) {
  const example = `${task.a} ${topic.sign(task)} ${task.b}`;
  const text = el('p', { class: 'lesson', 'aria-live': 'polite' }, keepTogether(`Как думаешь, сколько будет ${example}?`));
  const hint = el('div', { class: 'hint' });
  const choices = lessonChoices(topic, task).map((value) => {
    const choice = button(String(value), () => {
      const kind = diagnose(topic, task, value);
      if (kind === 'correct') return onCorrect();
      const reason = explain(topic, kind, task, value);
      choice.disabled = true;
      text.textContent = keepTogether(reason);
      hint.replaceChildren(listenButton((onFail) => play(mistakeSound(topic, kind, task), reason, onFail)));
    }, 'quiet');
    return choice;
  });
  return [text, el('div', { class: 'choices three' }, ...choices), hint];
}

/* ---------- тренировка ---------- */

function startRound(topic) {
  showTask(topic, createRound(makeTasks(topic, TASKS_IN_ROUND)));
}

function showTask(topic, round) {
  if (!round.queue.length) return showResult(topic, round);
  const { task } = round.queue[0];

  const item = exercise(topic, task, (value) => {
    onKey = null;
    const kind = diagnose(topic, task, value);
    if (!isRetry(topic, kind)) answerCurrent(round, kind);
    showFeedback(kind, explain(topic, kind, task, value), mistakeSound(topic, kind, task));
  });

  function showFeedback(kind, text, sound) {
    const isCorrect = kind === 'correct';
    const next = button(isRetry(topic, kind) ? 'Ввести ещё раз' : 'Дальше', () => showTask(topic, round));
    const review = button(
      'Показать, как решать',
      () => {
        const goOn = () => showTask(topic, round);
        showLesson(topic, task, 0, { onExit: goOn, onDone: goOn, doneLabel: 'Понятно' });
      },
      'quiet',
    );
    screen.querySelector('.stars').replaceWith(stars(round.solved, round.total));
    screen.append(
      el(
        'section',
        { class: isCorrect ? 'feedback ok' : 'feedback', role: 'alert' },
        mascot(isCorrect ? 'happy' : 'think'),
        el('p', {}, keepTogether(text)),
        ...(isCorrect ? [] : [listenButton((onFail) => play(sound, text, onFail)), review]),
        next,
      ),
    );
    screenChanged();
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'end' });
  }

  show(topBar(topic.title, () => showTopic(topic)), stars(round.solved, round.total), item.sheet, item.pad);
  onKey = item.onKey;
}

function showResult(topic, { solved, total, mistakes }) {
  const perfect = mistakes === 0;
  show(
    topBar(topic.title, () => showTopic(topic)),
    mascot(solved === total ? 'happy' : 'hi'),
    stars(solved, total),
    el('p', { class: 'big' }, perfect ? 'Всё без ошибок!' : 'Тренировка закончена!'),
    el('p', {}, perfect ? 'Отличная работа.' : `Верно решено: ${solved} из ${total}. Ошибки помогают учиться.`),
    button('Ещё пять примеров', () => startRound(topic)),
    button('Мини-урок', () => startLesson(topic), 'quiet'),
    button('Другой класс', goMenu, 'link'),
  );
}

/* ---------- проверка «до и после» для взрослых ---------- */

const STAGES = { before: 'До', after: 'После' };

function showTeacher() {
  leaveMenu();
  const trials = loadTrials();
  const total = summary(trials);
  const round1 = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

  const add = (topic) => {
    if (saveTrials(addChild(trials, topic.id))) showTeacher();
    else status.textContent = 'Браузер не разрешает сохранять результаты. Открой тренажёр не в приватном окне.';
  };
  const status = el('p', { class: 'muted', role: 'status' });

  show(
    topBar('Проверка «до и после»', goMenu),
    el('p', {}, 'Ребёнок решает пять примеров без подсказок, потом занимается с тренажёром и решает ещё пять. Имён нет, только номера. Результаты хранятся в этом браузере.'),
    ...(total
      ? [el('p', { class: 'summary' }, `Детей: ${total.children}. Верных ответов в среднем: было ${round1(total.before)}, стало ${round1(total.after)} из ${TASKS_IN_ROUND}.`)]
      : []),
    ...trials.map(childCard),
    el('h2', {}, 'Добавить ребёнка'),
    el('div', { class: 'choices' }, ...TOPICS.map((topic) => button(`${topic.grade} класс`, () => add(topic), 'quiet'))),
    ...(trials.length ? [button('Скопировать таблицу', () => copyTable(trials, status), 'quiet'), button('Удалить все результаты', () => confirmClear(), 'link')] : []),
    status,
  );
}

function childCard(trial) {
  const topic = TOPICS.find((t) => t.id === trial.topicId);
  const line = (stage) => {
    const result = trial[stage];
    if (!result) return el('p', { class: 'muted' }, `${STAGES[stage]}: ещё нет`);
    const names = result.kinds.map((kind) => mistakeName(topic, kind)).join(', ');
    return el('p', {}, `${STAGES[stage]}: ${result.correct} из ${TASKS_IN_ROUND}, ${result.seconds} с${names ? `. Ошибки: ${names}` : ''}`);
  };
  const actions = [];
  if (!trial.before) actions.push(button('Начать проверку «до»', () => startTrial(topic, trial.id, 'before')));
  else if (!trial.after) {
    actions.push(button('Заниматься', () => showTopic(topic), 'quiet'));
    actions.push(button('Начать проверку «после»', () => startTrial(topic, trial.id, 'after')));
  }
  return el('section', { class: 'child' }, el('h2', {}, `Ребёнок ${trial.id}, ${topic.grade} класс`), line('before'), line('after'), ...actions);
}

function startTrial(topic, id, stage) {
  const tasks = makeTasks(topic, TASKS_IN_ROUND);
  const kinds = [];
  const started = Date.now();

  function next(index) {
    if (index === tasks.length) {
      const seconds = Math.round((Date.now() - started) / 1000);
      const wrong = kinds.filter((kind) => kind !== 'correct');
      const result = { correct: tasks.length - wrong.length, seconds, kinds: wrong };
      saveTrials(loadTrials().map((t) => (t.id === id ? { ...t, [stage]: result } : t)));
      return showThanks();
    }
    const item = exercise(topic, tasks[index], (value) => {
      kinds.push(diagnose(topic, tasks[index], value));
      next(index + 1);
    });
    show(
      topBar(`Пример ${index + 1} из ${tasks.length}`, showTeacher),
      el('progress', { max: tasks.length, value: index, 'aria-label': 'Сколько примеров решено' }),
      item.sheet,
      item.pad,
    );
    onKey = item.onKey;
  }
  next(0);
}

function showThanks() {
  show(
    mascot('happy'),
    el('h1', { tabindex: '-1' }, 'Спасибо!'),
    el('p', {}, 'Все примеры решены. Позови взрослого.'),
    button('Результаты', showTeacher),
  );
}

async function copyTable(trials, status) {
  const cells = (result) => (result ? [result.correct, result.seconds] : ['', '']);
  const rows = trials.map((t) => [t.id, TOPICS.find((x) => x.id === t.topicId).title, ...cells(t.before), ...cells(t.after)]);
  const header = ['Ребёнок', 'Тема', 'Верно до', 'Секунд до', 'Верно после', 'Секунд после'];
  try {
    await navigator.clipboard.writeText([header, ...rows].map((row) => row.join('\t')).join('\n'));
    status.textContent = 'Таблица скопирована. Её можно вставить в Excel или Google Таблицы.';
  } catch {
    status.textContent = 'Не получилось скопировать. Перепиши результаты вручную.';
  }
}

function confirmClear() {
  show(
    topBar('Удалить результаты?', showTeacher),
    el('p', {}, 'Все проверки на этом устройстве будут удалены. Вернуть их нельзя.'),
    button('Удалить', () => {
      saveTrials([]);
      showTeacher();
    }),
    button('Оставить', showTeacher, 'quiet'),
  );
}

showMenu();

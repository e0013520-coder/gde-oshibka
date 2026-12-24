// Общие функции для всех тем: числа, слова, выбор примера и разбор ошибки.

export const tens = (n) => Math.floor(n / 10);
export const units = (n) => n % 10;
export const pick = (random, min, max) => min + Math.floor(random() * (max - min + 1));

// plural(2, 'десяток', 'десятка', 'десятков') → '2 десятка'
export function plural(n, one, few, many) {
  const last = n % 10;
  const teen = n % 100 > 10 && n % 100 < 20;
  if (!teen && last === 1) return `${n} ${one}`;
  if (!teen && last >= 2 && last <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}
export const tensWord = (n) => plural(n, 'десяток', 'десятка', 'десятков');
export const unitsWord = (n) => plural(n, 'единица', 'единицы', 'единиц');

const reversed = (n) => Number([...String(n)].reverse().join(''));

// Пример подходит, если по ответу можно понять, какая именно ошибка сделана:
// разные ошибки не должны давать одно и то же число.
export function isClear(topic, task) {
  const kindByValue = new Map([[topic.answer(task), 'correct']]);
  return topic.mistakes(task).every(([kind, value]) => {
    const known = kindByValue.get(value);
    kindByValue.set(value, kind);
    return known === undefined || known === kind;
  });
}

export function makeTasks(topic, count, random = Math.random) {
  const tasks = new Map();
  while (tasks.size < count) {
    const task = topic.create(random);
    if (isClear(topic, task)) tasks.set(JSON.stringify(task), task);
  }
  return [...tasks.values()];
}

// Три ответа на выбор в конце урока: верный и два с типичными ошибками.
export function lessonChoices(topic, task, random = Math.random) {
  const correct = topic.answer(task);
  const wrong = topic.mistakes(task).map(([, value]) => value).filter((value) => value !== correct);
  const choices = [...new Set(wrong)].slice(0, 2);
  choices.splice(pick(random, 0, 2), 0, correct);
  return choices;
}

// Определяет тип ошибки по ответу ребёнка.
export function diagnose(topic, task, value) {
  const correct = topic.answer(task);
  if (value === correct) return 'correct';
  const known = topic.mistakes(task).find(([, wrong]) => wrong === value);
  if (known) return known[0];
  if (value === reversed(correct)) return 'reversed';
  const place = topic.locate?.(task, value);
  if (place) return place;
  if (Math.abs(value - correct) === 1) return 'offByOne';
  return 'other';
}

const COMMON = {
  correct: () => 'Верно!',
  reversed: () => 'Цифры правильные, но стоят наоборот. Справа пишем единицы, слева от них десятки.',
  offByOne: () => 'Почти получилось, ошибка всего на один. Пересчитай ещё раз.',
  other: () => 'Пока не получилось. Давай разберём этот пример по шагам.',
};

export function explain(topic, kind, task, value) {
  if (kind === 'reversed' && topic.layout === 'column') {
    return 'Цифры верные, но стоят наоборот. В столбике начинаем справа, с единиц. Введи ещё раз.';
  }
  return (topic.explain[kind] ?? COMMON[kind])(task, value);
}

// Запись голоса к шагу урока или к объяснению ошибки: audio/subtraction-3.mp3,
// audio/subtraction-added.mp3. В этих фразах нет чисел, поэтому одна запись
// подходит ко всем примерам темы. Тексты лежат в audio/phrases.txt.
const voiceFile = (name) => `audio/${name}.mp3`;
const voice = (topic, task) => topic.voice?.(task) ?? topic.id;

export function lessonSound(topic, task, step) {
  // К примерам мини-урока записаны отдельные фразы с числами: audio/52-28-1.mp3.
  if (topic.lessonTasks.includes(task)) return voiceFile(`${task.a}-${task.b}-${step}`);
  return voiceFile(`${voice(topic, task)}-${step}`);
}

export function mistakeSound(topic, kind, task) {
  if (kind === 'reversed' && topic.layout === 'column') return voiceFile('common-reversed-column');
  return voiceFile(`${topic.explain[kind] ? voice(topic, task) : 'common'}-${kind}`);
}

// Короткие названия ошибок для таблицы учителя.
export function mistakeName(topic, kind) {
  return topic.names[kind] ?? { reversed: 'цифры наоборот', offByOne: 'ошибка на 1', other: 'другая ошибка' }[kind];
}

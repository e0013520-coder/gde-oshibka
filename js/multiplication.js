// 3 класс: таблица умножения. a × b — это a рядов по b кубиков.
import { pick, plural } from './tools.js';

const rows = (n) => plural(n, 'ряд', 'ряда', 'рядов');

// Соседние строки таблицы: на одну группу больше или меньше.
const neighbours = ({ a, b }) => [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]];

export const multiplication = {
  id: 'multiplication',
  grade: 3,
  title: 'Таблица умножения',
  layout: 'row',
  boxes: 2,

  create: (random) => ({ a: pick(random, 3, 9), b: pick(random, 3, 9) }),
  sign: () => '×',
  answer: ({ a, b }) => a * b,

  mistakes: (task) => [
    ['added', task.a + task.b],
    ...neighbours(task).map(([x, y]) => ['neighbour', x * y]),
  ],
  names: { added: 'сложение вместо умножения', neighbour: 'соседняя строка таблицы' },
  explain: {
    offByOne: ({ a, b }) => `Почти получилось, ошибка всего на один. Посчитай ещё раз: ${rows(a)} по ${b}.`,
    added: ({ a, b }) => `Получилось сложение ${a} + ${b}. А ${a} × ${b} — это ${rows(a)} по ${b}.`,
    neighbour: (task, value) => {
      const [x, y] = neighbours(task).find(([p, q]) => p * q === value);
      return `Очень близко! ${value} — это ${x} × ${y}, соседняя строка таблицы. А нам нужно ${task.a} × ${task.b}.`;
    },
  },

  lessonTasks: [{ a: 4, b: 6 }, { a: 7, b: 8 }, { a: 6, b: 9 }],
  // Приём: разбить ряды на две части, которые легко посчитать.
  lesson({ a, b }) {
    const easy = a > 5 ? 5 : 2;
    const rest = a - easy;
    // first — уже посчитанные ряды, second — те, о которых говорим сейчас.
    const grid = (first, second = 0) => ({ type: 'grid', rows: a, cols: b, first, second });
    return [
      { text: `${a} × ${b} — это ${rows(a)} по ${b}.`, picture: grid(a) },
      { action: 'Взять лёгкие ряды', text: `Сначала возьмём ${rows(easy)}: ${easy} × ${b} = ${easy * b}. Это легко запомнить.`, picture: grid(easy) },
      { action: 'Взять остальные ряды', text: `${rest === 1 ? 'Остался' : 'Осталось'} ещё ${rows(rest)}: ${rest} × ${b} = ${rest * b}.`, picture: grid(easy, rest) },
      { ask: true, text: `Складываем: ${easy * b} + ${rest * b} = ${a * b}. Ответ: ${a * b}.`, picture: grid(easy, rest) },
    ];
  },
};

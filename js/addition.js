// 1 класс: сложение и вычитание до 20 с переходом через десяток.
import { pick, plural, units } from './tools.js';

const cubes = (n) => plural(n, 'кубик', 'кубика', 'кубиков');

export const addition = {
  id: 'addition',
  grade: 1,
  title: 'Сложение и вычитание до 20',
  layout: 'row',
  boxes: 2,

  create(random) {
    for (;;) {
      const plus = random() < 0.5;
      const a = plus ? pick(random, 3, 9) : pick(random, 11, 17);
      const b = pick(random, 3, 9);
      if (plus ? a + b >= 12 : b > units(a)) return { a, b, sign: plus ? '+' : '−' };
    }
  },
  sign: ({ sign }) => sign,
  // У сложения и вычитания разные шаги, поэтому и записи голоса разные.
  voice: ({ sign }) => (sign === '+' ? 'addition-plus' : 'addition-minus'),
  answer: ({ a, b, sign }) => (sign === '+' ? a + b : a - b),

  mistakes({ a, b, sign }) {
    if (sign === '+') return [['wrongSign', Math.abs(a - b)], ['stuckAtTen', 10]];
    return [['wrongSign', a + b], ['smallerFromBigger', 10 + b - units(a)]];
  },
  names: { wrongSign: 'перепутан знак', stuckAtTen: 'остановка на десятке', smallerFromBigger: 'цифры переставлены местами' },
  explain: {
    wrongSign: ({ sign }) =>
      sign === '+' ? 'Посмотри на знак. Это плюс: числа нужно сложить.' : 'Посмотри на знак. Это минус: нужно забрать.',
    stuckAtTen: ({ a, b }) => `До десяти получилось! Но это ещё не всё: после десяти осталось прибавить ${a + b - 10}.`,
    smallerFromBigger: ({ a, b }) => `Из ${units(a)} не забрать ${b}. Сначала дойди до десяти, а потом забирай из десятка.`,
  },

  lessonTasks: [
    { a: 8, b: 5, sign: '+' },
    { a: 13, b: 5, sign: '−' },
    { a: 7, b: 6, sign: '+' },
    { a: 15, b: 8, sign: '−' },
  ],
  lesson({ a, b, sign }) {
    const frame = (first, second = 0, gone = 0) => ({ type: 'frame', first, second, gone });
    if (sign === '+') {
      const need = 10 - a;
      return [
        { text: `Складываем ${a} + ${b}. Сначала кладём ${cubes(a)}.`, picture: frame(a) },
        { action: 'Заполнить десяток', text: `До десяти не хватает ${need}. Берём ${need} из ${b} и заполняем десяток.`, picture: frame(a, need) },
        { action: 'Положить остальные', text: `Осталось положить ещё ${b - need}.`, picture: frame(a, b) },
        { ask: true, text: `10 и ${b - need} вместе ${a + b}. Ответ: ${a + b}.`, picture: frame(a, b) },
      ];
    }
    const extra = units(a);
    return [
      { text: `Решаем ${a} − ${b}. Кладём ${cubes(a)}: десяток и ещё ${extra}.`, picture: frame(a) },
      { action: 'Забрать кубики', text: `Сначала забираем ${extra}. Остаётся ровно десять.`, picture: frame(a, 0, extra) },
      { action: 'Забрать ещё', text: `Всего нужно забрать ${b}, значит забираем ещё ${b - extra}.`, picture: frame(a, 0, b) },
      { ask: true, text: `10 − ${b - extra} = ${a - b}. Ответ: ${a - b}.`, picture: frame(a, 0, b) },
    ];
  },
};

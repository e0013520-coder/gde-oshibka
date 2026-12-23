// 2 класс: вычитание в столбик, когда нужно занять десяток.
import { pick, plural, tens, tensWord, units, unitsWord } from './tools.js';

// «Забрать 1 единицу», но «число — это 1 единица».
const takeUnits = (n) => plural(n, 'единицу', 'единицы', 'единиц');

export const subtraction = {
  id: 'subtraction',
  grade: 2,
  title: 'Вычитание в столбик',
  layout: 'column',
  boxes: 2,

  create(random) {
    for (;;) {
      const a = pick(random, 31, 98);
      const b = pick(random, 12, a - 11);
      if (units(a) < units(b)) return { a, b };
    }
  },
  sign: () => '−',
  answer: ({ a, b }) => a - b,

  mistakes({ a, b }) {
    const flipped = units(b) - units(a); // вычел из большей цифры меньшую
    const kept = (tens(a) - tens(b)) * 10; // десятки, если забыть про занятый
    return [
      ['added', a + b],
      ['smallerFromBigger', kept + flipped],
      ['smallerFromBigger', kept - 10 + flipped],
      ['forgotBorrowedTen', a - b + 10],
      ['zeroInUnits', kept],
      ['zeroInUnits', kept - 10],
    ];
  },
  names: {
    added: 'сложение вместо вычитания',
    smallerFromBigger: 'цифры единиц переставлены',
    forgotBorrowedTen: 'забыт занятый десяток',
    zeroInUnits: 'ноль в единицах',
  },
  explain: {
    added: () => 'Получилось сложение. А здесь знак «минус»: от большого числа забираем меньшее.',
    smallerFromBigger: ({ a, b }) =>
      `В единицах нельзя менять числа местами. Из ${units(a)} не вычесть ${units(b)}: сначала разменяй один десяток на 10 единиц.`,
    forgotBorrowedTen: ({ a }) =>
      `Единицы посчитаны верно! Но один десяток уже занят, значит десятков осталось не ${tens(a)}, а ${tens(a) - 1}.`,
    zeroInUnits: ({ a, b }) =>
      `Ноль писать рано. ${units(a)} меньше, чем ${units(b)}, поэтому занимаем десяток и считаем ${units(a) + 10} − ${units(b)}.`,
  },

  // К этим примерам записана озвучка: audio/52-28-1.mp3 и так далее.
  // Если меняешь тексты урока, запиши звук заново (audio/phrases.txt).
  recorded: true,
  lessonTasks: [
    { a: 52, b: 28 },
    { a: 41, b: 17 },
    { a: 63, b: 36 },
  ],
  lesson({ a, b }) {
    const [ta, ua, tb, ub] = [tens(a), units(a), tens(b), units(b)];
    const blocks = (rods, cubes, goneRods = 0, goneCubes = 0) => ({ type: 'blocks', rods, cubes, goneRods, goneCubes });
    return [
      { text: `Решаем ${a} − ${b}. Число ${a} — это ${tensWord(ta)} и ${unitsWord(ua)}.`, picture: blocks(ta, ua) },
      { text: `Нужно забрать ${takeUnits(ub)}, а у нас только ${ua}. Не хватает!`, picture: blocks(ta, ua) },
      { text: `Разменяем один десяток на 10 единиц. Теперь десятков ${ta - 1}, а единиц ${ua + 10}.`, picture: blocks(ta - 1, ua + 10) },
      { text: `Забираем ${takeUnits(ub)}: ${ua + 10} − ${ub} = ${ua + 10 - ub}.`, picture: blocks(ta - 1, ua + 10 - ub, 0, ub) },
      { text: `Забираем ${tensWord(tb)}: ${ta - 1} − ${tb} = ${ta - 1 - tb}. Ответ: ${a - b}.`, picture: blocks(ta - 1 - tb, ua + 10 - ub, tb, 0) },
    ];
  },
};

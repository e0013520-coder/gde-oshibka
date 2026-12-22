// Логика вычитания в столбик для двузначных чисел. Без работы со страницей,
// поэтому её можно проверить тестами.

export const tens = (n) => Math.floor(n / 10);
export const units = (n) => n % 10;

// Нужно ли занимать десяток: верхняя цифра единиц меньше нижней.
export const needsBorrow = (a, b) => units(a) < units(b);

// Примеры мини-урока постоянные, чтобы к ним можно было записать озвучку.
export const LESSON_TASKS = [
  { a: 52, b: 28 },
  { a: 41, b: 17 },
  { a: 63, b: 36 },
];

export function makeTask(random = Math.random) {
  const pick = (min, max) => min + Math.floor(random() * (max - min + 1));
  for (;;) {
    const a = pick(31, 98);
    const b = pick(12, a - 11);
    if (!needsBorrow(a, b)) continue;
    // Если разница единиц равна 5, две разные ошибки дают один и тот же ответ,
    // и программа не сможет их различить. Такие примеры не берём.
    if (units(b) - units(a) === 5) continue;
    return { a, b };
  }
}

// Определяет тип ошибки по цифрам, которые ребёнок написал в столбик.
export function diagnose({ a, b }, answerTens, answerUnits) {
  const correct = a - b;
  const answer = answerTens * 10 + answerUnits;
  if (answer === correct) return 'correct';
  if (answer === a + b) return 'added';
  if (needsBorrow(a, b)) {
    if (answerUnits === units(b) - units(a)) return 'smallerFromBigger';
    if (answerUnits === units(correct) && answerTens === tens(a) - tens(b)) return 'forgotBorrowedTen';
    if (answerUnits === 0) return 'zeroInUnits';
  }
  if (Math.abs(answer - correct) === 1) return 'offByOne';
  return 'other';
}

export function explain(kind, { a, b }) {
  const text = {
    correct: 'Верно!',
    added: 'Похоже, ты прибавил. Здесь знак «минус»: от большого числа забираем меньшее.',
    smallerFromBigger: `В единицах нельзя менять числа местами. Из ${units(a)} не вычесть ${units(b)}: сначала разменяй один десяток на 10 единиц.`,
    forgotBorrowedTen: `Единицы посчитаны верно! Но ты занял десяток, значит десятков осталось не ${tens(a)}, а ${tens(a) - 1}.`,
    zeroInUnits: `Ноль писать рано. Когда ${units(a)} меньше ${units(b)}, занимаем десяток и считаем ${units(a) + 10} − ${units(b)}.`,
    offByOne: 'Почти получилось, ошибка на один. Пересчитай ещё раз.',
    other: 'Давай разберём по шагам: сначала единицы, потом десятки.',
  };
  return text[kind];
}

// Шаги мини-урока: что сказать и что показать на кубиках.
export function lessonSteps({ a, b }) {
  const ua = units(a);
  const ub = units(b);
  const ta = tens(a);
  const tb = tens(b);
  return [
    { text: `Решаем ${a} − ${b}. Число ${a} это ${ta} десятков и ${ua} единиц.`, rods: ta, cubes: ua },
    { text: `Нужно забрать ${ub} единиц, а у нас только ${ua}. Не хватает!`, rods: ta, cubes: ua },
    { text: `Разменяем один десяток на 10 единиц. Теперь десятков ${ta - 1}, а единиц ${ua + 10}.`, rods: ta - 1, cubes: ua + 10 },
    { text: `Забираем ${ub} единиц: ${ua + 10} − ${ub} = ${ua + 10 - ub}.`, rods: ta - 1, cubes: ua + 10 - ub },
    { text: `Забираем ${tb} десятков: ${ta - 1} − ${tb} = ${ta - 1 - tb}. Ответ: ${a - b}.`, rods: ta - 1 - tb, cubes: ua + 10 - ub },
  ];
}

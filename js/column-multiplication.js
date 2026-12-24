// 4 класс: умножение в столбик двузначного числа на однозначное.
import { pick, tens, units } from './tools.js';

export const columnMultiplication = {
  id: 'column-multiplication',
  grade: 4,
  title: 'Умножение в столбик',
  layout: 'column',
  boxes: 3,

  create(random) {
    for (;;) {
      const a = pick(random, 12, 98);
      const b = pick(random, 3, 9);
      // Нужен перенос десятков, иначе пример слишком простой.
      if (units(a) * b >= 10) return { a, b };
    }
  },
  sign: () => '×',
  answer: ({ a, b }) => a * b,

  mistakes({ a, b }) {
    const carry = tens(units(a) * b);
    const last = units(units(a) * b);
    return [
      ['added', a + b],
      ['forgotCarry', tens(a) * b * 10 + last],
      ['carryTooEarly', (tens(a) + carry) * b * 10 + last],
      ['tensNotMultiplied', tens(a) * 10 + last],
      ['tensNotMultiplied', (tens(a) + carry) * 10 + last],
    ];
  },
  // Если ошибка нетипичная, хотя бы подскажем, в каком разряде её искать.
  locate({ a, b }, value) {
    return units(value) === units(a * b) ? 'tensWrong' : 'unitsWrong';
  },
  names: {
    added: 'сложение вместо умножения',
    forgotCarry: 'забыт перенос',
    carryTooEarly: 'перенос прибавлен до умножения',
    tensNotMultiplied: 'десятки не умножены',
    unitsWrong: 'ошибка в единицах',
    tensWrong: 'ошибка в десятках',
  },
  explain: {
    added: () => 'Получилось сложение. А здесь знак умножения.',
    forgotCarry: ({ a, b }) =>
      `Почти! ${units(a)} × ${b} = ${units(a) * b}: пишем ${units(units(a) * b)}, а ${tens(units(a) * b)} в уме. Это число нужно прибавить к десяткам.`,
    carryTooEarly: ({ a, b }) =>
      `Число, которое запомнили, прибавляем после умножения. Сначала ${tens(a)} × ${b} = ${tens(a) * b}, потом прибавляем ${tens(units(a) * b)}.`,
    unitsWrong: ({ a, b }) =>
      `Проверь единицы: ${units(a)} × ${b} = ${units(a) * b}. Значит, справа должна стоять цифра ${units(units(a) * b)}.`,
    tensWrong: ({ a, b }) => {
      const carry = tens(units(a) * b);
      return `Единицы верные! Проверь десятки: ${tens(a)} × ${b} = ${tens(a) * b}, и ещё прибавляем ${carry}. Получается ${tens(a) * b + carry}.`;
    },
    tensNotMultiplied: ({ a, b }) => `Единицы умножены верно. Десятки тоже нужно умножить: ${tens(a)} × ${b}.`,
  },

  lessonTasks: [{ a: 47, b: 6 }, { a: 38, b: 4 }, { a: 26, b: 7 }],
  lesson({ a, b }) {
    const [ta, ua] = [tens(a), units(a)];
    const low = ua * b;
    const high = ta * b;
    const column = (focus, carry, result) => ({ type: 'column', a, b, focus, carry, result });
    return [
      { text: `Умножаем ${a} на ${b}. Начинаем справа, с единиц.`, picture: column('units', '', '') },
      { action: 'Умножить единицы', text: `${ua} × ${b} = ${low}. Пишем ${units(low)}, а ${tens(low)} запоминаем: это десятки.`, picture: column('units', tens(low), units(low)) },
      { action: 'Умножить десятки', text: `Теперь десятки: ${ta} × ${b} = ${high}.`, picture: column('tens', tens(low), units(low)) },
      { ask: true, text: `Прибавляем ${tens(low)}, что запомнили: ${high} + ${tens(low)} = ${high + tens(low)}.`, picture: column('carry', tens(low), a * b) },
      { text: `Ответ: ${a * b}.`, picture: column('', '', a * b) },
    ];
  },
};

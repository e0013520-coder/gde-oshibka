import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnswer } from '../js/answer.js';

const column = (needed) => createAnswer({ boxes: 3, needed, isColumn: true });
const type = (answer, digits) => [...digits].forEach((d) => answer.add(d));

test('столбик: цифры встают справа налево', () => {
  const answer = column(3);
  type(answer, '251');
  assert.equal(answer.value, 152);
});

test('столбик: если выбрать левую клетку, цифры идут слева направо', () => {
  const answer = column(3);
  answer.select(0);
  type(answer, '152');
  assert.equal(answer.value, 152);

  const short = column(2);
  short.select(1);
  type(short, '96');
  assert.equal(short.value, 96);
});

test('исправленная клетка не портит соседние', () => {
  const answer = column(3);
  type(answer, '25');
  answer.select(2);
  answer.add('8');
  answer.add('1');
  assert.equal(answer.value, 158);
});

test('лишняя цифра открывает ещё одну клетку, но не больше', () => {
  const answer = column(2);
  assert.equal(answer.isVisible(0), false);
  type(answer, '2341');
  assert.equal(answer.isVisible(0), true);
  assert.equal(answer.value, 432);
});

test('нельзя сдать ответ с пустой клеткой внутри', () => {
  const answer = column(3);
  answer.add('2');
  answer.select(0);
  answer.add('1');
  assert.equal(answer.value, null);
  answer.erase();
  assert.equal(answer.value, 2);
  answer.erase();
  assert.equal(answer.value, null);
});

test('строчка: слева направо', () => {
  const answer = createAnswer({ boxes: 2, needed: 1, isColumn: false });
  answer.add('7');
  assert.equal(answer.value, 7);
  answer.add('2');
  assert.equal(answer.value, 72);
});

test('каждое стирание убирает ровно одну цифру', () => {
  const answer = column(3);
  type(answer, '25');
  answer.select(2);
  answer.add('8');
  answer.erase();
  assert.deepEqual(answer.digits, ['', '5', '']);
  answer.erase();
  assert.deepEqual(answer.digits, ['', '', '']);
});

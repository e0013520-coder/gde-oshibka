import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTask, needsBorrow, diagnose, lessonSteps, units, LESSON_TASKS } from '../js/subtraction.js';

const task = { a: 52, b: 28 };

test('пример всегда требует заём десятка', () => {
  for (let i = 0; i < 500; i++) {
    const { a, b } = makeTask();
    assert.ok(needsBorrow(a, b) && a - b > 0);
  }
});

test('программа различает типичные ошибки', () => {
  assert.equal(diagnose(task, 2, 4), 'correct');
  assert.equal(diagnose(task, 3, 6), 'smallerFromBigger');
  assert.equal(diagnose(task, 3, 4), 'forgotBorrowedTen');
  assert.equal(diagnose(task, 8, 0), 'added');
  assert.equal(diagnose(task, 3, 0), 'zeroInUnits');
  assert.equal(diagnose(task, 2, 3), 'offByOne');
});

test('мини-урок заканчивается правильным ответом', () => {
  const last = lessonSteps(task).at(-1);
  assert.equal(last.rods * 10 + last.cubes, task.a - task.b);
});

test('примеры мини-урока подходят под разбор ошибок', () => {
  for (const { a, b } of LESSON_TASKS) {
    assert.ok(needsBorrow(a, b) && units(b) - units(a) !== 5);
  }
});

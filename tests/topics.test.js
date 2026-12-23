import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { diagnose, explain, isClear, makeTasks, mistakeName, plural } from '../js/tools.js';
import { addition } from '../js/addition.js';
import { subtraction } from '../js/subtraction.js';
import { multiplication } from '../js/multiplication.js';
import { columnMultiplication } from '../js/column-multiplication.js';

const topics = [addition, subtraction, multiplication, columnMultiplication];

for (const topic of topics) {
  test(`${topic.title}: примеры, ошибки и урок согласованы`, () => {
    const tasks = [...topic.lessonTasks, ...Array.from({ length: 200 }, () => makeTasks(topic, 1)[0])];
    for (const task of tasks) {
      const answer = topic.answer(task);
      assert.ok(answer >= 0 && String(answer).length <= topic.boxes, JSON.stringify(task));
      assert.equal(diagnose(topic, task, answer), 'correct');
      for (const [kind, value] of topic.mistakes(task)) {
        if (isClear(topic, task)) assert.equal(diagnose(topic, task, value), kind);
        assert.ok(explain(topic, kind, task, value).length > 10);
        assert.ok(mistakeName(topic, kind));
      }
      const steps = topic.lesson(task);
      assert.ok(steps.at(-1).text.includes(`Ответ: ${answer}.`));
      for (const { text } of steps) assert.doesNotMatch(text, /undefined|NaN/);
    }
  });
}

test('вычитание: программа различает типичные ошибки', () => {
  const task = { a: 52, b: 28 };
  assert.equal(diagnose(subtraction, task, 36), 'smallerFromBigger');
  assert.equal(diagnose(subtraction, task, 34), 'forgotBorrowedTen');
  assert.equal(diagnose(subtraction, task, 80), 'added');
  assert.equal(diagnose(subtraction, task, 30), 'zeroInUnits');
  assert.equal(diagnose(subtraction, task, 42), 'reversed');
  assert.equal(diagnose(subtraction, task, 23), 'offByOne');
  assert.equal(diagnose(subtraction, task, 99), 'other');
});

test('примеры, где две ошибки дают один ответ, не берём', () => {
  assert.equal(isClear(subtraction, { a: 52, b: 27 }), false);
});

test('в одном раунде примеры не повторяются', () => {
  const tasks = makeTasks(multiplication, 5).map((t) => JSON.stringify(t));
  assert.equal(new Set(tasks).size, 5);
});

test('окончания слов', () => {
  const word = (n) => plural(n, 'ряд', 'ряда', 'рядов');
  assert.deepEqual([1, 3, 5, 11, 12, 21].map(word), ['1 ряд', '3 ряда', '5 рядов', '11 рядов', '12 рядов', '21 ряд']);
});

test('к каждому шагу мини-урока записан звук', () => {
  for (const topic of topics) {
    for (const task of topic.lessonTasks) {
      topic.lesson(task).forEach((_, i) => {
        const file = new URL(`../audio/${task.a}-${task.b}-${i + 1}.mp3`, import.meta.url);
        assert.ok(existsSync(file), file.pathname);
      });
    }
  }
});

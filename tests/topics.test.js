import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { diagnose, explain, isClear, lessonChoices, lessonSound, makeTasks, mistakeName, mistakeSound, plural } from '../js/tools.js';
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

test('к каждому шагу урока и разбору ошибки записан звук', () => {
  const recorded = (path) => assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), path);
  for (const topic of topics) {
    for (const task of [...topic.lessonTasks, ...makeTasks(topic, 30)]) {
      topic.lesson(task).forEach((_, i) => recorded(lessonSound(topic, task, i + 1)));
      for (let value = 0; value < 10 ** topic.boxes; value++) {
        const kind = diagnose(topic, task, value);
        if (kind !== 'correct') recorded(mistakeSound(topic, kind, task));
      }
    }
  }
});

test('3 и 4 класс: все возможные примеры объясняются верно', () => {
  for (let b = 3; b <= 9; b++) {
    for (let a = 3; a <= 98; a++) {
      const topic = a < 10 ? multiplication : columnMultiplication;
      const task = { a, b };
      if ((a >= 10 && (a % 10) * b < 10) || !isClear(topic, task)) continue;
      const most = 10 ** topic.boxes;
      for (let value = 0; value < most; value++) {
        const kind = diagnose(topic, task, value);
        assert.equal(kind === 'correct', value === a * b);
        const text = explain(topic, kind, task, value);
        assert.doesNotMatch(text, /undefined|NaN/);
        // Каждое равенство в объяснении должно быть верным.
        for (const [, x, sign, y, z] of text.matchAll(/(\d+) ([×+−]) (\d+) = (\d+)/g)) {
          assert.equal({ '×': x * y, '+': +x + +y, '−': x - y }[sign], +z, text);
        }
        for (const [, v, x, y] of text.matchAll(/(\d+) — это (\d+) × (\d+)/g)) assert.equal(+v, x * y);
      }
    }
  }
});

test('4 класс: подсказка указывает на нужный разряд', () => {
  const task = { a: 47, b: 6 }; // 282
  assert.equal(diagnose(columnMultiplication, task, 283), 'unitsWrong');
  assert.equal(diagnose(columnMultiplication, task, 272), 'tensWrong');
  assert.equal(diagnose(columnMultiplication, task, 242), 'forgotCarry');
});

test('в уроке ребёнок действует сам и угадывает ответ', () => {
  for (const topic of topics) {
    for (const task of [...topic.lessonTasks, ...makeTasks(topic, 30)]) {
      const steps = topic.lesson(task);
      assert.equal(steps.filter((step) => step.action).length, 2);
      assert.equal(steps.filter((step) => step.ask).length, 1);
      const choices = lessonChoices(topic, task);
      assert.equal(new Set(choices).size, 3, JSON.stringify(task));
      assert.ok(choices.includes(topic.answer(task)));
      assert.ok(choices.every((value) => value >= 0));
    }
  }
});

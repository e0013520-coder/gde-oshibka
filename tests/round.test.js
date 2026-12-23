import test from 'node:test';
import assert from 'node:assert/strict';
import { answerCurrent, createRound } from '../js/round.js';
import { addChild, loadTrials, saveTrials, summary } from '../js/trial.js';

test('пример с ошибкой возвращается через два других', () => {
  const round = createRound(['а', 'б', 'в', 'г']);
  answerCurrent(round, 'other');
  assert.deepEqual(round.queue.map((q) => q.task), ['б', 'в', 'а', 'г']);
});

test('раунд заканчивается, даже если все ответы неверные', () => {
  const round = createRound(['а', 'б', 'в']);
  let steps = 0;
  while (round.queue.length) {
    answerCurrent(round, 'other');
    steps += 1;
  }
  assert.equal(steps, 9);
  assert.equal(round.solved, 0);
});

test('среднее «до и после» считается по завершённым проверкам', () => {
  let trials = addChild(addChild([], 'subtraction'), 'subtraction');
  trials[0].before = { correct: 2, seconds: 100 };
  trials[0].after = { correct: 4, seconds: 60 };
  trials[1].before = { correct: 0, seconds: 10 };
  assert.deepEqual(summary(trials), { children: 1, before: 2, after: 4, secondsBefore: 100, secondsAfter: 60 });
  assert.equal(summary([]), null);
});

test('результаты сохраняются и читаются', () => {
  const data = {};
  const storage = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  assert.deepEqual(loadTrials(storage), []);
  saveTrials(addChild([], 'addition'), storage);
  assert.equal(loadTrials(storage)[0].id, 1);
});

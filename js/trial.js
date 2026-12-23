// Проверка «до и после»: результаты хранятся только в этом браузере.
// Имён нет, у каждого ребёнка только номер.

const KEY = 'gde-oshibka-trials';

export function loadTrials(storage = localStorage) {
  try {
    return JSON.parse(storage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}

export function saveTrials(trials, storage = localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(trials));
    return true;
  } catch {
    return false; // память браузера закрыта, например в приватном режиме
  }
}

export function addChild(trials, topicId) {
  const id = Math.max(0, ...trials.map((t) => t.id)) + 1;
  return [...trials, { id, topicId, before: null, after: null }];
}

// Среднее считаем только по детям, которые прошли обе проверки.
export function summary(trials) {
  const done = trials.filter((t) => t.before && t.after);
  if (!done.length) return null;
  const average = (part, field) => done.reduce((sum, t) => sum + t[part][field], 0) / done.length;
  return {
    children: done.length,
    before: average('before', 'correct'),
    after: average('after', 'correct'),
    secondsBefore: average('before', 'seconds'),
    secondsAfter: average('after', 'seconds'),
  };
}

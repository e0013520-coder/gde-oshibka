// Ход тренировки: очередь примеров и повторение тех, где была ошибка.

const REPEAT_AFTER = 2; // пример с ошибкой вернётся через два других
const MAX_REPEATS = 2; // но не больше двух раз, чтобы ребёнок не застрял

export function createRound(tasks) {
  return { queue: tasks.map((task) => ({ task, repeats: 0 })), total: tasks.length, solved: 0, mistakes: 0 };
}

export function answerCurrent(round, kind) {
  const item = round.queue.shift();
  if (kind === 'correct') {
    round.solved += 1;
    return;
  }
  round.mistakes += 1;
  if (item.repeats < MAX_REPEATS) {
    item.repeats += 1;
    round.queue.splice(REPEAT_AFTER, 0, item);
  }
}

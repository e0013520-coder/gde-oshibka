// Звук: записанные фразы, а если их нет, голос браузера.

let audio = null;

export function stopSound() {
  window.speechSynthesis?.cancel();
  audio?.pause();
  audio = null;
}

// Из русских голосов устройства выбираем самый «живой»: сначала нейронные
// (в Edge они называются Natural), потом голоса Google, потом любой.
function bestVoice() {
  const russian = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('ru'));
  return (
    russian.find((v) => v.name.includes('Natural')) ??
    russian.find((v) => v.name.includes('Google')) ??
    russian[0] ??
    null
  );
}
// Список голосов загружается не сразу, поэтому запрашиваем его заранее.
window.speechSynthesis?.getVoices();

const SIGNS = { '−': ' минус ', '+': ' плюс ', '×': ' умножить на ', '=': ' равно ' };

export function speak(text) {
  stopSound();
  if (!window.speechSynthesis) return;
  const phrase = new SpeechSynthesisUtterance(text.replace(/[−+×=]/g, (sign) => SIGNS[sign]));
  phrase.lang = 'ru-RU';
  phrase.voice = bestVoice();
  phrase.rate = 0.9;
  window.speechSynthesis.speak(phrase);
}

export function play(file, text) {
  stopSound();
  const current = new Audio(file);
  audio = current;
  current.play().catch(() => {
    // Если ребёнок уже ушёл с экрана, молчим.
    if (audio === current) speak(text);
  });
}

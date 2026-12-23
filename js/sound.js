// Звук: записанные фразы, а если их нет, голос браузера.

// Проигрыватель один на всё приложение: браузер не даёт создавать их без конца.
const player = new Audio();
let playId = 0; // меняется при каждом запуске и остановке
let phrase = null; // храним ссылку, иначе браузер может оборвать речь

export function stopSound() {
  window.speechSynthesis?.cancel();
  player.pause();
  playId += 1;
  phrase = null;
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

// onFail вызывается, если на устройстве нечем прочитать текст вслух.
function speak(text, onFail = () => {}) {
  const synth = window.speechSynthesis;
  if (!synth) return onFail();
  const voices = synth.getVoices();
  const voice = bestVoice();
  if (voices.length && !voice) return onFail();

  const wasTalking = synth.speaking || synth.pending;
  stopSound();
  const current = new SpeechSynthesisUtterance(text.replace(/[−+×=]/g, (sign) => SIGNS[sign]));
  current.lang = 'ru-RU';
  if (voice) current.voice = voice;
  current.rate = 0.9;
  current.volume = 0.6; // записанные фразы тоже сделаны тише
  let started = false;
  current.onstart = () => { started = true; };
  phrase = current;

  const start = () => {
    if (phrase !== current) return;
    synth.resume();
    synth.speak(current);
    setTimeout(() => {
      if (phrase === current && !started) onFail();
    }, 3000);
  };
  // Chrome теряет фразу, если начать её сразу после остановки предыдущей.
  if (wasTalking) setTimeout(start, 120);
  else start();
}

export function play(file, text, onFail) {
  stopSound();
  const current = playId;
  player.src = file;
  player.play().catch(() => {
    // Если ребёнок уже ушёл с экрана, молчим.
    if (playId === current) speak(text, onFail);
  });
}

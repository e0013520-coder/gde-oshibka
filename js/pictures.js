// Картинки к шагам урока: кубики, десятки, ряды и запись в столбик.
import { el } from './ui.js';
import { tens, units } from './tools.js';

const repeat = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const cell = (kind) => el('i', { class: kind });

const painters = {
  // Палочка — десяток, кубик — единица. Пунктиром показано то, что забрали.
  blocks({ rods, cubes, goneRods, goneCubes }) {
    const rodRow = el('div', { class: 'rods' }, ...repeat(rods, () => cell('rod')), ...repeat(goneRods, () => cell('rod gone')));
    const cubeRow = el('div', { class: 'cubes' }, ...repeat(cubes, () => cell('cube')), ...repeat(goneCubes, () => cell('cube gone')));
    return [`Десятков: ${rods}, единиц: ${cubes}`, rodRow, cubeRow];
  },

  // Две рамки по десять клеток: видно, когда десяток заполнен.
  frame({ first, second, gone }) {
    const total = first + second;
    const kind = (i) => {
      if (i >= total) return 'slot';
      if (i >= total - gone) return 'cube gone';
      return i < first ? 'cube' : 'cube second';
    };
    const frame = (start) => el('div', { class: 'ten' }, ...repeat(10, (i) => cell(kind(start + i))));
    return [`Кубиков: ${total - gone}`, frame(0), ...(total > 10 ? [frame(10)] : [])];
  },

  grid({ rows, cols, first, second }) {
    const kind = (r) => (r < first ? 'cube' : r < first + second ? 'cube second' : 'cube waiting');
    const line = (r) => el('div', { class: 'line' }, ...repeat(cols, () => cell(kind(r))));
    return [`Рядов: ${rows}, в каждом по ${cols}`, ...repeat(rows, line)];
  },

  column({ a, b, focus, carry, result }) {
    const digit = (text, on) => el('b', { class: on ? 'on' : '' }, text);
    const cells = String(result).padStart(3, ' ').split('');
    const isNew = (i) => focus === 'carry' && i < 2 && cells[i] !== ' ';
    return [
      `${a} умножить на ${b}`,
      el(
        'div',
        { class: 'sum' },
        el('span'), el('span'), el('small', { class: focus === 'carry' ? 'on' : '' }, String(carry)), el('span'),
        el('span'), el('span'), digit(String(tens(a)), focus === 'tens'), digit(String(units(a)), focus === 'units'),
        el('span', {}, '×'), el('span'), el('span'), digit(String(b), focus === 'units' || focus === 'tens'),
        el('hr'),
        el('span'), ...cells.map((c, i) => digit(c, isNew(i))),
      ),
    ];
  },
};

export function picture(data) {
  const [label, ...nodes] = painters[data.type](data);
  return el('div', { class: `picture ${data.type}`, role: 'img', 'aria-label': label }, ...nodes);
}

// Новая картинка, в которой оживает только то, что изменилось после действия ребёнка.
export function changedPicture(data, before) {
  const node = picture(data);
  const old = picture(before);
  const look = (item) => item && item.className + item.textContent;
  const fresh = [...node.children].flatMap((row, r) =>
    [...row.children].filter((item, i) => look(item) !== look(old.children[r]?.children[i])),
  );
  // Чем больше кубиков, тем быстрее они идут друг за другом: всё занимает меньше секунды.
  const pause = Math.min(60, 700 / fresh.length);
  fresh.forEach((item, i) => {
    item.classList.add('fresh');
    item.style.animationDelay = `${Math.round(i * pause)}ms`;
  });
  return node;
}

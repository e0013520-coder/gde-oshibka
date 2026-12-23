// Ввод ответа по клеткам. Без работы со страницей, поэтому проверяется тестами.

// boxes — сколько клеток всего, needed — сколько видно сразу.
// В столбике цифры ставят справа налево, в строчку — слева направо.
export function createAnswer({ boxes, needed, isColumn }) {
  const digits = Array(boxes).fill('');
  const history = []; // порядок ввода, чтобы стирать последнюю цифру
  let step = isColumn ? -1 : 1;
  let cursor = isColumn ? boxes - 1 : 0;

  const fits = (i) => i >= 0 && i < boxes;
  const isVisible = (i) => digits[i] !== '' || (isColumn ? i >= boxes - needed : i < needed);

  function emptyFrom(start, direction) {
    for (let i = start; fits(i); i += direction) if (isVisible(i) && digits[i] === '') return i;
    return -1;
  }

  // Следующая пустая клетка; если все заняты, запасная с края.
  function moveOn() {
    let next = emptyFrom(cursor + step, step);
    if (next < 0) next = emptyFrom(cursor - step, -step);
    if (next < 0) next = isColumn ? digits.findLastIndex((d) => d === '') : digits.indexOf('');
    cursor = next;
  }

  return {
    digits,
    isVisible,
    get cursor() {
      return cursor;
    },
    // Можно начать с любой клетки: с левой цифры пойдут слева направо.
    select(i) {
      cursor = i;
      if (isColumn) step = i < boxes - 1 && (i === 0 || !isVisible(i - 1)) ? 1 : -1;
    },
    add(digit) {
      if (!fits(cursor)) return;
      digits[cursor] = digit;
      if (history.includes(cursor)) history.splice(history.indexOf(cursor), 1);
      history.push(cursor);
      moveOn();
    },
    erase() {
      const last = history.pop();
      if (last === undefined) return;
      digits[last] = '';
      cursor = last;
    },
    // Готово, если есть хотя бы одна цифра и между цифрами нет пустых клеток.
    get value() {
      const text = digits.map((d) => d || ' ').join('');
      const filled = isColumn ? text.trimStart() : text.trimEnd();
      return filled && !filled.includes(' ') ? Number(filled) : null;
    },
  };
}

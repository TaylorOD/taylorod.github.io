import { box } from './people.js';

// 3 by 5 pixel letters, so signs sit on the same grid as everything else.
// I is one pixel wide, which is what lets LILGOTCHI and TERMINAL fit a cabinet.
const glyphs = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '010010010010010', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '&': '010101010101011', ' ': '000000000000000', '.': '000000000000010', '-': '000000111000000',
};
const narrow = new Set(['I', '.']);
// M, W and & need more room to read at this size.
const wide = { M: '1000111011101011000110001', W: '1000110001101011101110001', '&': '01001010010010110110' };
const glyphWidth = char => wide[char] ? wide[char].length / 5 : narrow.has(char) ? 1 : 3;
const advance = char => glyphWidth(char) + 1;

export function textWidth(value, size = 1) {
  return ([...value.toUpperCase()].reduce((sum, char) => sum + advance(char), 0) - 1) * size;
}

export function pixelText(ctx, value, x, y, color, size = 1, align = 'center') {
  const width = textWidth(value, size);
  let left = Math.round(align === 'center' ? x - width / 2 : align === 'right' ? x - width : x);
  for (const char of value.toUpperCase()) {
    if (wide[char]) {
      const bits = wide[char], w = bits.length / 5;
      for (let i = 0; i < bits.length; i++) if (bits[i] === '1') box(ctx, left + (i % w) * size, y + Math.floor(i / w) * size, size, size, color);
      left += advance(char) * size; continue;
    }
    const glyph = glyphs[char] || glyphs[' '], thin = narrow.has(char);
    for (let i = 0; i < 15; i++) {
      const col = i % 3;
      if (glyph[i] !== '1' || (thin && col !== 1)) continue;
      box(ctx, left + (thin ? 0 : col) * size, y + Math.floor(i / 3) * size, size, size, color);
    }
    left += advance(char) * size;
  }
}

// 5 by 7 letters for the town's shop signs, which are read from across the street.
// Each row is a string, so a letter is as wide as its rows. I and the apostrophe are narrow.
const glyphs7 = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '111 010 010 010 010 010 111', J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  "'": '1 1 0 0 0 0 0', '.': '0 0 0 0 0 0 1', ' ': '000 000 000 000 000 000 000',
  '&': '01100 10010 10100 01000 10101 10010 01101', '-': '000 000 000 111 000 000 000',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '010 110 010 010 010 010 111', 2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100', '!': '1 1 1 1 1 0 1',
};
const rows7 = char => (glyphs7[char] || glyphs7[' ']).split(' ');

// Bold doubles each stroke sideways, like painted sign lettering, and adds a column to every letter.
export function signWidth(value, { size = 1, bold = false, gap = 1 } = {}) {
  return ([...value.toUpperCase()].reduce((sum, char) => sum + rows7(char)[0].length + (bold ? 1 : 0) + gap, 0) - gap) * size;
}

export function signText(ctx, value, x, y, color, { size = 1, bold = false, gap = 1, align = 'center' } = {}) {
  const width = signWidth(value, { size, bold, gap });
  let left = Math.round(align === 'center' ? x - width / 2 : align === 'right' ? x - width : x);
  for (const char of value.toUpperCase()) {
    const rows = rows7(char);
    rows.forEach((row, r) => [...row].forEach((bit, c) => { if (bit === '1') box(ctx, left + c * size, y + r * size, (bold ? 2 : 1) * size, size, color); }));
    left += (rows[0].length + (bold ? 1 : 0) + gap) * size;
  }
}

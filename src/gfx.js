// Dibujo sobre la pantalla de 64x16. Un "frame" es un Uint32Array de 0xRRGGBB.
import { GLYPHS, BASE } from "./fontdata.js";

export const W = 64, H = 16;
export const C = {
  negro: 0x000000, blanco: 0xffffff, rojo: 0xff2a1a, naranja: 0xff7a00, amarillo: 0xffd400, verde: 0x18e05a,
  menta: 0x30ffb0, celeste: 0x40c8ff, azul: 0x2850ff, morado: 0x9a40ff, rosa: 0xff3fa0, gris: 0x7a8898, grisOsc: 0x3a4450,
};

export const nuevo = (fondo = 0) => new Uint32Array(W * H).fill(fondo);
export const copia = (f) => new Uint32Array(f);
export function pix(f, x, y, c) { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) f[y * W + x] = c; }
export function rect(f, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pix(f, x + i, y + j, c); }
export function disco(f, cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.8) pix(f, cx + x, cy + y, c); }
export function linea(f, x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { pix(f, x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}

// ---------- color ----------
export const rgb = (r, g, b) => ((r & 255) << 16) | ((g & 255) << 8) | (b & 255);
export function hsv(h, s = 1, v = 1) {
  h = ((h % 360) + 360) % 360 / 60; const i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
  const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
  return rgb(Math.round(r * 255), Math.round(g * 255), Math.round(b * 255));
}
export function mezcla(a, b, t) {
  const m = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return rgb(m(16), m(8), m(0));
}
export const atenua = (c, t) => mezcla(0, c, t);
export const hex = (c) => "#" + c.toString(16).padStart(6, "0");
export const deHex = (s) => parseInt(String(s).replace("#", ""), 16) || 0;
/** Color según temperatura: azul (frío) → verde → amarillo → rojo (calor). */
export function colorTemp(t) {
  const pts = [[-5, 0x6a7bff], [5, 0x40c8ff], [14, 0x30e070], [22, 0xffd400], [30, 0xff7a00], [38, 0xff2020]];
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return mezcla(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts.at(-1)[1];
}

// ---------- texto ----------
const glifo = (ch) => GLYPHS[ch] || GLYPHS[BASE[ch]] || GLYPHS[ch.toUpperCase()] || GLYPHS["?"];
// Iconos de 7x7 que se pueden escribir dentro del texto
const ICONOS_TXT = {
  "❤": ["0110110", "1111111", "1111111", "1111111", "0111110", "0011100", "0001000", C.rojo],
  "★": ["0001000", "0011100", "1111111", "0111110", "0011100", "0110110", "0100010", C.amarillo],
  "♪": ["0001111", "0001001", "0001001", "0001001", "0111001", "1111111", "0110110", C.celeste],
  "☺": ["0111110", "1101011", "1111111", "1011101", "1100011", "1111111", "0111110", C.amarillo],
  "☀": ["1001001", "0101010", "0011100", "1111111", "0011100", "0101010", "1001001", C.naranja],
  "✓": ["0000001", "0000011", "0000110", "1001100", "1111000", "0110000", "0000000", C.verde],
  "⚡": ["0001110", "0011100", "0111000", "1111110", "0001100", "0011000", "0010000", C.amarillo],
  "☕": ["0010100", "0101000", "0000000", "1111110", "1111101", "1111110", "0111100", C.naranja],
};
export const ICONOS_TEXTO = Object.keys(ICONOS_TXT);
const pieza = (ch, big) => {
  if (ICONOS_TXT[ch]) { const r = ICONOS_TXT[ch]; return { w: 7, icono: r }; }
  if (big) { const b = GLYPHS[BASE[ch] || ch] || glifo(ch); return { w: b[0], rows: b[1] }; }
  const g = glifo(ch); return { w: g[0], rows: g[1] };
};
/** Ancho en píxeles de un texto. sx = escala horizontal. */
export function anchoTexto(s, sx = 1, gap = 1) {
  let w = 0; const big = sx > 1; for (const ch of s) w += pieza(ch, big).w * sx + gap;
  return Math.max(0, w - gap);
}
/** Dibuja texto. y = fila de la parte de arriba de las mayúsculas. color puede ser número o función (x, y, índice) => color. */
export function texto(f, s, x, y, color, sx = 1, sy = sx, gap = 1) {
  const big = sx > 1 || sy > 1; let k = 0;
  for (const ch of s) {
    const p = pieza(ch, big);
    if (p.icono) {
      for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (p.icono[j][i] === "1")
        for (let a = 0; a < sx; a++) for (let d = 0; d < sy; d++) pix(f, x + i * sx + a, y + j * sy + d, p.icono[7]);
    } else for (const [ry, row] of Object.entries(p.rows)) {
      if (big && (+ry < 0 || +ry > 6) && !"gjpqy,;".includes(ch)) continue;
      for (let i = 0; i < row.length; i++) if (row[i] === "#")
        for (let a = 0; a < sx; a++) for (let d = 0; d < sy; d++) {
          const px = x + i * sx + a, py = y + +ry * sy + d;
          pix(f, px, py, typeof color === "function" ? color(px, py, k) : color);
        }
    }
    x += p.w * sx + gap; k++;
  }
  return x;
}
export function centrado(f, s, y, color, sx = 1, sy = sx, gap = 1, x0 = 0, w = W) {
  return texto(f, s, x0 + Math.floor((w - anchoTexto(s, sx, gap)) / 2), y, color, sx, sy, gap);
}
export const dos = (n) => String(n).padStart(2, "0");
export function hms(s, conHoras = s >= 3600) {
  s = Math.max(0, Math.round(s));
  return conHoras ? Math.floor(s / 3600) + ":" + dos(Math.floor(s / 60) % 60) + ":" + dos(s % 60) : dos(Math.floor(s / 60)) + ":" + dos(s % 60);
}

// ---------- iconos grandes ----------
/** Dibuja un icono de una matriz de texto. Cada letra es un color de la paleta, "." es transparente. */
export function sprite(f, filas, pal, x, y) {
  filas.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== "." && pal[ch] !== undefined) pix(f, x + i, y + j, pal[ch]); }));
}
export const TOMATE = [
  "....gg.g...",
  ".....ggg...",
  "...rrrgrr..",
  "..rrrrrrrr.",
  ".rrwrrrrrrr",
  ".rwrrrrrrrr",
  ".rrrrrrrrrr",
  ".rrrrrrrrrd",
  "..rrrrrrrd.",
  "...rrrrdd..",
  "....dddd...",
];
export const TAZA = [
  "...w..w....",
  "..w..w.....",
  "...w..w....",
  "...........",
  "bbbbbbbbb..",
  "bccccccbbbb",
  "bbbbbbbbb.b",
  "bbbbbbbbb.b",
  "bbbbbbbbbbb",
  ".bbbbbbb...",
  "..bbbbb....",
];
export const RELOJ_ARENA = [
  "bbbbbbbbb",
  ".b.....b.",
  ".baaaaab.",
  "..baaab..",
  "...bab...",
  "....b....",
  "...bab...",
  "..b.a.b..",
  ".b..a..b.",
  ".baaaaab.",
  "bbbbbbbbb",
];
export const PAL_TOMATE = { g: 0x20c040, r: 0xff2a1a, w: 0xffb0a0, d: 0xa01008 };
export const PAL_TAZA = { w: 0xb0b8c0, b: 0xe8ecf0, c: 0x8a4a1a };

// ---------- giro ----------
export const girar180 = (f) => { const o = new Uint32Array(f.length); for (let i = 0; i < f.length; i++) o[i] = f[f.length - 1 - i]; return o; };

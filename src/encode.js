// GIF y PNG en el formato que acepta la pantalla (ver docs/PROTOCOL.md de ACT1033_LED):
// GIF con una única paleta global de 16 colores, sin paletas locales; cada cuadro solo guarda el rectángulo que cambia.
import { W, H } from "./gfx.js";

// ---------- reducción a 16 colores (median cut) ----------
export function reducirColores(frames, max = 16) {
  const cuenta = new Map();
  for (const { f } of frames) for (const c of f) cuenta.set(c, (cuenta.get(c) || 0) + 1);
  if (cuenta.size + (cuenta.has(0) ? 0 : 1) <= max) return frames;
  const todos = [...cuenta].filter(([c]) => c !== 0).map(([c, n]) => ({ r: c >> 16 & 255, g: c >> 8 & 255, b: c & 255, n }));
  let cajas = [todos];
  const objetivo = max - 1;
  while (cajas.length < objetivo) {
    let mejor = -1, eje = "r", rango = -1;
    cajas.forEach((caja, i) => {
      if (caja.length < 2) return;
      for (const k of ["r", "g", "b"]) {
        let lo = 255, hi = 0; for (const p of caja) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); }
        const v = (hi - lo) * Math.log2(1 + caja.reduce((s, p) => s + p.n, 0));
        if (v > rango) { rango = v; mejor = i; eje = k; }
      }
    });
    if (mejor < 0 || rango <= 0) break;
    const caja = cajas[mejor].sort((a, b) => a[eje] - b[eje]);
    const total = caja.reduce((s, p) => s + p.n, 0); let acc = 0, corte = 1;
    for (let i = 0; i < caja.length - 1; i++) { acc += caja[i].n; if (acc >= total / 2) { corte = i + 1; break; } }
    cajas.splice(mejor, 1, caja.slice(0, corte), caja.slice(corte));
  }
  const pal = cajas.map((caja) => {
    const n = caja.reduce((s, p) => s + p.n, 0), m = (k) => Math.round(caja.reduce((s, p) => s + p[k] * p.n, 0) / n);
    return (m("r") << 16) | (m("g") << 8) | m("b");
  });
  pal.unshift(0);
  const cache = new Map();
  const cercano = (c) => {
    let v = cache.get(c); if (v !== undefined) return v;
    let best = 0, d = Infinity; const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
    for (const p of pal) { const dd = 2 * (r - (p >> 16 & 255)) ** 2 + 4 * (g - (p >> 8 & 255)) ** 2 + 3 * (b - (p & 255)) ** 2; if (dd < d) { d = dd; best = p; } }
    cache.set(c, best); return best;
  };
  return frames.map(({ f, ms }) => ({ f: f.map(cercano), ms }));
}

// ---------- GIF ----------
function lzw(px) {
  const out = []; let size = 5, next = 18, cur = 0, nb = 0, dic = new Map();
  const emit = (c) => { cur |= c << nb; nb += size; while (nb >= 8) { out.push(cur & 255); cur >>>= 8; nb -= 8; } };
  emit(16); let p = px[0];
  for (let i = 1; i < px.length; i++) {
    const k = px[i], key = p * 256 + k, v = dic.get(key);
    if (v !== undefined) { p = v; continue; }
    emit(p); dic.set(key, next++);
    if (next > 1 << size && size < 12) size++;
    if (next >= 4096) { emit(16); dic = new Map(); size = 5; next = 18; }
    p = k;
  }
  emit(p); next++; if (next > 1 << size && size < 12) size++; emit(17);
  if (nb) out.push(cur & 255);
  return out;
}
class Bytes {
  constructor() { this.b = new Uint8Array(65536); this.n = 0; }
  push(...v) { this.room(v.length); for (const x of v) this.b[this.n++] = x; }
  room(k) { if (this.n + k > this.b.length) { const nb = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); nb.set(this.b.subarray(0, this.n)); this.b = nb; } }
  out() { return this.b.slice(0, this.n); }
}
const ascii = (s) => [...s].map((c) => c.charCodeAt(0));

/** frames: [{f: Uint32Array, ms}] → bytes de un GIF que se repite. */
export function gif(frames, { bucle = true } = {}) {
  frames = reducirColores(frames);
  const pal = [0];
  for (const { f } of frames) for (const c of f) if (!pal.includes(c)) pal.push(c);
  const idx = new Map(pal.map((c, i) => [c, i])), b = new Bytes();
  b.push(...ascii("GIF89a"), W, 0, H, 0, 0xf3, 0, 0);
  for (let i = 0; i < 16; i++) { const c = pal[i] || 0; b.push(c >> 16 & 255, c >> 8 & 255, c & 255); }
  if (bucle) b.push(0x21, 0xff, 11, ...ascii("NETSCAPE2.0"), 3, 1, 0, 0, 0);
  let prev = null;
  for (const { f, ms } of frames) {
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let i = 0; i < W * H; i++) if (!prev || f[i] !== prev[i]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) x0 = y0 = x1 = y1 = 0;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, px = new Uint8Array(w * h); let k = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px[k++] = idx.get(f[y * W + x]);
    const cs = Math.max(1, Math.round(ms / 10));
    b.push(0x21, 0xf9, 4, 4, cs & 255, cs >> 8, 0, 0, 0x2c, x0, 0, y0, 0, w, 0, h, 0, 0, 4);
    const d = lzw(px);
    for (let o = 0; o < d.length; o += 255) { const s = d.slice(o, o + 255); b.push(s.length, ...s); }
    b.push(0); prev = f;
  }
  b.push(0x3b);
  return b.out();
}

// ---------- PNG (para imágenes en directo: música, marcador) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(b, s = 0, e = b.length) { let c = 0xffffffff; for (let i = s; i < e; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
const u32 = (v) => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255];
function trozo(tipo, data) {
  const o = new Uint8Array(12 + data.length); o.set(u32(data.length)); o.set(ascii(tipo), 4); o.set(data, 8);
  o.set(u32(crc32(o, 4, 8 + data.length)), 8 + data.length); return o;
}
function zlibSinComprimir(raw) {
  const o = [0x78, 0x01]; let a = 1, b2 = 0;
  for (let i = 0; i < raw.length; i++) { a = (a + raw[i]) % 65521; b2 = (b2 + a) % 65521; }
  for (let off = 0; off < raw.length || off === 0; off += 65535) {
    const p = raw.subarray(off, off + 65535), last = off + 65535 >= raw.length ? 1 : 0, n = p.length;
    o.push(last, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255, ...p); if (last) break;
  }
  o.push(...u32(((b2 << 16) | a) >>> 0)); return Uint8Array.from(o);
}
async function zlib(raw, comprimir) {
  if (comprimir && typeof CompressionStream !== "undefined") {
    const s = new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  return zlibSinComprimir(raw);
}
/** PNG RGB de 8 bits. comprimir=false usa bloques "stored", el formato probado en la pantalla. */
export async function png(f, comprimir = true) {
  const raw = new Uint8Array((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = f[y * W + x], o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = c >> 16 & 255; raw[o + 1] = c >> 8 & 255; raw[o + 2] = c & 255; }
  const ihdr = Uint8Array.from([...u32(W), ...u32(H), 8, 2, 0, 0, 0]);
  const partes = [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), trozo("IHDR", ihdr), trozo("IDAT", await zlib(raw, comprimir)), trozo("IEND", new Uint8Array(0))];
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}

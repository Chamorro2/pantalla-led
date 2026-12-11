// Generadores de animaciones. Cada uno devuelve [{f, ms}] (para guardar en la pantalla) o un frame suelto (en directo).
import {
  W, H, C, nuevo, pix, rect, disco, linea, hsv, mezcla, atenua, colorTemp, texto, centrado, anchoTexto, dos, hms,
  sprite, TOMATE, TAZA, RELOJ_ARENA, PAL_TOMATE, PAL_TAZA,
} from "./gfx.js";

const DIAS = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const pintor = (color, k = 0) => (color === "arcoiris" ? (x) => hsv(x * 5 + k * 12) : color);

// ============================ RELOJ ============================
function cuadroReloj(d, o) {
  const f = nuevo(), col = pintor(o.color, d.getHours() * 60 + d.getMinutes()), hh = o.h12 ? (d.getHours() % 12 || 12) : d.getHours();
  const hora = (o.h12 ? String(hh) : dos(hh)) + ":" + dos(d.getMinutes());
  if (o.estilo === "segundos") {
    centrado(f, hora + ":" + dos(d.getSeconds()), 1, col, 1, 2);
    const s = d.getSeconds(); for (let x = 0; x < Math.round(s * 64 / 60); x++) pix(f, x, 15, atenua(typeof col === "number" ? col : hsv(x * 5), 0.5));
  } else if (o.estilo === "fecha") {
    texto(f, hora, 1, 1, col, 1, 2);
    const x0 = anchoTexto(hora) + 4;
    centrado(f, DIAS[d.getDay()], 1, o.color2, 1, 1, 1, x0, W - x0);
    centrado(f, d.getDate() + " " + MESES[d.getMonth()], 9, o.color2, 1, 1, 1, x0, W - x0);
  } else centrado(f, hora, 1, col, 2, 2);
  return f;
}
/** Reloj que la pantalla reproduce sola durante `horas`. Un cuadro cada 10 s (cada 1 s con segundos). */
export function reloj(o, horas) {
  const paso = o.estilo === "segundos" ? 1000 : 10000, out = [], ahora = new Date(Date.now() + (o.retraso || 0));
  let t = new Date(Math.ceil(ahora / paso) * paso), primero = t - ahora;
  out.push({ f: cuadroReloj(ahora, o), ms: Math.max(20, primero) });
  const fin = +ahora + horas * 3600e3;
  for (; +t < fin; t = new Date(+t + paso)) out.push({ f: cuadroReloj(t, o), ms: paso });
  return out;
}

// ============================ CUENTAS ATRÁS ============================
function cuadroCuenta(quedan, total, col, icono, etiqueta) {
  const f = nuevo();
  if (icono) icono(f);
  const x0 = icono ? 13 : 0, w = W - x0;
  if (etiqueta) centrado(f, etiqueta, 4, col, 1, 1, 1, x0, w);
  else if (quedan >= 3600) centrado(f, hms(quedan), 0, col, 1, 2, 1, x0, w);
  else centrado(f, hms(quedan), 0, col, 2, 2, 1, x0, w);
  const n = Math.round(W * quedan / total);
  for (let x = 0; x < W; x++) pix(f, x, 15, x < n ? col : 0x101418);
  return f;
}
const ICONOS = {
  estudio: (f) => sprite(f, TOMATE, PAL_TOMATE, 0, 0),
  descanso: (f) => sprite(f, TAZA, PAL_TAZA, 0, 1),
  largo: (f) => sprite(f, TAZA, { ...PAL_TAZA, c: 0x40c8ff }, 0, 1),
  arena: (n) => (f) => { sprite(f, RELOJ_ARENA, { b: 0xd8c8a0, a: 0xffc040 }, 1, 1); if (n % 2) pix(f, 5, 6, 0xffc040); },
};
function puntos(f, hechos, total, col) {
  for (let i = 0; i < total; i++) rect(f, 1 + i * 3, 13, 2, 1, i < hechos ? col : 0x303840);
}

/** Pomodoro: estudio/descanso; con `largo`, 4 ciclos y descanso largo. Se repite solo. */
export function pomodoro(o) {
  const fases = [];
  const n = o.largo ? o.ciclos : 1;
  for (let i = 0; i < n; i++) {
    fases.push({ tipo: "estudio", s: o.estudio * 60, col: o.colEstudio, txt: "ESTUDIO", ciclo: i });
    fases.push(i === n - 1 && o.largo ? { tipo: "largo", s: o.largoMin * 60, col: o.colLargo, txt: "DESCANSO", ciclo: i + 1 }
      : { tipo: "descanso", s: o.descanso * 60, col: o.colDescanso, txt: "DESCANSO", ciclo: i + 1 });
  }
  const out = [];
  for (const fa of fases)
    for (let q = fa.s; q > 0; q--) {
      const f = cuadroCuenta(q, fa.s, fa.col, ICONOS[fa.tipo], fa.s - q < 2 ? fa.txt : null);
      if (n > 1) puntos(f, fa.ciclo, n, fa.col);
      out.push({ f, ms: 1000 });
    }
  return out;
}

function final(col) {
  const a = nuevo(), b = nuevo();
  for (const f of [a, b]) ICONOS.arena(0)(f);
  centrado(a, "¡FIN!", 1, col, 2, 2, 1, 13, 51);
  const out = [];
  for (let i = 0; i < 60; i++) out.push({ f: i % 2 ? b : a, ms: 1000 });
  for (let i = 0; i < 60; i++) out.push({ f: a, ms: 60000 }); // luego se queda en ¡FIN! una hora
  return out;
}
/** Cuenta atrás de `s` segundos (la barra se mide sobre `total`). */
export function temporizador(s, total, col) {
  const out = [];
  for (let q = s; q > 0; q--) out.push({ f: cuadroCuenta(q, total, col, ICONOS.arena(q)), ms: 1000 });
  return out.concat(final(col));
}
/** Cronómetro hasta `max` segundos. */
export function cronometro(max, col) {
  const out = [];
  for (let q = 0; q <= max; q++) {
    const f = nuevo(); ICONOS.arena(q)(f);
    centrado(f, hms(q), 0, col, q >= 3600 ? 1 : 2, 2, 1, 13, 51);
    out.push({ f, ms: 1000 });
  }
  return out;
}

// ============================ EL TIEMPO ============================
export function tipoTiempo(c) {
  return c <= 1 ? "sol" : c === 2 ? "claros" : c === 3 ? "nubes" : c <= 48 ? "niebla" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "nieve" : c >= 95 ? "tormenta" : c <= 57 ? "llovizna" : "lluvia";
}
const NOMBRE = { sol: "SOL", claros: "CLAROS", nubes: "NUBES", niebla: "NIEBLA", nieve: "NIEVE", tormenta: "TORMENTA", llovizna: "LLOVIZNA", lluvia: "LLUVIA" };
function nube(f, x, y, c1, c2) {
  disco(f, x + 4, y + 4, 3, c2); disco(f, x + 8, y + 3, 4, c1); disco(f, x + 11, y + 5, 2, c1); rect(f, x + 2, y + 5, 11, 3, c1);
  for (let i = 3; i < 12; i++) pix(f, x + i, y + 8, c2);
}
/** Icono animado de 16x16. n = número de cuadro. */
export function iconoTiempo(f, tipo, dia, n, x = 0, y = 0) {
  const sol = (cx, cy, r) => {
    if (!dia) {
      disco(f, cx, cy, r, 0xf0f0d0); disco(f, cx + 2, cy - 1, r - 1, 0);
      for (const [sx, sy, k] of [[cx - 5, cy - 4, 0], [cx + 4, cy + 4, 2], [cx + 5, cy - 5, 1]]) if ((n + k) % 3) pix(f, sx, sy, 0xffffff);
      return;
    }
    disco(f, cx, cy, r, 0xffc000); disco(f, cx - 1, cy - 1, r - 2, 0xffe060);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + (n % 4) * Math.PI / 16, r1 = r + 2, r2 = r + 3 + (k % 2);
      linea(f, Math.round(cx + Math.cos(a) * r1), Math.round(cy + Math.sin(a) * r1), Math.round(cx + Math.cos(a) * r2), Math.round(cy + Math.sin(a) * r2), 0xff8a00);
    }
  };
  const gris = 0xb8c4d0, grisO = 0x6c7a88;
  if (tipo === "sol") sol(x + 7, y + 7, 3);
  else if (tipo === "claros") { sol(x + 10, y + 5, 2); nube(f, x + (n % 4 < 2 ? 0 : 1), y + 6, gris, grisO); }
  else if (tipo === "nubes") { nube(f, x + 3 + (n % 4 < 2 ? 0 : 1), y + 1, grisO, 0x4a5664); nube(f, x + (n % 4 < 2 ? 1 : 0), y + 5, gris, grisO); }
  else if (tipo === "niebla") for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) { if ((i + j * 2 + n) % 7 < 5) pix(f, x + 1 + i, y + 3 + j * 2 + (j > 2 ? 1 : 0), j % 2 ? grisO : gris); }
  else {
    nube(f, x, y + 1, tipo === "tormenta" ? grisO : gris, tipo === "tormenta" ? 0x3a4450 : grisO);
    const gotas = [[2, 0], [5, 2], [8, 1], [11, 3], [4, 4], [10, 5]];
    for (const [gx, o] of gotas) {
      const gy = y + 10 + ((o + n) % 6);
      if (gy > y + 15) continue;
      if (tipo === "nieve") pix(f, x + gx + ((n + o) % 2), gy, 0xffffff);
      else if (tipo === "llovizna") { if (o % 2 === 0) pix(f, x + gx, gy, 0x60a0ff); }
      else { pix(f, x + gx, gy, 0x4080ff); pix(f, x + gx - 1, gy + 1, 0x2050d0); }
    }
    if (tipo === "tormenta" && n % 4 < 2) for (const [bx, by] of [[8, 9], [7, 10], [6, 11], [7, 11], [8, 11], [7, 12], [6, 13], [5, 14]]) pix(f, x + bx, y + by, 0xffe000);
  }
}
/** Icono pequeño de 7x7 para las próximas horas. */
function iconoMini(f, tipo, dia, x, y) {
  const g = 0xb8c4d0;
  if (tipo === "sol") { disco(f, x + 3, y + 3, 2, dia ? 0xffc000 : 0xf0f0d0); if (!dia) disco(f, x + 4, y + 2, 1, 0); }
  else if (tipo === "claros") { disco(f, x + 4, y + 2, 1, dia ? 0xffc000 : 0xf0f0d0); rect(f, x + 1, y + 4, 6, 2, g); pix(f, x + 2, y + 3, g); pix(f, x + 3, y + 3, g); }
  else if (tipo === "nubes" || tipo === "niebla") { rect(f, x, y + 3, 7, 3, g); rect(f, x + 2, y + 1, 3, 2, g); }
  else {
    rect(f, x, y + 1, 7, 3, 0x8a98a8); rect(f, x + 2, y, 3, 1, 0x8a98a8);
    const c = tipo === "nieve" ? 0xffffff : tipo === "tormenta" ? 0xffe000 : 0x4080ff;
    pix(f, x + 1, y + 5, c); pix(f, x + 3, y + 6, c); pix(f, x + 5, y + 5, c);
  }
}
/** d = respuesta de open-meteo ya resumida (ver app.js). */
export function tiempo(d, o = {}) {
  const out = [], t = tipoTiempo(d.code), escena = (ms, pinta) => { for (let n = 0; n < ms / 250; n++) { const f = nuevo(); pinta(f, n); out.push({ f, ms: 250 }); } };
  const grado = (v) => Math.round(v) + "°";
  escena(5000, (f, n) => { iconoTiempo(f, t, d.dia, n); centrado(f, grado(d.temp), 1, colorTemp(d.temp), 2, 2, 1, 17, 47); });
  escena(3000, (f, n) => {
    iconoTiempo(f, t, d.dia, n);
    centrado(f, NOMBRE[t], 0, 0xd0d8e0, 1, 1, 1, 17, 47);
    centrado(f, grado(d.max) + " " + grado(d.min), 9, (x) => (x < 17 + 23 ? colorTemp(d.max) : colorTemp(d.min)), 1, 1, 1, 17, 47);
  });
  if (d.horas?.length) escena(4000, (f) => {
    d.horas.slice(0, 3).forEach((h, i) => {
      const x = i * 22;
      iconoMini(f, tipoTiempo(h.code), h.dia, x, 0);
      texto(f, String(h.hora), x + 9, 0, 0x8898a8);
      centrado(f, grado(h.temp), 9, colorTemp(h.temp), 1, 1, 1, x, 21);
    });
  });
  if (d.manana) escena(4000, (f, n) => {
    iconoTiempo(f, tipoTiempo(d.manana.code), true, n);
    centrado(f, "MAÑANA", 2, 0xd0d8e0, 1, 1, 1, 17, 47);
    centrado(f, grado(d.manana.max) + " " + grado(d.manana.min), 9, (x) => (x < 40 ? colorTemp(d.manana.max) : colorTemp(d.manana.min)), 1, 1, 1, 17, 47);
  });
  if (o.extra) escena(3000, (f) => {
    centrado(f, "HUM " + Math.round(d.hum) + "%", 0, 0x60b0ff);
    centrado(f, "VIENTO " + Math.round(d.viento), 9, 0xa0e0c0);
  });
  return out;
}

// ============================ TEXTO ============================
/** o: {txt, color ('arcoiris' | número), fondo, efecto: desplazar|fijo|parpadeo|escribir, grande, velocidad 1..10} */
export function textoAnim(o) {
  const s = o.txt || " ", sx = o.grande ? 2 : 1, y = o.grande ? 1 : 4, w = anchoTexto(s, sx, sx);
  const fondo = o.fondo || 0, ms = Math.round(140 - o.velocidad * 12);
  const col = (k) => (o.color === "arcoiris" ? (x) => hsv(x * 6 + k * 8) : o.color === "degradado" ? (x) => mezcla(o.c1, o.c2, Math.min(1, Math.max(0, (x - k) / 64))) : o.color);
  const dibuja = (x, k, txt = s) => { const f = nuevo(fondo); texto(f, txt, x, y, col(k), sx, sx, sx); return f; };
  const anim = o.color === "arcoiris";
  if (o.efecto === "desplazar" || (o.efecto === "fijo" && w > W)) {
    const out = [];
    for (let x = W, k = 0; x >= -w; x--, k++) out.push({ f: dibuja(x, anim ? k : 0), ms });
    return out;
  }
  const x0 = Math.floor((W - w) / 2);
  if (o.efecto === "parpadeo") return [{ f: dibuja(x0, 0), ms: 600 }, { f: nuevo(fondo), ms: 300 }];
  if (o.efecto === "escribir") {
    const out = [], letras = [...s];
    for (let i = 1; i <= letras.length; i++) out.push({ f: dibuja(x0, 0, letras.slice(0, i).join("")), ms: ms * 3 });
    out.push({ f: dibuja(x0, 0), ms: 2500 }, { f: nuevo(fondo), ms: 400 });
    return out;
  }
  if (anim) return Array.from({ length: 30 }, (_, k) => ({ f: dibuja(x0, k * 2), ms: 80 }));
  return [{ f: dibuja(x0, 0), ms: 1000 }];
}

// ============================ MÚSICA ============================
const PALETAS = {
  arcoiris: (x, y) => hsv(x * 5.5),
  fuego: (x, y) => mezcla(0xff1000, 0xffe040, Math.min(1, (15 - y) / 13)),
  hielo: (x, y) => mezcla(0x1030ff, 0xc0f8ff, Math.min(1, (15 - y) / 14)),
  neon: (x, y) => mezcla(0xff20b0, 0x20e0ff, x / 63),
  bosque: (x, y) => mezcla(0x10a040, 0xd0ff40, Math.min(1, (15 - y) / 14)),
};
export const NOMBRES_PALETAS = Object.keys(PALETAS);
const picos = [];
/** Un cuadro del visualizador. b = bandas 0..1. */
export function visual(b, estilo, paleta, t = 0) {
  const f = nuevo(), n = b.length, ancho = W / n, pal = PALETAS[paleta] || PALETAS.arcoiris;
  const col = (x, y) => pal(x, y, t);
  for (let i = 0; i < n; i++) {
    const x0 = Math.round(i * ancho), x1 = Math.round((i + 1) * ancho) - (ancho >= 3 ? 1 : 0);
    if (estilo === "espejo") {
      const h = Math.round(b[i] * 8);
      for (let x = x0; x < x1; x++) for (let k = 0; k < h; k++) { pix(f, x, 7 - k, col(x, 15 - k * 2)); pix(f, x, 8 + k, atenua(col(x, 15 - k * 2), 0.55)); }
    } else if (estilo === "puntos") {
      const h = Math.round(b[i] * 16);
      for (let x = x0; x < x1; x++) for (let y = 16 - h; y < 16; y++) if ((y % 2) === 1) pix(f, x, y, col(x, y));
    } else if (estilo === "ondas") {
      const y = Math.round(15 - b[i] * 15), yn = i + 1 < n ? Math.round(15 - b[i + 1] * 15) : y;
      linea(f, x0, y, Math.round((i + 1) * ancho), yn, col(x0, y));
      for (let x = x0; x < x1 + 1; x++) for (let yy = y + 1; yy < 16; yy++) if (!f[yy * W + x]) pix(f, x, yy, atenua(col(x, yy), 0.18));
    } else {
      const h = Math.round(b[i] * 16);
      for (let x = x0; x < x1; x++) for (let y = 16 - h; y < 16; y++) pix(f, x, y, col(x, y));
      if (estilo === "picos") {
        picos[i] = Math.max(h, (picos[i] || 0) - 0.6);
        const py = 15 - Math.floor(picos[i]);
        if (picos[i] >= 1) for (let x = x0; x < x1; x++) pix(f, x, Math.max(0, py), 0xffffff);
      }
    }
  }
  return f;
}

// ============================ MARCADOR ============================
export function marcador(m) {
  const f = nuevo();
  texto(f, m.n1.slice(0, 3).toUpperCase(), 0, 4, m.c1);
  const n2 = m.n2.slice(0, 3).toUpperCase(); texto(f, n2, W - anchoTexto(n2), 4, m.c2);
  rect(f, 0, 14, 17, 2, m.c1); rect(f, W - 17, 14, 17, 2, m.c2);
  const s1 = String(m.p1), s2 = String(m.p2);
  texto(f, s1, 30 - anchoTexto(s1, 1, 1), 1, 0xffffff, 1, 2);
  pix(f, 31, 7, 0x8090a0); pix(f, 32, 7, 0x8090a0);
  texto(f, s2, 34, 1, 0xffffff, 1, 2);
  return f;
}

import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { KeepAwake } from "@capacitor-community/keep-awake";
import { panel } from "./panel.js";
import { gif, png } from "./encode.js";
import { W, H, C, nuevo, copia, girar180, hex, deHex, ICONOS_TEXTO, linea as lineaPx } from "./gfx.js";
import * as E from "./escenas.js";
import { Fuente, hayAudioDelMovil } from "./audio.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nativo = Capacitor.isNativePlatform();

// ================= AJUSTES GUARDADOS =================
const DEF = {
  "reloj.estilo": "grande", "reloj.color": C.celeste, "reloj.color2": C.amarillo, "reloj.h12": false, "reloj.horas": "6",
  "pomo.estudio": 25, "pomo.descanso": 5, "pomo.largo": false, "pomo.ciclos": 4, "pomo.largoMin": 15, "pomo.colEstudio": C.rojo, "pomo.colDescanso": C.verde,
  "temp.modo": "duracion", "temp.h": 0, "temp.m": 10, "temp.s": 0, "temp.desde": "", "temp.hasta": "", "temp.color": C.celeste,
  "tiempo.ciudad": "Girona", "tiempo.extra": true, "tiempo.auto": true,
  "musica.fuente": hayAudioDelMovil() ? "movil" : "mic", "musica.estilo": "picos", "musica.paleta": "arcoiris", "musica.bandas": "21", "musica.sens": 1,
  "texto.txt": "¡Hola! ❤", "texto.efecto": "desplazar", "texto.color": "arcoiris", "texto.fondo": 0, "texto.grande": false, "texto.velocidad": 6,
  "imagen.ajuste": "rellenar", "imagen.pos": 0.5, "imagen.viveza": 1.2,
  "marc.n1": "LOC", "marc.n2": "VIS", "marc.c1": C.rojo, "marc.c2": C.azul, "marc.p1": 0, "marc.p2": 0,
  "ajuste.brillo": 80, "ajuste.girar": false, "ajuste.tema": "#ff4d3a",
};
const cfg = new Proxy({}, {
  get: (_, k) => { const v = localStorage.getItem("cfg." + k); return v === null ? DEF[k] : JSON.parse(v); },
  set: (_, k, v) => { localStorage.setItem("cfg." + k, JSON.stringify(v)); cambio(k); return true; },
});
const oyentes = [];
function cambio(k) { for (const fn of oyentes) fn(k); condiciones(); }

const PRESETS = [C.rojo, C.naranja, C.amarillo, C.verde, C.menta, C.celeste, C.azul, C.morado, C.rosa, C.blanco];
const OSCUROS = [0, 0x001040, 0x300008, 0x002810, 0x200038, 0x302000];

function enlazar() {
  for (const el of $$("[data-k]")) {
    const k = el.dataset.k;
    if (el.classList.contains("seg")) {
      const pinta = () => $$("button", el).forEach((b) => b.classList.toggle("on", String(cfg[k]) === b.dataset.v));
      $$("button", el).forEach((b) => (b.onclick = () => { cfg[k] = b.dataset.v; }));
      oyentes.push((kk) => kk === k && pinta()); pinta();
    } else if (el.classList.contains("colores")) {
      const lista = el.hasAttribute("data-oscuros") ? OSCUROS : PRESETS;
      const extra = [...(el.hasAttribute("data-arcoiris") ? ["arcoiris"] : []), ...(el.hasAttribute("data-degradado") ? ["degradado"] : [])];
      for (const c of [...extra, ...lista]) {
        const b = document.createElement("button");
        b.dataset.v = c;
        if (c === "arcoiris") { b.className = "arco"; b.title = "Arcoíris"; }
        else if (c === "degradado") { b.className = "degr"; b.title = "Degradado"; }
        else b.style.background = hex(c);
        b.onclick = () => { cfg[k] = c; };
        el.append(b);
      }
      const lab = document.createElement("label"); lab.textContent = "＋"; lab.title = "Otro color";
      const inp = document.createElement("input"); inp.type = "color"; inp.oninput = () => { cfg[k] = deHex(inp.value); };
      lab.append(inp); el.append(lab);
      const pinta = () => {
        let marcado = false;
        for (const b of $$("button", el)) { const on = String(cfg[k]) === b.dataset.v; b.classList.toggle("on", on); marcado ||= on; }
        lab.classList.toggle("on", !marcado);
        if (!marcado && typeof cfg[k] === "number") { lab.style.background = hex(cfg[k]); inp.value = hex(cfg[k]); }
      };
      oyentes.push((kk) => kk === k && pinta()); pinta();
    } else if (el.type === "checkbox") {
      el.checked = cfg[k]; el.onchange = () => (cfg[k] = el.checked);
      oyentes.push((kk) => kk === k && (el.checked = cfg[k]));
    } else {
      const num = el.type === "number" || el.type === "range";
      el.value = cfg[k];
      el.oninput = () => { if (num && el.value === "") return; cfg[k] = num ? +el.value : el.value; };
      oyentes.push((kk) => kk === k && document.activeElement !== el && (el.value = cfg[k]));
    }
  }
}
function condiciones() {
  for (const el of $$("[data-si]")) { const [k, v] = el.dataset.si.split("="); el.hidden = String(cfg[k]) !== v; }
}

// ================= VISTA PREVIA LED =================
const led = $("#led"), lctx = led.getContext("2d"), peq = document.createElement("canvas");
peq.width = W; peq.height = H; const pctx = peq.getContext("2d");
let animFrames = null, animT0 = 0, animUlt = -1, animTotal = 0;
function dibujaLed(f) {
  const dpr = devicePixelRatio || 1, cw = Math.round(led.clientWidth * dpr), ch = Math.round(cw / 4);
  if (led.width !== cw) { led.width = cw; led.height = ch; }
  const img = pctx.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { const c = f[i]; img.data[i * 4] = c >> 16 & 255; img.data[i * 4 + 1] = c >> 8 & 255; img.data[i * 4 + 2] = c & 255; img.data[i * 4 + 3] = 255; }
  pctx.putImageData(img, 0, 0);
  const s = cw / W;
  lctx.fillStyle = "#050608"; lctx.fillRect(0, 0, cw, ch);
  lctx.save(); lctx.filter = `blur(${s * 0.9}px)`; lctx.globalAlpha = 0.55; lctx.imageSmoothingEnabled = true; lctx.drawImage(peq, 0, 0, cw, ch); lctx.restore();
  const r = s * 0.38;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = f[y * W + x];
    lctx.fillStyle = c ? hex(c) : "#161a21";
    lctx.beginPath(); lctx.arc((x + 0.5) * s, (y + 0.5) * s, r, 0, 7); lctx.fill();
  }
}
function previa(frames) { animFrames = frames; animT0 = performance.now(); animUlt = -1; animTotal = frames.reduce((n, x) => n + x.ms, 0); }
function mostrar(f) { animFrames = null; dibujaLed(f); }
(function bucle() {
  if (animFrames?.length) {
    let t = (performance.now() - animT0) % animTotal, i = 0;
    while (i < animFrames.length - 1 && t >= animFrames[i].ms) t -= animFrames[i++].ms;
    if (i !== animUlt) { animUlt = i; dibujaLed(animFrames[i].f); }
  }
  requestAnimationFrame(bucle);
})();
addEventListener("resize", () => { animUlt = -1; });

// ================= ESTADO Y CONEXIÓN =================
function estado(t, tipo = "") { const e = $("#estado"); e.textContent = t; e.className = "estado " + tipo; }
const progreso = (p) => ($("#progreso").style.width = Math.round(p * 100) + "%");
const registro = [];
panel.addEventListener("log", (e) => { registro.push(new Date().toLocaleTimeString() + "  " + e.detail); if (registro.length > 200) registro.shift(); $("#registro").textContent = registro.join("\n"); });
panel.addEventListener("estado", pintaChip);
function pintaChip(busy = false) {
  const ch = $("#chip");
  ch.classList.toggle("on", panel.conectado); ch.classList.toggle("busy", busy === true);
  $("span", ch).textContent = busy === true ? "Conectando…" : panel.conectado ? panel.nombre.replace("LED_BLE_", "LED ") : panel.id ? "Desconectada" : "Sin pantalla";
  $("#infoPanel").textContent = panel.id ? `${panel.nombre}${panel.tam ? " · " + panel.tam : ""} · ${panel.conectado ? "conectada" : "desconectada"}` : "Aún no has elegido ninguna pantalla.";
  $("#btnConectar").textContent = panel.conectado ? "Desconectar" : "Conectar";
}
function mensajeError(e) {
  const m = String(e?.message || e);
  if (/cancel|chooser|User cancelled|no device selected/i.test(m)) return "No se eligió ninguna pantalla.";
  if (/not supported|bluetooth.*(unavailable|not available)|Web Bluetooth/i.test(m)) return "Aquí no hay Bluetooth: usa la app o Chrome en Android.";
  if (/disabled|turned off|apagado/i.test(m)) return "Enciende el Bluetooth del móvil.";
  if (/permission|denied/i.test(m)) return "Falta permiso de Bluetooth (dispositivos cercanos) para la app.";
  // el plugin dice «Characteristic not found» cuando se escribe con el enlace ya caído
  if (/Characteristic not found|not connected|Disconnected/i.test(m)) return "Se perdió la conexión con la pantalla. Vuelve a tocar para conectar.";
  return "Error: " + m;
}
async function conectar() {
  if (panel.conectado) return;
  pintaChip(true);
  try { await panel.enCola(() => panel.conectar()); } finally { pintaChip(); }
}
$("#chip").onclick = () => (panel.conectado ? ir("ajustes") : conectar().catch((e) => estado(mensajeError(e), "error")));

// ================= ENVÍO =================
let ocupado = false, tareaAuto = null;
const despierto = (on) => KeepAwake[on ? "keepAwake" : "allowSleep"]().catch(() => {});
function programar(fn, ms) { clearInterval(tareaAuto); tareaAuto = fn ? setInterval(fn, ms) : null; }
const girar = (frames) => (cfg["ajuste.girar"] ? frames.map((x) => ({ f: girar180(x.f), ms: x.ms })) : frames);

async function enviar(crear, textoOk, { silencioso = false } = {}) {
  if (ocupado) return false;
  ocupado = true;
  if (musicaOn) await pararMusica(false);
  try {
    await conectar();
    if (!silencioso) estado("Preparando…");
    await sleep(20);
    const frames = await crear();
    if (!frames) return false;
    previa(frames);
    const bytes = gif(girar(frames));
    estado(`Enviando ${(bytes.length / 1024).toFixed(0)} KB…`);
    despierto(true);
    const ok = await panel.enviarGif(bytes, progreso);
    estado(ok ? textoOk : "Enviado, pero la pantalla no lo confirmó. Si no ha cambiado, vuelve a probar.", ok ? "ok" : "");
    return ok;
  } catch (e) {
    estado(mensajeError(e), "error"); return false;
  } finally { ocupado = false; progreso(0); despierto(false); }
}

// ================= ACCIONES =================
const acciones = {
  async reloj() {
    const o = { estilo: cfg["reloj.estilo"], color: cfg["reloj.color"], color2: cfg["reloj.color2"], h12: cfg["reloj.h12"], retraso: 4000 };
    const horas = o.estilo === "segundos" ? Math.min(2, +cfg["reloj.horas"]) : +cfg["reloj.horas"];
    const mandar = (sil) => enviar(() => E.reloj(o, horas), "Reloj puesto para las próximas " + horas + " h.", { silencioso: sil });
    if (await mandar(false)) programar(() => !document.hidden && mandar(true), 3600e3);
  },
  pomodoro() {
    programar(null);
    const n = (k, a, b) => Math.min(b, Math.max(a, Math.round(+cfg[k] || a)));
    const o = { estudio: n("pomo.estudio", 1, 90), descanso: n("pomo.descanso", 1, 30), largo: cfg["pomo.largo"], ciclos: n("pomo.ciclos", 2, 4), largoMin: n("pomo.largoMin", 5, 30),
      colEstudio: cfg["pomo.colEstudio"], colDescanso: cfg["pomo.colDescanso"], colLargo: C.celeste };
    return enviar(() => E.pomodoro(o), "Pomodoro en marcha, se repite solo. Ya puedes bloquear el móvil.");
  },
  temporizador() {
    programar(null);
    const col = cfg["temp.color"], modo = cfg["temp.modo"];
    if (modo === "crono") return enviar(() => E.cronometro(7200, col), "Cronómetro en marcha.");
    if (modo === "duracion") {
      const s = Math.min(7200, (+cfg["temp.h"] || 0) * 3600 + (+cfg["temp.m"] || 0) * 60 + (+cfg["temp.s"] || 0));
      if (!s) return estado("Pon un tiempo mayor que cero.", "error");
      return enviar(() => E.temporizador(s, s, col), "Cuenta atrás en marcha. Ya puedes bloquear el móvil.");
    }
    if (!cfg["temp.hasta"]) return estado("Elige la hora final.", "error");
    const hoy = (v) => { const [h, m] = v.split(":"); const d = new Date(); d.setHours(+h, +m, 0, 0); return d; };
    const ahora = new Date(), a = cfg["temp.desde"] ? hoy(cfg["temp.desde"]) : ahora, b = hoy(cfg["temp.hasta"]);
    if (b <= a) b.setDate(b.getDate() + 1);
    if (a > ahora) return estado("La hora de inicio todavía no ha llegado.", "error");
    return enviar(() => {
      const s = Math.round((b - Date.now()) / 1000) - 4; // lo que tarda en llegar a la pantalla
      if (s < 1 || s > 7200) { estado("Tienen que quedar como mucho 2 horas.", "error"); return null; }
      return E.temporizador(s, Math.round((b - a) / 1000), col);
    }, "Mostrando lo que queda hasta las " + cfg["temp.hasta"] + ".");
  },
  async tiempo() {
    const mandar = (sil) => enviar(async () => E.tiempo(await leerTiempo(), { extra: cfg["tiempo.extra"] }), "El tiempo, enviado.", { silencioso: sil });
    if ((await mandar(false)) && cfg["tiempo.auto"]) programar(() => !document.hidden && mandar(true), 30 * 60e3); else programar(null);
  },
  texto() {
    programar(null);
    const t = cfg["texto.txt"].trim(); if (!t) return estado("Escribe algo.", "error");
    guardaReciente(t);
    return enviar(() => E.textoAnim({ txt: t, color: cfg["texto.color"], c1: C.rosa, c2: C.celeste, fondo: cfg["texto.fondo"], efecto: cfg["texto.efecto"], grande: cfg["texto.grande"], velocidad: +cfg["texto.velocidad"] }), "Texto enviado.");
  },
  dibujo() { programar(null); return enviar(() => dib.frames.map((f) => ({ f: copia(f), ms: Math.round(1000 / +$("#fpsDibujo").value) })), "Dibujo enviado."); },
  imagen() {
    programar(null);
    if (!img.fuente.length) return estado("Primero elige una imagen.", "error");
    return enviar(() => imagenFrames(), "Imagen enviada.");
  },
  musica() { musicaOn ? pararMusica(true) : empezarMusica(); },
};
$$("[data-accion]").forEach((b) => (b.onclick = () => acciones[b.dataset.accion]()));

// ---------- tiempo ----------
let coords = null;
$("#gps").onclick = () => {
  if (!navigator.geolocation) return estado("Sin ubicación disponible.", "error");
  estado("Buscando tu ubicación…");
  navigator.geolocation.getCurrentPosition((p) => { coords = { la: p.coords.latitude, lo: p.coords.longitude }; cfg["tiempo.ciudad"] = "📍 Mi ubicación"; estado("Ubicación lista."); },
    () => estado("No he podido saber tu ubicación.", "error"), { timeout: 15000, maximumAge: 600000 });
};
async function json(u) { const r = await fetch(u); if (!r.ok) throw new Error("el servicio del tiempo no responde"); return r.json(); }
async function leerTiempo() {
  let la, lo, nombre;
  if (cfg["tiempo.ciudad"].startsWith("📍") && coords) ({ la, lo } = coords), (nombre = "tu ubicación");
  else {
    const g = await json("https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=" + encodeURIComponent(cfg["tiempo.ciudad"].replace("📍 Mi ubicación", "")));
    if (!g.results) throw new Error("no encuentro esa ciudad");
    ({ latitude: la, longitude: lo, name: nombre } = g.results[0]); nombre += ", " + (g.results[0].admin1 || g.results[0].country || "");
  }
  $("#lugar").textContent = "Usando: " + nombre;
  const m = await json(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code,is_day,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=2`);
  const ahora = m.current.time.slice(0, 13), i0 = Math.max(0, m.hourly.time.findIndex((t) => t.slice(0, 13) === ahora));
  const horas = [3, 6, 9].map((d) => i0 + d).filter((i) => i < m.hourly.time.length).map((i) => ({ hora: +m.hourly.time[i].slice(11, 13), temp: m.hourly.temperature_2m[i], code: m.hourly.weather_code[i], dia: !!m.hourly.is_day[i] }));
  return { temp: m.current.temperature_2m, code: m.current.weather_code, dia: !!m.current.is_day, hum: m.current.relative_humidity_2m, viento: m.current.wind_speed_10m,
    max: m.daily.temperature_2m_max[0], min: m.daily.temperature_2m_min[0], horas,
    manana: m.daily.time.length > 1 ? { max: m.daily.temperature_2m_max[1], min: m.daily.temperature_2m_min[1], code: m.daily.weather_code[1] } : null };
}

// ---------- texto ----------
for (const ic of ICONOS_TEXTO) {
  const b = document.createElement("button"); b.textContent = ic;
  b.onclick = () => { const ta = $("[data-k='texto.txt']"), p = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, p) + ic + ta.value.slice(ta.selectionEnd ?? p); cfg["texto.txt"] = ta.value; ta.focus(); };
  $("#iconosTexto").append(b);
}
function guardaReciente(t) { const r = JSON.parse(localStorage.getItem("recientes") || "[]").filter((x) => x !== t); r.unshift(t); localStorage.setItem("recientes", JSON.stringify(r.slice(0, 6))); pintaRecientes(); }
function pintaRecientes() {
  const cont = $("#recientes"); cont.innerHTML = "";
  for (const t of JSON.parse(localStorage.getItem("recientes") || "[]")) {
    const b = document.createElement("button"); b.textContent = t; b.onclick = () => { cfg["texto.txt"] = t; $("[data-k='texto.txt']").value = t; vistaPrevia(); }; cont.append(b);
  }
}

// ---------- temporizador ----------
for (const m of [1, 3, 5, 10, 15, 20, 30, 45, 60, 90]) {
  const b = document.createElement("button"); b.textContent = m < 60 ? m + " min" : m / 60 + " h";
  b.onclick = () => { cfg["temp.h"] = Math.floor(m / 60); cfg["temp.m"] = m % 60; cfg["temp.s"] = 0; };
  $("#atajos").append(b);
}

// ================= MÚSICA =================
let musicaOn = false, fuente = null;
function notaFuente() {
  $("#notaFuente").textContent = cfg["musica.fuente"] === "movil"
    ? (hayAudioDelMovil() ? "Lee la música de Spotify, YouTube… sin micrófono. Pide permiso de audio la primera vez." : "Solo en la app Android. Aquí usa el micrófono.")
    : "Escucha por el micrófono: pon la música en voz alta.";
}
async function empezarMusica() {
  if (ocupado) return;
  programar(null);
  const tipo = cfg["musica.fuente"] === "movil" && hayAudioDelMovil() ? "movil" : "mic";
  try {
    await conectar();
    fuente = new Fuente(tipo); await fuente.abrir();
  } catch (e) { fuente = null; return estado(mensajeError(e), "error"); }
  musicaOn = true; despierto(true);
  $("#btnMusica").textContent = "■ Parar"; $("#btnMusica").classList.add("parar");
  let t = 0, comprimir = true, fallos = 0, n = 0, t0 = performance.now();
  estado("Visualizador en marcha 🎵", "ok");
  while (musicaOn) {
    try {
      const b = await fuente.bandas(+cfg["musica.bandas"], +cfg["musica.sens"]);
      const f = E.visual(b, cfg["musica.estilo"], cfg["musica.paleta"], t++);
      mostrar(f);
      const ok = await panel.enviarPng(await png(cfg["ajuste.girar"] ? girar180(f) : f, comprimir));
      if (ok) fallos = 0;
      else if (++fallos >= 4 && comprimir) { comprimir = false; panel.log("Paso a PNG sin comprimir"); }
      n++;
      if (performance.now() - t0 > 2000) { estado(`Visualizador en marcha · ${(n * 1000 / (performance.now() - t0)).toFixed(1)} imágenes/s`, "ok"); n = 0; t0 = performance.now(); }
      if (!panel.conectado) throw new Error("se perdió la conexión");
    } catch (e) { estado(mensajeError(e), "error"); await pararMusica(false); }
  }
}
async function pararMusica(restaurar) {
  if (!musicaOn) return;
  musicaOn = false; despierto(false);
  $("#btnMusica").textContent = "▶ Empezar"; $("#btnMusica").classList.remove("parar");
  await fuente?.cerrar(); fuente = null;
  if (restaurar && panel.ultimoGif && panel.conectado) {
    ocupado = true; estado("Volviendo a poner lo anterior…");
    try { await panel.enviarGif(panel.ultimoGif, progreso); estado("Visualizador parado.", "ok"); } catch { estado("Visualizador parado."); }
    finally { ocupado = false; progreso(0); }
  }
  else estado("Visualizador parado.");
}

// ================= MARCADOR =================
let tMarc = null;
function marcadorFrame() { return E.marcador({ n1: cfg["marc.n1"] || "", n2: cfg["marc.n2"] || "", c1: cfg["marc.c1"], c2: cfg["marc.c2"], p1: cfg["marc.p1"], p2: cfg["marc.p2"] }); }
function enviarMarcador() {
  $("#p1").textContent = cfg["marc.p1"]; $("#p2").textContent = cfg["marc.p2"];
  const f = marcadorFrame(); mostrar(f);
  clearTimeout(tMarc);
  tMarc = setTimeout(async () => {
    if (ocupado || musicaOn) return;
    try { await conectar(); programar(null); await panel.enviarPng(await png(cfg["ajuste.girar"] ? girar180(f) : f)); estado("Marcador " + cfg["marc.p1"] + " – " + cfg["marc.p2"], "ok"); }
    catch (e) { estado(mensajeError(e), "error"); }
  }, 120);
}
$$("[data-p]").forEach((b) => (b.onclick = () => { const [k, d] = b.dataset.p.split(","); cfg["marc." + k] = Math.max(0, Math.min(99, cfg["marc." + k] + +d)); enviarMarcador(); }));
$("#marcReset").onclick = () => { cfg["marc.p1"] = 0; cfg["marc.p2"] = 0; enviarMarcador(); };
$("#marcCambiar").onclick = () => {
  const s = (a, b) => { const t = cfg[a]; cfg[a] = cfg[b]; cfg[b] = t; };
  s("marc.n1", "marc.n2"); s("marc.c1", "marc.c2"); s("marc.p1", "marc.p2");
  $$("[data-k^='marc.n']").forEach((i) => (i.value = cfg[i.dataset.k])); enviarMarcador();
};

// ================= DIBUJO =================
const dib = { frames: [nuevo()], i: 0, color: C.rojo, herr: "lapiz", deshacer: [], inicio: null, base: null };
const lienzo = $("#lienzo"), dctx = lienzo.getContext("2d");
function pintaLienzo(f = dib.frames[dib.i]) {
  const s = 10; dctx.fillStyle = "#000"; dctx.fillRect(0, 0, 640, 160);
  if (dib.i > 0 && !dib.inicio) { // papel cebolla: el cuadro anterior, tenue
    const p = dib.frames[dib.i - 1]; dctx.globalAlpha = 0.18;
    for (let k = 0; k < W * H; k++) if (p[k]) { dctx.fillStyle = hex(p[k]); dctx.fillRect((k % W) * s, ((k / W) | 0) * s, s, s); }
    dctx.globalAlpha = 1;
  }
  for (let k = 0; k < W * H; k++) if (f[k]) { dctx.fillStyle = hex(f[k]); dctx.fillRect((k % W) * s + 1, ((k / W) | 0) * s + 1, s - 1, s - 1); }
  dctx.strokeStyle = "#ffffff14"; dctx.lineWidth = 1; dctx.beginPath();
  for (let x = 0; x <= W; x++) { dctx.moveTo(x * s + 0.5, 0); dctx.lineTo(x * s + 0.5, 160); }
  for (let y = 0; y <= H; y++) { dctx.moveTo(0, y * s + 0.5); dctx.lineTo(640, y * s + 0.5); }
  dctx.stroke();
  dctx.strokeStyle = "#ffffff30"; dctx.beginPath(); dctx.moveTo(320.5, 0); dctx.lineTo(320.5, 160); dctx.moveTo(0, 80.5); dctx.lineTo(640, 80.5); dctx.stroke();
  mostrar(f);
}
function pintaTira() {
  const t = $("#tira"); t.innerHTML = "";
  dib.frames.forEach((f, i) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H; c.className = i === dib.i ? "on" : "";
    const x = c.getContext("2d"), im = x.createImageData(W, H);
    f.forEach((v, k) => im.data.set([v >> 16 & 255, v >> 8 & 255, v & 255, 255], k * 4)); x.putImageData(im, 0, 0);
    c.onclick = () => { if (dib.i === i && dib.frames.length > 1 && confirm("¿Borrar este cuadro?")) { dib.frames.splice(i, 1); dib.i = Math.max(0, i - 1); } else dib.i = i; dib.deshacer = []; pintaTira(); pintaLienzo(); };
    t.append(c);
  });
  $("#velDibujo").hidden = dib.frames.length < 2;
}
function celda(e) { const r = lienzo.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)]; }
function relleno(f, x, y, c) {
  const obj = f[y * W + x]; if (obj === c) return; const pila = [[x, y]];
  while (pila.length) { const [a, b] = pila.pop(); if (a < 0 || b < 0 || a >= W || b >= H || f[b * W + a] !== obj) continue; f[b * W + a] = c; pila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
}
let ultimo = null;
lienzo.onpointerdown = (e) => {
  lienzo.setPointerCapture(e.pointerId);
  const f = dib.frames[dib.i], [x, y] = celda(e);
  dib.deshacer.push(copia(f)); if (dib.deshacer.length > 40) dib.deshacer.shift();
  if (dib.herr === "cubo") { relleno(f, x, y, dib.color); return pintaLienzo(), pintaTira(); }
  if (dib.herr === "gotero") { dib.color = f[y * W + x]; pintaPaleta(); dib.herr = "lapiz"; pintaHerr(); return; }
  if (dib.herr === "linea") { dib.inicio = [x, y]; dib.base = copia(f); return; }
  ultimo = [x, y]; lineaPx(f, x, y, x, y, dib.herr === "goma" ? 0 : dib.color); pintaLienzo();
};
lienzo.onpointermove = (e) => {
  if (!e.buttons) return;
  const f = dib.frames[dib.i], [x, y] = celda(e);
  if (dib.herr === "linea" && dib.inicio) { f.set(dib.base); lineaPx(f, dib.inicio[0], dib.inicio[1], x, y, dib.color); return pintaLienzo(); }
  if (ultimo && (dib.herr === "lapiz" || dib.herr === "goma")) { lineaPx(f, ultimo[0], ultimo[1], x, y, dib.herr === "goma" ? 0 : dib.color); ultimo = [x, y]; pintaLienzo(); }
};
lienzo.onpointerup = () => { ultimo = null; dib.inicio = null; pintaLienzo(); pintaTira(); };
const PALETA_DIB = [0xffffff, 0xff2a1a, 0xff7a00, 0xffd400, 0x9be000, 0x18e05a, 0x30ffb0, 0x40c8ff, 0x2850ff, 0x9a40ff, 0xff3fa0, 0xffb0a0, 0x8a4a1a, 0x7a8898, 0x303840];
function pintaPaleta() {
  const p = $("#paletaDibujo"); p.innerHTML = "";
  for (const c of PALETA_DIB) { const b = document.createElement("button"); b.style.background = hex(c); b.classList.toggle("on", c === dib.color); b.onclick = () => { dib.color = c; if (dib.herr === "goma") { dib.herr = "lapiz"; pintaHerr(); } pintaPaleta(); }; p.append(b); }
  const lab = document.createElement("label"); lab.textContent = "＋"; const inp = document.createElement("input"); inp.type = "color"; inp.value = hex(dib.color);
  inp.oninput = () => { dib.color = deHex(inp.value); lab.style.background = inp.value; }; lab.append(inp);
  if (!PALETA_DIB.includes(dib.color)) { lab.classList.add("on"); lab.style.background = hex(dib.color); }
  p.append(lab);
}
function pintaHerr() { $$("#herramienta button").forEach((b) => b.classList.toggle("on", b.dataset.v === dib.herr)); }
$$("#herramienta button").forEach((b) => (b.onclick = () => { dib.herr = b.dataset.v; pintaHerr(); }));
$("#deshacer").onclick = () => { const u = dib.deshacer.pop(); if (u) { dib.frames[dib.i] = u; pintaLienzo(); pintaTira(); } };
$("#borrarTodo").onclick = () => { dib.deshacer.push(copia(dib.frames[dib.i])); dib.frames[dib.i] = nuevo(); pintaLienzo(); pintaTira(); };
$("#masCuadro").onclick = () => { if (dib.frames.length >= 40) return; dib.frames.splice(dib.i + 1, 0, copia(dib.frames[dib.i])); dib.i++; dib.deshacer = []; pintaTira(); pintaLienzo(); };
const misDibujos = () => JSON.parse(localStorage.getItem("dibujos") || "[]");
$("#guardarDibujo").onclick = () => {
  const nombre = prompt("Nombre del dibujo:", "Dibujo " + (misDibujos().length + 1)); if (!nombre) return;
  const l = misDibujos(); l.unshift({ nombre, fps: +$("#fpsDibujo").value, frames: dib.frames.map((f) => Array.from(f, (c) => c.toString(36)).join(",")) });
  try { localStorage.setItem("dibujos", JSON.stringify(l.slice(0, 30))); estado("Dibujo guardado.", "ok"); } catch { estado("No queda espacio para más dibujos.", "error"); }
  if (!$("#misDibujos").hidden) listaDibujos();
};
function listaDibujos() {
  const c = $("#misDibujos"); c.innerHTML = ""; const l = misDibujos();
  if (!l.length) c.innerHTML = "<p class='nota'>Aún no has guardado ninguno.</p>";
  l.forEach((d, i) => {
    const fila = document.createElement("div"), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const frames = d.frames.map((s) => Uint32Array.from(s.split(","), (v) => parseInt(v, 36)));
    const x = cv.getContext("2d"), im = x.createImageData(W, H); frames[0].forEach((v, k) => im.data.set([v >> 16 & 255, v >> 8 & 255, v & 255, 255], k * 4)); x.putImageData(im, 0, 0);
    const abrir = () => { dib.frames = frames; dib.i = 0; dib.deshacer = []; $("#fpsDibujo").value = d.fps || 5; pintaTira(); pintaLienzo(); c.hidden = true; };
    cv.onclick = abrir;
    const sp = document.createElement("span"); sp.textContent = d.nombre + (frames.length > 1 ? ` · ${frames.length} cuadros` : ""); sp.onclick = abrir;
    const del = document.createElement("button"); del.textContent = "🗑️"; del.onclick = () => { if (confirm("¿Borrar " + d.nombre + "?")) { const l2 = misDibujos(); l2.splice(i, 1); localStorage.setItem("dibujos", JSON.stringify(l2)); listaDibujos(); } };
    fila.append(cv, sp, del); c.append(fila);
  });
}
$("#abrirDibujo").onclick = () => { const c = $("#misDibujos"); c.hidden = !c.hidden; if (!c.hidden) listaDibujos(); };
$("#misDibujos").hidden = true;

// ================= IMAGEN / GIF =================
const img = { fuente: [] };
$("#archivo").onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  estado("Leyendo imagen…"); img.fuente = [];
  try {
    if (file.type === "image/gif" && "ImageDecoder" in window) {
      const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });
      await dec.tracks.ready;
      const n = Math.min(dec.tracks.selectedTrack.frameCount, 200);
      for (let i = 0; i < n; i++) {
        const { image } = await dec.decode({ frameIndex: i });
        const bmp = await createImageBitmap(image); img.fuente.push({ bmp, ms: Math.max(20, (image.duration || 100000) / 1000) }); image.close();
      }
    } else img.fuente.push({ bmp: await createImageBitmap(file), ms: 1000 });
    estado(img.fuente.length > 1 ? `GIF de ${img.fuente.length} cuadros listo.` : "Imagen lista.", "ok");
    previa(imagenFrames());
  } catch (err) { estado("No puedo abrir esa imagen.", "error"); }
  e.target.value = "";
};
function imagenFrames() {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d", { willReadFrequently: true });
  return img.fuente.map(({ bmp, ms }) => {
    x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
    const aj = cfg["imagen.ajuste"], pos = +cfg["imagen.pos"], v = +cfg["imagen.viveza"];
    let w = W, h = H, dx = 0, dy = 0;
    if (aj !== "estirar") {
      const k = aj === "rellenar" ? Math.max(W / bmp.width, H / bmp.height) : Math.min(W / bmp.width, H / bmp.height);
      w = bmp.width * k; h = bmp.height * k; dx = (W - w) * (aj === "rellenar" ? pos : 0.5); dy = (H - h) * (aj === "rellenar" ? pos : 0.5);
    }
    x.filter = `saturate(${v}) contrast(${0.9 + v * 0.15})`; x.imageSmoothingQuality = "high";
    x.drawImage(bmp, dx, dy, w, h); x.filter = "none";
    const d = x.getImageData(0, 0, W, H).data, f = nuevo();
    for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; f[i] = r + g + b < 40 ? 0 : (r << 16) | (g << 8) | b; }
    return { f, ms };
  });
}

// ================= AJUSTES =================
const TEMAS = { "🍅": "#ff4d3a", "🌿": "#22c86a", "🌊": "#2f9bff", "🍇": "#9b5cff", "🌸": "#ff4fa8", "☀️": "#f5a300" };
for (const [n, c] of Object.entries(TEMAS)) { const b = document.createElement("button"); b.textContent = n; b.dataset.v = c; b.onclick = () => (cfg["ajuste.tema"] = c); $("#temas").append(b); }
function aplicaTema() { document.documentElement.style.setProperty("--acento", cfg["ajuste.tema"]); $$("#temas button").forEach((b) => b.classList.toggle("on", b.dataset.v === cfg["ajuste.tema"])); }
let tBrillo = null;
oyentes.push((k) => {
  if (k === "ajuste.tema") aplicaTema();
  if (k === "ajuste.brillo") { $("#brilloVal").textContent = cfg[k] + "%"; clearTimeout(tBrillo); tBrillo = setTimeout(() => panel.brillo(cfg[k]).catch(() => {}), 250); }
  if (k === "musica.fuente") notaFuente();
  if (/^(reloj|pomo|temp|texto|imagen)\./.test(k)) vistaPreviaDiferida();
  if (/^marc\./.test(k) && actual === "marcador") enviarMarcador();
});
$("#btnConectar").onclick = () => (panel.conectado ? (pararMusica(false), panel.desconectar()) : conectar().catch((e) => estado(mensajeError(e), "error")));
$("#btnOlvidar").onclick = () => { if (confirm("¿Olvidar esta pantalla? La próxima vez tendrás que elegirla de nuevo.")) panel.olvidar(); };

// ================= NAVEGACIÓN =================
let actual = "inicio";
for (const v of $$(".vista[data-titulo]")) {
  const cab = document.createElement("div"); cab.className = "cabeza";
  cab.innerHTML = `<button class="atras" aria-label="Volver">←</button><h2>${v.dataset.titulo}</h2>`;
  $("button", cab).onclick = () => ir("inicio"); v.prepend(cab);
}
$$("[data-ir]").forEach((b) => (b.onclick = () => ir(b.dataset.ir)));
function ir(v) {
  actual = v; $$(".vista").forEach((s) => s.classList.toggle("on", s.id === "v-" + v)); scrollTo({ top: 0 });
  if (v === "dibujo") { pintaTira(); pintaLienzo(); }
  else if (v === "marcador") { $("#p1").textContent = cfg["marc.p1"]; $("#p2").textContent = cfg["marc.p2"]; mostrar(marcadorFrame()); }
  else vistaPrevia();
}
App.addListener("backButton", () => (actual !== "inicio" ? ir("inicio") : App.exitApp())).catch?.(() => {});

// Vista previa de lo que se enviaría
let tPrev = null;
function vistaPreviaDiferida() { clearTimeout(tPrev); tPrev = setTimeout(vistaPrevia, 250); }
function vistaPrevia() {
  if (musicaOn) return;
  try {
    if (actual === "reloj") previa(E.reloj({ estilo: cfg["reloj.estilo"], color: cfg["reloj.color"], color2: cfg["reloj.color2"], h12: cfg["reloj.h12"] }, 0.05));
    else if (actual === "pomodoro") previa(E.pomodoro({ estudio: +cfg["pomo.estudio"] || 25, descanso: 1, largo: false, ciclos: 1, largoMin: 15, colEstudio: cfg["pomo.colEstudio"], colDescanso: cfg["pomo.colDescanso"], colLargo: C.celeste }).slice(0, 8));
    else if (actual === "temporizador") previa(((s) => E.temporizador(s, s, cfg["temp.color"]).slice(0, 6))(Math.max(5, (+cfg["temp.h"] || 0) * 3600 + (+cfg["temp.m"] || 0) * 60 + (+cfg["temp.s"] || 0))));
    else if (actual === "texto") previa(E.textoAnim({ txt: cfg["texto.txt"] || " ", color: cfg["texto.color"], c1: C.rosa, c2: C.celeste, fondo: cfg["texto.fondo"], efecto: cfg["texto.efecto"], grande: cfg["texto.grande"], velocidad: +cfg["texto.velocidad"] }));
    else if (actual === "imagen" && img.fuente.length) previa(imagenFrames());
    else if (actual === "tiempo") previa(E.tiempo({ temp: 18, code: 2, dia: true, max: 21, min: 9, hum: 60, viento: 12, horas: [{ hora: 15, temp: 20, code: 1, dia: true }, { hora: 18, temp: 16, code: 3, dia: true }, { hora: 21, temp: 12, code: 61, dia: false }], manana: { max: 19, min: 8, code: 63 } }, { extra: cfg["tiempo.extra"] }));
    else if (actual === "inicio" || actual === "ajustes") previa(E.textoAnim({ txt: "Pantalla LED ★", color: "arcoiris", efecto: "desplazar", velocidad: 6 }));
  } catch (e) { console.error(e); }
}

// ================= ARRANQUE =================
enlazar(); condiciones(); aplicaTema(); notaFuente(); pintaRecientes(); pintaPaleta(); pintaChip();
$("#brilloVal").textContent = cfg["ajuste.brillo"] + "%";
vistaPrevia();
if (!nativo && !navigator.bluetooth) estado("Este navegador no tiene Bluetooth. Usa la app Android o Chrome en Android.", "error");
else if (nativo && panel.id) conectar().catch(() => {});

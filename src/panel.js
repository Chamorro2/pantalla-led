// Conexión Bluetooth con la pantalla BK-Light (LED_BLE_xxxxxxxx).
// Protocolo: github.com/WowkDigital/ACT1033_LED (subida de GIF por segmentos) y github.com/gatekeeper8/ha-bk-light-panel
// (brillo, imágenes en directo), ambos MIT. Funciona igual en la app Android (plugin nativo) y en Chrome (Web Bluetooth).
import { BleClient } from "@capacitor-community/bluetooth-le";
import { Capacitor } from "@capacitor/core";
import { crc32 } from "./encode.js";

const SERVICE = "0000fa00-0000-1000-8000-00805f9b34fb"; // el habitual; se comprueba al conectar
const SERVICIOS_WEB = [SERVICE, "0000ae00-0000-1000-8000-00805f9b34fb"]; // Chrome solo deja leer los que se declaran
const WRITE = "0000fa02-0000-1000-8000-00805f9b34fb";
const NOTIFY = "0000fa03-0000-1000-8000-00805f9b34fb";
const PREFIJO = "LED_BLE";
const SEGMENTO = 4096;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nativo = Capacitor.isNativePlatform();

function marco(data, { tipo, primero = true, total = data }) {
  const o = new Uint8Array(15 + data.length), v = new DataView(o.buffer);
  v.setUint16(0, data.length + 15, true); o[2] = tipo; o[3] = 0; o[4] = primero ? 0 : 2;
  v.setUint32(5, total.length, true); v.setUint32(9, crc32(total), true); o[13] = 0; o[14] = 0x65; o.set(data, 15);
  return o;
}
const hexa = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(" ");

class Panel extends EventTarget {
  constructor() {
    super();
    this.id = localStorage.getItem("panel.id"); this.nombre = localStorage.getItem("panel.nombre") || "";
    this.conectado = false; this.tam = null; this.trozo = 509; this.cola = Promise.resolve(); this.espera = [];
    this.iniciado = false; this.ultimoGif = null; this.enDirecto = false; this.svc = SERVICE; this.caido = false;
  }
  log(t) { this.dispatchEvent(new CustomEvent("log", { detail: t })); }
  estado() { this.dispatchEvent(new Event("estado")); }

  /** Pone una operación en fila: nunca se mezclan dos envíos. */
  enCola(fn) { const p = this.cola.then(fn, fn); this.cola = p.catch(() => {}); return p; }

  async iniciar() {
    if (this.iniciado) return;
    await BleClient.initialize({ androidNeverForLocation: true });
    this.iniciado = true;
  }

  async elegir() {
    await this.iniciar();
    const d = await BleClient.requestDevice({ namePrefix: PREFIJO, optionalServices: SERVICIOS_WEB });
    this.id = d.deviceId; this.nombre = d.name || PREFIJO;
    localStorage.setItem("panel.id", this.id); localStorage.setItem("panel.nombre", this.nombre);
  }

  olvidar() { this.desconectar(); this.id = null; localStorage.removeItem("panel.id"); localStorage.removeItem("panel.nombre"); this.estado(); }

  async conectar() {
    if (this.conectado) return;
    await this.iniciar();
    if (!this.id) await this.elegir();
    else if (!nativo) {
      // Chrome recuerda el permiso: si ya no, vuelve a mostrar el selector
      const conocidos = await BleClient.getDevices([this.id]).catch(() => []);
      if (!conocidos.length) await this.elegir();
    }
    // Si la pantalla corta el enlace durante el saludo, se reintenta una vez
    for (let intento = 1; ; intento++) {
      try {
        return await this.enlazar();
      } catch (e) {
        this.conectado = false; this.estado();
        if (this.caido && intento < 2) {
          this.log("La pantalla cortó la conexión durante el saludo; reintento…");
          await sleep(1000);
          continue;
        }
        if (this.caido) throw new Error("La pantalla cortó la conexión. ¿Está conectada a la app oficial o a otro móvil? Apágala, enciéndela y vuelve a probar.");
        throw e;
      }
    }
  }

  async enlazar() {
    this.caido = false;
    const alCaer = () => { this.caido = true; this.conectado = false; this.enDirecto = false; this.log("Conexión perdida"); this.estado(); };
    this.log("Conectando con " + this.nombre + "…");
    try {
      await BleClient.connect(this.id, alCaer, { timeout: 12000 });
    } catch (e) {
      if (nativo) throw new Error("No encuentro la pantalla. ¿Está enchufada y la app oficial cerrada?");
      await this.elegir(); await BleClient.connect(this.id, alCaer);
    }
    try {
      await this.buscarServicio();
      if (nativo) {
        const mtu = await BleClient.getMtu(this.id).catch(() => 23);
        this.trozo = Math.max(20, Math.min(509, mtu - 3));
        this.log("MTU " + mtu);
      }
      await BleClient.startNotifications(this.id, this.svc, NOTIFY, (dv) => this.aviso(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)));
      this.conectado = true; this.estado();
      // Saludo inicial: el primer mensaje lleva la hora actual
      const t = new Date();
      await this.escribir(Uint8Array.of(0x08, 0, 0x01, 0x80, t.getHours(), t.getMinutes(), t.getSeconds(), 0));
      const r1 = await this.esperar((d) => d.length >= 4 && d[2] === 1 && d[3] === 0x80, 5000);
      if (r1) { this.tam = r1[0] === 0x0c ? "32×32" : "64×16"; this.log("Saludo: " + hexa(r1)); }
      else this.log("La pantalla no contestó al saludo (sigo igualmente)");
      if (this.caido) throw new Error("caída");
      await sleep(150);
      await this.escribir(Uint8Array.of(0x04, 0, 0x05, 0x80));
      await this.esperar((d) => d.length >= 4 && d[2] === 5 && d[3] === 0x80, 3000);
      await sleep(150);
      const brillo = localStorage.getItem("ajuste.brillo");
      if (brillo !== null) await this.comando(Uint8Array.of(0x05, 0, 0x04, 0x80, +brillo));
      // Prioridad alta solo tras el saludo: el cambio de parámetros de conexión puede hacer
      // que algunas pantallas corten el enlace si llega nada más conectar
      if (nativo) await BleClient.requestConnectionPriority(this.id, 1).catch(() => {});
    } catch (e) {
      if (!this.caido) BleClient.disconnect(this.id).catch(() => {});
      throw e;
    }
    this.log("Conectado" + (this.tam ? " (" + this.tam + ")" : "")); this.estado();
  }

  /** Busca fa02/fa03 en cualquier servicio (como los proyectos de referencia). Si Android tiene la tabla
   *  de servicios en caché vieja, la refresca y vuelve a mirar. */
  async buscarServicio() {
    const mira = async () => {
      const servs = await BleClient.getServices(this.id).catch(() => []);
      const s = servs.find((sv) => sv.characteristics.some((c) => c.uuid.toLowerCase() === WRITE)
        && sv.characteristics.some((c) => c.uuid.toLowerCase() === NOTIFY));
      return { s, servs };
    };
    let { s, servs } = await mira();
    if (!s && nativo) {
      this.log("Refrescando los servicios de la pantalla…");
      await BleClient.discoverServices(this.id).catch((e) => this.log("discoverServices: " + (e.message || e)));
      ({ s, servs } = await mira());
    }
    if (!s) {
      const lista = servs.map((sv) => sv.uuid.slice(4, 8) + "[" + sv.characteristics.map((c) => c.uuid.slice(4, 8)).join(",") + "]").join(" ");
      this.log("Servicios encontrados: " + (lista || "ninguno"));
      throw new Error("La pantalla no tiene las características fa02/fa03. Servicios: " + (lista || "ninguno"));
    }
    this.svc = s.uuid.toLowerCase();
    if (this.svc !== SERVICE) this.log("Usando el servicio " + this.svc);
  }

  desconectar() {
    if (this.id && this.conectado) BleClient.disconnect(this.id).catch(() => {});
    this.conectado = false; this.enDirecto = false; this.estado();
  }

  aviso(d) {
    for (const w of [...this.espera]) if (w.test(d)) { this.espera.splice(this.espera.indexOf(w), 1); w.ok(d); }
  }
  esperar(test, ms) {
    return new Promise((res) => {
      const w = { test, ok: (d) => { clearTimeout(w.t); res(d); } };
      w.t = setTimeout(() => { const i = this.espera.indexOf(w); if (i >= 0) this.espera.splice(i, 1); res(null); }, ms);
      this.espera.push(w);
    });
  }

  async escribir(bytes, pausa = 8) {
    for (let i = 0; i < bytes.length;) {
      const p = bytes.subarray(i, i + this.trozo);
      try {
        await BleClient.writeWithoutResponse(this.id, this.svc, WRITE, new DataView(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength)));
        i += this.trozo;
        if (i < bytes.length && pausa) await sleep(pausa);
      } catch (e) {
        if (this.trozo <= 20 || !this.conectado) throw e;
        this.trozo = this.trozo > 182 ? 182 : 20; // el enlace negoció un MTU menor
      }
    }
  }

  async comando(bytes) {
    await this.escribir(bytes);
    return this.esperar((d) => d.length === 5 && d[2] === bytes[2] && d[3] === 0x80, 2000);
  }

  /** Brillo propio de la pantalla, 0–100. */
  brillo(nivel) {
    localStorage.setItem("ajuste.brillo", nivel);
    if (!this.conectado) return Promise.resolve();
    return this.enCola(() => this.comando(Uint8Array.of(0x05, 0, 0x04, 0x80, Math.max(0, Math.min(100, nivel | 0)))));
  }

  /** Guarda una animación GIF en la pantalla (sigue funcionando sin el móvil). */
  enviarGif(bytes, progreso = () => {}) {
    return this.enCola(async () => {
      this.enDirecto = false;
      await this.conectar();
      // dos GIF idénticos estropean la animación guardada: 4 bytes al azar detrás del final del archivo
      const g = new Uint8Array(bytes.length + 4); g.set(bytes); g.set(crypto.getRandomValues(new Uint8Array(4)), bytes.length);
      const n = Math.ceil(g.length / SEGMENTO); let fin = null;
      for (let k = 0; k < n; k++) {
        const esFin = this.esperar((d) => d.length === 5 && d[3] === 0 && (d[4] === 3 || d[4] === 1), k < n - 1 ? 2500 : 8000);
        await this.escribir(marco(g.subarray(k * SEGMENTO, (k + 1) * SEGMENTO), { tipo: 3, primero: k === 0, total: g }));
        progreso((k + 1) / n);
        fin = await esFin;
        if (!fin && k < n - 1) this.log("Sin confirmación del trozo " + (k + 1) + ", sigo");
      }
      this.ultimoGif = bytes;
      if (!fin || fin[4] !== 3) { this.log("La pantalla no confirmó el final (" + (fin ? hexa(fin) : "sin respuesta") + ")"); return false; }
      return true;
    });
  }

  /** Muestra una imagen al momento, sin guardarla (música, marcador). Devuelve true si la pantalla la confirmó. */
  enviarPng(bytes) {
    return this.enCola(async () => {
      await this.conectar();
      this.enDirecto = true;
      const ok = this.esperar((d) => d.length === 5 && d[2] === 2 && d[3] === 0, 1200);
      await this.escribir(marco(bytes, { tipo: 2 }), 4);
      return !!(await ok);
    });
  }
}

export const panel = new Panel();

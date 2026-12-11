// Fuente de sonido para el visualizador: la música que suena en el móvil (plugin nativo AudioViz, solo app Android)
// o el micrófono (funciona en todas partes). Devuelve bandas de 0 a 1.
import { Capacitor, registerPlugin } from "@capacitor/core";

const AudioViz = registerPlugin("AudioViz");
export const hayAudioDelMovil = () => Capacitor.isNativePlatform();

export class Fuente {
  constructor(tipo) { this.tipo = tipo; this.max = 1e-3; this.suave = null; }

  async abrir() {
    if (this.tipo === "movil") {
      const r = await AudioViz.start();
      this.fs = (r && r.samplingRate) || 44100;
    } else {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      this.ctx = new AudioContext();
      this.an = this.ctx.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0;
      this.ctx.createMediaStreamSource(this.stream).connect(this.an);
      this.fs = this.ctx.sampleRate; this.db = new Float32Array(this.an.frequencyBinCount);
    }
  }

  async cerrar() {
    if (this.tipo === "movil") await AudioViz.stop().catch(() => {});
    else { this.stream?.getTracks().forEach((t) => t.stop()); await this.ctx?.close().catch(() => {}); }
  }

  /** Magnitudes lineales por frecuencia (de 0 a fs/2). */
  async espectro() {
    if (this.tipo === "movil") { const r = await AudioViz.read(); return r.mag || []; }
    this.an.getFloatFrequencyData(this.db);
    return Array.from(this.db, (d) => (isFinite(d) ? Math.pow(10, d / 20) : 0));
  }

  /** n bandas en escala logarítmica (60 Hz–14 kHz), con ganancia automática y caída suave. */
  async bandas(n, sensibilidad = 1) {
    const mag = await this.espectro(), bins = mag.length;
    if (!bins) return new Array(n).fill(0);
    const hz = (this.fs / 2) / bins, lo = 60, hi = Math.min(14000, this.fs / 2), out = [];
    for (let i = 0; i < n; i++) {
      const f0 = lo * Math.pow(hi / lo, i / n), f1 = lo * Math.pow(hi / lo, (i + 1) / n);
      let a = Math.max(1, Math.floor(f0 / hz)), b = Math.max(a + 1, Math.ceil(f1 / hz)), v = 0;
      for (let k = a; k < b && k < bins; k++) v = Math.max(v, mag[k]);
      out.push(v * (1 + i / n * 1.5)); // los agudos llegan con menos energía
    }
    const pico = Math.max(...out);
    this.max = Math.max(pico, this.max * 0.985, this.tipo === "movil" ? 60 : 0.003); // suelo: el ruido no llena las barras
    const res = out.map((v) => Math.min(1, Math.pow(v / this.max, 0.75) * sensibilidad));
    if (!this.suave || this.suave.length !== n) this.suave = res.slice();
    this.suave = this.suave.map((s, i) => (res[i] > s ? res[i] : s * 0.72 + res[i] * 0.28));
    return this.suave;
  }
}

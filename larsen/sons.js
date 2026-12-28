// Tout le son est synthétisé : musique de fond qui monte avec l'échange, chocs, foule.
const TEMPO = 116, NOIRE = 60 / TEMPO;
const BASSE = [40, 0, 40, 43, 0, 40, 45, 0, 40, 0, 40, 47, 0, 45, 43, 38, 36, 0, 36, 40, 0, 36, 43, 0, 38, 0, 38, 42, 0, 45, 42, 38];
const ACCORDS = [[64, 67, 71], [64, 69, 72], [60, 64, 67], [62, 66, 69]], AIR = [76, 0, 0, 79, 0, 76, 74, 0, 71, 0, 0, 74, 0, 0, 0, 0, 72, 0, 0, 76, 0, 72, 71, 0, 69, 0, 71, 0, 74, 0, 0, 0];
const hz = n => 440 * 2 ** ((n - 69) / 12);

export class Sons {
  constructor() { this.temps = 0; this.phase = 0; this.energie = 0; this.vise = 0; this.muet = false; this.ctx = null; this.horloge = 0; }
  reveiller() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A();
    this.sortie = c.createGain(); this.sortie.gain.value = this.muet ? 0 : 0.8; const k = c.createDynamicsCompressor(); this.sortie.connect(k).connect(c.destination);
    this.musique = c.createGain(); this.musique.gain.value = 0.42; this.filtre = c.createBiquadFilter(); this.filtre.type = 'lowpass'; this.filtre.frequency.value = 900; this.musique.connect(this.filtre).connect(this.sortie);
    const b = this.bruit = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.debut = c.currentTime + 0.1; this.pas = 0;
  }
  couper(m) { this.muet = m; if (this.ctx) this.sortie.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.03); }
  pause(p) { if (this.ctx) p ? this.ctx.suspend() : this.ctx.resume(); }
  avancer(dt) {
    this.energie += (this.vise - this.energie) * Math.min(1, dt * 1.5); const c = this.ctx;
    if (c && c.state === 'running') {
      this.temps = Math.max(0, (c.currentTime - this.debut) / NOIRE); this.filtre.frequency.setTargetAtTime(900 + this.energie ** 2 * 9000, c.currentTime, 0.1);
      if (this.temps * 4 - this.pas > 4) this.pas = Math.ceil(this.temps * 4);
      while (this.debut + this.pas * NOIRE / 4 < c.currentTime + 0.14) { this.jouer(this.pas, this.debut + this.pas * NOIRE / 4); this.pas++; }
    } else this.temps += dt / NOIRE;
    this.phase = this.temps % 1;
  }
  note(f, t, d, v, type = 'square', dest = this.musique, glisse = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.02);
  }
  souffle(t, d, v, f, type = 'highpass', dest = this.musique, q = 1) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.bruit; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); return g;
  }
  jouer(p, t) {
    const i = p % 16, m = p % 32, e = this.energie, mes = Math.floor(p / 16) % 4;
    if (i % 4 === 0) this.note(135, t, 0.17, 0.95, 'sine', this.musique, 42);
    if (i % 8 === 4) { this.souffle(t, 0.13, 0.4, 1500, 'bandpass'); this.note(210, t, 0.08, 0.25, 'triangle'); }
    if (i % 4 === 2 || e > 0.45) this.souffle(t, i % 4 === 2 ? 0.07 : 0.025, i % 4 === 2 ? 0.16 : 0.08, 7000);
    if (BASSE[m]) this.note(hz(BASSE[m]), t, 0.17, 0.34, 'sawtooth');
    if ([3, 6, 11, 14].includes(i)) for (const n of ACCORDS[mes]) this.note(hz(n), t, 0.11, 0.075, 'square');
    if (e > 0.6 && AIR[m]) this.note(hz(AIR[m]), t, 0.2, 0.13, 'triangle');
  }
  // Effets, hors du filtre de la musique.
  coup(f) { if (!this.ctx) return; const t = this.ctx.currentTime, d = this.sortie; f(t, d); }
  frappe(v, elan) { this.coup((t, d) => { this.note(300 + v * 16, t, 0.09, 0.3 + v / 60, 'triangle', d, 130); this.souffle(t, 0.05, 0.1 + v / 90, 2600, 'bandpass', d); if (elan) this.note(120, t, 0.2, 0.6, 'sine', d, 45); }); }
  mur(v) { this.coup((t, d) => this.note(620 + v * 9, t, 0.05, Math.min(0.22, 0.05 + v / 110), 'triangle', d, 380)); }
  elan() { this.coup((t, d) => this.souffle(t, 0.18, 0.13, 900, 'bandpass', d, 2)); }
  but(pourNous) { this.coup((t, d) => { this.note(90, t, 0.6, 0.9, 'sine', d, 30); (pourNous ? [64, 67, 71, 76] : [64, 62, 59, 55]).forEach((n, i) => { this.note(hz(n), t + i * 0.09, 0.32, 0.2, 'sawtooth', d); this.note(hz(n + 12), t + i * 0.09, 0.32, 0.1, 'square', d); }); this.foule(1.8, 0.3); }); }
  foule(l, v) { this.coup((t, d) => { this.souffle(t, l, v, 1100, 'bandpass', d, 0.6); this.souffle(t + 0.1, l * 0.8, v * 0.6, 2100, 'bandpass', d, 1.2); }); }
  bonus() { this.coup((t, d) => [71, 76, 79, 83].forEach((n, i) => this.note(hz(n), t + i * 0.05, 0.16, 0.2, 'triangle', d))); }
  larsen() { this.coup((t, d) => { this.note(900, t, 0.5, 0.09, 'sine', d, 2300); }); }
  baguettes(k) { this.coup((t, d) => this.note(k ? 1400 : 1900, t, 0.05, 0.25, 'square', d, 900)); }
  fin(g) { this.coup((t, d) => { (g ? [64, 64, 67, 71, 76] : [64, 60, 57, 52]).forEach((n, i) => { for (const o of [0, 4, 7]) this.note(hz(n + o - 12), t + 0.3 + i * 0.16, i > 2 ? 0.7 : 0.2, 0.12, 'sawtooth', d); }); this.foule(4, 0.35); }); }
}

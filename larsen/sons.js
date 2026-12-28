// Tout le son est synthétisé ici : un petit orchestre joue les partitions de morceaux.js, plus les bruitages.
import { MORCEAUX } from './morceaux.js';
const hz = n => 440 * 2 ** ((n - 69) / 12);

export class Sons {
  constructor() { this.temps = 0; this.phase = 0; this.energie = 0; this.vise = 0; this.mode = 'tout'; this.ctx = null; this.morceau = MORCEAUX.accueil; this.pauseVoulue = false; }
  // --- Table de mixage ---
  monter(c) {
    this.ctx = c; const g = (v, vers) => { const x = c.createGain(); x.gain.value = v; if (vers) x.connect(vers); return x; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 9; lim.attack.value = 0.003; lim.release.value = 0.16; lim.connect(c.destination);
    this.sortie = g(0.8, lim); this.musique = g(0.85, this.sortie); this.filtre = c.createBiquadFilter(); this.filtre.type = 'lowpass'; this.filtre.frequency.value = 9000; this.filtre.Q.value = 0.4; this.filtre.connect(this.musique);
    this.batterie = g(0.9, this.musique); this.pompe = g(1, this.filtre); // la grosse caisse creuse les autres instruments
    const n = c.sampleRate, b = this.bruit = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const r = c.createBuffer(2, n * 1.7, n); for (const k of [0, 1]) { const q = r.getChannelData(k); let l = 0; for (let i = 0; i < q.length; i++) { l += (Math.random() * 2 - 1 - l) * 0.45; q[i] = l * (1 - i / q.length) ** 3.2; } }
    const conv = c.createConvolver(); conv.buffer = r; this.salle = g(1, conv); conv.connect(g(0.5, this.musique));
    this.echo = g(1); const e1 = c.createDelay(1.5), e2 = c.createDelay(1.5), gauche = c.createStereoPanner(), droite = c.createStereoPanner(), fb = g(0.36), ton = c.createBiquadFilter(); ton.type = 'lowpass'; ton.frequency.value = 2600; gauche.pan.value = -0.7; droite.pan.value = 0.7; this.echo.connect(e1); e1.connect(gauche).connect(this.musique); e1.connect(e2); e2.connect(droite).connect(this.musique); e2.connect(ton).connect(fb).connect(e1); this.echos = [e1, e2];
    this.caler(c.currentTime + 0.08);
  }
  caler(t) { this.debut = t; this.base = Math.ceil(this.temps / 4) * 4; this.pas = 0; for (const e of this.echos) e.delayTime.setValueAtTime(60 / this.morceau.tempo * 0.75, t); }
  reveiller() {
    if (this.mode === 'muet') return; if (this.ctx) { if (!this.pauseVoulue && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (A) { this.monter(new A()); this.regler(this.mode); }
  }
  // 'tout', 'effets' (sans musique) ou 'muet' (plus rien n'est calculé)
  regler(mode) { this.mode = mode; const c = this.ctx; if (!c) return; this.sortie.gain.cancelScheduledValues(0); this.sortie.gain.value = mode === 'muet' ? 0 : 0.8; this.musique.gain.setTargetAtTime(mode === 'tout' ? 0.85 : 0, c.currentTime, 0.05); if (mode === 'muet') c.suspend(); else if (!this.pauseVoulue) c.resume(); }
  pause(p) { this.pauseVoulue = p; if (this.ctx) p || this.mode === 'muet' ? this.ctx.suspend() : this.ctx.resume(); }
  jouerMorceau(k) { const m = MORCEAUX[k]; if (m === this.morceau) return; this.morceau = m; if (this.ctx) { this.caler(this.ctx.currentTime + 0.1); } }
  avancer(dt) {
    this.energie += (this.vise - this.energie) * Math.min(1, dt * 1.5); const c = this.ctx, noire = 60 / this.morceau.tempo, d = noire / 4;
    if (c && c.state === 'running') {
      const t = this.base + (c.currentTime - this.debut) / noire; if (t > this.temps || this.temps - t > 4) this.temps = Math.max(t, 0);
      this.filtre.frequency.setTargetAtTime(2600 + this.energie * 11000, c.currentTime, 0.15); const ici = (c.currentTime - this.debut) / d; if (ici - this.pas > 3) this.pas = Math.ceil(ici);
      if (this.mode === 'tout') while (this.debut + this.pas * d < c.currentTime + 0.15) { this.jouer(this.pas, this.debut + this.pas * d + (this.pas % 2 ? d * this.morceau.balancement * 2 : 0)); this.pas++; }
    } else { this.temps += dt / noire; if (c) { this.base = Math.ceil(this.temps / 4) * 4; this.debut = c.currentTime + (this.base - this.temps) * noire; this.pas = 0; } }
    this.phase = this.temps % 1;
  }
  // --- Instruments ---
  env(t, a, v, d, vers, pan = 0) { const c = this.ctx, g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(vers); } else g.connect(vers); return g; }
  osc(type, f, t, d, vers, desaccord = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = desaccord; o.connect(vers); o.start(t); o.stop(t + d + 0.03); return o; }
  passeBas(f0, f1, t, d, q, vers) { const b = this.ctx.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); b.connect(vers); return b; }
  note(f, t, d, v, type, dest, glisse = 0) { const o = this.osc(type, f, t, d, this.env(t, 0.005, v, d, dest)); if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t + d); }
  souffle(t, d, v, f, type = 'highpass', dest = this.batterie, q = 1, pan = 0) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = this.bruit; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(this.env(t, 0.002, v, d, dest, pan)); s.start(t, Math.random() * 0.6); s.stop(t + d + 0.03); }
  caisse(t, v) { const o = this.osc('sine', 165, t, 0.34, this.env(t, 0.002, v, 0.32, this.batterie)); o.frequency.exponentialRampToValueAtTime(46, t + 0.09); this.souffle(t, 0.012, v * 0.35, 3200, 'bandpass'); const p = this.pompe.gain; p.setValueAtTime(0.6, t); p.linearRampToValueAtTime(1, t + 0.2); }
  claire(t, v) { this.souffle(t, 0.17, v * 0.55, 1800, 'highpass', this.batterie, 0.7); this.souffle(t, 0.09, v * 0.5, 950, 'bandpass', this.batterie, 1.2); this.note(205, t, 0.11, v * 0.5, 'triangle', this.batterie, 150); this.souffle(t, 0.12, v * 0.13, 1500, 'bandpass', this.salle, 0.8); }
  mains(t, v) { for (const k of [0, 0.011, 0.023]) this.souffle(t + k, k > 0.02 ? 0.13 : 0.02, v, 1250, 'bandpass', this.batterie, 1.4, 0.15); this.souffle(t, 0.1, v * 0.4, 1300, 'bandpass', this.salle, 1); }
  charley(t, v, ouvert) { this.souffle(t, ouvert ? 0.2 : 0.035, v, 8200, 'highpass', this.batterie, 0.8, 0.22); }
  tom(t, f, pan) { const o = this.osc('sine', f, t, 0.26, this.env(t, 0.003, 0.5, 0.25, this.batterie, pan)); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.22); }
  basse(n, t, d) { const g = this.env(t, 0.006, 0.3, d, this.pompe), f = this.passeBas(2100, 300, t, Math.min(d, 0.22), 5, g); this.osc('sawtooth', hz(n), t, d, f); this.osc('square', hz(n), t, d, f, -7); this.osc('sine', hz(n - (n > 45 ? 12 : 0)), t, d, g); }
  piano(n, t, d, v, pan) { const c = this.ctx, g = this.env(t, 0.004, v, d + 0.35, this.pompe, pan), p = this.osc('sine', hz(n), t, d + 0.35, g), m = c.createGain(); m.gain.setValueAtTime(hz(n) * 1.6, t); m.gain.exponentialRampToValueAtTime(hz(n) * 0.08, t + 0.3); m.connect(p.frequency); this.osc('sine', hz(n) * 2.003, t, d + 0.35, m); const e = c.createGain(); e.gain.value = 0.25; g.connect(e).connect(this.salle); }
  guitare(notes, t, v) { const g = this.env(t, 0.003, v, 0.075, this.pompe, -0.4), b = this.ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 1.6; b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(2600, t + 0.07); b.connect(g); for (const n of notes) this.osc('sawtooth', hz(n), t, 0.09, b, Math.random() * 8 - 4); }
  cuivres(notes, t, d, v = 0.12) { const g = this.env(t, 0.025, v, d, this.pompe, 0.25), f = this.passeBas(3600, 900, t, d, 1.2, g), e = this.ctx.createGain(); e.gain.value = 0.35; g.connect(e).connect(this.salle); for (const n of notes) for (const x of [-9, 8]) this.osc('sawtooth', hz(n), t, d, f, x); }
  nappe(notes, t, d, v) { const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + this.energie * 1700; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + d * 0.25); g.gain.setValueAtTime(v, t + d * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + d); f.connect(g).connect(this.pompe); const e = c.createGain(); e.gain.value = 0.5; g.connect(e).connect(this.salle); for (const n of notes) for (const x of [-11, 10]) this.osc('sawtooth', hz(n), t, d, f, x); }
  pince(n, t, v, pan) { const g = this.env(t, 0.003, v, 0.16, this.pompe, pan), f = this.passeBas(3800, 700, t, 0.12, 2, g); this.osc('square', hz(n), t, 0.17, f); g.connect(this.echo); }
  chant(n, t, d, v) { const c = this.ctx, g = this.env(t, 0.018, v, d, this.filtre), f = this.passeBas(4200, 1700, t, d, 1.5, g), lfo = this.osc('sine', 5.4, t, d, (() => { const x = c.createGain(); x.gain.setValueAtTime(0, t); x.gain.linearRampToValueAtTime(14, t + Math.min(d, 0.5)); this._vib = x; return x; })()); for (const [type, x] of [['sawtooth', -5], ['square', 5]]) this._vib.connect(this.osc(type, hz(n), t, d, f, x).detune); const e = c.createGain(); e.gain.value = 0.35; g.connect(e); e.connect(this.echo); e.connect(this.salle); }
  // --- L'arrangement : chaque partie dure quatre mesures, et l'intensité de l'échange ajoute des musiciens. ---
  jouer(p, t) {
    const m = this.morceau, e = this.energie, d = 15 / m.tempo, i = p % 16, mes = Math.floor(p / 16), quatre = mes % 4, partie = Math.floor(mes / 4), lettre = m.forme[partie % m.forme.length], tour = Math.floor(partie / m.forme.length), s = i + quatre * 16, [fond, notes] = m.accords[lettre][quatre];
    const intro = mes < 2 && m !== MORCEAUX.accueil, pont = partie % 8 === 7 && quatre < 2, relance = quatre === 3 && i >= 12 && partie % 2 === 1;
    const c = m.caisse[i], cl = m.claire[i], ch = m.charley[i];
    if (c !== '.' && !pont && !relance) this.caisse(t, c === 'X' ? 0.7 : 0.5);
    if (cl !== '.' && !relance) cl === 'o' ? e > 0.4 && this.souffle(t, 0.05, 0.07, 1900) : this.claire(t, pont ? 0.4 : 0.8);
    if (relance) { this.tom(t, 220 - (i - 12) * 34, (i - 13.5) * 0.35); if (i % 2) this.claire(t, 0.45); }
    if (ch !== '.' && !intro) this.charley(t, (i % 4 === 0 ? 0.22 : i % 2 ? 0.1 : 0.17) * (0.8 + e * 0.5), ch === 'o');
    if (m.mains && m.mains[i] !== '.' && e > 0.3) this.mains(t, 0.3); if (m === MORCEAUX.club && cl === 'X') this.mains(t, 0.34);
    if (i === 0 && quatre === 0 && partie % 2 === 0 && mes) this.souffle(t, 1.5, 0.16, 5200, 'highpass', this.batterie, 0.5, -0.2);
    if (!pont || i === 0) for (const [q, deg, l] of m.basse[lettre]) if (q === i) this.basse(fond + (fond > 47 ? -12 : 0) + deg, t, l * d * 0.92);
    if (intro) return;
    if (m.claviers) for (const [q, l] of m.claviers) if (q === i) notes.forEach((n, k) => this.piano(n, t + k * 0.006, l * d, 0.13, (k - 1.5) * 0.22));
    if (m.guitare && m.guitare[i] !== '.') this.guitare(notes.map(n => n + 12), t, i % 4 ? 0.24 : 0.32);
    if (m.cuivres && (tour % 2 || e > 0.5)) for (const [q, , l] of m.cuivres[lettre]) if (q === s) this.cuivres(notes, t, l * d + 0.08);
    if (m.mur && i % 8 === 0) this.cuivres([notes[0] - 12, notes[2] - 12, notes[0]], t, d * 7.5, 0.1);
    if (m.nappe && i === 0) this.nappe(notes, t, d * 16, 0.045 + (pont ? 0.025 : 0));
    if (m.arpege && (e > 0.35 || pont) && i % 2 === 0) this.pince(notes[[0, 2, 1, 3, 2, 1, 3, 2][i / 2]] + 12, t, 0.13, i % 4 ? 0.5 : -0.5);
    // La mélodie entre après une première grille, ou plus tôt si le match s'emballe.
    if (partie % 4 >= 2 || e > 0.62 || pont) for (const [q, n, l] of m.air[lettre]) if (q === s) this.chant(n, t, l * d * 0.95 + 0.05, 0.15);
  }
  // --- Bruitages, hors de la musique ---
  coup(f) { if (this.ctx && this.mode !== 'muet') f(this.ctx.currentTime, this.sortie); }
  frappe(v, elan) { this.coup((t, d) => { this.note(300 + v * 16, t, 0.09, 0.26 + v / 70, 'triangle', d, 130); this.souffle(t, 0.05, 0.1 + v / 90, 2600, 'bandpass', d); if (elan) { this.note(130, t, 0.22, 0.6, 'sine', d, 45); this.souffle(t, 0.16, 0.12, 1700, 'highpass', this.salle); } }); }
  mur(v) { this.coup((t, d) => this.note(620 + v * 9, t, 0.05, Math.min(0.2, 0.05 + v / 120), 'triangle', d, 380)); }
  elan() { this.coup((t, d) => this.souffle(t, 0.18, 0.13, 900, 'bandpass', d, 2)); }
  but(pourNous) { const k = this.morceau.ton; this.coup((t, d) => { this.note(90, t, 0.6, 0.85, 'sine', d, 30); (pourNous ? [0, 4, 7, 12] : [7, 5, 3, 0]).forEach((n, i) => { this.note(hz(k + n), t + i * 0.09, 0.32, 0.17, 'sawtooth', d); this.note(hz(k + n + 12), t + i * 0.09, 0.32, 0.09, 'square', d); }); this.foule(1.8, 0.3); }); }
  foule(l, v) { this.coup((t, d) => { this.souffle(t, l, v, 1100, 'bandpass', d, 0.6, -0.4); this.souffle(t + 0.1, l * 0.8, v * 0.6, 2100, 'bandpass', d, 1.2, 0.4); }); }
  bonus() { const k = this.morceau.ton + 12; this.coup((t, d) => [0, 7, 12, 16].forEach((n, i) => this.note(hz(k + n), t + i * 0.05, 0.16, 0.17, 'triangle', d))); }
  larsen() { this.coup((t, d) => this.note(900, t, 0.5, 0.08, 'sine', d, 2300)); }
  baguettes(k) { this.coup((t, d) => this.note(k ? 1400 : 1900, t, 0.05, 0.22, 'square', d, 900)); }
  fin(g) { const k = this.morceau.ton - 12; this.coup((t, d) => { (g ? [0, 0, 5, 7, 12] : [0, -2, -4, -5]).forEach((n, i) => { for (const o of g ? [0, 4, 7] : [0, 3, 7]) this.note(hz(k + n + o), t + 0.3 + i * 0.16, i > 2 ? 0.8 : 0.2, 0.11, 'sawtooth', d); }); this.foule(4, 0.35); }); }
}

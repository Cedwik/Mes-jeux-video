// Sons et musique synthétisés, sans fichier audio.
let ctx, sortie, muet = false, tension = 0, prochaine = 0, pas = 0;
const pret = () => { ctx ||= new AudioContext(); if (!sortie) { sortie = ctx.createGain(); sortie.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); };
export const reglerMuet = m => { muet = m; if (sortie) sortie.gain.value = m ? 0 : 1; };
export const reglerTension = t => { tension = t; };
function note(f, t, d, type = 'triangle', v = 0.1, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain(), a = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d);
  g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + Math.min(0.02, d / 4)); g.gain.exponentialRampToValueAtTime(0.0001, a + d);
  o.connect(g).connect(sortie); o.start(a); o.stop(a + d + 0.02);
}
function souffle(t, d, f = 900, v = 0.12, f2 = f) {
  const n = ctx.sampleRate * d | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(), a = ctx.currentTime + t; s.buffer = b; q.type = 'bandpass'; q.frequency.setValueAtTime(f, a); q.frequency.exponentialRampToValueAtTime(f2, a + d); g.gain.value = v;
  s.connect(q).connect(g).connect(sortie); s.start(a);
}
const suite = (l, e, d, type, v) => l.forEach((f, i) => note(f, i * e, d, type, v));
const SONS = {
  fronde: () => { souffle(0, 0.12, 1400, 0.12, 700); note(520, 0, 0.1, 'triangle', 0.05, 780); }, griffe: () => souffle(0, 0.11, 2600, 0.2, 1200), patte: () => { souffle(0, 0.18, 500, 0.35, 200); note(110, 0, 0.14, 'sine', 0.16, 60); },
  roule: () => souffle(0, 0.2, 500, 0.24, 1500), parfait: () => { suite([880, 1320], 0.05, 0.4, 'sine', 0.09); souffle(0, 0.3, 3000, 0.08, 600); }, coupe: () => { note(330, 0, 0.12, 'square', 0.08, 90); souffle(0, 0.12, 2200, 0.2, 400); }, pret: () => suite([523, 784], 0.05, 0.2, 'triangle', 0.07),
  saut: () => { souffle(0, 0.12, 600, 0.12, 1300); note(190, 0, 0.13, 'triangle', 0.07, 330); }, pas: () => souffle(0, 0.08, 300, 0.22, 140), plouf: () => { souffle(0, 0.4, 900, 0.35, 250); note(160, 0, 0.25, 'sine', 0.12, 60); },
  baton: () => souffle(0.08, 0.14, 1100, 0.2, 500), masse: () => souffle(0.14, 0.18, 700, 0.26, 260), grande: () => { souffle(0.3, 0.32, 420, 0.42, 130); note(95, 0.32, 0.25, 'sine', 0.1, 55); }, bois: () => { note(240, 0, 0.08, 'square', 0.07, 120); souffle(0, 0.07, 1500, 0.2, 700); }, lourd: () => { note(95, 0, 0.22, 'sine', 0.3, 42); souffle(0, 0.16, 420, 0.4, 150); },
  touche: () => { note(190, 0, 0.09, 'square', 0.06, 90); souffle(0, 0.06, 1800, 0.12); }, mal: () => { note(170, 0, 0.22, 'sawtooth', 0.09, 80); souffle(0, 0.1, 500, 0.2); }, mort: () => { note(210, 0, 0.4, 'sawtooth', 0.07, 50); souffle(0.05, 0.35, 900, 0.14, 200); },
  forme: () => { souffle(0, 0.5, 400, 0.3, 2400); suite([294, 440, 587], 0.06, 0.3); }, racines: () => { souffle(0, 0.4, 250, 0.4, 600); note(98, 0, 0.4, 'triangle', 0.16, 196); }, soin: () => suite([587, 740, 880, 1175], 0.07, 0.5, 'sine', 0.08), pluie: () => { souffle(0, 0.9, 2200, 0.16, 900); suite([880, 784, 659], 0.1, 0.3, 'sine', 0.05); },
  charge: () => { souffle(0, 0.4, 200, 0.5, 700); note(80, 0, 0.4, 'sawtooth', 0.08, 140); }, ecorce: () => { note(150, 0, 0.3, 'square', 0.06, 110); note(225, 0.04, 0.3, 'triangle', 0.1); }, secousse: () => { note(70, 0, 0.5, 'sine', 0.4, 32); souffle(0, 0.4, 160, 0.6, 80); }, bond: () => { souffle(0, 0.25, 700, 0.2, 2000); note(260, 0, 0.2, 'triangle', 0.07, 620); }, ombre: () => { souffle(0, 0.6, 1600, 0.12, 300); note(330, 0, 0.5, 'sine', 0.06, 165); }, refus: () => note(140, 0, 0.1, 'square', 0.04),
  parle: () => note(150 + Math.random() * 60, 0, 0.08, 'triangle', 0.1, 130), page: () => souffle(0, 0.07, 3000, 0.1), objet: () => suite([659, 988], 0.08, 0.25), niveau: () => suite([392, 494, 587, 784, 988], 0.09, 0.5, 'triangle', 0.12), quete: () => suite([440, 587, 740], 0.11, 0.4), source: () => suite([294, 370, 440, 587, 740, 880, 1175], 0.13, 1.1, 'sine', 0.12), rocher: () => { souffle(0, 0.5, 300, 0.7, 120); note(60, 0, 0.4, 'square', 0.12, 40); }, defaite: () => suite([294, 262, 220, 147], 0.22, 0.6), coffre: () => suite([523, 659, 784, 1047], 0.07, 0.3),
};
/** Bruit de pluie, en boucle, de 0 à 1. */
let averse = null;
export function reglerPluie(v) {
  if (!ctx || ctx.state !== 'running' || !averse && v < 0.02) return;
  if (!averse) { const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(); averse = ctx.createGain(); averse.gain.value = 0; s.buffer = b; s.loop = true; q.type = 'bandpass'; q.frequency.value = 1500; q.Q.value = 0.4; s.connect(q).connect(averse).connect(sortie); s.start(); }
  averse.gain.value = v * 0.05;
}
/** Une cloche : f fois la note de base ; fêlée, elle bat faux. */
export function glas(f, felee) { if (muet) return; try { pret(); for (const [k, v, d] of [[1, 0.2, 3.4], [2.02, 0.1, 2.4], [2.76, 0.07, 1.6], [5.4, 0.035, 0.8]]) note(440 * f * k, 0, d, 'sine', v); if (felee) note(440 * f * 1.07, 0.02, 1.8, 'triangle', 0.09); } catch { /* son indisponible */ } }
export function son(nom) { if (muet) return; try { pret(); SONS[nom]?.(); } catch { /* son indisponible */ } }
// Petite flûte sur cinq notes et bourdon ; le tambour entre quand le combat commence.
const GAMME = [293.7, 349.2, 392, 440, 523.3, 587.3, 698.5];
export function musique() {
  if (muet || !ctx || ctx.state !== 'running' || ctx.currentTime < prochaine) return;
  const b = tension ? 0.3 : 0.52; prochaine = ctx.currentTime + b; const m = pas % 16;
  if (m % 8 === 0) note([73.4, 87.3, 65.4, 73.4][(pas >> 4) % 4] * 1, 0, b * 8, 'triangle', 0.045);
  if (tension) { if (m % 4 === 0 || m % 8 === 6) note(92, 0, 0.16, 'sine', 0.2, 45); if (m % 2 === 0) note(GAMME[(m * 3 + (pas >> 4)) % 5] / 2, 0, 0.2, 'triangle', 0.035); }
  else if (Math.random() < (m % 2 ? 0.16 : 0.5)) note(GAMME[Math.floor(Math.random() * 7)], Math.random() * 0.03, 0.9 + Math.random(), 'sine', 0.035);
  pas++;
}

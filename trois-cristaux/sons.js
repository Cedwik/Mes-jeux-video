// Petits sons synthétisés, sans fichier audio.
let ctx, muet = false;
export const reglerMuet = m => { muet = m; };
const note = (f, t, d, type = 'triangle', v = 0.12, f2) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), a = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, a);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d);
  g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, a + d);
  o.connect(g).connect(ctx.destination); o.start(a); o.stop(a + d + 0.02);
};
const suite = (n, e, d, type) => n.forEach((f, i) => note(f, i * e, d, type));
const SONS = {
  de: () => { for (let i = 0; i < 6; i++) note(180 + Math.random() * 160, i * 0.09 + Math.random() * 0.03, 0.05, 'square', 0.05); },
  saut: () => note(300, 0, 0.12, 'triangle', 0.09, 460),
  piece: () => suite([988, 1319], 0.07, 0.22, 'square'),
  cristal: () => suite([523, 659, 784, 1047, 1319], 0.08, 0.4),
  mal: () => note(240, 0, 0.35, 'sawtooth', 0.1, 70),
  coup: () => { note(150, 0, 0.16, 'square', 0.12, 60); note(700, 0, 0.07, 'sawtooth', 0.06, 200); },
  bouclier: () => { note(900, 0, 0.3, 'square', 0.06, 700); note(1340, 0, 0.35, 'triangle', 0.08); },
  ressort: () => note(180, 0, 0.35, 'sine', 0.2, 900),
  coeur: () => suite([523, 784], 0.1, 0.3),
  cle: () => suite([1175, 1568, 1175], 0.06, 0.18),
  dalle: () => note(420, 0, 0.09, 'triangle', 0.1, 520),
  faux: () => suite([220, 165], 0.13, 0.25, 'square'),
  juste: () => suite([659, 880], 0.09, 0.25),
  victoire: () => suite([523, 523, 659, 784, 659, 784, 1047], 0.13, 0.4, 'square'),
  defaite: () => suite([392, 330, 262, 196], 0.2, 0.45),
  rune0: () => note(330, 0, 0.4), rune1: () => note(440, 0, 0.4), rune2: () => note(554, 0, 0.4), rune3: () => note(659, 0, 0.4),
};
export function son(nom) {
  if (muet) return;
  try { ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); SONS[nom]?.(); } catch { /* son indisponible */ }
}

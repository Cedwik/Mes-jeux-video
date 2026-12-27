// Tous les sons sont synthétisés : aucun fichier audio.
let ctx, sortie, muet = false;

export function demarrer() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    sortie = ctx.createGain(); sortie.gain.value = muet ? 0 : .5; sortie.connect(ctx.destination);
    vent(); oiseaux();
  } catch { ctx = null; }
}
export function couper(v) { muet = v; if (ctx) sortie.gain.setTargetAtTime(v ? 0 : .5, ctx.currentTime, .05); }
export function dormir(v) { if (ctx) v ? ctx.suspend() : ctx.resume(); }

let tampon;
function bruit() {
  if (!tampon) {
    tampon = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = tampon.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(); s.buffer = tampon; s.loop = true; return s;
}
function vent() {
  const s = bruit(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
  f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .07; l.frequency.value = .09; lg.gain.value = .035;
  l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(sortie); s.start(); l.start();
}
function oiseaux() {
  setInterval(() => {
    if (!ctx || ctx.state !== 'running' || Math.random() < .55) return;
    const b = 1900 + Math.random() * 1300, n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) note(b * (1 + .12 * (i % 2)), .09, .018, 'sine', i * .13, b * 1.25);
  }, 2600);
}
function note(f, d, v, type = 'triangle', quand = 0, vers = f) {
  const t = ctx.currentTime + quand, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(vers, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + d + .02);
}
function souffle(f, d, v, vers = f, quand = 0) {
  const t = ctx.currentTime + quand, s = bruit(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  b.type = 'bandpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(vers, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(b).connect(g).connect(sortie); s.start(t, Math.random()); s.stop(t + d + .02);
}
const SONS = {
  pas: () => souffle(500 + Math.random() * 300, .06, .10),
  saut: () => note(210, .16, .16, 'triangle', 0, 390),
  sol: () => souffle(240, .10, .28),
  epee: () => souffle(900, .16, .30, 3200),
  touche: () => { souffle(700, .18, .5, 180); note(150, .18, .2, 'triangle', 0, 70); },
  mal: () => { note(330, .3, .22, 'sawtooth', 0, 120); souffle(300, .2, .4); },
  piece: () => { note(980, .10, .10); note(1470, .16, .09, 'triangle', .06); },
  cristal: () => [523, 659, 784, 1047].forEach((f, i) => note(f, .5, .13, 'triangle', i * .09)),
  cle: () => [784, 988, 1319].forEach((f, i) => note(f, .3, .12, 'triangle', i * .07)),
  casse: () => { souffle(380, .22, .6, 160); souffle(900, .12, .3, 500, .03); },
  champi: () => note(140, .34, .26, 'sine', 0, 520),
  pose: () => note(392, .3, .15),
  non: () => { note(196, .25, .18); note(147, .4, .18, 'triangle', .14); },
  porte: () => { souffle(120, 1.4, .8, 70); [262, 330, 392, 523, 659].forEach((f, i) => note(f, .9, .12, 'triangle', .3 + i * .16)); },
};
export function jouer(n) { if (ctx && !muet && ctx.state === 'running') SONS[n](); }

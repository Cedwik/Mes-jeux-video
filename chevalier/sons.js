// Tous les sons sont synthétisés : aucun fichier audio.
let ctx, sortie, muet = false;

export function demarrer() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    sortie = ctx.createGain(); sortie.gain.value = muet ? 0 : .5; sortie.connect(ctx.destination);
    vent(); vivre();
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
let lieu = 'foret', ronfle = true;
export function ambiance(n) { lieu = n; }
export function ronfler(v) { ronfle = v; }
/** Forêt : des oiseaux. Maison : le balancier, les braises et le géant qui ronfle. */
function vivre() {
  let n = 0;
  setInterval(() => {
    if (!ctx || ctx.state !== 'running') return; n++;
    if (lieu === 'maison') {
      note(n % 2 ? 1180 : 940, .03, .012, 'square');
      if (Math.random() < .35) souffle(2200 + Math.random() * 1500, .03, .05);
      if (ronfle && n % 6 === 0) { souffle(130, 1.7, .22, 210); souffle(210, 1.9, .16, 90, 2.4); }
    } else if (n % 3 === 0 && Math.random() < .45) { const b = 1900 + Math.random() * 1300, k = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < k; i++) note(b * (1 + .12 * (i % 2)), .09, .018, 'sine', i * .13, b * 1.25); }
  }, 870);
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
  bougie: () => { souffle(1400, .3, .16, 600); note(587, .3, .09, 'triangle', .05); note(880, .4, .07, 'triangle', .15); },
  gronde: () => { note(74, 1.1, .32, 'sawtooth', 0, 58); souffle(120, 1.2, .8, 190); },
  regarde: () => { note(98, .5, .3, 'triangle', 0, 92); note(104, .5, .22, 'triangle', .02, 99); },
  goutte: () => note(620, .07, .06, 'sine', 0, 300),
  bascule: () => souffle(420, .2, .25, 200),
  heure: () => note(660, .7, .14, 'triangle'),
  tic: () => note(1300, .03, .05, 'square'),
  porte: () => { souffle(120, 1.4, .8, 70); [262, 330, 392, 523, 659].forEach((f, i) => note(f, .9, .12, 'triangle', .3 + i * .16)); },
};
export function jouer(n) { if (ctx && !muet && ctx.state === 'running') SONS[n](); }

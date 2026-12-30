// Sculptures de la vallée : peuple des Grandcornes, bêtes, gardiens, plantes et bâtisses.
// Toutes regardent vers +z. Un être = un groupe de pièces articulées, animées dans animer().
import * as THREE from 'three';
import { cle, Sculpture, matiere, hasard } from './voxels.js';

const C = {
  roux: '#b5622d', rouxS: '#8f4722', rouxC: '#d88b4a', creme: '#ecd9b0', museau: '#e0b48f', nuit: '#1f1a1c', corne: '#e9dfc4', corneS: '#8d7a5c',
  mousse: '#6f8f3a', mousseC: '#93ad4c', feuille: '#e0702a', feuilleJ: '#f0ad3a', feuilleR: '#b93a26', sarcelle: '#1f6a6b', sarcelleC: '#2f8a86', cuir: '#5b3a28', or: '#e3b04b',
  bois: '#6d4a30', boisS: '#4c3323', ronce: '#3b2f38', ronceC: '#574553', epine: '#d8c9b8', seve: '#7ff0d0', rouge: '#d63a2f', pierre: '#8b8f8a', pierreS: '#6a6f70',
};
const mele = (...cs) => (x, y, z) => cs[Math.floor(hasard(x * 3 + 1, y, z * 5) * cs.length)];
const mats = { }; // une matière par être : l'éclair blanc des coups ne touche que la cible
const nouvelle = () => matiere({ VIF: 1 });
const memo = new Map();
const geo = (nom, taille, faire) => { const k = nom + taille; if (!memo.has(k)) { const s = new Sculpture(); faire(s); memo.set(k, s.geometrie(taille)); } return memo.get(k); };

class Etre {
  constructor(t) { this.t = t; this.rang = 0; this.mat = nouvelle(); this.racine = new THREE.Group(); this.corps = new THREE.Group(); this.racine.add(this.corps); this.p = {}; this.phase = Math.random() * 6; this.coup = 0; }
  piece(nom, x, y, z, faire, parent, cleGeo) {
    const g = new THREE.Group(); g.position.set(x * this.t, y * this.t, z * this.t);
    const m = new THREE.Mesh(geo(cleGeo, this.t, faire), this.mat); m.castShadow = true; m.receiveShadow = true;
    const i = this.rang++ % 13; m.position.set((i - 6) * 0.025 * this.t, (i * 5 % 13 - 6) * 0.025 * this.t, (i * 8 % 13 - 6) * 0.025 * this.t); // jamais deux pièces exactement au même plan : leurs faces scintilleraient
    g.add(m); (parent || this.corps).add(g); this.p[nom] = g; g.base = g.position.clone(); return g;
  }
  oublier() { this.mat.dispose(); this.racine.removeFromParent(); }
}

// ---------- Armes de mêlée, tenues par le manche au point (0, 0, 0). rang : 1 à 3 ----------
const GEMMES = [null, C.seve, '#ffc65c', '#ff7d5c', '#c39bff'];
const ARMES = {
  baton: rang => s => {
    s.boite(0, -9, 0, 0, 12, 0, mele(C.bois, C.boisS)).boite(1, 2, 0, 1, 6, 0, C.boisS).trait([[0, 12, 0, 0.5], [-2, 15, 0, 0.9], [-1, 19, 0, 0.9], [2, 20, 0, 0.8], [4, 18, 0, 0.5]], C.bois).boule(1.5, 16, 0, 1.4, 1.6, 1.4, GEMMES[rang] || C.seve);
    s.poser(-3, 15, 0, C.feuille).poser(-3, 16, 1, C.feuilleJ).poser(-2, 19, 1, C.mousseC).poser(3, 21, 0, C.feuille);
  },
  masse: rang => s => { // tête ronde à crans, manche court
    const [t, c] = [['#7b807c', '#5f6568'], ['#a9793a', '#c99a4e'], ['#6f7a45', '#93ad4c'], ['#4d5563', '#7a86a0']][rang - 1];
    s.boite(0, -4, 0, 0, 9, 0, mele(C.bois, C.boisS)).boite(-1, -5, -1, 1, -4, 1, C.cuir).boite(-1, 7, -1, 1, 8, 1, C.or).boule(0, 12, 0, 3.4, 3.6, 3.4, mele(t, t, c));
    for (const [x, z] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) s.boite(x, 11, z, x, 13, z, c).poser(x * 1.25, 12, z * 1.25, C.corne); s.boite(0, 16, 0, 0, 17, 0, C.corne).poser(1, 6, 1, C.feuille).poser(-1, 6, 1, C.feuilleJ);
    if (rang > 1) s.boite(-1, 13, 3, 1, 14, 4, GEMMES[rang]);
  },
  deuxmains: rang => s => { // un morceau de menhir au bout d'un jeune tronc
    s.boite(-1, -8, 0, 0, 16, 1, mele(C.bois, C.boisS)).boite(-1, -3, 0, 0, 2, 1, C.cuir).boite(-2, -9, -1, 1, -8, 2, C.or);
    s.boite(-7, 15, -4, 6, 23, 5, (x, y, z) => (Math.abs(x + 0.5) > 6 && (y < 16 || y > 22 || z < -3 || z > 4)) || hasard(x, y, z) < 0.03 ? null : y === 23 ? mele(C.mousse, C.mousseC, C.pierre)(x, y, z) : mele(C.pierre, C.pierreS, '#9a9d96')(x, y, z));
    s.boite(-3, 14, -5, -2, 24, 6, C.cuir).boite(1, 14, -5, 2, 24, 6, C.cuir);
    for (const x of [-8, 7]) [[19, 0], [18, 1], [20, 1], [19, 2], [17, 0], [21, 0]].forEach(([y, z]) => s.poser(x, y, z, GEMMES[rang]));
  },
};
// Gestes : [moment, buste avant, buste tourné, bras droit avant, écart, bras gauche avant, écart, inclinaison de l'arme dans le monde]
const REPOS = { baton: [0.05, 0, -0.35, -0.14, 0, 0.12, 0.05], masse: [0.05, 0, -0.45, -0.14, 0, 0.12, 0.55], deuxmains: [0.05, -0.25, -0.95, 0.12, -1.05, -0.62, -0.75] };
const GESTES = {
  baton: [[[0.3, 0, -1.05, -1.35, -0.45, -0.5, 0.5, 1.35], [0.58, 0.18, 1.0, -1.4, 0.25, -0.3, 0.6, 1.55]], [[0.3, 0, 1.0, -1.45, 0.3, -0.3, 0.6, 1.4], [0.58, 0.18, -1.05, -1.35, -0.4, -0.5, 0.5, 1.55]], [[0.38, -0.22, -0.35, -2.75, -0.1, -0.7, 0.3, -0.9], [0.6, 0.42, 0.25, -0.95, 0, -0.2, 0.4, 1.85]]],
  masse: [[[0.36, -0.15, -0.5, -2.7, -0.15, -0.6, 0.4, -0.8], [0.6, 0.35, 0.35, -0.9, 0.05, 0.3, 0.4, 1.8]], [[0.32, 0, 1.05, -1.5, 0.35, -0.2, 0.6, 1.1], [0.58, 0.15, -1.1, -1.35, -0.5, -0.4, 0.5, 1.6]], [[0.42, -0.28, -0.7, -2.9, -0.2, -0.9, 0.4, -1.1], [0.62, 0.5, 0.45, -0.8, 0.05, 0.4, 0.4, 2]]],
  deuxmains: [[[0.42, 0, -1.25, -1.25, -0.1, -1.4, -0.75, 1.2], [0.64, 0.22, 1.25, -1.35, 0.35, -1.35, -0.3, 1.62]], [[0.46, -0.3, 0, -2.85, 0.15, -2.8, -0.4, -1.15], [0.66, 0.62, 0, -0.85, 0.2, -0.9, -0.45, 1.95]]],
};
export const nombreDeCoups = arme => GESTES[arme].length;
/** Lance un coup d'arme : numéro du coup dans l'enchaînement, durée en secondes. */
export const frapper = (e, n, duree) => { e.geste = { n: n % GESTES[e.arme].length, t: 0, duree }; };
function geste(e, base, dt) { // passe du repos à l'armé, puis au coup, puis au repos
  const g = e.geste; if (!g) return base; g.t += dt / g.duree; if (g.t >= 1) { e.geste = null; return base; }
  const [a, c] = GESTES[e.arme][g.n], entre = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), A = a.slice(1), B = c.slice(1);
  if (g.t < a[0]) { const t = g.t / a[0]; return entre(base, A, 1 - (1 - t) ** 2); } if (g.t < c[0]) { const t = (g.t - a[0]) / (c[0] - a[0]); return entre(A, B, t * t); }
  const t = (g.t - c[0]) / (1 - c[0]); return entre(B, base, Math.max(0, t - 0.25) / 0.75);
}

// ---------- Le peuple des Grandcornes : bœufs des hautes landes, longue frange et cornes en lyre ----------
export function grandcorne(o = {}) {
  const f = { poil: C.roux, poilS: C.rouxS, frange: C.rouxC, habit: C.sarcelle, habitC: C.sarcelleC, cornes: 12, cape: true, baton: 0, arme: 'baton', feuilles: true, id: 'heros', taille: 0.085, ...o };
  const e = new Etre(f.taille), k = f.id, p = mele(f.poil, f.poil, f.poilS), fr = mele(f.frange, f.frange, f.poil);
  const t = e.piece('torse', 0, 10, 0, s => {
    s.boule(0, 9.5, -0.5, 7, 6, 5, p).boule(0, 4, 0.3, 5.4, 5, 4.4, p);
    s.boule(0, 9, 3, 3.6, 5, 2.4, fr); // jabot de poils
    s.boite(-5, 0, -4, 5, 1, 4, C.cuir).boite(-1, 0, 5, 1, 2, 5, C.or);
    s.boite(-4, -5, 4, 4, -1, 4, (x, y) => y === -5 && x % 2 ? null : Math.abs(x) < 2 ? f.habitC : f.habit).boite(-4, -6, -4, 4, -1, -4, (x, y) => y === -6 && x % 2 ? null : f.habit);
    s.boite(-5, -3, -3, -5, -1, 3, f.habit).boite(5, -3, -3, 5, -1, 3, f.habit);
    for (let i = -5; i <= 6; i++) s.poser(i, 6 + i, 5 - (Math.abs(i) > 3 ? 1 : 0) - (i > 4 ? 1 : 0), C.cuir); // baudrier
  }, null, k + 'torse');
  if (f.cape) e.piece('cape', 0, 13, -4.5, s => {
    s.boite(-6, -16, -1, 6, 0, -1, (x, y) => y < -13 && hasard(x, 5) < (-13 - y) / 3.4 ? null : y > -14 && y < -11 ? f.habitC : Math.abs(x) === 6 && y > -4 ? null : f.habit);
    if (f.feuilles) for (let x = -7; x <= 7; x++) for (let y = 0; y < 3; y++) s.poser(x, y - (Math.abs(x) > 5 ? 1 : 0), -1 + (y > 1 ? 1 : 0), mele(C.feuille, C.feuilleJ, C.feuilleR, C.mousse));
  }, t, k + 'cape');
  const tete = e.piece('tete', 0, 14, 3, s => {
    s.boule(0, 2, 1.5, 4.2, 4.2, 4.3, p).boite(-2, -2, 5, 2, 1, 8, C.museau).boite(-1, 2, 5, 1, 2, 7, p).boite(-2, -2, 9, 2, 0, 9, C.museau);
    s.poser(-1, 0, 9, C.nuit).poser(1, 0, 9, C.nuit).boite(-1, -2, 9, 1, -2, 9, '#a8745c');
    s.boite(-1, -5, 4, 1, -3, 6, fr);
    s.boite(-4, 2, 5, -3, 3, 5, '#f8f3e4').boite(3, 2, 5, 4, 3, 5, '#f8f3e4').boite(-3, 2, 5, -3, 3, 5, C.nuit).boite(3, 2, 5, 3, 3, 5, C.nuit);
    for (let x = -3; x <= 3; x++) s.boite(x, 6 - (Math.abs(x) > 1 ? 1 : 0) - [2, 1, 1, 0, 2, 1, 2][x + 3], 5, x, 6, 6, fr); // frange
    s.boite(-3, 6, -1, 3, 6, 5, fr);
    for (const c of [-1, 1]) {
      s.boite(Math.min(c * 5, c * 8), 2, 0, Math.max(c * 5, c * 8), 3, 1, p).poser(c * 8, 1, 0, fr).poser(c * 7, 1, 0, fr);
      const L = f.cornes; s.trait([[c * 4, 5, 0, 1.5], [c * L * 0.62, 5.5, 0.5, 1.4], [c * L * 0.95, 7.5, 1, 1], [c * L, 11, 1.5, 0.5], [c * (L - 0.6), 13, 1.5, 0.4]], (x, y) => Math.abs(x) < 6 ? C.corneS : y > 10 ? C.nuit : C.corne);
      if (f.feuilles) { s.boite(Math.min(c * 7, c * 8), 7, 0, Math.max(c * 7, c * 8), 7, 1, C.mousse).poser(c * 8, 6, 2, C.mousseC).poser(c * 8, 5, 2, C.mousse).poser(c * 7, 8, 0, C.feuille).poser(c * 9, 7, 1, C.feuilleJ).poser(c * 8, 4, 2, C.feuilleR); }
    }
  }, t, k + 'tete' + f.cornes);
  for (const [n, c] of [['brasG', 1], ['brasD', -1]]) e.piece(n, c * 7.5, 11.5, 0, s => {
    s.boule(0, -0.5, 0, 2.9, 3, 3, p).boite(-1, -7, -1, 1, -3, 1, p).boite(-2, -9, -2, 2, -6, 2, (x, y) => y === -6 || y === -9 ? C.or : C.cuir).boite(-2, -12, -1, 2, -10, 2, mele(f.poilS, C.nuit, f.poilS));
    if (f.feuilles) s.boule(c * 1, 2, 0, 3, 1.6, 3.4, (x, y, z) => mele(C.feuille, C.feuilleJ, C.mousse, C.feuilleR)(x, y, z));
  }, t, k + n);
  for (const [n, c] of [['jambeG', 1], ['jambeD', -1]]) e.piece(n, c * 3, 10, 0, s => {
    s.boule(0, -2, 0, 2.9, 3.6, 3.2, p).boite(-1, -8, -2, 1, -4, 0, p).boule(0, -8, -0.5, 2.4, 2, 2.6, fr).boite(-2, -10, -2, 2, -9, 2, C.nuit).oter(0, -10, 2).oter(0, -9, 2);
  }, null, k + n);
  e.piece('queue', 0, 1, -4, s => s.trait([[0, 0, 0, 0.5], [0, -4, -2, 0.5], [0, -8, -2, 0.5]], p).boule(0, -9, -2, 1.3, 2, 1.3, fr), t, k + 'queue');
  if (f.baton) e.piece('baton', 0, -11, 1, ARMES[f.arme](f.baton), e.p.brasD, k + f.arme + f.baton);
  e.arme = f.arme;
  e.genre = 'bipede'; e.haut = 32 * f.taille; return e;
}

// ---------- Les quadrupèdes : une même charpente, des corps sculptés un par un ----------
function quadrupede(id, taille, d) {
  const e = new Etre(taille);
  const t = e.piece('torse', 0, d.garrot, 0, d.corps, null, id + 'corps');
  e.piece('tete', 0, d.cou[0], d.cou[1], d.tete, t, id + 'tete');
  for (const [n, x, z] of [['avG', d.pattes[0], d.pattes[1]], ['avD', -d.pattes[0], d.pattes[1]], ['arG', d.pattes[0], d.pattes[2]], ['arD', -d.pattes[0], d.pattes[2]]]) e.piece(n, x, d.garrot, z, d.patte, null, id + 'patte');
  if (d.queue) e.piece('queue', 0, d.queue[0], d.queue[1], d.queue[2], t, id + 'queue');
  e.genre = 'quadrupede'; e.haut = d.haut * taille; return e;
}
const cornettes = (s, x, y, z, h = 4) => { for (const c of [-1, 1]) s.trait([[c * x, y, z, 0.9], [c * (x + 2.4), y + 1, z, 0.7], [c * (x + 3), y + h, z, 0.4]], C.corne).poser(c * (x + 1), y + 1, z, C.mousse).poser(c * (x + 1), y + 2, z, C.feuille); };
const spirale = (s, cote, x, y, z) => [[0, 0], [1, 0], [2, 1], [2, 2], [1, 3], [0, 3], [-1, 2], [-1, 1]].forEach(([a, b]) => s.poser(cote * x, y + b, z + a, C.seve));

export const FORMES = {
  taureau: (o = {}) => grandcorne({ baton: 1, ...o }),
  ours: () => quadrupede('ours', 0.095, {
    garrot: 9, haut: 24, cou: [4, 9], pattes: [4, 6, -7],
    corps: s => { const p = mele(C.rouxS, '#7c3d1e', C.rouxS); s.boule(0, 2, -4, 7, 7, 8, p).boule(0, 4, 4, 7, 7.5, 7, p).boule(0, 9, 3, 4.5, 3.5, 4, p); s.boule(0, 0, 0, 5.5, 6, 9, mele(C.roux, C.rouxS)); for (let z = -8; z < 7; z++) s.boite(-2, 9 + (z > 0 ? 2 : 0), z, 2, 9 + (z > 0 ? 2 : 0), z, (x, y) => hasard(x, y, z) < 0.45 ? mele(C.mousse, C.feuille, C.mousseC, C.feuilleJ)(x, y, z) : null); spirale(s, 1, 7, 2, 4); spirale(s, -1, 7, 2, 4); spirale(s, 1, 7, 0, -6); spirale(s, -1, 7, 0, -6); },
    tete: s => { const p = mele(C.rouxS, '#7c3d1e'); s.boule(0, 1, 3, 5, 4.6, 4.6, p).boite(-2, -2, 7, 2, 1, 10, C.rouxC).boite(-1, 1, 10, 1, 1, 11, C.nuit).boite(-1, -2, 10, 1, -2, 10, C.creme); for (const c of [-1, 1]) s.boule(c * 4, 5, 2, 1.6, 1.8, 1.1, C.roux).poser(c * 3, 2, 7, C.seve).poser(c * 2, 2, 7, C.nuit).poser(c * 3, 3, 7, '#5e2c15'); cornettes(s, 3, 5, 4); },
    patte: s => s.boule(0, -1, 0, 3, 4, 3.4, mele(C.rouxS, '#7c3d1e')).boite(-2, -8, -2, 2, -4, 2, mele('#7c3d1e', '#6a3218')).boite(-2, -9, -1, 2, -8, 3, '#5e2c15').boite(-2, -9, 4, 2, -9, 4, (x) => x % 2 ? null : C.corne),
    queue: [3, -11, s => s.boule(0, 0, 0, 1.6, 1.6, 1.6, C.rouxS)],
  }),
  lynx: () => quadrupede('lynx', 0.08, {
    garrot: 9, haut: 20, cou: [3, 8], pattes: [2.6, 5, -6],
    corps: s => { const p = (x, y, z) => hasard(x, y * 3, z) < 0.13 ? C.rouxS : mele(C.rouxC, '#cd7d3f')(x, y, z); s.boule(0, 1, -4, 4, 4.4, 6, p).boule(0, 1.5, 4, 4, 4.8, 5.5, p).boule(0, 2, 0, 3.4, 3.6, 7, p).boule(0, -1, 6, 2.8, 3, 3.4, C.creme); spirale(s, 1, 4, 0, -5); spirale(s, -1, 4, 0, -5); for (let z = -6; z < 5; z++) s.poser(0, 6, z, hasard(z, 4) < 0.6 ? mele(C.feuille, C.mousse, C.feuilleJ)(z, 1, 1) : null); },
    tete: s => { s.boule(0, 2, 2, 3.8, 3.6, 3.4, mele(C.rouxC, '#cd7d3f')).boite(-1, 0, 5, 1, 1, 6, C.creme).poser(0, 2, 6, C.rouxS); for (const c of [-1, 1]) { s.boite(Math.min(c * 3, c * 5), -2, 1, Math.max(c * 3, c * 5), 1, 2, (x, y) => Math.abs(x) + y > 5 ? null : C.creme).poser(c * 2, 3, 5, C.seve).poser(c * 2, 2, 5, C.nuit).trait([[c * 3, 5, 1, 1], [c * 3.4, 8, 0, 0.5], [c * 4, 10, 0, 0.4]], (x, y) => y > 8 ? C.nuit : C.rouxC); } cornettes(s, 1, 6, 2, 3); },
    patte: s => s.boule(0, -1, 0, 1.9, 3.4, 2.4, mele(C.rouxC, '#cd7d3f')).boite(-1, -8, -1, 1, -4, 1, C.rouxC).boite(-1, -9, -1, 1, -8, 2, C.creme),
    queue: [4, -9, s => s.trait([[0, 0, 0, 1], [0, 1, -3, 1]], C.rouxC).boule(0, 1.5, -4, 1, 1, 1, C.nuit)],
  }),
  cerf: () => quadrupede('cerf', 0.092, {
    garrot: 14, haut: 34, cou: [5, 8], pattes: [2.4, 6, -7],
    corps: s => { const p = mele(C.roux, C.rouxS, C.rouxC); s.boule(0, 1, -4, 4.2, 4.6, 6.5, p).boule(0, 1.5, 4, 4.2, 5, 5.5, p).boule(0, 2, 0, 3.6, 3.8, 7, p).boule(0, -1.5, 0, 2.8, 2.4, 7, C.creme).boule(0, 4, 8, 3, 4, 3, mele(C.rouxS, '#7c3d1e')); spirale(s, 1, 4, 1, 3); spirale(s, -1, 4, 1, 3); spirale(s, 1, 4, 0, -6); spirale(s, -1, 4, 0, -6); for (let z = -7; z < 6; z++) s.boite(-1, 6, z, 1, 6, z, x => hasard(x, 3, z) < 0.55 ? mele(C.mousse, C.feuille, C.mousseC, C.feuilleJ)(x, z, 1) : null); },
    tete: s => {
      s.trait([[0, -2, -1, 2.6], [0, 4, 2, 2], [0, 8, 3, 1.8]], mele(C.roux, C.rouxS)).boule(0, 9, 4, 2.6, 2.6, 3, mele(C.roux, C.rouxC)).boite(-1, 7, 6, 1, 9, 9, C.rouxC).boite(-1, 7, 10, 1, 8, 10, C.nuit).boule(0, 1, 2, 2.6, 3, 2, C.creme);
      for (const c of [-1, 1]) s.poser(c * 2, 10, 6, C.seve).poser(c * 2, 9, 6, C.nuit).trait([[c * 3, 10, 2, 0.7], [c * 5, 11, 1, 0.5]], C.rouxC).trait([[c * 1.5, 11, 3, 0.8], [c * 4, 15, 1, 0.8], [c * 6, 19, 0, 0.6], [c * 5, 23, 1, 0.4]], (x, y) => y > 21 ? C.corneS : C.corne).trait([[c * 4, 15, 1, 0.6], [c * 5, 17, 5, 0.4]], C.corne).trait([[c * 6, 19, 0, 0.5], [c * 9, 21, -1, 0.4]], C.corne).poser(c * 5, 16, 1, C.mousse).poser(c * 6, 18, 0, C.feuille).poser(c * 7, 20, 0, C.feuilleJ);
    },
    patte: s => s.boule(0, -1, 0, 1.8, 3.6, 2.4, mele(C.roux, C.rouxS)).boite(-1, -11, -1, 0, -4, 0, mele(C.rouxS, '#7c3d1e')).boite(-1, -14, -1, 0, -12, 0, C.creme).boite(-1, -14, 1, 0, -14, 1, C.nuit),
    queue: [4, -10, s => s.boule(0, 0, 0, 1.2, 1.6, 1.2, C.creme)],
  }),
};

// ---------- Bêtes prises par la Ronce ----------
const epines = (s, liste) => liste.forEach(([x, y, z, h = 3]) => s.trait([[x, y, z, 0.7], [x * 1.12, y + h, z - 1, 0.4]], (a, b) => b > y + h - 1.5 ? C.rouge : C.ronceC));
const BETES = {
  sanglier: () => quadrupede('sanglier', 0.08, {
    garrot: 6, haut: 17, cou: [2, 7], pattes: [3, 5, -5],
    corps: s => { s.boule(0, 2, -2, 5, 5, 8, mele('#54504a', '#443f3c', '#605a50')).boule(0, 4, 3, 5, 5, 5, mele('#443f3c', '#3a3535')); epines(s, [[0, 8, 4], [0, 7, 0], [0, 6, -4], [3, 7, 2, 2], [-3, 7, 2, 2], [3, 5, -4, 2], [-3, 5, -4, 2]]); },
    tete: s => { s.boule(0, 0, 2, 3.6, 3.6, 4, mele('#443f3c', '#54504a')).boite(-1, -2, 5, 1, 0, 8, '#6b625a').boite(-1, -2, 9, 1, 0, 9, '#b98f7f'); for (const c of [-1, 1]) s.trait([[c * 2, -2, 7, 0.5], [c * 4, -1, 8, 0.5], [c * 4, 2, 8, 0.4]], C.corne).poser(c * 3, 1, 5, C.rouge).boite(c * 3, 3, 1, c * 3, 5, 1, '#3a3535'); },
    patte: s => s.boule(0, 0, 0, 2, 2.6, 2.2, '#443f3c').boite(-1, -5, -1, 1, -2, 1, '#3a3535').boite(-1, -6, -1, 1, -6, 1, C.nuit),
    queue: [4, -9, s => s.trait([[0, 0, 0, 0.5], [1, -3, -2, 0.5]], '#3a3535')],
  }),
  loup: () => quadrupede('loup', 0.08, {
    garrot: 9, haut: 19, cou: [3, 7], pattes: [2.4, 5, -6],
    corps: s => { const p = mele('#6d7484', '#5b6172', '#7d8494'); s.boule(0, 0, -4, 3.2, 3.6, 6, p).boule(0, 1, 4, 4, 5, 5, mele('#4f5566', '#5b6172')); epines(s, [[0, 5, 5, 4], [2, 5, 3, 3], [-2, 5, 3, 3], [0, 4, -1, 2], [0, 3, -5, 2]]); },
    tete: s => { s.boule(0, 2, 2, 3.2, 3, 3.4, mele('#5b6172', '#6d7484')).boite(-1, 0, 5, 1, 1, 8, '#8f95a3').poser(0, 1, 9, C.nuit).boite(-1, -1, 5, 1, -1, 7, (x, y, z) => x && z % 2 ? C.epine : '#43303a'); for (const c of [-1, 1]) s.trait([[c * 2, 4, 1, 1], [c * 2.5, 7, 0, 0.4]], '#4f5566').poser(c * 2, 3, 5, C.rouge); },
    patte: s => s.boule(0, -1, 0, 1.7, 3, 2, '#5b6172').boite(0, -8, -1, 1, -3, 0, '#4f5566').boite(0, -9, -1, 1, -9, 1, '#3d4250'),
    queue: [1, -10, s => s.trait([[0, 0, 0, 1], [0, -3, -4, 1.6], [0, -5, -6, 0.6]], mele('#5b6172', '#4f5566'))],
  }),
  roncier: () => {
    const e = new Etre(0.085);
    e.piece('torse', 0, 6, 0, s => { s.boule(0, 3, 0, 6, 5.5, 6, (x, y, z) => hasard(x, y, z) < 0.28 ? null : mele(C.ronce, C.ronceC, '#4a5a3a')(x, y, z)); epines(s, [[4, 7, 0], [-4, 7, 1], [0, 8, -3], [2, 8, 3, 2], [-2, 6, -4]]); s.boite(-3, 2, 5, -2, 3, 6, C.rouge).boite(2, 2, 5, 3, 3, 6, C.rouge).boite(-2, -1, 5, 2, 0, 6, (x, y) => x % 2 ? C.epine : C.nuit); for (const [x, y, z] of [[5, 4, 3], [-5, 5, 2], [1, 8, 4]]) s.boule(x, y, z, 1.2, 1.2, 1.2, C.feuilleR); }, null, 'roncier');
    for (const [n, x, z] of [['avG', 3, 3], ['avD', -3, 3], ['arG', 3, -3], ['arD', -3, -3]]) e.piece(n, x, 5, z, s => s.trait([[0, 0, 0, 1], [0, -3, 1, 0.6], [0, -5, 0, 0.5]], C.boisS), null, 'roncierPatte');
    e.genre = 'quadrupede'; e.haut = 18 * 0.085; return e;
  },
  crapaud: () => {
    const e = new Etre(0.085), p = mele('#6f7a45', '#5c6a3d', '#7f8a4f');
    e.piece('torse', 0, 4, 0, s => { s.boule(0, 2, -1, 6.4, 4.6, 6.4, p).boule(0, 0, 1, 5.6, 3, 5.4, '#c3bb86').boite(-4, 1, 5, 4, 1, 6, '#43303a'); for (const c of [-1, 1]) s.boule(c * 3.5, 6, 2, 1.8, 1.9, 1.8, p).boite(Math.min(c * 3, c * 4), 6, 4, Math.max(c * 3, c * 4), 7, 4, C.feuilleJ).poser(c * 3, 6, 4, C.nuit); epines(s, [[3, 5, -3, 2], [-3, 5, -4, 2], [0, 6, -2, 3]]); }, null, 'crapaud');
    for (const [n, x, z] of [['avG', 5, 3], ['avD', -5, 3], ['arG', 5, -4], ['arD', -5, -4]]) e.piece(n, x, 4, z, s => s.boule(0, -1, 0, 1.8, 2.6, 2.4, '#5c6a3d').boite(-1, -4, 0, 1, -4, 3, '#7f8a4f'), null, 'crapaudPatte');
    e.genre = 'crapaud'; e.haut = 14 * 0.085; return e;
  },
  mere: () => {
    const e = new Etre(0.16);
    const t = e.piece('torse', 0, 2, 0, s => {
      s.boule(0, 5, 0, 8, 7, 8, mele(C.ronce, C.ronceC, '#2e252d'));
      for (let k = 0; k < 9; k++) { const a = k * 0.698; s.trait([[Math.cos(a) * 6, 3, Math.sin(a) * 6, 1.8], [Math.cos(a + 0.4) * 11, 2, Math.sin(a + 0.4) * 11, 1.4], [Math.cos(a + 0.6) * 14, -1, Math.sin(a + 0.6) * 14, 0.8]], (x, y, z) => hasard(x, y, z) < 0.12 ? C.rouge : C.ronceC); }
      s.trait([[0, 10, 0, 3], [1, 16, 0, 2.4], [0, 21, 1, 2]], mele(C.ronceC, '#4a5a3a'));
    }, null, 'mereCorps');
    e.piece('tete', 0, 22, 1, s => {
      for (let k = 0; k < 10; k++) { const a = k * 0.628; s.trait([[Math.cos(a) * 3, Math.sin(a) * 3 + 2, 0, 2], [Math.cos(a) * 7, Math.sin(a) * 7 + 2, 1, 1.8], [Math.cos(a) * 10, Math.sin(a) * 10 + 2, 3, 0.7]], mele(C.feuilleR, '#9c2c2c', '#c84a34')); }
      s.boule(0, 2, 1, 4.4, 4.4, 3, C.nuit); for (let k = 0; k < 12; k++) s.poser(Math.cos(k * 0.524) * 3.6, 2 + Math.sin(k * 0.524) * 3.6, 4, C.epine); s.boule(0, 2, 3, 1.6, 1.6, 1.4, C.feuilleJ);
    }, t, 'mereTete');
    e.genre = 'plante'; e.haut = 5.4; return e;
  },
  tentacule: () => {
    const e = new Etre(0.12);
    const a = e.piece('torse', 0, 0, 0, s => s.trait([[0, 0, 0, 2.2], [0, 7, 0, 1.8]], mele(C.ronce, C.ronceC)).poser(2, 4, 0, C.epine).poser(-2, 6, 1, C.epine), null, 'tent1');
    const b = e.piece('tete', 0, 7, 0, s => { s.trait([[0, 0, 0, 1.8], [0, 7, 1, 1.4], [0, 11, 4, 0.7]], mele(C.ronce, C.ronceC)); epines(s, [[1, 4, 0, 2], [-1, 7, 0, 2]]); s.boule(0, 11, 4, 1.4, 1.4, 1.4, C.rouge); }, a, 'tent2');
    void b; e.genre = 'plante'; e.haut = 2.4; return e;
  },
};
// Le peuple de pierre de Tholnar : blocs empilés, sève violette dans les fentes
function pierreux(id, taille, gros) {
  const e = new Etre(taille), p = mele('#59626e', '#4b535e', '#6a7480'), v = '#c39bff';
  const t = e.piece('torse', 0, 9, 0, s => { s.boite(-6, 2, -4, 6, 11, 4, (x, y, z) => Math.abs(x) === 6 && (y < 4 || y > 9) ? null : p(x, y, z)).boite(-4, -1, -3, 4, 1, 3, p); [[0, 7], [1, 8], [-1, 6], [2, 9], [-2, 5], [0, 5], [-3, 4]].forEach(([x, y]) => s.poser(x, y, 5, v)); s.boite(-6, 12, -3, -2, 12, 2, C.mousse); if (gros) for (const x of [-5, 0, 5]) s.trait([[x, 11, -3, 1.4], [x * 1.3, 18 - Math.abs(x) * 0.5, -5, 0.6]], (a, b) => b > 15 ? v : '#4b535e'); }, null, id + 'torse');
  e.piece('tete', 0, 13, 2, s => { s.boite(-3, 0, -2, 3, 5, 3, (x, y, z) => Math.abs(x) === 3 && y === 5 ? null : p(x, y, z)).boite(-2, 2, 4, -1, 3, 4, v).boite(1, 2, 4, 2, 3, 4, v); }, t, id + 'tete');
  for (const [n, c] of [['brasG', 1], ['brasD', -1]]) e.piece(n, c * 8.5, 9, 0, s => s.boule(0, 0, 0, 2.8, 2.8, 2.8, p).boite(-1, -7, -1, 1, -3, 1, p).boite(-3, -13, -3, 3, -7, 3, (x, y, z) => Math.abs(x) === 3 && Math.abs(z) === 3 ? null : y === -10 && hasard(x, z) < 0.5 ? v : p(x, y, z)), t, id + n);
  for (const [n, c] of [['jambeG', 1], ['jambeD', -1]]) e.piece(n, c * 3, 8, 0, s => s.boite(-2, -6, -2, 1, 0, 2, p).boite(-2, -8, -2, 2, -6, 3, p), null, id + n);
  e.piece('queue', 0, 0, -4, s => s.poser(0, 0, 0, p), t, id + 'queue'); e.arme = 'baton'; e.genre = 'bipede'; e.haut = 27 * taille; return e;
}
BETES.eclat = () => pierreux('eclat', 0.062, false); BETES.veilleur = () => pierreux('veilleur', 0.17, true);
// ----- Nouvelles bêtes des landes -----
BETES.corneille = () => {
  const e = new Etre(0.075), p = mele('#3a3d45', '#2c2f37', '#4a4d57');
  const t = e.piece('torse', 0, 0, 0, s => { s.boule(0, 0, 0, 3, 3, 5, p).boule(0, -1, 2, 2.4, 2.2, 3, '#8d8f94').boite(-2, 0, -9, 2, 0, -5, (x, y, z) => Math.abs(x) + z < -9 ? null : '#24262d'); epines(s, [[0, 2, -1, 2]]); for (const c of [-1, 1]) s.boite(c, -4, 0, c, -3, 0, C.corneS); }, null, 'corneille');
  e.piece('tete', 0, 2, 4, s => { s.boule(0, 1, 1, 2.2, 2.2, 2.2, p).boite(0, 0, 3, 0, 1, 6, C.corneS).poser(0, 1, 4, C.corne); for (const c of [-1, 1]) s.poser(c * 2, 2, 2, C.rouge); }, t, 'corneilleTete');
  for (const [n, c] of [['aileG', 1], ['aileD', -1]]) e.piece(n, c * 2, 1, 0, s => { for (let k = 0; k <= 11; k++) for (let z = -3; z <= 3; z++) if (z > -4 + (k > 7 ? k - 7 : 0) - (k % 3 === 0 ? 1 : 0) && z < 4 - k * 0.22) s.poser(c * k, 0, z, k > 7 ? '#24262d' : p(k, 0, z)); }, t, 'corneille' + n);
  e.genre = 'vol'; e.vol = 1.5; e.haut = 2.2; return e;
};
BETES.follet = () => {
  const e = new Etre(0.085), f = (x, y, z) => { const d = Math.hypot(x, z) + Math.abs(y) * 0.4; return d < 1.8 ? '#ffffff' : d < 3 ? '#bdf5ff' : hasard(x, y, z) < 0.6 ? '#6cc7e8' : '#3f8fc4'; };
  const t = e.piece('torse', 0, 0, 0, s => { s.boule(0, 0, 0, 3.4, 3.4, 3.4, f).trait([[0, 2, 0, 2.4], [1, 6, 0, 1.4], [0, 9, 0, 0.5]], f); for (const c of [-1, 1]) s.boite(c * 2, 0, 3, c * 2, 1, 4, C.nuit); s.boite(-1, -2, 3, 1, -2, 4, C.nuit); }, null, 'follet');
  e.piece('tete', 0, 0, 0, s => { for (let k = 0; k < 5; k++) { const a = k * 1.257; s.poser(Math.round(Math.cos(a) * 7), Math.round(Math.sin(k * 2) * 3), Math.round(Math.sin(a) * 7), '#8fe4ff'); } }, t, 'folletBraises');
  e.genre = 'vol'; e.vol = 1.1; e.haut = 2.1; return e;
};
BETES.tisseuse = () => {
  const e = new Etre(0.085), p = mele('#6b4a5e', '#573c4e', '#7d5a70');
  const t = e.piece('torse', 0, 6, 0, s => { s.boule(0, 0, 2, 3.4, 2.8, 3.6, p).boule(0, 2, -6, 5.4, 4.8, 5.4, (x, y, z) => y > 4 && hasard(x, y, z) < 0.6 ? mele('#c86fa8', '#e58fc4', C.mousseC)(x, y, z) : p(x, y, z)); s.poser(0, 2, -12, C.creme); }, null, 'tisseuse');
  e.piece('tete', 0, 0, 5, s => { s.boule(0, 0, 1, 2.4, 2.2, 2, '#573c4e'); for (const c of [-1, 1]) s.poser(c, 1, 3, C.feuilleJ).poser(c * 2, 1, 2, C.feuilleJ).poser(c, 0, 3, C.rouge).trait([[c, -1, 3, 0.5], [c, -3, 4, 0.4]], C.corne); }, t, 'tisseuseTete');
  for (let k = 0; k < 8; k++) { const c = k % 2 ? -1 : 1, z = 3.4 - (k >> 1) * 2; e.piece('p' + k, c * 2.6, 0, z, s => s.trait([[0, 0, 0, 0.8], [c * 5, 5, (z - 0.4) * 0.7, 0.6], [c * 9, -5, (z - 0.4) * 1.5, 0.4]], (x, y) => y < -3 ? C.nuit : '#573c4e'), t, 'tisseusePatte' + k); }
  e.genre = 'araignee'; e.haut = 15 * 0.085; return e;
};
BETES.epouvantail = () => {
  const e = new Etre(0.085), paille = mele('#d8b45a', '#c49a42', '#e6c878'), toile = mele('#7a5a3e', '#6a4c34', '#8a6a4c');
  const t = e.piece('torse', 0, 11, 0, s => { s.boite(0, -11, 0, 0, 10, 0, C.boisS).boule(0, 6, 0, 4.4, 5.4, 3.2, toile).boite(-4, 0, -2, 4, 2, 2, (x, y, z) => hasard(x, y, z) < 0.4 ? null : paille(x, y, z)).boite(-3, 4, 3, -1, 6, 3, C.feuilleR).boite(1, 7, 3, 2, 8, 3, '#1f6a6b'); }, null, 'epouvantail');
  e.piece('tete', 0, 12, 0, s => { s.boule(0, 3, 0, 3.6, 3.8, 3.4, mele('#c9b48a', '#b9a276')).boite(-6, 6, -5, 6, 6, 5, (x, y, z) => Math.hypot(x, z) > 6 ? null : '#5a4632').boule(0, 8, 0, 3, 3, 3, '#6a5238').boite(-3, 7, 3, 3, 7, 3, C.feuilleR); for (const c of [-1, 1]) s.boite(Math.min(c, c * 2), 3, 3, Math.max(c, c * 2), 4, 4, C.feuille); for (let x = -2; x <= 2; x++) s.poser(x, 1 - (x & 1), 3, C.nuit); }, t, 'epouvantailTete');
  for (const [n, c] of [['brasG', 1], ['brasD', -1]]) e.piece(n, c * 4.5, 9, 0, s => { s.boule(c, -1, 0, 1.8, 2, 1.8, toile).boite(0, -7, -1, c, -2, 1, toile).trait([[0, -8, 0, 1], [0, -11, 0, 0.4]], paille).trait([[0, -8, 0, 0.6], [c * 2, -11, 1, 0.4]], paille); }, t, 'epouvantail' + n);
  for (const n of ['jambeG', 'jambeD']) e.piece(n, 0, 2, 0, s => s.boite(-1, -2, -1, 1, -1, 1, n === 'jambeG' ? C.boisS : C.bois), null, 'epouvantail' + n);
  e.piece('queue', 0, 1, -2, s => s.trait([[0, 0, 0, 0.8], [0, -4, -1, 0.5]], paille), t, 'epouvantailQueue'); e.arme = 'baton'; e.genre = 'bipede'; e.haut = 32 * 0.085; return e;
};
BETES.escargot = () => {
  const e = new Etre(0.1), p = mele('#a8a07c', '#968e6c', '#b9b28e');
  const t = e.piece('torse', 0, 0, 0, s => { s.boule(0, 1, 0, 4, 2.4, 11, p).boule(0, 3, 8, 3, 3.4, 3, p); s.boule(0, 9, -2, 6.4, 8, 6.4, (x, y, z) => y > 14 ? mele(C.mousse, C.mousseC)(x, y, z) : mele(C.pierre, C.pierreS, '#9a9d96')(x, y, z)); for (let k = 0; k < 26; k++) { const a = k * 0.42, r = 0.6 + k * 0.19; for (const c of [-1, 1]) s.poser(c * 6, Math.round(9 + Math.sin(a) * r), Math.round(-2 + Math.cos(a) * r), C.seve); } }, null, 'escargot');
  e.piece('tete', 0, 5, 9, s => { s.boule(0, 1, 1, 2.4, 2.2, 2.2, p).boite(-1, -1, 3, 1, -1, 3, C.nuit); for (const c of [-1, 1]) s.trait([[c, 2, 1, 0.6], [c * 2.5, 7, 2, 0.4]], '#968e6c').boite(c * 3, 7, 2, c * 3, 8, 3, C.nuit).poser(c * 3, 8, 3, C.feuilleJ); }, t, 'escargotTete');
  e.genre = 'escargot'; e.haut = 1.9; return e;
};
/** Le Bourdon : une limace de vase logée dans la grosse cloche du clocher. */
/** Narthol : un grand bœuf devenu pierre, gercé de soif, la neige aux épaules. */
const roche = mele('#7d8288', '#6b7077', '#8e939a', '#757a80'), CORNE_PIERRE = mele('#b9b6ac', '#a5a299');
BETES.narthol = () => {
  const e = new Etre(0.15), k = 'narthol';
  const t = e.piece('torse', 0, 11, 0, s => { s.boule(0, 10, -1, 9, 8, 6.4, roche).boule(0, 3, 0, 6.4, 5.4, 5, roche); s.boite(-7, 17, -4, 7, 17, 1, (x, y, z) => hasard(x, 2, z) < 0.35 ? null : '#e8ebe9'); s.trait([[-5, 14, 5, 0.6], [-1, 9, 5.4, 0.6], [-3, 4, 5, 0.6], [1, 0, 4.6, 0.6]], '#2a2d33').trait([[4, 15, 4.6, 0.6], [2, 10, 5.4, 0.6], [5, 6, 4.6, 0.6]], '#2a2d33'); s.boule(0, 8, 5, 2, 2, 1, '#c39bff'); }, null, k);
  e.piece('tete', 0, 14, 5, s => { s.boule(0, 2, 2, 5, 5, 5, roche).boite(-3, -3, 6, 3, 2, 10, roche).boite(-2, -2, 11, 2, -1, 11, '#2a2d33'); for (const c of [-1, 1]) s.boite(c * 3 - (c > 0 ? 0 : 1), 3, 7, c * 3 + (c > 0 ? 1 : 0), 4, 7, '#c39bff').trait([[c * 5, 5, 1, 2], [c * 12, 6, 1, 1.7], [c * 17, 10, 2, 1.3], [c * 18, 17, 3, 0.8]], CORNE_PIERRE); s.boite(-3, 7, 0, 3, 7, 4, (x, y, z) => hasard(x, 4, z) < 0.3 ? null : '#e8ebe9'); s.trait([[-2, -4, 7, 1.4], [0, -10, 6, 0.8]], '#5f646b'); }, t, k + 'tete');
  for (const [n, c] of [['brasG', 1], ['brasD', -1]]) e.piece(n, c * 11, 12, 0, s => s.boule(0, 0, 0, 3.6, 3.6, 3.6, roche).boite(-2, -9, -2, 2, -3, 2, roche).boite(-3, -15, -3, 3, -9, 3, (x, y, z) => Math.abs(x) === 3 && Math.abs(z) === 3 ? null : y === -12 && hasard(x, z) < 0.4 ? '#c39bff' : roche(x, y, z)), t, k + n);
  for (const [n, c] of [['jambeG', 1], ['jambeD', -1]]) e.piece(n, c * 4, 10, 0, s => s.boite(-2, -7, -3, 2, 0, 3, roche).boite(-3, -10, -3, 3, -7, 4, mele('#4a4e55', '#3f434a')), null, k + n);
  e.piece('queue', 0, 2, -6, s => s.trait([[0, 0, 0, 0.9], [0, -7, -2, 0.6]], '#6b7077'), t, k + 'queue'); e.arme = 'baton'; e.genre = 'bipede'; e.haut = 37 * 0.15; return e;
};
BETES.bourdon = () => {
  const e = new Etre(0.2), p = mele('#5f7a6c', '#4d655c', '#718b78'), m = mele('#b9803f', '#a06c33', '#c9924c');
  const t = e.piece('torse', 0, 0, 0, s => { s.boule(0, 1, 0, 5, 2.6, 11, p).boule(0, 3, 8, 3.6, 3.8, 3.2, p); const R = [9.2, 8.8, 8, 7.4, 7, 6.7, 6.5, 6.4, 6.3, 6.2, 6.1, 6, 5.9, 5.7, 5.3, 4.5, 3]; for (let y = 0; y < 17; y++) for (let x = -10; x <= 10; x++) for (let z = -12; z <= 8; z++) { const d = Math.hypot(x, z + 2); if (d < R[y] && (d > R[y] - 2 || y === 16)) s.poser(x, y + 3, z, y === 1 || y === 11 || y === 13 ? '#e3b04b' : y < 6 && hasard(x >> 1, y >> 1, z >> 1) < 0.22 ? '#5f9a86' : y > 13 && hasard(x, 3, z) < 0.4 ? C.mousse : hasard(x, y, z) < 0.12 ? '#8a5a2c' : '#a06c33'); }
    s.boule(0, 20, -2, 2, 1.6, 2, '#a06c33'); for (let y = 5; y < 15; y++) for (const c of [0, 1]) s.poser((y % 3) + c, y, Math.round(6 - (y - 4) * 0.28), '#1a2322'); for (const x of [-7, -4, 4, 7]) s.boite(x, 11 - Math.abs(x) * 0.5 | 0, 2, x, 12 - Math.abs(x) * 0.5 | 0, 2, '#7ff0d0'); }, null, 'bourdon');
  e.piece('tete', 0, 5, 9, s => { s.boule(0, 1, 1, 3, 2.8, 2.6, p).boite(-2, -1, 3, 2, 0, 3, C.nuit); for (const c of [-1, 1]) s.trait([[c, 2, 1, 0.7], [c * 3, 8, 3, 0.5]], '#4d655c').boite(c * 3, 8, 3, c * 4, 10, 4, '#7ff0d0').poser(c * 3, 9, 5, C.nuit); }, t, 'bourdonTete');
  e.genre = 'escargot'; e.haut = 4.6; return e;
};
export const bete = nom => BETES[nom]();

/** Anime un être selon sa vitesse (cubes par seconde) et ses états : prep (0 à 1), coup, saut, mort. */
export function animer(e, dt, { vitesse = 0, prep = 0, mort = 0, temps = 0, lancer = 0, garde = 0, air = 0, roule = 0, heurt = 0, assis = 0 } = {}) {
  const p = e.p, sin = Math.sin; e.phase += dt * (e.genre === 'bipede' ? 1.5 + vitesse * 1.25 : 1.5 + vitesse * 1.5);
  const pas = Math.min(1, vitesse / 4), f = e.phase * (e.genre === 'bipede' ? 1 : 1.1); e.coup = Math.max(0, e.coup - dt * 4);
  const c = sin(e.coup * Math.PI), resp = sin(temps * 2 + e.phase * 0.05) * (1 - pas);
  e.corps.rotation.set(0, 0, 0); e.corps.position.y = 0; e.corps.scale.setScalar(1);
  if (e.genre === 'bipede') {
    const b = sin(f) * 0.85 * pas;
    p.jambeG.rotation.x = b; p.jambeD.rotation.x = -b; p.torse.position.y = p.torse.base.y + Math.abs(Math.cos(f)) * 0.1 * pas;
    const r = REPOS[e.arme], deux = e.arme === 'deuxmains' && p.baton, w = 1 - Math.min(1, lancer);
    const [ba, bt, da, de, ga, ge, inc] = geste(e, [r[0] + pas * 0.12 + c * 0.15, sin(f) * 0.08 * pas - c * 0.5 + r[1] * w, deux ? r[2] * w + resp * 0.03 - c * 1.2 - lancer * 1.6 : b * 0.35 + r[2] - c * 1.7 - prep * 0.8 - lancer * 1.6, r[3], deux ? r[4] * w - lancer * 2.2 + resp * 0.03 : -b * 0.7 - lancer * 2.2 + resp * 0.03, r[5] + lancer * 0.4, r[6] + c * -0.9], dt);
    p.torse.rotation.set(ba, bt, 0); p.brasD.rotation.set(da, 0, de); p.brasG.rotation.set(ga, 0, ge);
    p.tete.rotation.set(-0.05 - pas * 0.1 + resp * 0.04 + garde, e.geste ? -bt * 0.75 : sin(temps * 0.7) * 0.12 * (1 - pas), 0);
    if (p.baton) p.baton.rotation.x = inc - da - ba - (e.geste ? 0 : pas * 0.1);
    if (p.cape) p.cape.rotation.x = 0.06 + pas * 0.5 + sin(f * 2) * 0.05 * pas + resp * 0.03;
    p.queue.rotation.set(0.2 + pas * 0.4, 0, sin(temps * 2.3) * 0.25);
    if (assis) { // jambes devant, une main au sol
      e.corps.position.y = -(p.jambeG.base.y - 0.28) * assis; p.jambeG.rotation.x = -1.45 * assis; p.jambeD.rotation.x = -1.3 * assis; p.jambeG.rotation.z = 0.2 * assis; p.jambeD.rotation.z = -0.2 * assis; p.torse.rotation.x += -0.12 * assis; if (p.cape) p.cape.rotation.x += 0.5 * assis;
    } else p.jambeG.rotation.z = p.jambeD.rotation.z = 0;
  } else if (e.genre === 'quadrupede') {
    const b = sin(f) * 0.8 * pas, g = Math.cos(f) * 0.8 * pas;
    p.avG.rotation.x = b - c * 1.3; p.avD.rotation.x = g * 0.6 - b * 0.4; p.arG.rotation.x = -b; p.arD.rotation.x = -g * 0.6 + b * 0.4;
    p.torse.position.y = p.torse.base.y + Math.abs(sin(f)) * 0.12 * pas + resp * 0.015; p.torse.rotation.x = sin(f) * 0.05 * pas + prep * 0.22 - c * 0.2;
    if (p.tete) p.tete.rotation.set(-c * 0.5 + prep * 0.35 + resp * 0.04 + garde, sin(temps * 0.8 + e.phase * 0.02) * 0.15 * (1 - pas), 0);
    if (p.queue) p.queue.rotation.set(pas * 0.3, sin(temps * 3) * 0.3, 0);
    if (assis) { e.corps.position.y = -(p.avG.base.y - 0.25) * assis; p.avG.rotation.x = p.avD.rotation.x = -1.4 * assis; p.arG.rotation.x = p.arD.rotation.x = -1.35 * assis; } // couché, pattes devant
  } else if (e.genre === 'vol') { // toujours en l'air ; plonge en attaquant
    const plane = vitesse > 9, b = sin(temps * (6 + vitesse) + e.phase); e.corps.position.y = e.vol + sin(temps * 2.2 + e.phase * 0.1) * 0.18 + prep * 0.5 - (plane ? 0.8 : 0) - c * 0.4; p.torse.rotation.x = plane ? 0.35 : -prep * 0.5 + pas * 0.12;
    if (p.aileG) { p.aileG.rotation.z = plane ? 0.25 : b * 0.7 + 0.15; p.aileD.rotation.z = -p.aileG.rotation.z; p.tete.rotation.x = garde; } else { p.tete.rotation.y = temps * 2.4; p.torse.scale.setScalar(1 + sin(temps * 9 + e.phase) * 0.06 + prep * 0.35); }
  } else if (e.genre === 'araignee') {
    for (let k = 0; k < 8; k++) { const q = sin(f * 1.6 + (k % 2 ? 0 : Math.PI) + (k >> 1) * 1.6) * pas; p['p' + k].rotation.set(0, q * 0.35, (k % 2 ? -1 : 1) * (Math.max(0, q) * 0.35 + (k < 2 ? prep * 0.8 + c * 0.6 : 0))); } p.torse.rotation.x = -prep * 0.3 + c * 0.3; p.torse.position.y = p.torse.base.y + resp * 0.03; p.tete.rotation.x = garde;
  } else if (e.genre === 'escargot') {
    p.torse.scale.set(1, 1 + resp * 0.015 - prep * 0.12, 1 + sin(f * 2) * 0.05 * pas); p.tete.rotation.set(garde - prep * 0.5 + c * 0.8, sin(temps * 0.6) * 0.2, 0);
  } else if (e.genre === 'crapaud') {
    const s = 1 + resp * 0.03 - prep * 0.25; p.torse.scale.set(2 - s, s, 2 - s); p.torse.rotation.x = -vitesse * 0.03;
    for (const n of ['avG', 'avD', 'arG', 'arD']) p[n].rotation.x = vitesse * 0.12;
  } else {
    p.torse.rotation.set(sin(temps * 0.9 + e.phase * 0.1) * 0.05, 0, sin(temps * 1.2) * 0.05);
    p.tete.rotation.set(sin(temps * 1.4) * 0.1 - prep * 0.6 + c * 1.1, 0, sin(temps) * 0.12);
  }
  if (air && p.jambeG) { p.jambeG.rotation.x = -0.9; p.jambeD.rotation.x = 0.35; if (!e.geste) p.brasG.rotation.z = 0.8; if (p.cape) p.cape.rotation.x = 0.7 - air * 0.4; }
  if (air && p.arG) { p.avG.rotation.x = p.avD.rotation.x = -0.9; p.arG.rotation.x = p.arD.rotation.x = 0.9; p.torse.rotation.x = -air * 0.2; }
  if (roule) { const a = roule * 6.283, h = e.haut * 0.42; e.corps.scale.setScalar(1 - Math.sin(roule * Math.PI) * 0.22); e.corps.rotation.x = a; e.corps.position.set(0, h - h * Math.cos(a), -h * Math.sin(a)); } else e.corps.position.x = e.corps.position.z = 0; // une roulade tourne autour du ventre
  if (heurt > 0) { e.corps.rotation.x -= heurt * 0.32; e.corps.scale.set(1 + heurt * 0.1, 1 - heurt * 0.14, 1 + heurt * 0.1); }
  if (mort) { e.corps.rotation.z = Math.min(1, mort * 2.5) * 1.5; e.corps.position.y = mort > 0.6 ? -(mort - 0.6) * 1.5 : 0.1; }
}

// ---------- Décor ----------
const automne = [[C.feuille, '#cc5a22', '#ec8a36'], [C.feuilleJ, '#dd952c', '#f6c558'], [C.feuilleR, '#9d2f22', '#d2542f'], ['#8f9a3c', '#7a8a35', '#a9ad4a']];
const plante = (s, k) => (k > 1 ? s.reduire(k) : s).geometrie(0.42 * k, 0.16, true); // k : grosseur des cubes, pour les arbres lointains
export const DECOR = {
  arbre: (v, k = 1) => { const s = new Sculpture(), f = mele(...automne[v % 4]); s.trait([[0, 0, 0, 1], [0, 5, 0, 0.9], [v % 2 ? 1 : -1, 9, 0, 0.6]], mele(C.bois, C.boisS)).trait([[0, 5, 0, 0.5], [v % 2 ? -3 : 3, 8, 1, 0.5]], C.boisS).poser(1, 0, 1, C.boisS).poser(-1, 0, -1, C.boisS); const b = (...a) => s.boule(...a, (x, y, z) => hasard(x * 7, y * 3, z) < 0.1 ? null : f(x, y, z)); b(0, 11, 0, 4.6, 3, 4.4); b(v % 2 ? -3 : 3, 9, 1.5, 3, 2.2, 3); b(1, 13.5, -1, 3, 2.2, 3); b(v % 2 ? 2.5 : -2.5, 10, -2, 3, 2.4, 2.8); return plante(s, k); },
  pin: (v, k = 1) => { const s = new Sculpture(); s.boite(0, 0, 0, 0, 5, 0, C.boisS); for (let k = 0; k < 5; k++) { const r = 4.4 - k * 0.85; s.boule(0, 4 + k * 2.6, 0, r, 1.3, r, (x, y, z) => hasard(x, y + v, z) < 0.12 ? null : mele('#3f6150', '#345445', '#4e7358')(x, y, z)); } s.boite(0, 15, 0, 0, 17, 0, '#4e7358'); return plante(s, k); },
  saule: (v, k = 1) => { const s = new Sculpture(); s.trait([[0, 0, 0, 1.4], [1, 5, 0, 1.1], [0, 8, 1, 0.8]], mele('#5a5244', '#494236')); s.boule(0, 10, 0, 5, 2.4, 5, mele('#8b9550', '#77843f', '#a3a75c')); for (let k = 0; k < 26; k++) { const a = k * 0.2417, r = 4 + hasard(k) * 1.2, h = 3 + hasard(k, 2) * 5; s.boite(Math.round(Math.cos(a) * r), Math.round(9 - h), Math.round(Math.sin(a) * r), Math.round(Math.cos(a) * r), 9, Math.round(Math.sin(a) * r), mele('#8b9550', '#77843f')); } return plante(s, k); },
  calcine: (v, k = 1) => { const s = new Sculpture(), b = mele('#3a332e', '#2c2724', '#4a3f36'); s.trait([[0, 0, 0, 1.2], [0, 7, 1, 0.9], [v % 2 ? 1 : -1, 15, 0, 0.5]], b).trait([[0, 6, 1, 0.6], [4, 11, 2, 0.5], [5, 14, 1, 0.5]], b).trait([[0, 9, 0, 0.6], [-4, 12, -2, 0.5]], b).trait([[0, 11, 0, 0.5], [1, 14, -4, 0.5]], b); return plante(s, k); },
  // les petites plantes sont semées par milliers : gros carreaux, peu de faces
  herbe: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 3], [2, 1, 2], [-1, 1, 2], [0, -2, 1]]) s.boite(x, 0, z, x, h, z, (a, b) => b > 1 ? '#b3b04d' : '#87953f'); return s.geometrie(0.12, 0.12, true); },
  bruyere: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 4], [1, 1, 3], [-1, 1, 2], [2, -1, 2], [-2, 0, 3], [0, -2, 3], [1, 2, 2], [-1, -1, 4]]) s.boite(x, 0, z, x, h, z, (a, b) => b > h - 2 ? mele('#c86fa8', '#b2558f', '#dd92bd')(a, b, z) : '#66733f'); return s.geometrie(0.13, 0.12, true); },
  fougere: () => { const s = new Sculpture(); for (let k = 0; k < 5; k++) { const a = k * 1.257, c = Math.cos(a), d = Math.sin(a); s.poser(c, 1, d, '#a9612a').poser(c * 2, 2, d * 2, mele('#c9772f', '#b98c38')).poser(c * 3, 2, d * 3, '#c9772f').poser(c * 4, 1, d * 4, '#b98c38'); } return s.geometrie(0.14, 0.12, true); },
  caillou: () => new Sculpture().boule(0, 0, 0, 2.6, 1.9, 2, mele(C.pierre, C.pierreS, '#9a9d96')).boite(-1, 2, -1, 1, 2, 1, C.mousse).geometrie(0.17, 0.12, true),
  champi: () => new Sculpture().boite(0, 0, 0, 0, 3, 0, C.creme).boule(0, 4, 0, 2.5, 1.5, 2.5, (x, y, z) => hasard(x, y, z) < 0.2 ? C.creme : C.feuilleR).boite(4, 0, 1, 4, 1, 1, C.creme).boule(4, 2, 1, 1.4, 0.9, 1.4, C.feuilleR).geometrie(0.08),
  roseau: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 13], [2, 1, 10], [-2, 1, 11], [1, -2, 8]]) s.boite(x, 0, z, x, h, z, '#8a8a48').boite(x, h - 1, z, x, h + 2, z, C.cuir); return s.geometrie(0.09); },
  rocher: (v, k = 1) => { const s = new Sculpture(); s.boule(0, 5, 0, 7, 7, 6.5, mele(C.pierre, C.pierreS, '#7b807c')).boule(4, 3, 3, 4.5, 4, 4, mele(C.pierre, C.pierreS)); for (let x = -4; x < 4; x++) for (let z = -4; z < 4; z++) if (hasard(x, 1, z) < 0.6) s.poser(x, 12, z, C.mousse); for (let k = 0; k < 9; k++) s.poser(Math.round(k * 0.7) - 3, 9 - k, 6, C.nuit); return (k > 1 ? s.reduire(k) : s).geometrie(0.2 * k, 0.18); },
  menhir: () => { const s = new Sculpture(); s.boite(-3, 0, -2, 3, 14, 1, (x, y, z) => (Math.abs(x) === 3 && y > 11) || y > 13 && x < 0 ? null : mele(C.pierre, C.pierreS, '#9a9d96')(x, y, z)); [[0, 11], [-1, 10], [1, 10], [-2, 9], [2, 9], [0, 8], [0, 7], [-1, 5], [1, 5], [0, 4], [0, 6]].forEach(([x, y]) => s.poser(x, y, 2, C.seve)); s.boite(-4, 0, -3, 4, 0, 2, C.mousse); return s.geometrie(0.17, 0.18); },
  hutte: (v) => { const s = new Sculpture(); for (let y = 0; y < 8; y++) s.boule(0, y, 0, 9, 0.9, 9, (x, yy, z) => Math.hypot(x, z) < 7.6 ? null : mele(C.pierre, '#a39c8a', C.pierreS)(x, yy, z)); s.boite(-2, 0, 7, 2, 6, 9, (x, y) => Math.abs(x) === 2 || y === 6 ? C.bois : C.nuit).boite(-1, 5, 7, 1, 5, 9, C.sarcelle); for (let y = 0; y < 11; y++) { const r = 11.5 - y * 1.02; s.boule(0, 7 + y, 0, r, 0.9, r, (x, yy, z) => Math.hypot(x, z) < r - 2.4 ? null : hasard(x, yy, z) < 0.09 ? '#c86fa8' : mele('#a98247', '#94703b', '#bb9455')(x, yy, z)); } s.trait([[-1, 18, 0, 1], [-6, 19, 0, 1], [-8, 23, 0, 0.5]], C.corne).trait([[1, 18, 0, 1], [6, 19, 0, 1], [8, 23, 0, 0.5]], C.corne).boule(0, 18, 0, 2, 2, 2, C.bois); for (let k = 0; k < 3; k++) s.boite(-7 + k * 7 - (v ? 1 : 0), 4, 9, -6 + k * 7 - (v ? 1 : 0), 5, 9, k === 1 ? null : C.feuilleJ); return s.geometrie(0.32, 0.16); },
  feu: () => new Sculpture().trait([[-4, 0, 0, 0.8], [4, 1, 0, 0.8]], C.bois).trait([[0, 0, -4, 0.8], [0, 1, 4, 0.8]], C.boisS).boule(0, 2, 0, 2, 3, 2, C.feuilleJ).boule(0, 3, 0, 1.4, 3.6, 1.4, C.feuille).geometrie(0.12),
  foyer: () => { const s = new Sculpture(); for (let k = 0; k < 14; k++) s.boule(Math.cos(k * 0.449) * 8, 0, Math.sin(k * 0.449) * 8, 1.6, 1.5, 1.6, mele(C.pierre, C.pierreS)); return s.geometrie(0.12); },
  enclume: () => new Sculpture().boite(-3, 0, -2, 3, 3, 2, C.bois).boite(-1, 4, -1, 1, 5, 1, C.pierreS).boite(-4, 6, -2, 4, 8, 2, '#5b6066').boite(5, 7, -1, 7, 8, 1, '#5b6066').geometrie(0.12),
  chaudron: () => new Sculpture().boule(0, 4, 0, 5, 4.4, 5, (x, y, z) => y > 6 ? (Math.hypot(x, z) > 3.6 ? '#4a4d52' : C.seve) : '#4a4d52').boite(-4, 0, -4, -4, 2, -4, C.nuit).boite(4, 0, 4, 4, 2, 4, C.nuit).boite(-4, 0, 4, -4, 2, 4, C.nuit).boite(4, 0, -4, 4, 2, -4, C.nuit).geometrie(0.12),
  coffre: () => new Sculpture().boite(-5, 0, -3, 5, 6, 3, (x, y, z) => x === -5 || x === 5 || y === 4 || x === 0 ? C.or : C.bois).boite(-1, 3, 4, 1, 4, 4, C.nuit).geometrie(0.1),
  coffreOuvert: () => new Sculpture().boite(-5, 0, -3, 5, 4, 3, (x, y, z) => y === 4 && Math.abs(x) < 5 && Math.abs(z) < 3 ? C.nuit : x === -5 || x === 5 || y === 4 ? C.or : C.bois).boite(-5, 5, -5, 5, 9, -4, (x) => Math.abs(x) === 5 ? C.or : C.bois).geometrie(0.1),
  fleur: () => { const s = new Sculpture(); s.boite(0, 0, 0, 0, 5, 0, C.mousse).poser(1, 2, 0, C.mousseC).poser(-1, 3, 0, C.mousseC); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.poser(x, 6, z, '#bff7e6').poser(x * 2, 7, z * 2, C.seve); s.boite(0, 6, 0, 0, 7, 0, '#fff3b8'); return s.geometrie(0.1); },
  baie: () => { const s = new Sculpture(); s.boule(0, 3, 0, 5, 3.6, 5, mele('#5d7a3a', '#4d6a33', '#6f8a42')); for (let k = 0; k < 14; k++) s.poser(Math.round(Math.cos(k * 1.3) * 4.4), 2 + Math.round(hasard(k) * 4), Math.round(Math.sin(k * 1.3) * 4.4), C.rouge); return s.geometrie(0.1); },
  ronces: (v) => { const s = new Sculpture(); for (let k = 0; k < 5; k++) { const a = k + v, h = 7 + hasard(k, v) * 7; s.trait([[Math.cos(a) * 5, -1, Math.sin(a) * 4, 1.3], [Math.cos(a + 1) * 3, h * 0.7, Math.sin(a + 1) * 4, 1.1], [Math.cos(a + 2) * 6, h, Math.sin(a + 2) * 3, 0.8], [Math.cos(a + 2.7) * 7, h * 0.4, Math.sin(a + 2.7) * 4, 0.6]], (x, y, z) => hasard(x, y, z) < 0.1 ? C.rouge : mele(C.ronce, C.ronceC)(x, y, z)); } return s.geometrie(0.2, 0.18); },
  source: () => { const s = new Sculpture(); for (let y = 0; y < 4; y++) s.boule(0, y, 0, 13, 0.9, 13, (x, yy, z) => Math.hypot(x, z) < 10.5 ? null : mele(C.pierre, C.pierreS, '#9a9d96')(x, yy, z)); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.3; s.boite(Math.round(Math.cos(a) * 12) - 1, 3, Math.round(Math.sin(a) * 12) - 1, Math.round(Math.cos(a) * 12) + 1, 9 + (k % 3) * 2, Math.round(Math.sin(a) * 12) + 1, mele(C.pierre, C.pierreS)); } return s.geometrie(0.17, 0.18); },
  souche: () => { const s = new Sculpture(); s.boule(0, 2, 0, 5, 4, 5, mele(C.bois, C.boisS)).boite(-3, 6, -3, 3, 6, 3, (x, y, z) => Math.hypot(x, z) < 3.6 ? (Math.round(Math.hypot(x, z)) % 2 ? '#c79b62' : '#a77b46') : null); for (let k = 0; k < 6; k++) s.trait([[Math.cos(k) * 4, 1, Math.sin(k) * 4, 1], [Math.cos(k) * 8, 0, Math.sin(k) * 8, 0.6]], C.boisS); s.poser(0, 7, 0, C.seve).poser(1, 7, 1, C.seve); return s.geometrie(0.14); },
  // ----- Villages et donjon des grandes landes -----
  longue: (v) => { const s = new Sculpture(), m = mele(C.pierre, '#a39c8a', C.pierreS), t = mele('#a98247', '#94703b', '#bb9455'); s.boite(-13, 0, -7, 13, 7, 7, (x, y, z) => Math.abs(x) < 12 && Math.abs(z) < 6 ? null : y > 2 && (x % 6 === 0 || y === 7) ? C.bois : y > 2 ? '#d8c9a2' : m(x, y, z)).boite(-2, 0, 7, 2, 5, 8, (x, y) => Math.abs(x) === 2 || y === 5 ? C.bois : C.nuit); for (let k = 0; k < 10; k++) s.boite(-15, 8 + k, -9 + k, 15, 8 + k, 9 - k, (x, y, z) => Math.abs(z) < 7 - k ? null : hasard(x, y, z) < 0.08 ? '#c86fa8' : t(x, y, z)); for (const c of [-1, 1]) { s.boite(c * 13, 8, -7, c * 13, 16, 7, (x, y, z) => Math.abs(z) > 16 - y ? null : '#d8c9a2').trait([[c * 15, 17, 0, 1], [c * 17, 20, 0, 0.8], [c * 16, 23, 0, 0.5]], C.corne); for (const x of [6, 9]) s.boite(c * x, 4, 7, c * x, 5, 8, C.feuilleJ); } if (v) s.boite(7, 14, -5, 9, 20, -3, m); return s.geometrie(0.32, 0.16); },
  paille: (v) => { const s = new Sculpture(), t = mele('#8f9a78', '#7c8a6a', '#a3ab86'); for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) s.boite(x, 0, z, x, 11, z, C.boisS); s.boite(-7, 2, -7, 7, 2, 9, mele(C.bois, '#7d5738')).boite(-6, 3, -6, 6, 8, 6, (x, y, z) => Math.abs(x) < 5 && Math.abs(z) < 5 ? null : (x + y) % 4 === 0 ? '#8a6a48' : '#a98a5c').boite(-1, 3, 6, 1, 7, 7, C.nuit).boite(3, 5, 6, 4, 6, 7, C.feuilleJ).boite(-1, 0, 10, 1, 1, 11, C.bois); for (let k = 0; k < 9; k++) { const r = 10 - k; s.boite(-r, 9 + k, -r, r, 9 + k, r, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) < r - 2 || k === 0 && hasard(x, 1, z) < 0.3 ? null : t(x, y, z)); } if (v) s.trait([[-8, 3, 7, 0.5], [-8, 10, 7, 0.5]], C.bois).boite(-9, 8, 7, -8, 9, 8, '#4a7fa3'); return s.geometrie(0.32, 0.16); },
  puits: () => { const s = new Sculpture(); for (let y = 0; y < 5; y++) s.boule(0, y, 0, 6, 0.9, 6, (x, yy, z) => Math.hypot(x, z) < 4.4 ? null : mele(C.pierre, C.pierreS, '#9a9d96')(x, yy, z)); s.boite(-4, 2, -4, 4, 2, 4, (x, y, z) => Math.hypot(x, z) < 4.5 ? '#2f8583' : null); for (const x of [-6, 6]) s.boite(x, 0, 0, x, 14, 0, C.bois); s.boite(-6, 12, 0, 6, 12, 0, C.boisS).boite(0, 6, 0, 0, 11, 0, C.creme).boite(-1, 4, -1, 1, 6, 1, C.bois); for (let k = 0; k < 4; k++) s.boite(-8, 14 + k, -4 + k, 8, 14 + k, 4 - k, mele('#a98247', '#94703b')); return s.geometrie(0.2, 0.16); },
  etal: (v) => { const s = new Sculpture(), c = [[C.feuilleR, C.creme], [C.sarcelle, C.creme], [C.feuilleJ, '#8a5c38']][v % 3]; for (const [x, z] of [[-7, -4], [7, -4], [-7, 4], [7, 4]]) s.boite(x, 0, z, x, 12, z, C.bois); s.boite(-7, 4, -1, 7, 4, 4, C.bois); for (let k = 0; k < 6; k++) s.boite(-8, 12 + (k >> 1), 5 - k * 2, 8, 12 + (k >> 1), 6 - k * 2, x => c[(x + 40) >> 1 & 1]); for (let x = -6; x <= 5; x += 3) s.boite(x, 5, 0, x + 1, 6, 2, [C.feuille, C.mousseC, C.feuilleJ, C.rouge][(x + 6) / 3]); return s.geometrie(0.21, 0.14); },
  lanterne: () => new Sculpture().boite(0, 0, 0, 0, 13, 0, C.boisS).boite(0, 13, 0, 3, 13, 0, C.bois).boite(2, 9, -1, 4, 11, 1, '#ffcf6a').boite(2, 12, -1, 4, 12, 1, C.nuit).boite(2, 8, -1, 4, 8, 1, C.nuit).geometrie(0.19, 0.08),
  pieux: (v) => { const s = new Sculpture(); for (let x = -4; x <= 4; x += 2) { const h = 11 + Math.floor(hasard(x, v) * 4); s.boite(x, 0, 0, x + 1, h, 1, mele(C.bois, C.boisS)).boite(x, h + 1, 0, x, h + 2, 0, '#a77b46'); } s.boite(-5, 7, -1, 5, 7, -1, C.cuir); return s.geometrie(0.21, 0.16); },
  sechoir: () => { const s = new Sculpture(); for (const x of [-7, 7]) s.boite(x, 0, 0, x, 11, 0, C.bois); s.boite(-8, 11, 0, 8, 11, 0, C.boisS).boite(-7, 7, 0, 7, 7, 0, C.boisS); for (let x = -5; x <= 5; x += 2) s.boite(x, 8, 0, x, 10, 0, x % 4 ? '#9fb4b8' : '#c98a6a').boite(x, 4, 0, x, 6, 0, x % 4 ? '#c98a6a' : '#9fb4b8'); return s.geometrie(0.18, 0.14); },
  barque: () => { const s = new Sculpture(); for (let z = -11; z <= 11; z++) { const w = Math.round(4.6 * Math.sqrt(1 - (z / 12) ** 2)); s.boite(-w, 0, z, w, 0, z, C.boisS).boite(-w - 1, 1, z, -w - 1, 3, z, C.bois).boite(w + 1, 1, z, w + 1, 3, z, C.bois); if (z % 7 === 0) s.boite(-w, 2, z, w, 2, z, '#a77b46'); } s.trait([[-6, 4, -6, 0.5], [6, 4, 7, 0.5]], '#a77b46'); return s.geometrie(0.17, 0.16); },
  moulin: () => { const s = new Sculpture(); for (let y = 0; y < 26; y++) { const r = 9 - y * 0.13; s.boule(0, y, 0, r, 0.9, r, (x, yy, z) => Math.hypot(x, z) < r - 1.7 ? null : yy < 4 ? mele(C.pierre, C.pierreS)(x, yy, z) : (yy - 4) % 9 === 0 ? C.bois : mele('#d8c9a2', '#cbbb92')(x, yy, z)); } s.boite(-2, 0, 6, 2, 6, 9, (x, y) => Math.abs(x) === 2 || y === 6 ? C.bois : C.nuit).boite(-1, 14, 6, 1, 16, 8, C.feuilleJ); for (let k = 0; k < 8; k++) s.boule(0, 26 + k, 0, 8 - k, 0.9, 8 - k, mele('#8f4722', '#7c3d1e', '#a4532a')); s.boite(-1, 23, 6, 1, 25, 10, C.boisS); return s.geometrie(0.36, 0.16); },
  ailes: () => { const s = new Sculpture(); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let k = 0; k < 19; k++) { s.poser(a * k, b * k, 0, C.boisS); if (k > 4) for (let q = 1; q < 5; q++) s.poser(a * k - b * q, b * k + a * q, 0, k % 4 === 0 || q === 4 ? C.bois : C.creme); } s.boite(-1, -1, 0, 1, 1, 1, C.bois); return s.geometrie(0.36, 0.12); },
  porte: () => { const s = new Sculpture(), p = mele('#59626e', '#4b535e', '#6a7480'); s.boule(0, 0, -9, 23, 19, 12, (x, y, z) => y < 0 || Math.abs(x) < 6 && y < 14 && z > -6 ? null : y > 14 || hasard(x, y, z) < 0.12 ? mele(C.mousse, C.mousseC)(x, y, z) : p(x, y, z)); s.boite(-9, 0, -1, -6, 15, 4, p).boite(6, 0, -1, 9, 15, 4, p).boite(-11, 16, -2, 11, 20, 5, p).boite(-5, 0, -2, 5, 15, -2, C.nuit).boite(-5, 0, 0, 5, 0, 5, C.pierreS); [[0, 18], [-1, 19], [1, 19], [-2, 18], [2, 18], [0, 17], [-7, 9], [-7, 8], [7, 9], [7, 8], [-7, 5], [7, 5]].forEach(([x, y]) => s.poser(x, y, Math.abs(x) > 5 ? 5 : 6, '#c39bff')); return s.geometrie(0.3, 0.18); },
  bourse: () => { const s = new Sculpture(); s.boule(0, 3, 0, 4.4, 3.8, 4.4, mele('#8a5c38', '#7a4f30')).boite(-1, 6, -1, 1, 8, 1, '#8a5c38').boite(-2, 6, -2, 2, 6, 2, C.or).boule(3, 1, 4, 1.4, 1.4, 1.4, '#c98a3a').boule(-3, 1, 4, 1.4, 1.4, 1.4, '#c98a3a').poser(3, 2, 4, C.boisS).poser(-3, 2, 4, C.boisS); return s.geometrie(0.085, 0.06); },
  ballot: () => { const s = new Sculpture(); s.boite(-6, 0, -4, 6, 6, 4, (x, y, z) => (Math.abs(x) === 6) + (y === 6 || y === 0) + (Math.abs(z) === 4) > 1 ? null : Math.abs(x) === 3 || z === 0 && y === 6 ? C.cuir : mele('#c9b48a', '#b9a276')(x, y, z)).boite(-1, 7, -1, 1, 8, 1, C.or); return s.geometrie(0.085, 0.06); },
  // ----- Embuscades -----
  roue: () => { const s = new Sculpture(); for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x, z); if (d < 6.5 && (d > 4.8 || d < 1.6 || x === 0 || z === 0)) s.poser(x, Math.round(x * 0.18 + 1), z, d > 5.6 ? '#5a5d60' : d < 1.6 ? C.boisS : C.bois); } return s.geometrie(0.17, 0.12); },
  chariot: () => { // penché : la roue avant droite manque
    const s = new Sculpture(), p = (x, z) => Math.round((x < 0 ? 0 : -x * 0.32) + (z > 0 ? -z * 0.1 : 0)), b = mele(C.bois, '#7d5738', C.boisS), toile = mele('#e2d3ad', '#d3c296', '#ecdfbe');
    for (let z = -13; z <= 13; z++) for (let x = -7; x <= 7; x++) { const y = 7 + p(x, z); s.poser(x, y, z, z % 5 === 0 ? C.boisS : b(x, y, z)); if (Math.abs(x) === 7 || Math.abs(z) === 13) s.boite(x, y + 1, z, x, y + 4, z, z % 6 === 0 ? C.boisS : b); }
    for (let z = -12; z <= 5; z++) for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI, x = Math.round(Math.cos(a) * 7), y = Math.round(11 + Math.sin(a) * 9) + p(x, z); if (hasard(x, y, z >> 1) > 0.07) s.poser(x, y, z, (z + 12) % 6 === 0 ? '#a2855a' : toile(x, y, z)); }
    const roue = (x, z) => { for (let a = -5; a <= 5; a++) for (let c = -5; c <= 5; c++) { const d = Math.hypot(a, c); if (d < 5.5 && (d > 3.9 || d < 1.3 || a === 0 || c === 0)) s.poser(x, 5 + c, z + a, d > 4.7 ? '#5a5d60' : C.boisS); } }; roue(-9, -8); roue(-9, 8); roue(9, -8);
    s.trait([[-3, 5, 13, 0.7], [-3, 1, 23, 0.7]], C.bois).trait([[3, 4, 13, 0.7], [3, 1, 23, 0.7]], C.bois).boite(-4, 1, 23, 4, 1, 23, C.boisS); for (const [x, z] of [[-3, 9], [1, 8]]) s.boule(x, 10, z, 2.4, 3, 2.4, '#b99b63'); return s.geometrie(0.19, 0.16); },
  caisse: () => { const s = new Sculpture(); s.boite(-4, 0, -4, 4, 7, 4, (x, y, z) => { const n = (Math.abs(x) === 4) + (Math.abs(z) === 4) + (y === 0 || y === 7); return n > 1 ? C.boisS : y % 2 ? '#a77b46' : '#94693a'; }).boite(-2, 3, 5, 2, 4, 5, C.cuir); return s.geometrie(0.12, 0.1); },
  pommes: () => { const s = new Sculpture(); for (let k = 0; k < 12; k++) { const x = Math.round((hasard(k, 1) - 0.5) * 15), z = Math.round((hasard(k, 2) - 0.5) * 15), c = k % 3 ? C.rouge : C.feuilleJ; s.boite(x, 0, z, x + 1, 1, z + 1, c).poser(x, 2, z, C.boisS); } return s.geometrie(0.1, 0.1); },
  tronc: () => { const s = new Sculpture(); s.trait([[0, 3, -17, 3.4], [0, 3, 0, 3], [1, 3, 17, 2.2]], (x, y, z) => y > 5 && hasard(x, 2, z) < 0.55 ? C.mousse : mele(C.bois, C.boisS)(x, y, z)); s.trait([[0, 5, 4, 1.2], [5, 9, 9, 0.6]], C.boisS).trait([[0, 5, -4, 1], [-5, 10, -1, 0.5]], C.boisS); for (let k = 0; k < 7; k++) s.trait([[0, 3, -17, 1.4], [Math.cos(k * 0.9) * 7, 3 + Math.sin(k * 0.9) * 6, -21, 0.6]], C.boisS); s.boule(4, 9, 14, 4, 3, 4, (x, y, z) => hasard(x, y, z) < 0.55 ? null : C.feuilleR); return s.geometrie(0.2, 0.16); },
  tente: () => { const s = new Sculpture(), t = mele('#8c5a4a', '#7a4c3e', '#9c6856'); for (let y = 0; y <= 13; y++) { const w = Math.round((13 - y) * 0.75); for (let z = -9; z <= 9; z++) for (const c of [-1, 1]) if (!(z > 3 && c > 0 && y < 9 && hasard(y >> 1, z) < 0.5)) s.poser(c * w, y, z, z % 6 === 0 ? '#d3c296' : t(w, y, z)); s.boite(-w, y, -9, w, y, -9, t); } s.boite(0, 0, 9, 0, 15, 9, C.bois).boite(0, 0, -10, 0, 15, -10, C.bois).boite(0, 13, -9, 0, 13, 9, C.boisS).boite(-4, 0, -6, 3, 1, 4, '#4a7fa3'); return s.geometrie(0.21, 0.16); },
  torche: () => new Sculpture().boite(0, 0, 0, 0, 5, 0, C.bois).boite(-1, 5, -1, 1, 6, 1, '#4a4d52').boule(0, 8, 0, 1.5, 2.2, 1.5, '#b58cff').boite(0, 9, 0, 0, 11, 0, '#e6d8ff').geometrie(0.14, 0.05),
  pilier: () => { const s = new Sculpture(), p = mele('#59626e', '#4b535e', '#6a7480'); s.boite(-3, 0, -3, 3, 1, 3, p).boite(-2, 2, -2, 2, 15, 2, (x, y, z) => y === 9 && (Math.abs(x) === 2 || Math.abs(z) === 2) ? '#7f6aa8' : p(x, y, z)).boite(-3, 16, -3, 3, 17, 3, p); return s.geometrie(0.3, 0.16); },
  grille: () => { const s = new Sculpture(); for (let x = -9; x <= 9; x += 3) s.boite(x, 0, 0, x, 17, 0, '#3a3f48').poser(x, 18, 0, '#c39bff'); for (const y of [4, 10, 15]) s.boite(-9, y, 0, 9, y, 0, '#4a505b'); return s.geometrie(0.22, 0.12); },
  stele: (v) => { const s = new Sculpture(), c = v ? '#d9bcff' : '#3f4753'; s.boite(-4, 0, -4, 4, 1, 4, '#4b535e').boite(-3, 2, -3, 3, 3, 3, '#59626e').trait([[0, 4, 0, 2.6], [0, 9, 0, 2.2], [0, 14, 0, 0.8]], v ? mele('#c39bff', '#e6d8ff', '#a87ff0') : mele(c, '#4b535e')); return s.geometrie(0.18, 0.1); },
  // ----- Amers et petits lieux des grandes landes : gros cubes, vus de loin -----
  amer_dent: () => { const s = new Sculpture(), p = mele('#7b807c', '#6a6f70', '#8b8f8a', '#767c7a'); s.trait([[0, -2, 0, 8], [2, 14, 1, 6.6], [6, 30, 2, 4.6], [12, 44, 2, 1.6]], (x, y, z) => hasard(x, y >> 1, z) < 0.05 ? C.mousse : (y + x) % 9 === 0 ? '#5d6263' : p(x, y, z)); for (let k = 0; k < 9; k++) s.boule(Math.cos(k * 0.7) * 9, 0, Math.sin(k * 0.7) * 9, 2.4 + k % 3, 2, 2.4, mele(C.mousse, '#6a6f70')); for (let k = 0; k < 5; k++) s.boite(-5 + k, 10 + k * 4, 6, 1 + k, 11 + k * 4, 9, C.nuit); return s.geometrie(0.52, 0.18); },
  amer_roi: () => { const s = new Sculpture(), b = mele('#6d4a30', '#5a3c28', '#7d5738'), f = mele('#e0702a', '#cc5a22', '#f0ad3a', '#b93a26', '#ec8a36'); s.trait([[0, -2, 0, 8], [0, 6, 0, 6], [1, 22, 0, 5]], b); for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.2; s.trait([[Math.cos(a) * 5, 5, Math.sin(a) * 5, 2.4], [Math.cos(a) * 10, 0, Math.sin(a) * 10, 1.4]], b); } for (let k = 0; k < 7; k++) { const a = k * 0.9, h = 20 + k % 3 * 4, x = Math.cos(a) * 17, z = Math.sin(a) * 17; s.trait([[0, h, 0, 2.4], [x * 0.6, h + 6, z * 0.6, 1.7], [x, h + 9, z, 1]], b); s.boule(x, h + 12, z, 8.5, 5, 8.5, (a, c, d) => hasard(a, c * 5, d) < 0.14 ? null : f(a, c, d)); } s.boule(0, 38, 0, 12, 7, 12, (a, c, d) => hasard(a, c * 5, d) < 0.14 ? null : f(a, c, d)); s.boite(-2, 1, 6, 2, 8, 8, (x, y) => Math.abs(x) === 2 || y === 8 ? C.boisS : C.nuit); return s.geometrie(0.52, 0.18, true); },
  amer_fourche: () => { const s = new Sculpture(), b = mele('#5a3c28', '#6d4a30', '#4e3423'), j = mele('#f0ad3a', '#dd952c', '#f6c558'), r = mele('#b93a26', '#9d2f22', '#d2542f'); s.trait([[0, -2, 0, 6], [0, 9, 0, 4.6]], b).trait([[0, 8, 0, 3.6], [-9, 22, 1, 2.6], [-12, 36, 0, 1.6]], b).trait([[0, 8, 0, 3.6], [9, 21, -1, 2.6], [13, 34, 0, 1.6]], b); for (const [x, y, z, q] of [[-13, 38, 0, 8], [-9, 32, 5, 5], [-17, 33, -3, 5]]) s.boule(x, y, z, q, q * 0.7, q, (a, c, d) => hasard(a, c * 5, d) < 0.14 ? null : j(a, c, d)); for (const [x, y, z, q] of [[14, 36, 0, 8], [10, 31, -5, 5], [18, 31, 3, 5]]) s.boule(x, y, z, q, q * 0.7, q, (a, c, d) => hasard(a, c * 5, d) < 0.14 ? null : r(a, c, d)); for (let k = -6; k <= 6; k++) s.boite(k, 22 - Math.round((36 - k * k) / 9), 0, k, 22 - Math.round((36 - k * k) / 9), 0, k % 2 ? C.creme : C.sarcelle); return s.geometrie(0.5, 0.18, true); },
  amer_phare: () => { const s = new Sculpture(), m = mele('#d8c9a2', '#cbbb92', '#c2b28a'); for (let y = 0; y < 42; y++) { const r = 8 - y * 0.085; s.boule(0, y, 0, r, 0.9, r, (x, yy, z) => Math.hypot(x, z) < r - 1.7 ? null : yy < 6 ? mele(C.pierre, C.pierreS)(x, yy, z) : (yy / 8 | 0) % 2 ? mele('#8f4722', '#a4532a')(x, yy, z) : m(x, yy, z)); } s.boite(-2, 0, 6, 2, 7, 8, (x, y) => Math.abs(x) === 2 || y === 7 ? C.bois : C.nuit); s.boule(0, 42, 0, 7, 0.9, 7, C.boisS).boule(0, 46, 0, 3, 3.4, 3, '#ffcf6a'); for (let k = 0; k < 8; k++) { const a = k * 0.785; s.boite(Math.round(Math.cos(a) * 5), 43, Math.round(Math.sin(a) * 5), Math.round(Math.cos(a) * 5), 50, Math.round(Math.sin(a) * 5), C.nuit); } for (let k = 0; k < 6; k++) s.boule(0, 50 + k, 0, 6.5 - k, 0.9, 6.5 - k, mele('#1f6a6b', '#2f8a86')); return s.geometrie(0.5, 0.16); },
  amer_meuleau: () => { const s = new Sculpture(), t = mele('#4a3f36', '#3a332e', '#5a4c3e', '#443a30'); s.boule(0, 0, 0, 12, 15, 12, (x, y, z) => y < 0 ? null : hasard(x, y, z) < 0.06 ? C.mousse : (y % 5 === 0) ? '#6b4a35' : t(x, y, z)); s.boule(0, 15, 0, 3, 1.6, 3, '#e0702a'); for (let k = 0; k < 5; k++) { const a = k * 1.257; s.boite(Math.round(Math.cos(a) * 10), 3, Math.round(Math.sin(a) * 10), Math.round(Math.cos(a) * 12), 4, Math.round(Math.sin(a) * 12), '#f0ad3a').trait([[Math.cos(a + 0.5) * 13, 0, Math.sin(a + 0.5) * 13, 0.8], [Math.cos(a + 0.5) * 4, 17, Math.sin(a + 0.5) * 4, 0.5]], C.boisS); } for (let k = 0; k < 9; k++) s.boule(Math.sin(k * 0.8) * 2 + k * 0.8, 20 + k * 4, Math.cos(k) * 1.6, 2 + k * 0.32, 1.8, 2 + k * 0.32, (x, y, z) => hasard(x, y, z) < 0.45 ? null : mele('#a7a49a', '#bdbab0')(x, y, z)); return s.geometrie(0.52, 0.16, true); },
  amer_cloche: () => { const s = new Sculpture(), p = mele('#7c8a6a', '#6a7560', '#8a8f7c'), i = y => Math.round(y * 0.16); for (let y = 0; y < 38; y++) s.boite(-5 + i(y), y, -5, 5 + i(y), y, 5, (x, yy, z) => { const X = x - i(yy); if (Math.abs(X) < 4 && Math.abs(z) < 4) return null; if (yy > 24 && yy < 34 && (Math.abs(X) < 3 || Math.abs(z) < 3)) return null; return yy < 9 && hasard(x, yy, z) < 0.5 ? C.mousse : p(x, yy, z); }); for (let k = 0; k < 9; k++) s.boite(-6 + k * 0.7 + i(38) | 0, 38 + k, -6 + k * 0.7 | 0, 6 - k * 0.7 + i(38) | 0, 38 + k, 6 - k * 0.7 | 0, mele('#4a5a5a', '#3f4d50')); s.boule(i(28), 28, 0, 2.6, 3, 2.6, '#b9803f').boule(i(25), 26, 0, 3.2, 0.9, 3.2, C.or); s.boite(-14, 0, -3, -7, 4, 6, (x, y, z) => hasard(x, y, z) < 0.3 ? null : p(x, y, z)); return s.geometrie(0.46, 0.18); },
  amer_colosse: () => { const s = new Sculpture(), t = mele('#d0a95c', '#b98f45', '#e0bf74'), h = mele('#7a4c3e', '#8c5a4a', '#6b4035'); s.boite(-1, 0, -1, 1, 30, 1, C.boisS).boite(-22, 27, -1, 22, 29, 0, C.bois); s.boule(0, 24, 0, 7, 9, 5, h).boule(0, 13, 0, 5, 5, 4, t); for (const c of [-1, 1]) { s.trait([[c * 6, 28, 0, 3], [c * 17, 28, 0, 2.2]], h).boule(c * 20, 27, 0, 3, 3, 2, t); for (let k = 0; k < 8; k++) s.boite(c * (17 + k % 5), 20 - k % 4, k % 3 - 1, c * (17 + k % 5), 26, k % 3 - 1, t); } s.boule(0, 38, 0, 5.5, 5.5, 5, mele('#c9b48a', '#b9a276')); for (const c of [-1, 1]) s.boite(c * 2 - (c > 0 ? 0 : 1), 38, 5, c * 2 + (c > 0 ? 1 : 0), 40, 5, C.nuit).trait([[c * 5, 42, 0, 1.3], [c * 11, 44, 0, 1], [c * 13, 50, 0, 0.6]], C.corne); for (let x = -3; x <= 3; x++) s.poser(x, 35 + Math.abs(x) % 2, 5, C.nuit); s.boule(0, 43, 0, 9, 0.9, 8, C.cuir).boule(0, 45, 0, 5, 3, 5, C.cuir); return s.geometrie(0.52, 0.16); },
  amer_os: () => { const s = new Sculpture(), o = mele('#e6dcc0', '#d6caa9', '#f0e8d2', '#c9bd9c'); s.trait([[0, 1, -26, 1.6], [0, 3, 0, 2.2], [0, 1, 26, 1.4]], o); for (let k = 0; k < 7; k++) { const z = -21 + k * 7, h = 22 - Math.abs(k - 3) * 3.4; for (const c of [-1, 1]) if (!(k === 5 && c > 0)) s.trait([[0, 2, z, 1.6], [c * h * 0.55, h * 0.45, z, 1.4], [c * h * 0.5, h, z + 1, 1.1], [c * h * 0.16, h * 1.25, z + 2, 0.6]], o); } s.boule(0, 5, 33, 6, 5, 7, (x, y, z) => Math.abs(Math.abs(x) - 3) < 1.6 && y > 4 && y < 8 && z > 34 ? C.nuit : o(x, y, z)); for (const c of [-1, 1]) s.trait([[c * 5, 8, 31, 1.7], [c * 13, 12, 30, 1.2], [c * 16, 20, 33, 0.6]], C.corne); return s.geometrie(0.42, 0.16); },
  amer_arche: () => { const s = new Sculpture(), p = mele('#6a7480', '#59626e', '#7b8590', '#6f7a72'); for (const c of [-1, 1]) s.boite(c * 18 - 4, -2, -5, c * 18 + 4, c < 0 ? 26 : 15, 5, (x, y, z) => c > 0 && y > 11 && hasard(x, y, z) < 0.4 ? null : hasard(x, y, z) < 0.07 ? C.mousse : p(x, y, z)); for (let k = 0; k < 30; k++) { const a = Math.PI - k * 0.062, x = Math.cos(a) * 19, y = 24 + Math.sin(a) * 14; s.boite(Math.round(x) - 1, Math.round(y) - 2, -5, Math.round(x) + 1, Math.round(y) + 3, 5, (X, Y, z) => k > 25 && hasard(X, Y, z) < 0.5 ? null : p(X, Y, z)); } for (let k = 0; k < 8; k++) s.boule(9 + hasard(k) * 8, 0, 8 + hasard(k, 2) * 7, 2 + k % 2, 1.8, 2, p); [[-18, 12], [-19, 13], [-17, 13], [-18, 14], [-20, 14], [-16, 14]].forEach(([x, y]) => s.poser(x, y, 6, C.seve)); return s.geometrie(0.5, 0.18); },
  amer_escalier: () => { const s = new Sculpture(), p = mele('#8b8f8a', '#7b807c', '#9a9d96'); for (let k = 0; k < 9; k++) s.boite(-9 + (k >> 1), -2, -16 + k * 4, 9 - (k >> 1), 4 + k * 5, -12 + k * 4, (x, y, z) => y === 4 + k * 5 && hasard(x, 1, z) < 0.75 ? '#e8ebe9' : hasard(x, y, z) < 0.03 ? null : (y + k) % 5 === 0 ? '#6a6f70' : p(x, y, z)); for (const c of [-1, 1]) s.boite(c * 13 - 2, -2, -18, c * 13 + 2, 16, -14, p).boule(c * 13, 18, -16, 3, 2.4, 3, C.corne); return s.geometrie(0.5, 0.18); },
  geantpierre: (v) => { const s = new Sculpture(), p = mele('#8b8f8a', '#7b807c', '#9a9d96', '#83887f'); s.trait([[0, -1, 0, 4.4], [v - 1, 14, 0, 3.8], [(v - 1) * 2, 25, 0, 2.6]], (x, y, z) => hasard(x, y, z) < 0.06 ? C.mousse : p(x, y, z)); for (const [x, y] of [[0, 9], [-1, 10], [1, 10], [0, 12], [0, 13], [-1, 14], [1, 14]]) s.poser(x + (v - 1 >> 1), y, 5, C.seve).poser(x + (v - 1 >> 1), y, 4, C.seve); return s.geometrie(0.4, 0.18); },
  borne: () => { const s = new Sculpture(); s.boite(-3, 0, -2, 3, 8, 2, (x, y, z) => y === 8 && Math.abs(x) === 3 ? null : mele(C.pierre, C.pierreS, '#9a9d96')(x, y, z)).boite(-1, 5, 3, 1, 5, 3, C.sarcelle).boite(0, 3, 3, 0, 6, 3, C.sarcelle).boite(-4, 0, -3, 4, 0, 3, C.mousse); return s.geometrie(0.15, 0.16); },
  banc: () => new Sculpture().trait([[-6, 3, 0, 1.8], [6, 3, 0, 1.6]], (x, y, z) => y > 3 ? '#a77b46' : C.bois).boite(-4, 0, -1, -3, 1, 1, C.boisS).boite(3, 0, -1, 4, 1, 1, C.boisS).geometrie(0.12, 0.14),
  empreinte: v => { const s = new Sculpture(); for (let x = -13; x <= 13; x++) for (let z = -14; z <= 14; z++) { const a = Math.abs(x) - 0.5, d = Math.hypot((a - 6) / 6.4, (z + a * 0.35) / 12.5); if (d < 0.86) s.poser(x, 0, z, v ? ((x * 3 + z * 5) % 11 ? '#2f8f92' : '#8fe0d8') : (x + z * 2) % 7 ? '#4b3524' : '#5d4430'); else if (d < 1.13) s.boite(x, 0, z, x, 1 + ((x * 7 + z * 3) % 3 === 0 ? 1 : 0), z, (x * 5 + z) % 4 ? C.mousse : C.pierreS); } return s.geometrie(0.17, 0.12); },
  feuilledor: () => { const s = new Sculpture(); for (let y = 0; y < 9; y++) { const l = [0, 0, 1, 2, 3, 3, 2, 1, 0][y]; for (let x = -l; x <= l; x++) s.poser(x, y + 1, Math.abs(x) >> 1, x === 0 ? '#c98a1e' : (x + y) % 2 ? '#f7c94a' : '#ffe08a'); } return s.geometrie(0.1); },
  toile: () => { const s = new Sculpture(); s.boite(-6, 0, 0, -6, 11, 0, C.boisS); for (let x = -5; x < 7; x++) for (let y = 3 + (x + 5 >> 2); y < 11 - ((x * 7 + 35) % 3); y++) s.poser(x, y, Math.round(Math.sin(x * 0.7)), (x + y) % 5 ? '#e9dfc2' : '#cfc19a'); return s.geometrie(0.12, 0.12); },
  menthe: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 7], [2, 1, 5], [-2, 0, 6], [1, -2, 5], [-1, 2, 4]]) { s.boite(x, 0, z, x, h, z, '#3f7a6a'); for (let y = 2; y <= h; y += 2) s.poser(x + 1, y, z, '#5fc0b0').poser(x - 1, y, z, '#4aa79a').poser(x, y, z + 1, '#7fd8c8'); s.poser(x, h + 1, z, '#b9a4ff'); } return s.geometrie(0.11); },
  achillee: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 8], [3, 1, 6], [-3, 0, 7], [1, -3, 6], [-1, 3, 5]]) { s.boite(x, 0, z, x, h, z, '#6f8f3a').boite(x - 1, h + 1, z - 1, x + 1, h + 1, z + 1, (a, b, c) => (a + c) % 2 ? '#fff8e0' : '#f3d76a'); } return s.geometrie(0.1); },
  girolle: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 4], [4, 1, 3], [-3, 2, 3], [1, -4, 2]]) s.boite(x, 0, z, x, h, z, '#e8b04a').boite(x - 1, h, z - 1, x + 1, h, z + 1, '#f0a42a').boite(x - 2, h + 1, z - 2, x + 2, h + 1, z + 2, (a, b, c) => Math.abs(a - x) === 2 && Math.abs(c - z) === 2 ? null : (a + c) % 3 ? '#ffc23c' : '#f0a42a'); return s.geometrie(0.1); },
  braisette: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 7], [3, 0, 5], [-2, 2, 6], [0, -3, 4]]) s.boite(x, 0, z, x, h, z, '#3a332e').boite(x - 1, h, z, x + 1, h + 1, z, '#ff5a2a').boite(x, h, z - 1, x, h + 1, z + 1, '#ff8f3a').poser(x, h + 2, z, '#ffe08a'); return s.geometrie(0.1); },
  blanche: () => { const s = new Sculpture(); for (const [x, z, h] of [[0, 0, 6], [2, 1, 5], [-2, 1, 5], [1, -2, 4], [-1, -2, 6], [0, 3, 4]]) s.boite(x, 0, z, x, h, z, (a, b) => b > 1 ? (b % 2 ? '#ffffff' : '#d9e6ea') : '#66733f'); return s.geometrie(0.13, 0.12); },
  silex: () => { const s = new Sculpture(); s.boule(0, 1, 0, 3.4, 2.4, 2.8, mele('#3d444c', '#2f353c', '#59636d')).boite(1, 3, 0, 1, 6, 0, '#7c8894').boite(-1, 3, 1, -1, 5, 1, '#59636d').poser(1, 7, 0, '#d9e6ea').poser(2, 4, 1, '#d9e6ea').poser(-2, 3, 2, '#d9e6ea'); return s.geometrie(0.13, 0.14); },
  ambre: () => { const s = new Sculpture(); s.boule(0, 1, 0, 3.2, 2, 3, mele(C.bois, C.boisS)); for (const [x, y, z] of [[1, 3, 0], [-1, 3, 1], [0, 3, -2], [2, 2, 2]]) s.boite(x, y, z, x, y + 2, z, '#f0962a').poser(x, y + 1, z, '#ffd56a'); return s.geometrie(0.13, 0.14); },
  quartz: () => { const s = new Sculpture(); s.boule(0, 0, 0, 3, 2, 3, mele(C.pierre, C.pierreS)); for (const [x, z, h] of [[0, 0, 7], [2, 1, 5], [-2, 0, 4], [0, -2, 5]]) s.boite(x, 1, z, x, h, z, '#7fd0c4').poser(x, h, z, '#eafffb'); return s.geometrie(0.13, 0.14); },
  bouchon: () => new Sculpture().boite(-1, 0, -1, 1, 1, 1, '#f1e7cd').boite(-1, 2, -1, 1, 3, 1, '#cf3f35').boite(0, 4, 0, 0, 6, 0, '#131c1c').geometrie(0.13),
  fanion: () => { const s = new Sculpture(); s.boite(0, 0, 0, 0, 26, 0, C.boisS); for (let x = 1; x < 11; x++) s.boite(x, 20 + (x >> 2), 0, x, 25 - (x >> 2), 0, x % 4 < 2 ? C.rouge : C.feuilleJ); return s.geometrie(0.14, 0.12); },
  autel: () => { const s = new Sculpture(), p = mele(C.pierre, C.pierreS, '#9a9d96'); s.boite(-7, 0, -4, 7, 1, 4, C.mousse).boite(-5, 1, -3, -3, 6, 3, p).boite(3, 1, -3, 5, 6, 3, p).boite(-8, 7, -4, 8, 8, 4, p).boule(0, 9, 0, 3, 1.4, 2.6, (x, y, z) => Math.hypot(x, z) < 2 && y > 9 ? C.seve : '#a4532a'); for (const [x, z] of [[-6, 2], [6, -1], [-5, -2]]) s.poser(x, 9, z, C.creme).poser(x, 10, z, '#ffcf6a'); return s.geometrie(0.15, 0.16); },
  canne: () => new Sculpture().trait([[0, 0, 0, 0.5], [0, 7, 3, 0.5], [0, 12, 8, 0.5]], C.bois).boite(0, 6, 8, 0, 11, 8, C.creme).geometrie(0.13),
  affleure: () => { const s = new Sculpture(); s.boule(0, 1, 0, 5, 4, 4, mele(C.pierre, C.pierreS)); for (const [x, y, z] of [[2, 4, 2], [-2, 3, 3], [0, 5, 0], [-3, 4, -1], [3, 2, 3]]) s.boite(x, y, z, x, y + 2, z, '#7fd0c4').poser(x, y + 1, z, '#d2f4ec'); return s.geometrie(0.14, 0.16); },
  panneau: () => { const s = new Sculpture(); s.boite(-6, 0, 0, -5, 15, 1, C.boisS).boite(5, 0, 0, 6, 15, 1, C.boisS).boite(-7, 7, 0, 7, 14, 0, mele(C.bois, '#8a6240', C.boisS)).boite(-8, 15, -1, 8, 15, 2, C.mousse).boite(-7, 16, -1, 7, 16, 1, mele(C.mousse, C.mousseC)); for (const [x, y, l, k] of [[-5, 9, 3, 4], [-1, 8, 3, 4], [3, 10, 2, 3]]) s.boite(x, y, 1, x + l - 1, y + k - 1, 1, C.creme).poser(x + 1, y + k - 1, 2, C.rouge); return s.geometrie(0.13, 0.14); },
  passage: () => { const s = new Sculpture(), p = mele('#8b8f8a', '#7a7f7a', '#9a9e92'); for (const c of [-1, 1]) { s.trait([[c * 13, 0, 0, 4.2], [c * 12.5, 8, 0, 3.6], [c * 12, 18, 0, 3], [c * 11, 24, 0, 2.6]], p); for (let y = 6; y < 20; y += 5) s.boite(c * 12.5 - 1, y, 3, c * 12.5 + 1, y + 2, 4, '#7ff0d0'); s.trait([[c * 4, 28, 0, 1.8], [c * 13, 29, 0, 1.6], [c * 18, 33, 0, 1.2], [c * 18, 38, 0, 0.7]], C.corne); s.boule(c * 13, 1, 0, 5, 1.6, 4.4, C.mousse); } s.trait([[-13, 26, 0, 2.6], [0, 28, 0, 3], [13, 26, 0, 2.6]], p).boite(-1, 25, 2, 1, 30, 4, C.feuilleJ); return s.geometrie(0.16, 0.12); },
  clochette: v => { const s = new Sculpture(), m = v ? mele('#f0c04a', '#ffd97a', '#d99a2e') : mele('#5f7a6c', '#4f685e', '#6f8a78'); for (const x of [-6, 6]) s.boite(x, 0, -1, x, 14, 1, mele('#4f5d58', '#43504c')); s.boite(-7, 14, -1, 7, 15, 1, mele('#4f5d58', '#43504c')); s.trait([[0, 13, 0, 1], [0, 11, 0, 2], [0, 8, 0, 2.8], [0, 5, 0, 3.6]], m).boule(0, 4, 0, 4.4, 0.9, 4.4, m).boule(0, 2.6, 0, 1, 1, 1, v ? '#fff3b8' : '#3a4a44'); return s.geometrie(0.18, 0.1); },
  trappe: () => { const s = new Sculpture(), p = mele('#7c8a6a', '#6a7560', '#8a8f7c'); for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const b = Math.max(Math.abs(x), Math.abs(z)); if (b > 6) s.boite(x, 0, z, x, b === 9 ? 1 : 3, z, p); else s.poser(x, 0, z, z > 2 ? '#2a3a3a' : '#0d1216'); } s.boite(-6, 0, 5, 6, 2, 6, p).boite(-6, 0, 3, 6, 1, 4, p); for (const x of [-8, 8]) s.boite(x, 3, -8, x, 9, -8, C.boisS).poser(x, 10, -8, '#7ff0d0'); return s.geometrie(0.16, 0.12); },
  motte: () => new Sculpture().boule(0, 0, 0, 3, 1.2, 3, mele('#6d4a30', '#5a3a24', '#7d573a')).geometrie(0.12, 0.14),
  fagot: () => { const s = new Sculpture(); for (const [y, z] of [[1, -2], [1, 0], [1, 2], [3, -1], [3, 1], [5, 0]]) s.boite(-6 + (y + z & 1), y, z, 6 - (z & 1), y, z, mele(C.bois, C.boisS, '#8a5c38')); s.boite(-1, 0, -2, 0, 6, -2, C.cuir).boite(-1, 6, -1, 0, 6, 1, C.cuir).boite(-1, 0, 3, 0, 5, 3, C.cuir); return s.geometrie(0.09, 0.14); },
  pousse: () => { const s = new Sculpture(); s.boule(0, 0, 0, 3, 1.2, 3, mele('#6d4a30', '#5a3a24')).boite(0, 1, 0, 0, 5, 0, C.mousseC); for (const [x, y, z] of [[1, 4, 0], [2, 5, 0], [-1, 3, 0], [-2, 4, 0], [0, 6, 0], [0, 5, 1], [0, 6, 2]]) s.poser(x, y, z, '#a9c95a'); return s.geometrie(0.12, 0.14); },
  planches: () => { const s = new Sculpture(); for (let k = -1; k <= 1; k++) s.boite(-11 + (k & 1) * 2, 1, k * 4 - 1, 11 - (k & 1), 1, k * 4 + 1, mele('#8a6a44', '#7a5c3a', '#9a7a50')); for (const x of [-7, 7]) s.boite(x, 0, -6, x + 1, 0, 6, C.boisS); return s.geometrie(0.13, 0.14); },
  grelot: () => new Sculpture().boule(0, 3, 0, 2.8, 2.6, 2.8, mele('#f0c04a', '#d99a2e', '#ffd97a')).boite(-2, 2, 0, 2, 2, 0, C.nuit).boite(0, 1, -3, 0, 2, 3, C.nuit).boite(-1, 6, 0, 1, 7, 0, C.cuir).poser(0, 8, 0, C.cuir).geometrie(0.09, 0.14),
  gourde: () => new Sculpture().boule(0, 3, 0, 3, 3.4, 2.6, mele('#a8623a', '#8f4f2c', '#b87248')).boite(-1, 7, -1, 1, 8, 1, C.cuir).poser(0, 9, 0, C.bois).boite(-3, 4, 0, 3, 4, 0, '#7ff0d0').boite(0, 4, -3, 0, 4, 3, '#7ff0d0').geometrie(0.1, 0.14),
  /** Ohrdou, assis au pied de l'Escalier. v : 0 à bout de soif, 1 désaltéré, 2 endormi sous la neige. */
  ohrdou: v => { const s = new Sculpture(), bas = v === 2 ? -3 : v ? 1 : -1, y0 = 18 + bas, m = v === 1 ? (x, y, z) => hasard(x, y, z) < 0.16 && y > 6 ? (hasard(z, x) < 0.5 ? C.mousse : C.mousseC) : roche(x, y, z) : roche, haut = v === 1 ? '#93ad4c' : '#e8ebe9';
    s.boule(0, 5, 0, 8, 6, 7, m).boule(0, 12, -1, 9, 8, 6.4, m); for (const c of [-1, 1]) s.trait([[c * 4, 3, 3, 3], [c * 6, 3, 11, 2.6]], m).boite(c * 6 - 2, 0, 12, c * 6 + 2, 4, 14, (x, y, z) => y < 2 ? '#4a4e55' : m(x, y, z)).trait([[c * 9, 14, 0, 3], [c * 10, 8, 5, 2.4], [c * 5, 6, 10, 2.4]], m).trait([[c * 4, y0 + 4, 5, 2], [c * 12, y0 + 5, 5, 1.7], [c * 17, y0 + 9, 6, 1.3], [c * 18, y0 + 16, 7, 0.8]], CORNE_PIERRE);
    s.boule(0, y0, 6, 5, 5, 5, m).boite(-3, y0 - 5, 10, 3, y0, 14, m); for (const c of [-1, 1]) s.boite(c * 3 - (c > 0 ? 0 : 1), y0 + 1, 11, c * 3 + (c > 0 ? 1 : 0), y0 + (v === 2 ? 1 : 2), 11, v === 2 ? '#3f434a' : v ? '#7ff0d0' : '#c39bff');
    for (const c of [-1, 1]) s.poser(c * 2, y0 - 1, 14, '#2a2d33'); s.boite(-2, y0 - 4, 14, 2, y0 - 4, 14, '#2a2d33'); for (const [x, y, z] of [...s.cubes.values()]) if (y > 5 && !s.cubes.has(cle(x, y + 1, z)) && hasard(x, 9, z) < [0.4, 0.55, 0.92][v]) s.poser(x, y, z, haut); // neige ou mousse, sur tout ce qui regarde le ciel
    if (v === 1) { for (const [x, z] of [[-9, 6], [10, 3], [-7, -7], [8, -6], [0, 17]]) s.boite(x, 0, z, x, 3, z, C.mousse).boite(x - 1, 4, z, x + 1, 4, z, C.seve).poser(x, 5, z, '#fff3b8'); s.boite(-4, 0, 15, 4, 0, 21, (x, y, z) => Math.hypot(x, z - 18) > 4 ? null : '#7fd0c4'); }
    return s.geometrie(0.15, 0.16, true); },
  boisier: () => new Sculpture().boite(-6, 0, 0, 6, 0, 0, C.bois).boite(-6, 5, 0, 6, 5, 0, C.bois).boite(-5, 0, 0, -5, 7, 0, C.boisS).boite(5, 0, 0, 5, 7, 0, C.boisS).geometrie(0.16),
};
export function coeurTronc() { // le grand arbre, en cubes d'un demi-pas
  const s = new Sculpture(), b = mele('#6d4a30', '#5a3c28', '#7d5738', '#634229');
  s.trait([[0, -2, 0, 7], [0, 8, 0, 5.6], [1, 24, 0, 4.6], [0, 38, 1, 4]], b);
  for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.2; s.trait([[Math.cos(a) * 5, 5, Math.sin(a) * 5, 2.4], [Math.cos(a) * 9, 1, Math.sin(a) * 9, 1.7], [Math.cos(a + 0.2) * 12, -2, Math.sin(a + 0.2) * 12, 1.2]], b); }
  for (let k = 0; k < 7; k++) { const a = k * 0.9, h = 30 + (k % 3) * 4; s.trait([[0, h, 0, 2.6], [Math.cos(a) * 10, h + 6, Math.sin(a) * 10, 1.9], [Math.cos(a) * 19, h + 9, Math.sin(a) * 19, 1.1]], b); }
  for (const c of [-1, 1]) s.boite(c < 0 ? -3 : 2, 14, 4, c < 0 ? -2 : 3, 15, 6, C.nuit); s.boite(-1, 10, 4, 1, 10, 6, C.nuit);
  return s.geometrie(0.5, 0.18);
}
export function coeurFeuillage() {
  const s = new Sculpture(), f = mele('#e0702a', '#cc5a22', '#f0ad3a', '#d9622b', '#b93a26', '#ec8a36');
  const b = (x, y, z, r) => s.boule(x, y, z, r, r * 0.6, r, (a, c, d) => hasard(a, c * 5, d) < 0.12 ? null : f(a, c, d));
  b(0, 24, 0, 9); for (let k = 0; k < 7; k++) b(Math.cos(k * 0.9) * 9.5, 20 + (k % 3) * 2, Math.sin(k * 0.9) * 9.5, 5.6 + (k % 2)); b(3, 28, -2, 6);
  return s.geometrie(1, 0.2);
}

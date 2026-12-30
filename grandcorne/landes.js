// Rouhdar, les grandes landes : un pays de 9 600 cases de côté, calculé à la demande par morceaux de 30 cases.
// Aucun affichage ici. Le même calcul sert au jeu, à la carte vue du ciel et aux essais.
import { hasard } from './voxels.js';
import { S, EAU, relief } from './monde.js';

export const L = 9600, P = 30; // côté du pays, côté d'un morceau
const borne = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mel = (a, b, t) => a + (b - a) * t;
const doux = (a, b, v) => { const t = borne((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function onde(x, z, e, g) { // bruit simple, une seule octave
  x /= e; z /= e; const X = Math.floor(x), Z = Math.floor(z); let u = x - X, v = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return mel(mel(hasard(X, g, Z), hasard(X + 1, g, Z), u), mel(hasard(X, g, Z + 1), hasard(X + 1, g, Z + 1), u), v);
}

// ---------- Le tracé du pays : c'est ici qu'on déplace un lac ou une route ----------
export const LAC = { x: 5750, z: 4650, rx: 640, rz: 430, iles: [[5560, 4560, 46], [5990, 4790, 30], [5930, 4480, 20]] };
const FORET = { x: 2250, z: 5150, rx: 1650, rz: 2150 };
/** Les endroits choisis par Ced. r : terrain aplani, bord : largeur du raccord, h : hauteur. */
export const SITES = {
  drudar: { nom: 'Drudar', x: 3987, z: 5647, r: 54, bord: 60, h: 14 },
  halrouh: { nom: 'Halrouh', x: 6242, z: 4016, r: 40, bord: 36, h: 10 },
  tholnar: { nom: 'Tholnar', x: 3655, z: 1449, r: 13, bord: 14, h: 27 },
};
const lesSites = Object.values(SITES);
const RUISSEAU_HAUT = [[6420, 2250], [6300, 2700], [6480, 3150], [6150, 3600], [6080, 4050], [5900, 4350], [5800, 4600]];
const RUISSEAU_BAS = [[5600, 4750], [5250, 4980], [4960, 5420], [4700, 5900], [4820, 6450], [4450, 7000], [4300, 7550], [4600, 8100], [4480, 8700], [4650, 9250], [4640, 9600]];
const ROUTES = [
  { nom: 'La grand-route', large: 3.1, p: [[70, 5500], [700, 5380], [1300, 5650], [2000, 5420], [2700, 5600], [3400, 5380], [4000, 5650], [4760, 5820], [5300, 5560], [5900, 5420], [6600, 5160], [7300, 5320], [8000, 4960], [8700, 5080], [9530, 4860]] },
  { nom: 'La route des monts', large: 2.6, p: [[4000, 5650], [3980, 5000], [4200, 4300], [4020, 3600], [4300, 2900], [4100, 2200], [4380, 1500], [4200, 800], [4300, 90]] },
  { nom: 'La route du sud', large: 2.6, p: [[4000, 5650], [3850, 6300], [3980, 6950], [3780, 7600], [4000, 8300], [3850, 8950], [3950, 9530]] },
  { nom: 'Le chemin du lac', large: 1.9, p: [[5300, 5560], [5050, 4960], [4960, 4500], [5180, 4120], [5700, 3960], [6240, 4020], [6600, 4380], [6680, 4800], [6600, 5160]] },
  { nom: 'Le sentier de la source', large: 1.6, p: [[6240, 4020], [6560, 3560], [6720, 3100], [6620, 2700], [6560, 2330]] },
  { nom: 'Le sentier des bois', large: 1.6, p: [[1300, 5650], [1180, 5050], [1500, 4400], [2150, 4050], [2700, 3500], [3400, 3350], [4020, 3600]] },
  { nom: 'Le sentier des charbonniers', large: 1.6, p: [[2700, 5600], [2550, 6200], [2050, 6700], [2400, 7250], [3100, 7450], [3780, 7600]] },
  { nom: 'Le chemin des pierres', large: 1.9, p: [[8000, 4960], [8250, 4300], [8050, 3650], [8400, 3000], [8150, 2350]] },
  { nom: 'Le chemin des prés', large: 1.9, p: [[3980, 6950], [4400, 7010], [5200, 7200], [6000, 6950], [6900, 7300], [7700, 7000], [8200, 6300], [8000, 5600], [8000, 4960]] },
  { nom: 'Le sentier de la pierre', large: 1.6, p: [[4380, 1500], [4240, 1590], [4060, 1540], [3880, 1560], [3740, 1500], [3655, 1460]] },
  { nom: 'Le sentier des tourbières', large: 1.6, p: [[6000, 6950], [6150, 7700], [5700, 8300], [5000, 8450], [4540, 8420], [4000, 8300]] },
];
/** Les pays, avec la tranche de niveaux de leurs bêtes. x, z : où écrire leur nom sur la carte. L'ordre compte : cellule() rend ce rang dans o.r. */
export const REGIONS = [
  { id: 'couchant', nom: 'Les landes du couchant', court: 'Couchant', x: 560, z: 4300, niv: [4, 5] }, { id: 'morven', nom: 'La forêt de Morven', court: 'Morven', x: 2250, z: 4850, niv: [5, 7] },
  { id: 'carrefour', nom: 'Le pays de Drudar', court: 'Pays de Drudar', x: 4260, z: 6350, niv: [5, 8] }, { id: 'lac', nom: 'Le pays du Haldar', court: 'Haldar', x: 5750, z: 4640, niv: [7, 10] },
  { id: 'brulis', nom: 'Les brûlis', court: 'Brûlis', x: 1700, z: 8450, niv: [8, 11] }, { id: 'tourbieres', nom: 'Les tourbières', court: 'Tourbières', x: 5080, z: 8700, niv: [11, 13] },
  { id: 'pres', nom: 'Les prés du sud', court: 'Prés du sud', x: 7500, z: 8250, niv: [10, 13] }, { id: 'ventsou', nom: 'Les landes de Ventsou', court: 'Ventsou', x: 7900, z: 6080, niv: [12, 15] },
  { id: 'pierres', nom: 'Le champ des pierres', court: 'Champ des pierres', x: 8250, z: 3300, niv: [14, 17] }, { id: 'marches', nom: 'Les marches de Tholnar', court: 'Marches de Tholnar', x: 2450, z: 1800, niv: [9, 12] },
  { id: 'cimes', nom: 'Les cimes Tholdar', court: 'Cimes Tholdar', x: 6600, z: 800, niv: [16, 20] },
];
// Cœurs des pays ouverts : une case appartient au plus proche. Forêt, tourbières, champ des pierres, prés et monts ont leurs propres contours.
const COEURS = [[250, 5600, 0], [250, 4000, 0], [350, 3000, 0], [4550, 5700, 2], [4450, 4000, 2], [4500, 6700, 2], [3900, 5000, 2], [5800, 4500, 3], [6450, 3100, 3], [5700, 5400, 3], [1200, 8600, 4], [2600, 8200, 4], [300, 7000, 4], [3600, 8400, 4], [3300, 7400, 4], [7900, 5900, 7], [7600, 4700, 7], [9100, 5000, 7], [9000, 6800, 7], [6300, 6300, 7], [7900, 2700, 8], [1500, 2700, 9], [3800, 2400, 9], [5200, 2500, 9]];
/** Courbe passant par les points, avec de petits méandres. Rend des points tous les vingt pas environ. */
function courbe(p, ampleur, g) {
  const r = [], a = i => p[borne(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) {
    const [q0, q1, q2, q3] = [a(i - 1), a(i), a(i + 1), a(i + 2)], l = Math.hypot(q2[0] - q1[0], q2[1] - q1[1]), n = Math.ceil(l / 20);
    for (let k = 0; k < n; k++) { const t = k / n, c = j => 0.5 * (2 * q1[j] + (q2[j] - q0[j]) * t + (2 * q0[j] - 5 * q1[j] + 4 * q2[j] - q3[j]) * t * t + (3 * q1[j] - q0[j] - 3 * q2[j] + q3[j]) * t * t * t); r.push([c(0), c(1)]); }
  }
  r.push(p.at(-1));
  let s = 0; const long = r.length;
  return r.map(([x, z], i) => { if (i) s += Math.hypot(x - r[i - 1][0], z - r[i - 1][1]); const u = r[Math.max(0, i - 1)], v = r[Math.min(long - 1, i + 1)], dx = v[0] - u[0], dz = v[1] - u[1], d = Math.hypot(dx, dz) || 1, m = (relief(s, g * 50, 170, g) - 0.5) * 2 * ampleur * doux(0, 5, Math.min(i, long - 1 - i)); return [x - dz / d * m, z + dx / d * m]; });
}
export const ruisseau = [courbe(RUISSEAU_HAUT, 55, 31), courbe(RUISSEAU_BAS, 60, 32)];
export const routes = ROUTES.map((r, i) => ({ ...r, l: courbe(r.p, r.large > 3 ? 34 : 30, 40 + i) }));

/** Les rares embuscades. route : numéro dans ROUTES, part : où sur la route (0 à 1), cote : de quel bord. */
export const EMBUSCADES = [
  { id: 'chariot', route: 0, part: 0.235, cote: 1, betes: ['loup', 'loup', 'loup'] },
  { id: 'pommes', route: 0, part: 0.83, cote: -1, betes: ['sanglier', 'sanglier', 'sanglier'] },
  { id: 'tronc', route: 1, part: 0.52, cote: 1, betes: ['roncier', 'roncier', 'loup'] },
  { id: 'campement', route: 8, part: 0.45, cote: -1, betes: ['loup', 'loup', 'sanglier'] },
  { id: 'enlisee', route: 10, part: 0.6, cote: 1, betes: ['crapaud', 'crapaud'] },
].map(e => { const l = routes[e.route].l, i = Math.round(e.part * (l.length - 1)), [x, z] = l[i], dx = l[i + 1][0] - l[i - 1][0], dz = l[i + 1][1] - l[i - 1][1]; return { ...e, x, z, large: routes[e.route].large, cap: Math.atan2(dx, dz) }; }); // cap : sens de la route

// Segments rangés par carrés de 40 cases, pour ne mesurer que les plus proches.
const C = 40, NC = L / C;
function ranger(lignes, marge) {
  const t = new Map(), seg = [];
  for (const { l, large, id } of lignes) { let s = 0; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], d = Math.hypot(bx - ax, bz - az); seg.push({ ax, az, dx: bx - ax, dz: bz - az, d2: d * d || 1, d, s, large, id }); s += d; } }
  for (const g of seg) for (let i = Math.floor((Math.min(g.ax, g.ax + g.dx) - marge) / C); i <= (Math.max(g.ax, g.ax + g.dx) + marge) / C; i++) for (let j = Math.floor((Math.min(g.az, g.az + g.dz) - marge) / C); j <= (Math.max(g.az, g.az + g.dz) + marge) / C; j++) { const k = i * 1000 + j; if (!t.has(k)) t.set(k, []); t.get(k).push(g); }
  return t;
}
const tEau = ranger(ruisseau.map((l, id) => ({ l, large: id ? 3.3 : 2.7, id })), 24), tRoute = ranger(routes.map((r, id) => ({ l: r.l, large: r.large, id })), 26);
// ---------- Lieux à l'écart des routes : clairières aplanies, reliées par une sente. Remplis par lieux.js. ----------
export const CLAIRS = [], tClair = new Map(), tSente = new Map(); const CC = 64;
/** Réserve une clairière. r : terrain plat, marches : butte à gravir en sautant. */
export function clairiere(c) { c = { r: 7, bord: 10, marches: 0, ...c }; CLAIRS.push(c); const m = c.r + c.bord + 6; for (let i = Math.floor((c.x - m) / CC); i <= (c.x + m) / CC; i++) for (let j = Math.floor((c.z - m) / CC); j <= (c.z + m) / CC; j++) { const k = i * 1000 + j; if (!tClair.has(k)) tClair.set(k, []); tClair.get(k).push(c); } return c; }
export const SENTES = [];
export function sente(l) { SENTES.push(l); for (const [k, v] of ranger([{ l, large: 1.1, id: 0 }], 12)) { if (!tSente.has(k)) tSente.set(k, []); tSente.get(k).push(...v); } }
const vide = [], trouve = { d: 0, s: 0, large: 0, id: 0 };
function presDe(t, x, z) {
  trouve.d = 99; for (const g of t.get(Math.floor(x / C) * 1000 + Math.floor(z / C)) || vide) { const k = borne(((x - g.ax) * g.dx + (z - g.az) * g.dz) / g.d2), d = Math.hypot(x - g.ax - g.dx * k, z - g.az - g.dz * k); if (d < trouve.d) { trouve.d = d; trouve.s = g.s + g.d * k; trouve.large = g.large; trouve.id = g.id; } } return trouve;
}
const bordLac = (x, z) => Math.hypot((x - LAC.x) / LAC.rx, (z - LAC.z) / LAC.rz) + (onde(x, z, 260, 51) - 0.5) * 0.42 + (onde(x, z, 70, 52) - 0.5) * 0.1;

// Distance à l'eau, sur une grille large : elle creuse doucement la vallée du ruisseau et la cuvette du lac.
const G = NC + 1, loinEau = new Float32Array(G * G).fill(9999);
{
  const pts = ruisseau.flat(); for (const [x, z] of pts) { const i0 = Math.round(x / C), j0 = Math.round(z / C); for (let j = Math.max(0, j0 - 11); j <= Math.min(NC, j0 + 11); j++) for (let i = Math.max(0, i0 - 11); i <= Math.min(NC, i0 + 11); i++) { const d = Math.hypot(i * C - x, j * C - z); if (d < loinEau[j * G + i]) loinEau[j * G + i] = d; } }
  for (let j = 60; j < 180; j++) for (let i = 90; i < 200; i++) { const d = Math.max(0, bordLac(i * C, j * C) - 1) * LAC.rz; if (d < loinEau[j * G + i]) loinEau[j * G + i] = d; }
}
function largeEau(x, z) { x /= C; z /= C; const X = borne(Math.floor(x), 0, NC - 1), Z = borne(Math.floor(z), 0, NC - 1), u = x - X, v = z - Z, i = Z * G + X; return mel(mel(loinEau[i], loinEau[i + 1], u), mel(loinEau[i + G], loinEau[i + G + 1], u), v); }

/** Tout ce qu'il faut savoir d'une case : hauteur h, sol s, pont p, part d'arbres a (0 à 1), essence e, marque m (0 rien, 1 route, 2 gué). */
export function cellule(x, z, o = {}) {
  x += 0.5; z += 0.5; const bord = Math.min(x, z, L - x, L - z), rug = onde(x, z, 17, 4), t1 = onde(x, z, 95, 16), t2 = onde(z, x, 88, 17);
  // repère tourné et froissé, pour que les taches du pays n'aient ni bords droits ni angles
  const u = x * 0.8 + z * 0.6 + (t1 - 0.5) * 120 + (rug - 0.5) * 9, v = z * 0.8 - x * 0.6 + (t2 - 0.5) * 120;
  const n9 = onde(u, v, 900, 1), n4 = onde(u, v, 380, 2), n1 = onde(u, v, 62, 3), n2 = onde(u, v, 240, 5), n0 = onde(x * 0.6 - z * 0.8, x * 0.8 + z * 0.6, 130, 6);
  // grandes masses
  const mont = 1 - doux(700, 2250, z + (n9 - 0.5) * 1100 + (n4 - 0.5) * 420 - doux(1900, 0, Math.abs(x - 7000)) * 500), crete = 1 - Math.abs(onde(u, v, 520, 7) * 2 - 1);
  const de = largeEau(x, z), val = doux(14, 330, de);
  let lisse = mel(3, 7 + n9 * 13 + n4 * 11 + mont * (9 + crete * 34 * mont), val);
  let h = lisse + val * ((n1 - 0.5) * 7 + (n0 - 0.5) * 9 + (rug - 0.5) * 1.6);
  // talus : tantôt une falaise, tantôt une pente
  const raide = 0.035 + doux(0.4, 0.7, onde(u, v, 90, 8)) * 0.2; h += doux(0.62 - raide, 0.62 + raide, n2) * 7 * doux(60, 260, de);
  if (mont > 0.12) { const e = 9, k = h / e, f = k - Math.floor(k), w = 0.05 + doux(0.35, 0.65, onde(u, v, 75, 9)) * 0.45; h = mel(h, (Math.floor(k) + doux(0.5 - w, 0.5 + w, f)) * e, doux(0.12, 0.4, mont) * doux(60, 200, de)); }
  if (bord < 120) h += doux(120, 0, bord + rug * 26) * 46;
  // pays
  let r9 = 0; { const X = x + (n4 - 0.5) * 900 + (n1 - 0.5) * 130, Z = z + (n9 - 0.5) * 700 + (t2 - 0.5) * 160; let m = 1e12; for (const c of COEURS) { const d = (c[0] - X) ** 2 + (c[1] - Z) ** 2; if (d < m) { m = d; r9 = c[2]; } } }
  const fx = Math.hypot((x - FORET.x) / FORET.rx, (z - FORET.z) / FORET.rz) + (n4 - 0.5) * 0.5 + (n1 - 0.5) * 0.12, foret = 1 - doux(0.9, 1.02, fx), pierres = 1 - doux(700, 1300, Math.hypot(x - 8350, z - 3350) + (n4 - 0.5) * 700);
  const tourbe = 1 - doux(620, 1120, Math.hypot((x - 5050) * 0.75, z - 8800) + (n4 - 0.5) * 500), pre = doux(6000, 7600, z + (n9 - 0.5) * 1300) * doux(4000, 5400, x + (n4 - 0.5) * 1500 + (n1 - 0.5) * 200), lande = onde(u, v, 210, 10) * 0.6 + n1 * 0.25 + 0.15 * rug;
  // couvert : chaque pays a sa dominante, en mosaïque avec ses voisins ; les lisières s'emmêlent, seul le niveau des bêtes suit la frontière nette
  let s = S.HERBE, a = 0.012, e = Math.floor(onde(u, v, 300, 12) * 3.99), m = 0, p = 0; const bosquet = onde(u, v, 170, 11), tache = onde(v, u, 150, 18), flou = (n1 - 0.5) * 0.5 + (tache - 0.5) * 0.7;
  let c9 = r9; { const X = x + (n4 - 0.5) * 900 + (n1 - 0.5) * 520 + (tache - 0.5) * 700, Z = z + (n9 - 0.5) * 700 + (n0 - 0.5) * 620 + (t2 - 0.5) * 200; let d9 = 1e12; for (const c of COEURS) { const d = (c[0] - X) ** 2 + (c[1] - Z) ** 2; if (d < d9) { d9 = d; c9 = c[2]; } } }
  if (pre > 0.5) r9 = 6; if (pre + flou > 0.5) c9 = 6;
  if (c9 === 4) { const feu = tache * 0.6 + n1 * 0.3 + rug * 0.1; s = feu > 0.5 ? S.CENDRE : lande > 0.52 ? S.LANDE : S.HERBE; if (s === S.CENDRE) { e = 7; a = 0.04; } } // la cendre par nappes, la lande et l'herbe reviennent entre elles
  else if (c9 === 6) s = lande > 0.6 ? S.LANDE : tache > 0.6 ? S.HERBE : S.PRE;
  else if (lande > [0.43, 0, 0.55, 0.6, 0, 0, 0, 0.41, 0.54, 0.5][c9]) s = S.LANDE;
  if (bosquet > (c9 === 0 || c9 === 7 ? 0.74 : 0.7) && s !== S.CENDRE) { a = 0.3; if (c9 === 9 && n2 > 0.5) e = 4; }
  if (tourbe > 0.4) { lisse = mel(lisse, 4.3, doux(0.4, 0.75, tourbe)); r9 = 5; s = rug > 0.66 ? S.HERBE : S.VASE; a = 0.07; e = 5; h = Math.min(h, mel(h, 3.4 + rug * 1.2, doux(0.4, 0.7, tourbe))); if (tourbe > 0.55 && onde(x, z, 26, 13) > 0.72 && de > 40) h = 0; }
  if (foret > 0.5) { r9 = 1; s = S.SOUSBOIS; const clair = onde(u, v, 210, 14); a = clair > 0.74 ? 0.03 : 0.44; if (clair > 0.74) s = S.HERBE; e = Math.floor(onde(u, v, 420, 15) * 2.99); }
  if (pierres > 0.5) { r9 = 8; a *= 0.4; if (rug + n1 * 0.6 > 1.0) s = S.ROCHE; if (n1 > 0.6) { a = 0.16; e = 6; } }
  if (mont > 0.3) { r9 = x + (n9 - 0.5) * 900 < 4900 && z + (n4 - 0.5) * 260 > 1060 ? 9 : 10; e = 4; a = h < 46 ? 0.1 + 0.28 * doux(0.5, 0.75, bosquet * 0.6 + n1 * 0.5) : 0.02; if (rug * 0.5 + mont * 0.55 + n1 * 0.3 > 0.78) s = S.ROCHE; if (h > 51 + n1 * 10) { s = S.NEIGE; } if (n1 > 0.8) { a = 0.09; e = 6; } }
  if (bord < 70) { s = h > 45 ? S.NEIGE : S.ROCHE; a *= 0.3; }
  // eau
  const b = de < 420 ? bordLac(x, z) : 9;
  if (b < 1.35) { if (b < 1) { h = 0; for (const [ix, iz, r] of LAC.iles) { const d = Math.hypot(x - ix, z - iz) + (n1 - 0.5) * 16 + (rug - 0.5) * 6; if (d < r) { h = 2 + Math.min(5, (r - d) * 0.22); s = d > r - 5 ? S.SABLE : S.HERBE; a = 0.25; e = 0; } } } else { h = Math.min(h, 2.6 + (b - 1) * 38); if (b < 1.018) { s = S.SABLE; a = 0; } } }
  const r = presDe(tEau, x, z), dr = r.d + (rug - 0.5) * 1.7, w = r.large;
  if (dr < 14 && b >= 1) { h = Math.min(h, 2.6 + Math.max(0, dr - w) * 0.7); if (dr < w + 1.8) { s = tourbe > 0.4 ? S.VASE : S.SABLE; a = 0; } if (dr < w) { h = 0; const g = (r.s + r.id * 300) % 640; if (g > 318 && g < 323.5) { h = 2; m = 2; s = S.ROCHE; } } }
  // routes : elles suivent les grandes masses et gomment le petit relief
  const q = presDe(tRoute, x, z), dq = q.d + (rug - 0.5) * 1.1;
  if (dq < 22) {
    const eau = h < EAU, fond = bord < 120 ? lisse + doux(60, 0, bord) * 30 : lisse; if (!eau) h = mel(fond, h, doux(q.large + 1.5, 22, dq));
    if (dq < q.large) { if (eau || m === 2) { p = Math.max(3, Math.round(fond)); m = 1; } else { s = S.CHEMIN; m = 1; } } if (dq < q.large + 2.6) a = 0;
  }
  const sn = presDe(tSente, x, z), ds = sn.d + (rug - 0.5) * 0.9; // sentes : étroites, à moitié mangées par l'herbe
  if (ds < 9 && h >= EAU && !p) { h = mel(lisse, h, doux(1.6, 9, ds)); if (ds < 1.15 && rug > 0.3 && m === 0) s = S.CHEMIN; if (ds < 2.4) a = 0; }
  for (const l of tClair.get(Math.floor(x / CC) * 1000 + Math.floor(z / CC)) || vide) {
    const d = Math.hypot(x - l.x, z - l.z); if (d > l.r + l.bord) continue; h = mel(l.h, h, doux(l.r, l.r + l.bord, d)); if (p) p = Math.round(h);
    if (d < l.r + 3) { a = 0; if (s !== S.CHEMIN && d < l.r * (0.35 + rug * 0.5)) s = S.CHEMIN; } if (l.marches && d < 6.6) { h = l.h + 2 * (d < 2.3 ? 3 : d < 4.4 ? 2 : 1); s = S.ROCHE; }
  }
  for (const l of lesSites) { // sol aplani et dégagé
    const dx = Math.abs(x - l.x), dz = Math.abs(z - l.z); if (dx > l.r + l.bord || dz > l.r + l.bord) continue; const d = Math.hypot(dx, dz) + (n1 - 0.5) * 8; if (d > l.r + l.bord) continue;
    h = mel(l.h, h, doux(l.r, l.r + l.bord, d)); if (p) p = Math.round(h); if (d < l.r + 3) { a = 0; if (s !== S.CHEMIN) s = d < l.r * 0.24 + rug * 5 || rug > 0.74 ? S.CHEMIN : l.h > 20 ? S.ROCHE : S.HERBE; }
  }
  for (const l of EMBUSCADES) if (Math.abs(l.x - x) < 18 && Math.abs(l.z - z) < 18) { if (Math.abs(l.x - x) < 7 && Math.abs(l.z - z) < 7) a = 0; if (tourbe > 0.4 && h < EAU && dr > w + 2 && Math.hypot(l.x - x, l.z - z) < 17) h = lisse; }
  o.h = Math.max(0, Math.round(h)); o.s = s; o.p = p; o.a = a; o.e = e; o.m = m; o.r = r9; o.l = lisse; return o;
}

// ---------- Morceaux gardés en mémoire ----------
const garde = new Map(), GARDE = 260, o = {}; export const ESSENCES = ['arbre', 'arbre', 'arbre', 'arbre', 'pin', 'saule', 'rocher', 'calcine'];
export function morceau(cx, cz) {
  const k = cx * 1000 + cz; let c = garde.get(k); if (c) return c;
  c = { cx, cz, H: new Uint8Array(P * P), SOL: new Uint8Array(P * P), PONT: new Uint8Array(P * P), arbres: [], ponts: [] };
  const A = [];
  for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) { const i = z * P + x; cellule(cx * P + x, cz * P + z, o); c.H[i] = o.h; c.SOL[i] = o.s; c.PONT[i] = o.p; if (o.p) c.ponts.push([cx * P + x, cz * P + z]); A.push(o.a, o.e); }
  for (let gz = 0; gz < P; gz += 3) for (let gx = 0; gx < P; gx += 3) { // un arbre au plus par carré de trois cases
    const X = cx * P + gx, Z = cz * P + gz, dx = 0.5 + hasard(X, 1, Z) * 2, dz = 0.5 + hasard(X, 2, Z) * 2, i = (gz + dz | 0) * P + (gx + dx | 0), h = c.H[i]; if (h <= EAU || c.PONT[i] || hasard(X, 3, Z) > A[i * 2]) continue;
    const bx = i % P, bz = i / P | 0, v = [bx ? c.H[i - 1] : h, bx < P - 1 ? c.H[i + 1] : h, bz ? c.H[i - P] : h, bz < P - 1 ? c.H[i + P] : h]; if (v.some(q => Math.abs(q - h) > 1)) continue;
    const e = A[i * 2 + 1], r = hasard(X, 5, Z), t = (e === 6 ? 0.45 : 0.8) + hasard(X, 4, Z) * 0.55; c.arbres.push({ x: X + dx, z: Z + dz, y: h, t, r: (e === 6 ? 1.3 : 0.5) * t, n: ESSENCES[e], v: e > 3 ? 0 : r < 0.7 ? e : Math.floor(hasard(X, 6, Z) * 4), rot: hasard(X, 7, Z) * 6.28 });
  }
  garde.set(k, c); if (garde.size > GARDE) garde.delete(garde.keys().next().value); return c;
}
let dernier = { cx: -1 }; const bon = (cx, cz) => dernier.cx === cx && dernier.cz === cz ? dernier : (dernier = morceau(cx, cz));
const dedans = (x, z) => x >= 0 && z >= 0 && x < L && z < L;
const lire = (x, z, nom) => { x |= 0; z |= 0; const cx = x / P | 0, cz = z / P | 0; return bon(cx, cz)[nom][(z - cz * P) * P + x - cx * P]; };
const tFixe = new Map(); let ranges = 0;
/** Le terrain, tel que monde.js l'attend. */
export const terrain = {
  N: L, dedans,
  sol: (x, z) => dedans(x, z) ? lire(x, z, 'PONT') || lire(x, z, 'H') : 120,
  estEau: (x, z) => dedans(x, z) && !lire(x, z, 'PONT') && lire(x, z, 'H') < EAU,
  autour(x, z) { const l = [], x0 = (x - 2) / P | 0, x1 = (x + 2) / P | 0, z0 = (z - 2) / P | 0, z1 = (z + 2) / P | 0; for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) if (i >= 0 && j >= 0 && i < L / P && j < L / P) for (const a of morceau(i, j).arbres) if (Math.abs(a.x - x) < 2 && Math.abs(a.z - z) < 2) l.push(a);
    if (ranges < fixes.length) for (; ranges < fixes.length; ranges++) { const f = fixes[ranges], m = f.r + 1.2; for (let i = Math.floor((f.x - m) / 16); i <= (f.x + m) / 16; i++) for (let j = Math.floor((f.z - m) / 16); j <= (f.z + m) / 16; j++) { const k = i * 1000 + j; if (!tFixe.has(k)) tFixe.set(k, []); tFixe.get(k).push(f); } }
    for (const f of tFixe.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)) || vide) if (Math.abs(f.x - x) < f.r + 1.2 && Math.abs(f.z - z) < f.r + 1.2) l.push(f); return l; },
};
/** Maisons, murs et personnes : obstacles posés une fois pour toutes par sites.js. */
export const fixes = [];
export const versRoute = (x, z) => presDe(tRoute, x, z).d;
export const natureDuSol = (x, z) => lire(x, z, 'SOL');
/** Le nom du lieu, pour l'affichage et pour parler d'un même endroit. */
export function lieu(x, z) {
  for (const s of lesSites) if (Math.hypot(x - s.x, z - s.z) < s.r) return s.nom;
  const r = presDe(tRoute, x, z); if (r.d < r.large + 3) return routes[r.id].nom; const e = presDe(tEau, x, z); if (e.d < 16) return 'Le ruisseau Halel'; if (bordLac(x, z) < 1.12) return 'Le lac Haldar';
  return REGIONS[cellule(x | 0, z | 0).r].nom;
}
/** Le pays où l'on se trouve. */
export const region = (x, z) => REGIONS[cellule(x | 0, z | 0).r];
const jalons = routes.flatMap(r => r.l);
export const auxRoutes = (x, z) => { let m = 1e12; for (const [a, b] of jalons) { const d = (a - x) ** 2 + (b - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); }; // un point de route tous les vingt pas
/** La case à pied sec la plus proche d'un point, pour y arriver sans tomber à l'eau ni dans un arbre. */
export function pied(x, z) {
  for (let r = 0; r < 900; r += r < 20 ? 1 : 8) for (let k = 0, n = Math.max(1, Math.round(r * 1.5)); k < Math.min(n, 60); k++) { const a = k / Math.min(n, 60) * 6.283, X = borne(x + Math.cos(a) * r, 80, L - 80), Z = borne(z + Math.sin(a) * r, 80, L - 80), h = terrain.sol(X, Z); if (h > EAU && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => !terrain.estEau(X + i, Z + j) && Math.abs(terrain.sol(X + i, Z + j) - h) <= 1) && !terrain.autour(X, Z).some(t => Math.hypot(t.x - X, t.z - Z) < t.r + 0.8)) return [X, Z]; }
  return [...routes[0].l[4]];
}
export const DEPART = pied(...routes[0].l[5]);

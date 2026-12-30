// La vallée : relief, chemins, eau, et règles de passage. Aucun affichage ici, pour pouvoir la tester sans écran.
import { hasard } from './voxels.js';

export const N = 160, EAU = 2;
export const S = { HERBE: 0, CHEMIN: 1, ROCHE: 2, SOUSBOIS: 3, VASE: 4, SABLE: 5, NEIGE: 6, LANDE: 7, PRE: 8, CENDRE: 9 };
export const LIEUX = {
  village: [80, 124], arbre: [80, 76], bois: [22, 64], falaises: [118, 24], marais: [139, 108],
};
// centre x, z et rayon de chaque zone malade, dans l'ordre : bois, falaises, marais, cœur
export const ZONES = [[26, 80, 42], [114, 28, 40], [134, 108, 38], [80, 78, 21]];
export const H = new Uint8Array(N * N), SOL = new Uint8Array(N * N), PONT = new Uint8Array(N * N);
export const idx = (x, z) => (z | 0) * N + (x | 0);
const dedans = (x, z) => x >= 0 && z >= 0 && x < N && z < N;

const doux = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mel = (a, b, t) => a + (b - a) * t;
function bruit(x, z, g = 0) {
  const X = Math.floor(x), Z = Math.floor(z), u = doux(0, 1, x - X), v = doux(0, 1, z - Z), r = (i, j) => hasard(X + i, g, Z + j);
  return mel(mel(r(0, 0), r(1, 0), u), mel(r(0, 1), r(1, 1), u), v);
}
export const relief = (x, z, e, g = 0) => bruit(x / e, z / e, g) * 0.7 + bruit(x / e * 2.1, z / e * 2.1, g + 9) * 0.3;
function versSegment(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return [Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t];
}
const versLigne = (px, pz, l) => { let m = 1e9; for (let i = 1; i < l.length; i++) m = Math.min(m, versSegment(px, pz, l[i - 1], l[i])[0]); return m; };
const RIVIERE = [[60, -5], [55, 30], [50, 62], [55, 92], [52, 122], [58, 165]];
export const CHEMINS = [
  [[80, 124], [80, 95]],
  [[79, 114], [67, 100], [55, 93], [44, 87], [40, 77], [30, 70]],
  [[80, 98], [97, 91], [101, 76], [93, 65], [86, 60], [102, 41], [107, 36]],
  [[84, 122], [98, 116], [108, 108]],
  [[80, 126], [86.5, 133], [87, 143]],
];
/** L'arche des quatre vents : on sort de la vallée par là, vers les grandes landes. */
export const PASSAGE = { x: 87, z: 141 };
const RAMPE = [[86, 60], [102, 41]];

for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
  const i = idx(x, z), b = relief(x, z, 26), rug = relief(x, z, 7, 3);
  let h = 3.6 + b * 3, s = S.HERBE;
  const dv = Math.hypot(x - 80, z - 124); h = mel(4, h, doux(15, 26, dv));
  const da = Math.hypot(x - 80, z - 78); h = mel(6, h, doux(16, 28, da));
  if (x < 50 && z > 36) s = S.SOUSBOIS;
  // bord de la vallée
  const bord = Math.min(x, z, N - 1 - x, N - 1 - z) - rug * 7;
  if (bord < 6) { h += (6 - bord) * 1.3 + 4; s = h > 9 ? S.ROCHE : s; }
  // rivière
  const dr = versLigne(x, z, RIVIERE) + (rug - 0.5) * 1.6;
  if (dr < 7) { h = Math.min(h, mel(2.6, h, doux(4, 7, dr))); if (dr < 4.6) s = S.SABLE; if (dr < 3.2) h = 0; }
  // plateau des falaises
  const dp = Math.hypot(x - 114, (z - 30) * 1.05) + (rug - 0.5) * 5;
  if (dp < 30) { h = Math.max(h, 11 + (rug > 0.72 ? 1 : 0)); s = rug > 0.55 ? S.ROCHE : S.HERBE; }
  const [ra, rt] = versSegment(x, z, ...RAMPE);
  if (ra < 3.2) { h = mel(5, 11, rt); s = S.CHEMIN; }
  // gorge autour de la source des falaises
  const df = Math.hypot(x - 118, z - 24);
  if (df < 15.5) { h = 11; s = df < 10 ? S.HERBE : S.ROCHE; if (df > 9.5 && df < 14) h = 0; }
  // creux de la source du bois
  const db = Math.hypot(x - 22, z - 64), dc = versSegment(x, z, [22, 64], [42, 78])[0];
  if (db < 15 && dc > 2.6) { if (db > 10) { h = 10 + rug * 3; s = S.ROCHE; } else h = 4; } else if (dc < 2.6 && db < 22) h = 4;
  // lac du marais et ses îles
  const dl = Math.hypot((x - 131) / 25, (z - 108) / 22);
  if (dl < 1.35 && df > 30) { h = mel(3, Math.min(h, 7), doux(1.02, 1.35, dl)); s = dl < 1.2 ? S.VASE : s; if (dl < 1) h = 0; }
  if (Math.hypot(x - 118, z - 108) < 3.6) { h = 3; s = S.VASE; }
  if (Math.hypot(x - 139, z - 108) < 9) { h = 3; s = S.VASE; }
  H[i] = Math.max(0, Math.round(h)); 
  const dch = Math.min(...CHEMINS.map(l => versLigne(x, z, l)));
  if (dch < 1.5 + rug * 0.8 && H[i] > EAU) s = S.CHEMIN;
  if (dv < 7 + rug * 3 || (da < 11 && rug > 0.6)) s = S.CHEMIN;
  SOL[i] = s;
}
// aucun mur d'une seule case sur les chemins : on lisse jusqu'à ce que tout soit franchissable à pied
for (let passe = 0; passe < 12; passe++) for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
  const i = idx(x, z); if (SOL[i] !== S.CHEMIN || H[i] <= EAU) continue;
  for (const v of [i - 1, i + 1, i - N, i + N]) if (SOL[v] === S.CHEMIN && H[v] > EAU && H[i] > H[v] + 1) H[i] = H[v] + 1;
}

// aucune case isolée d'où l'on ne pourrait plus sortir
for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
  const i = idx(x, z), v = [H[i - 1], H[i + 1], H[i - N], H[i + N]];
  if (H[i] > EAU && !v.some(h => h > 1 && h - H[i] <= 1 && h - H[i] >= -2)) H[i] = Math.max(...v);
}

/** Tablier de pont : cases d'eau à moins de `larg` du segment. Rend la liste des cases posées. */
export function poserPont(a, b, larg, haut) {
  const cases = [];
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const [d] = versSegment(x + 0.5, z + 0.5, a, b);
    if (d < larg && H[idx(x, z)] < haut) { PONT[idx(x, z)] = haut; cases.push([x, z]); }
  }
  return cases;
}
export const PONT_BOIS = poserPont([48, 89.5], [61, 96.5], 1.7, 4);
export const PONTS_RACINES = [[[104, 108], [116, 108]], [[120, 108], [132, 108]]];

// Un autre pays peut remplacer la vallée : les règles de passage restent les mêmes.
let pays = null;
export const changerDePays = t => { pays = t; };
export const sol = (x, z) => pays ? pays.sol(x, z) : dedans(x, z) ? PONT[idx(x, z)] || H[idx(x, z)] : 30;
export const estEau = (x, z) => pays ? pays.estEau(x, z) : dedans(x, z) && !PONT[idx(x, z)] && H[idx(x, z)] <= EAU - 1;

// ---------- Obstacles ronds ----------
const cases = new Map();
export function obstacle(x, z, r) {
  const o = { x, z, r };
  for (let i = Math.floor(x - r - 1); i <= x + r + 1; i++) for (let j = Math.floor(z - r - 1); j <= z + r + 1; j++) {
    const k = i * 1000 + j; if (!cases.has(k)) cases.set(k, new Set()); cases.get(k).add(o);
  }
  return o;
}
export function retirer(o) { for (const c of cases.values()) c.delete(o); }
const autour = (x, z) => pays ? pays.autour(x, z) : cases.get(Math.floor(x) * 1000 + Math.floor(z)) || [];
export function gene(x, z, r) { for (const o of autour(x, z)) if (Math.hypot(x - o.x, z - o.z) < o.r + r) return o; return null; }

export const franchit = (h, x, z) => { if (estEau(x, z)) return false; const d = sol(x, z) - h; return d <= 1.01 && d >= -2.01; };
/** Déplace un être rond : il monte d'un cube, descend de deux, glisse le long des obstacles. Rend vrai s'il a bougé. */
export function bouger(e, dx, dz, r = 0.4) {
  const h = sol(e.x, e.z), ox = e.x, oz = e.z;
  const libre = (x, z) => [[r, r], [-r, r], [r, -r], [-r, -r]].every(([a, b]) => franchit(h, x + a, z + b));
  const coince = !libre(e.x, e.z), ok = (x, z) => coince ? franchit(h, x, z) : libre(x, z);
  if (dx && ok(e.x + dx, e.z)) e.x += dx;
  if (dz && ok(e.x, e.z + dz)) e.z += dz;
  for (const o of autour(e.x, e.z)) {
    const vx = e.x - o.x, vz = e.z - o.z, d = Math.hypot(vx, vz) || 0.01, m = o.r + r - d;
    if (m > 0) { const nx = e.x + vx / d * m, nz = e.z + vz / d * m; if (franchit(h, nx, nz)) { e.x = nx; e.z = nz; } else { e.x = ox; e.z = oz; } }
  }
  return Math.hypot(e.x - ox, e.z - oz) > 1e-4;
}
/** Comme bouger, mais en l'air à la hauteur y : on passe au-dessus de tout ce qui est plus bas, eau comprise. */
export function voler(e, dx, dz, r, y, interdit = () => false) {
  const libre = (x, z) => !interdit(x, z) && [[r, r], [-r, r], [r, -r], [-r, -r]].every(([a, b]) => sol(x + a, z + b) <= y + 0.2), ox = e.x, oz = e.z;
  if (dx && libre(e.x + dx, e.z)) e.x += dx; if (dz && libre(e.x, e.z + dz)) e.z += dz;
  for (const o of autour(e.x, e.z)) { const vx = e.x - o.x, vz = e.z - o.z, d = Math.hypot(vx, vz) || 0.01, m = o.r + r - d; if (m > 0) { const nx = e.x + vx / d * m, nz = e.z + vz / d * m; if (libre(nx, nz)) { e.x = nx; e.z = nz; } else { e.x = ox; e.z = oz; } } }
}
/** Creux de la source du bois : tant que les rochers fendus tiennent, on n'y saute pas du haut des parois. */
export const creuxDuBois = (x, z) => !pays && (Math.hypot(x - 22, z - 64) < 12.5 || versSegment(x, z, [22, 64], [35, 73])[0] < 4.5);
/** Point d'arrivée d'un bond : le plus loin possible sur `portee`, à quatre cubes de dénivelé au plus. */
export function arriveeBond(x, z, dir, portee, interdit = () => false) {
  const h = sol(x, z);
  for (let d = portee; d > 0.8; d -= 0.25) {
    const nx = x + Math.sin(dir) * d, nz = z + Math.cos(dir) * d;
    if (!(pays || { dedans }).dedans(nx, nz) || interdit(nx, nz) || gene(nx, nz, 0.45)) continue;
    if ([[0, 0], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]].every(([a, b]) => !estEau(nx + a, nz + b) && Math.abs(sol(nx + a, nz + b) - h) <= 4)) return [nx, nz];
  }
  return [x, z];
}
export const versChemin = (x, z) => Math.min(...CHEMINS.map(l => versLigne(x, z, l)));

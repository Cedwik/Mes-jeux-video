// Bêtes sauvages des grandes landes : où elles vivent. Calcul seul, le même pour tous. Jamais près d'une route ni d'un village.
import { L, SITES, routes, terrain, natureDuSol } from './landes.js';
import { S, EAU } from './monde.js';
import { hasard } from './voxels.js';

export const LOIN_DES_ROUTES = 48; // plus que la distance de poursuite d'une bête (24) et que sa vue (11) réunies
export const CARRE = 56;
const points = routes.flatMap(r => r.l);
export const auxRoutes = (x, z) => { let m = 1e9; for (const [a, b] of points) { const d = (a - x) ** 2 + (b - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); }; // un point de route tous les vingt pas
const G = ['garde'], PAYS = { // garde : un épouvantail et ses corneilles
  [S.SOUSBOIS]: ['loup', 'sanglier', 'roncier', 'tisseuse', 'tisseuse', 'corneille'], [S.VASE]: ['crapaud', 'follet', 'escargot'], [S.ROCHE]: ['eclat', 'escargot', 'corneille', 'eclat'], [S.NEIGE]: ['loup', 'eclat', 'follet'],
  [S.LANDE]: ['sanglier', 'loup', 'corneille', 'escargot', 'roncier', ...G], [S.PRE]: ['sanglier', 'corneille', 'loup', ...G, ...G], [S.HERBE]: ['sanglier', 'roncier', 'loup', 'tisseuse', 'corneille', 'escargot', ...G], [S.SABLE]: ['crapaud', 'follet'],
};
const NOMBRE = { loup: 3, sanglier: 2, roncier: 2, crapaud: 2, eclat: 2, corneille: 4, follet: 3, tisseuse: 2, escargot: 1, garde: 3 };
export const tenable = (x, z) => { const h = terrain.sol(x, z); return h >= EAU && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => Math.abs(terrain.sol(x + a, z + b) - h) <= 1 && !terrain.estEau(x + a, z + b)) && terrain.autour(x, z).every(o => Math.hypot(o.x - x, o.z - z) > o.r + 0.7); };
/** Une place où tenir, au plus près d'un point. */
export function place(x, z, k, r = 9) { for (let e = 0; e < 14; e++) { const a = hasard(k, e, x | 0) * 6.283, d = e * r / 14, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (tenable(X, Z)) return [X, Z]; } return null; }
const garde = new Map();
/** Les bêtes d'un carré de pays : [espèce, x, z, aïeul]. Souvent aucune. Un aïeul est plus grand, plus fort et porte un nom. */
export function harde(i, j) {
  const k = i * 1000 + j; if (garde.has(k)) return garde.get(k); const l = []; garde.set(k, l); if (garde.size > 600) garde.delete(garde.keys().next().value);
  if (hasard(i, 71, j) > 0.72) return l; const x = (i + 0.15 + hasard(i, 72, j) * 0.7) * CARRE, z = (j + 0.15 + hasard(i, 73, j) * 0.7) * CARRE;
  if (Math.min(x, z, L - x, L - z) < 110 || auxRoutes(x, z) < LOIN_DES_ROUTES + 14 || Object.values(SITES).some(s => Math.hypot(s.x - x, s.z - z) < s.r + s.bord + 30)) return l;
  const c = place(x, z, k); if (!c) return l; const p = PAYS[natureDuSol(...c)] || PAYS[S.HERBE], t = p[Math.floor(hasard(i, 74, j) * p.length)], n = t === 'garde' ? 3 : 1 + Math.floor(hasard(i, 75, j) * NOMBRE[t]), aieul = hasard(i, 76, j) < 0.11;
  for (let q = 0; q < n; q++) { const b = q ? place(c[0] + Math.cos(q * 2.4 + k) * 3, c[1] + Math.sin(q * 2.4 + k) * 3, k + q, 3) : c; if (b && Math.abs(terrain.sol(...b) - terrain.sol(...c)) <= 2) l.push([t !== 'garde' ? t : q ? 'corneille' : 'epouvantail', ...b, aieul && !q]); } return l;
}

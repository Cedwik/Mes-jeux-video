// Bêtes sauvages des grandes landes : où elles vivent. Calcul seul, le même pour tous. Jamais près d'une route ni d'un village.
import { L, SITES, CLAIRS, auxRoutes, terrain, region } from './landes.js';
import { EAU } from './monde.js';
import { hasard } from './voxels.js';

export const LOIN_DES_ROUTES = 48; // plus que la distance de poursuite d'une bête (24) et que sa vue (11) réunies
export const CARRE = 56;
export const PAYS = { // garde : un épouvantail et ses corneilles
  couchant: ['corneille', 'sanglier', 'loup'], morven: ['sanglier', 'loup', 'roncier', 'tisseuse'], carrefour: ['sanglier', 'garde', 'loup', 'sanglier'], lac: ['crapaud', 'roncier', 'crapaud', 'tisseuse'], brulis: ['follet', 'roncier', 'corneille', 'follet'], tourbieres: ['crapaud', 'follet', 'escargot'],
  pres: ['garde', 'corneille', 'loup', 'garde'], ventsou: ['loup', 'escargot', 'corneille', 'loup'], pierres: ['eclat', 'escargot', 'eclat', 'corneille'], marches: ['loup', 'eclat', 'tisseuse'], cimes: ['eclat', 'loup', 'follet'],
};
/** Terrains de chasse des quêtes : { x, z, r, bete }. L'espèce demandée y est toujours là. Rempli par quetes.js. */
export const CHASSES = [];
const NOMBRE = { loup: 3, sanglier: 2, roncier: 2, crapaud: 2, eclat: 2, corneille: 4, follet: 3, tisseuse: 2, escargot: 1, garde: 3 };
export const tenable = (x, z) => { const h = terrain.sol(x, z); return h >= EAU && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => Math.abs(terrain.sol(x + a, z + b) - h) <= 1 && !terrain.estEau(x + a, z + b)) && terrain.autour(x, z).every(o => Math.hypot(o.x - x, o.z - z) > o.r + 0.7); };
/** Une place où tenir, au plus près d'un point. */
export function place(x, z, k, r = 9) { for (let e = 0; e < 14; e++) { const a = hasard(k, e, x | 0) * 6.283, d = e * r / 14, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (tenable(X, Z)) return [X, Z]; } return null; }
const garde = new Map(), borne = v => Math.min(L - 1, v);
/** Places que les bêtes sauvages laissent libres. Rempli par quetes.js. */
export const CALMES = [];
const permise = (x, z) => Math.min(x, z, L - x, L - z) > 110 && auxRoutes(x, z) > LOIN_DES_ROUTES + 5 && !Object.values(SITES).some(s => Math.hypot(s.x - x, s.z - z) < s.r + s.bord + 30) && !CLAIRS.some(c => Math.abs(c.x - x) < 36 && Math.abs(c.z - z) < 36 && Math.hypot(c.x - x, c.z - z) < 36) && !CALMES.some(c => Math.hypot(c.x - x, c.z - z) < 34);
/** Niveau des bêtes à cet endroit, du plus bas au plus haut. Au couchant, où tout commence, il monte à mesure qu'on s'éloigne de la halte de Fougère. */
const BERCEAU = [601, 5390], PALIERS = [270, 520, 820, 1180];
export const niveauxEn = (x, z) => { const r = region(borne(x), borne(z)); if (r.id !== 'couchant') return r.niv; const d = Math.hypot(x - BERCEAU[0], z - BERCEAU[1]), n = 1 + PALIERS.filter(p => d > p).length; return [n, n]; };
/** Les bêtes d'un carré de pays : [espèce, x, z, aïeul]. Souvent aucune. Chacune a son coin, à une vingtaine de pas au moins de toute autre : plus loin qu'elles ne voient, pour qu'on n'en affronte qu'une à la fois.
 *  Un aïeul est plus grand, plus fort et porte un nom. */
export function harde(i, j) {
  const k = i * 1000 + j; if (garde.has(k)) return garde.get(k); const l = []; garde.set(k, l); if (garde.size > 3000) garde.delete(garde.keys().next().value);
  const X = (i + 0.5) * CARRE, Z = (j + 0.5) * CARRE, but = CHASSES.find(c => Math.hypot(c.x - X, c.z - Z) < c.r); if (!but && hasard(i, 71, j) > 0.66) return l;
  const p = PAYS[region(borne(X), borne(Z)).id], t0 = but ? (but.bete === 'epouvantail' ? 'garde' : but.bete) : p[Math.floor(hasard(i, 74, j) * p.length)], doux = niveauxEn(X, Z)[1] < 3, t = doux && !but && t0 === 'loup' ? 'sanglier' : t0, n = t === 'garde' ? 3 : 1 + Math.floor(hasard(i, 75, j) * NOMBRE[t]), aieul = !doux && hasard(i, 76, j) < 0.11, tour = Math.floor(hasard(i, 77, j) * 4);
  for (let q = 0; q < 4 && l.length < n; q++) { const c = (q * 3 + tour) % 4, x = (i + 0.25 + (c & 1) * 0.5) * CARRE + (hasard(i, 80 + q, j) - 0.5) * 3, z = (j + 0.25 + (c >> 1) * 0.5) * CARRE + (hasard(i, 90 + q, j) - 0.5) * 3; if (!permise(x, z)) continue; const b = place(x, z, k + q, 3); if (b) l.push([t !== 'garde' ? t : l.length ? 'corneille' : 'epouvantail', ...b, aieul && !l.length]); } return l;
}

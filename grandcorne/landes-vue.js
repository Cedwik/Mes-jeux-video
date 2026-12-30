// Affichage des grandes landes : terrain fin et plantes près du héros, terrain grossier jusqu'à l'horizon.
// Les morceaux se créent quelques-uns par image et se jettent dès qu'on s'éloigne.
import * as THREE from 'three';
import { Tas, OMBRE, matiere, commun, hasard } from './voxels.js';
import { S, EAU, relief } from './monde.js';
import { scene, tons, terre, strates, matTerrain, matDecor, matPlante, matBrut, geoDecor, vue, horizon } from './scene.js';
import { L, P, morceau, cellule } from './landes.js';

const LOIN = 120, PAS = 4, NP = L / P, NL = L / LOIN; // côté d'un morceau d'horizon, côté de ses cases
const ecorce = new THREE.Color('#5a3c28'), eauFond = new THREE.Color('#5a6a5a'), bleu = new THREE.Color('#2f8583'), planche = ['#8a6240', '#79543a', '#9a7049'].map(c => new THREE.Color(c));
const cimes = [['#e0702a', '#cc5a22'], ['#f0ad3a', '#dd952c'], ['#b93a26', '#9d2f22'], ['#8f9a3c', '#7a8a35'], ['#3f6150', '#345445'], ['#8b9550', '#77843f'], ['#8b8f8a', '#6a6f70'], ['#3a332e', '#4a3f36']].map(l => l.map(c => new THREE.Color(c)));
const matEau = matiere({ EAU: 1 }, { transparent: true, opacity: 0.86 }), matLoin = matiere({ LOIN: 1 });
const COTES = [[1, 0, [1, 1], [1, 0]], [-1, 0, [0, 0], [0, 1]], [0, 1, [0, 1], [1, 1]], [0, -1, [1, 0], [0, 0]]];
const pres = new Map(), loins = new Map(), pays = new THREE.Group(); let centre = null, portee = 3, porteeLoin = 4;

/** Hauteurs d'un morceau avec une bordure d'une case, prises dans les morceaux voisins. */
function bordure(cx, cz) {
  const T = P + 2, h = new Uint8Array(T * T), c = morceau(cx, cz);
  for (let z = 0; z < P; z++) h.set(c.H.subarray(z * P, z * P + P), (z + 1) * T + 1);
  const lire = (x, z) => { const X = cx * P + x, Z = cz * P + z; if (X < 0 || Z < 0 || X >= L || Z >= L) return 0; return morceau(X / P | 0, Z / P | 0).H[(Z % P) * P + X % P]; };
  for (let i = -1; i <= P; i++) { h[i + 1] = lire(i, -1); h[(P + 1) * T + i + 1] = lire(i, P); h[(i + 1) * T] = lire(-1, i); h[(i + 1) * T + P + 1] = lire(P, i); } return h;
}
const jeter = m => { m.removeFromParent(); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); };

function creerPres(cx, cz) {
  const c = morceau(cx, cz), T = P + 2, B = bordure(cx, cz), h = (x, z) => B[(z + 1) * T + x + 1], t = new Tas(), e = new Tas(), X0 = cx * P, Z0 = cz * P, g = new THREE.Group(), plan = new Uint8ClampedArray(P * P * 4); g.position.set(X0, 0, Z0);
  for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) {
    const i = z * P + x, y = h(x, z), s = c.SOL[i], r = relief(X0 + x, Z0 + z, 9, 5), col = y < EAU ? eauFond : tons[s][r > 0.6 ? 1 : r < 0.36 ? 2 : 0];
    const o = (a, b) => { const p = h(x + a, z) > y ? 1 : 0, q = h(x, z + b) > y ? 1 : 0, d = h(x + a, z + b) > y ? 1 : 0; return OMBRE[p && q ? 0 : 3 - p - q - d]; };
    t.face([[x, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z]], [0, 1, 0], col, [o(-1, -1), o(-1, 1), o(1, 1), o(1, -1)]);
    for (const [dx, dz, a, b] of COTES) {
      const v = h(x + dx, z + dz);
      for (let k = v; k < y; k++) { const haut = y - 1 - k, q = s === S.ROCHE || s === S.NEIGE && haut > 0 || haut > 3 ? strates[(k + Math.round(r * 2)) % 4] : haut === 0 ? col : terre[k % 2], bas = k === v ? 0.62 : 0.94; t.face([[x + a[0], k, z + a[1]], [x + b[0], k, z + b[1]], [x + b[0], k + 1, z + b[1]], [x + a[0], k + 1, z + a[1]]], [dx, 0, dz], q, [bas, bas, 0.94, 0.94]); }
    }
    if (y < EAU) { const b = (a, d) => [h(x + a, z), h(x, z + d), h(x + a, z + d)].some(v => v >= EAU) ? 1.5 : 1; e.face([[x, 1.62, z], [x, 1.62, z + 1], [x + 1, 1.62, z + 1], [x + 1, 1.62, z]], [0, 1, 0], bleu, [b(-1, -1), b(-1, 1), b(1, 1), b(1, -1)]); }
    const p = c.PONT[i];
    if (p) for (let k = 0; k < 3; k++) { const q = planche[Math.floor(hasard(X0 + x, k, Z0 + z) * 3)], a = x + k / 3 + 0.02, b = a + 0.3, y1 = p - hasard(X0 + x, k + 9, Z0 + z) * 0.06, y0 = p - 0.25; t.face([[a, y1, z], [a, y1, z + 1], [b, y1, z + 1], [b, y1, z]], [0, 1, 0], q, [1, 1, 1, 1]); t.face([[b, y0, z + 1], [b, y0, z], [b, y1, z], [b, y1, z + 1]], [1, 0, 0], q, [0.6, 0.6, 0.8, 0.8]); t.face([[a, y0, z + 1], [b, y0, z + 1], [b, y1, z + 1], [a, y1, z + 1]], [0, 0, 1], q, [0.6, 0.6, 0.8, 0.8]); t.face([[b, y0, z], [a, y0, z], [a, y1, z], [b, y1, z]], [0, 0, -1], q, [0.6, 0.6, 0.8, 0.8]); }
    const m = p ? planche[0] : y < EAU ? bleu : tons[s][0], k = p || y >= EAU ? 1.05 + Math.max(-0.25, Math.min(0.2, (y - h(x, z - 1)) * 0.12)) : 1; q3.copy(m).convertLinearToSRGB(); plan.set([q3.r * 255 * k, q3.g * 255 * k, q3.b * 255 * k, 255], i * 4);
  }
  const sol = new THREE.Mesh(t.geometrie(), matTerrain); sol.castShadow = sol.receiveShadow = true; g.add(sol); if (e.p.length) { const m = new THREE.Mesh(e.geometrie(), matEau); m.receiveShadow = true; g.add(m); }
  const image = document.createElement('canvas'); image.width = image.height = P; image.getContext('2d').putImageData(new ImageData(plan, P, P), 0, 0);
  const o = { cx, cz, g, image, fins: null, gros: null, petits: null, herbes: null }; semer(o, c); pays.add(g); return o;
}
const q3 = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0);
function lots(g, liste, mat, gros, ombre) { // liste : [nom, v, x, y, z, taille, rot]
  const r = new THREE.Group(), n = new Map(); for (const a of liste) { const k = a[0] + a[1]; if (!n.has(k)) n.set(k, []); n.get(k).push(a); }
  for (const l of n.values()) { const im = new THREE.InstancedMesh(geoDecor(l[0][0], l[0][1], gros), l[0][0] === 'caillou' ? matBrut : mat, l.length); l.forEach((a, i) => im.setMatrixAt(i, _m.compose(_p.set(a[2] + hasard(i, a[2], a[4]) * 0.05, a[3] + hasard(a[2], i, a[4]) * 0.018, a[4] + hasard(a[4], a[2], i) * 0.05), _q.setFromAxisAngle(HAUT, a[6]), _s.setScalar(a[5])))); im.castShadow = ombre; im.receiveShadow = true; im.computeBoundingSphere(); r.add(im); }
  g.add(r); return r;
}
function semer(o, c) {
  const X0 = c.cx * P, Z0 = c.cz * P, arbres = c.arbres.map(a => [a.n, a.v, a.x - X0, a.y - 0.02, a.z - Z0, a.t, a.rot]), petites = [];
  for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) {
    const i = z * P + x, s = c.SOL[i], y = c.H[i], X = X0 + x, Z = Z0 + z, r = hasard(X, 11, Z); if (y < EAU || c.PONT[i]) continue;
    const nom = s === S.NEIGE ? null : s === S.CHEMIN ? (r < 0.012 ? 'caillou' : null) : s === S.ROCHE ? (r < 0.07 ? 'caillou' : r < 0.11 ? 'bruyere' : null) : s === S.SOUSBOIS ? (r < 0.1 ? 'fougere' : r < 0.115 ? 'champi' : r < 0.18 ? 'herbe' : null) : s === S.VASE ? (r < 0.15 ? 'roseau' : r < 0.26 ? 'herbe' : null)
      : s === S.CENDRE ? (r < 0.02 ? 'caillou' : r < 0.05 ? 'bruyere' : r < 0.075 ? 'fougere' : null) : s === S.SABLE ? (r < 0.04 ? 'caillou' : r < 0.1 ? 'roseau' : null) : s === S.LANDE ? (r < 0.22 ? 'bruyere' : r < 0.29 ? 'herbe' : r > 0.992 ? 'caillou' : null) : r < (s === S.PRE ? 0.16 : 0.12) ? 'herbe' : r < 0.18 && s === S.HERBE ? 'bruyere' : r > 0.994 ? 'caillou' : null;
    if (nom) petites.push([nom, 0, x + 0.2 + hasard(X, 12, Z) * 0.6, y - 0.02, z + 0.2 + hasard(X, 13, Z) * 0.6, (0.8 + hasard(X, 14, Z) * 0.7) * (nom === 'caillou' ? 0.8 : 1), r * 60]);
  }
  o.fins = lots(o.g, arbres, matDecor, 1, true); o.gros = lots(o.g, arbres, matDecor, 2, true); o.petits = lots(o.g, arbres, matDecor, 3, false); o.herbes = lots(o.g, petites, matPlante, 1, false);
}

const c4 = {}; // une case de l'horizon vaut seize cases du sol
function creerLoin(lx, lz) {
  const n = LOIN / PAS, T = n + 2, B = new Float32Array(T * T), K = new Array(T * T), t = new Tas(), X0 = lx * LOIN, Z0 = lz * LOIN;
  for (let z = -1; z <= n; z++) for (let x = -1; x <= n; x++) { const X = X0 + x * PAS + 2, Z = Z0 + z * PAS + 2, i = (z + 1) * T + x + 1; if (X < 0 || Z < 0 || X >= L || Z >= L) { B[i] = 0; continue; } cellule(X, Z, c4); B[i] = c4.p || (c4.h < EAU ? 1.62 : c4.h); K[i] = [c4.p ? planche[0] : c4.h < EAU ? bleu : tons[c4.s][(q => q > 0.6 ? 1 : q < 0.36 ? 2 : 0)(relief(X, Z, 9, 5))], c4.a, c4.e, c4.s, c4.h < EAU]; }
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    const i = (z + 1) * T + x + 1, y = B[i] - 0.35, [col, a, e, s, mouille] = K[i], x0 = x * PAS, z0 = z * PAS, x1 = x0 + PAS, z1 = z0 + PAS;
    t.face([[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], [0, 1, 0], col, mouille ? [1.1, 1.1, 1.1, 1.1] : [0.95, 0.95, 0.95, 0.95]);
    for (const [dx, dz, p, q] of COTES) { const v = B[i + dx + dz * T] - 0.35; if (v < y) t.face([[x0 + p[0] * PAS, v, z0 + p[1] * PAS], [x0 + q[0] * PAS, v, z0 + q[1] * PAS], [x0 + q[0] * PAS, y, z0 + q[1] * PAS], [x0 + p[0] * PAS, y, z0 + p[1] * PAS]], [dx, 0, dz], y - v > 2.5 || s === S.ROCHE ? strates[(x + z) % 4] : col, [0.72, 0.72, 0.9, 0.9]); }
    if (mouille) continue; const r = hasard(X0 + x0, 79, Z0 + z0); if (r > a * 1.45) continue;
    const c = cimes[e][r * 977 % 1 > 0.5 ? 1 : 0], l = e === 4 ? 1.3 : e === 6 ? 1.1 : e === 7 ? 0.35 : 1.75, cx = x0 + 1 + hasard(x0, r * 99, 1) * 2, cz = z0 + 1 + hasard(x0, r * 99, 2) * 2, b = y + [2.6, 2.6, 2.6, 2.6, 1.4, 2.2, 0, 0][e], h = y + [5.7, 5.7, 5.7, 5.7, 6.4, 5.2, 1.6, 5][e] + r * 2, u = cx - l, w = cx + l, f = cz - l, k = cz + l;
    t.face([[u, h, f], [u, h, k], [w, h, k], [w, h, f]], [0, 1, 0], c, [1, 1, 1, 1]);
    for (const [nx, nz, p, q] of [[1, 0, [w, k], [w, f]], [-1, 0, [u, f], [u, k]], [0, 1, [u, k], [w, k]], [0, -1, [w, f], [u, f]]]) t.face([[p[0], b, p[1]], [q[0], b, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], [nx, 0, nz], c, [0.6, 0.6, 0.95, 0.95]);
    if (e < 6) for (const [nx, nz, i, j] of [[0, 1, 0.3, 0], [0, -1, -0.3, 0], [1, 0, 0, -0.3], [-1, 0, 0, 0.3]]) t.face([[cx - i, y, cz - j], [cx + i, y, cz + j], [cx + i, b, cz + j], [cx - i, b, cz - j]], [nx, 0, nz], ecorce, [1, 1, 0.8, 0.8]);
  }
  const m = new THREE.Mesh(t.geometrie(), matLoin); m.name = 'lointain'; m.position.set(X0, 0, Z0); pays.add(m); return m;
}

const file = (n, cx, cz, r, mur, rond) => { const l = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (cx + i >= 0 && cz + j >= 0 && cx + i < mur && cz + j < mur && (!rond || i * i + j * j <= (r + 0.5) ** 2)) l.push([cx + i, cz + j, i * i + j * j]); return l.sort((a, b) => a[2] - b[2]); };
/** Tient le pays à jour autour d'un point. tout : ne rend la main qu'une fois tout en place. */
export function suivre(x, z, tout = false) {
  portee = vue.qualite ? 3 : 2; porteeLoin = [2, 3, 4][vue.qualite]; const cx = x / P | 0, cz = z / P | 0, lx = x / LOIN | 0, lz = z / LOIN | 0; let reste = tout ? 1e9 : 1, pleins = true;
  for (const [i, j] of file(0, cx, cz, portee, NP)) { const k = i * 1000 + j; if (!pres.has(k)) { if (reste <= 0) { pleins = false; break; } pres.set(k, creerPres(i, j)); reste--; } }
  for (const [k, o] of pres) if (Math.max(Math.abs(o.cx - cx), Math.abs(o.cz - cz)) > portee + 1) { o.g.traverse(m => { if (m.isInstancedMesh) m.dispose(); else if (m.isMesh) m.geometry.dispose(); }); o.g.removeFromParent(); pres.delete(k); }
  for (const [i, j] of file(0, lx, lz, porteeLoin, NL, true)) { const k = i * 1000 + j; if (!loins.has(k)) { if (reste <= 0) break; loins.set(k, creerLoin(i, j)); reste--; } }
  for (const [k, m] of loins) if (Math.hypot(m.position.x / LOIN - lx, m.position.z / LOIN - lz) > porteeLoin + 1.6) { jeter(m); loins.delete(k); }
  if (pleins) centre = [cx, cz]; const c = centre || [cx, cz]; commun.uPres.value.set((c[0] - portee) * P + 1, (c[1] - portee) * P + 1, (c[0] + portee + 1) * P - 1, (c[1] + portee + 1) * P - 1);
  const net = [30, 36, 46][vue.qualite], bas = [18, 24, 36][vue.qualite]; // distances des arbres détaillés et des petites plantes
  for (const o of pres.values()) { const d = Math.max(Math.abs(o.cx * P + 15 - x), Math.abs(o.cz * P + 15 - z)) - 15; o.fins.visible = d < net - 15; o.gros.visible = !o.fins.visible && d < 48; o.petits.visible = d >= 48; o.herbes.visible = d < bas - 8; }
}
export const montrer = v => { pays.visible = v; };
export function ouvrir() { scene.add(pays); commun.uZones.value.forEach(z => z.set(-9999, -9999, 1, 0)); const f = [250, 360, 470][vue.qualite]; horizon(f * 0.22, f); }
/** Images carrées des morceaux présents, pour la petite carte. */
export const images = () => pres.values();
export const etat = () => ({ pres: pres.size, loins: loins.size });

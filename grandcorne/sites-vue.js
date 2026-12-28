// Affichage des villages et du donjon des grandes landes.
import * as THREE from 'three';
import { Tas, OMBRE, matiere, hasard } from './voxels.js';
import { scene, matDecor, matVif, geoDecor } from './scene.js';
import { SITES, EMBUSCADES, terrain } from './landes.js';
import { BATIS } from './sites.js';
import * as D from './donjon.js';

// ---------- Villages ----------
const lieux = [...Object.entries(SITES).map(([id, s]) => ({ id, x: s.x, z: s.z, loin: 460 })), ...EMBUSCADES.map(e => ({ id: e.id, x: e.x, z: e.z, loin: 150 }))];
const groupes = {}, ailes = new THREE.Group();
const lot = (g, nom, v, mat, l) => { // l : [x, y, z, rot, taille]
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), haut = new THREE.Vector3(0, 1, 0), im = new THREE.InstancedMesh(geoDecor(nom, v), mat, l.length);
  l.forEach(([x, y, z, r, t], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(haut, r), new THREE.Vector3(t, t, t)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); return im;
};
export function batir() {
  for (const s of lieux) { const id = s.id;
    const g = groupes[id] = new THREE.Group(), n = new Map(); g.position.set(s.x, 0, s.z); scene.add(g);
    for (const b of BATIS) if (b.site === id) { const k = b.n + b.v; if (!n.has(k)) n.set(k, []); n.get(k).push(b); }
    for (const l of n.values()) lot(g, l[0].n, l[0].v, l[0].n === 'lanterne' || l[0].n === 'menhir' ? matVif : matDecor, l.map(b => [b.x - s.x, terrain.sol(b.x, b.z) - 0.03, b.z - s.z, b.rot, b.t]));
    const mo = BATIS.find(b => b.site === id && b.n === 'moulin'); if (mo) { const a = new THREE.Mesh(geoDecor('ailes'), matDecor); a.castShadow = true; a.position.z = 3.8; ailes.add(a); const p = new THREE.Group(); p.position.set(mo.x - s.x, terrain.sol(mo.x, mo.z) + 8.6, mo.z - s.z); p.rotation.y = mo.rot; p.add(ailes); g.add(p); }
  }
}
export function animerSites(x, z, temps, dehors) { for (const s of lieux) groupes[s.id].visible = dehors && Math.hypot(s.x - x, s.z - z) < s.loin; if (ailes.children[0]) ailes.children[0].rotation.z = temps * 0.5; }

// ---------- Donjon ----------
const C = c => new THREE.Color(c), sols = [['#5a616a', '#525963', '#636b75'], ['#566150', '#4c5747', '#616d58'], ['#67506a', '#5b4660', '#735b76'], ['#7a746c', '#6e6962', '#857f76']].map(l => l.map(C)), mur = ['#4d5560', '#454c57', '#566069'].map(C), noir = C('#0d1216'), gouffre = C('#1d5f66');
let donjon = null, grilles = [], steles = [], lueurs = [], coffre; export let plan;
export function creuser() {
  if (donjon) return; donjon = new THREE.Group(); scene.add(donjon); const { N, H, DALLE } = D, h = (x, z) => x < 0 || z < 0 || x >= N || z >= N ? D.MUR : H[z * N + x], t = new Tas(), e = new Tas();
  plan = document.createElement('canvas'); plan.width = plan.height = N; const g2 = plan.getContext('2d');
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const y = h(x, z), plein = y === D.MUR; if (plein && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([a, b]) => h(x + a, z + b) === D.MUR)) continue;
    const joint = (x % 2 === 0) !== (z % 2 === 0) ? 0 : 1, c = plein ? noir : sols[DALLE[z * N + x]][(hasard(x >> 1, 5, z >> 1) * 3 + joint) % 3 | 0], o = (a, b) => { const p = h(x + a, z) > y ? 1 : 0, q = h(x, z + b) > y ? 1 : 0, d = h(x + a, z + b) > y ? 1 : 0; return OMBRE[p && q ? 0 : 3 - p - q - d]; };
    t.face([[x, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z]], [0, 1, 0], c, [o(-1, -1), o(-1, 1), o(1, 1), o(1, -1)]);
    for (const [dx, dz, a, b] of [[1, 0, [1, 1], [1, 0]], [-1, 0, [0, 0], [0, 1]], [0, 1, [0, 1], [1, 1]], [0, -1, [1, 0], [0, 0]]]) for (let k = h(x + dx, z + dz); k < y; k++) { const s = k === h(x + dx, z + dz) ? 0.6 : 0.95; t.face([[x + a[0], k, z + a[1]], [x + b[0], k, z + b[1]], [x + b[0], k + 1, z + b[1]], [x + a[0], k + 1, z + a[1]]], [dx, 0, dz], mur[(hasard(x + dz, k, z + dx) * 3) | 0], [s, s, 0.95, 0.95]); }
    if (y < 2) e.face([[x, 0.6, z], [x, 0.6, z + 1], [x + 1, 0.6, z + 1], [x + 1, 0.6, z]], [0, 1, 0], gouffre, [1, 1, 1, 1]);
    g2.fillStyle = plein ? '#2a323a' : y < 2 ? '#2f8583' : y > D.SOL ? '#a39c90' : '#77808a'; g2.fillRect(x, z, 1, 1);
  }
  const m = new THREE.Mesh(t.geometrie(), matiere({ GRAIN: 1, TROUE: 1 })); m.castShadow = m.receiveShadow = true; donjon.add(m, new THREE.Mesh(e.geometrie(), matiere({ EAU: 1 })));
  lot(donjon, 'pilier', 0, matDecor, D.piliers.map(p => [p.x, D.terrain.sol(p.x, p.z) - 0.02, p.z, 0, 1])); lot(donjon, 'torche', 0, matVif, D.TORCHES.map(([x, z]) => [x, D.terrain.sol(x, z) + 1.6, z, 0, 1]));
  grilles = D.GRILLES.map(({ x, z }) => { const q = new THREE.Mesh(geoDecor('grille'), matVif); q.position.set(x, D.SOL, z); q.castShadow = true; donjon.add(q); return q; });
  steles = D.PIERRES.map(({ x, z }) => { const q = new THREE.Mesh(geoDecor('stele'), matVif); q.position.set(x, D.terrain.sol(x, z), z); q.castShadow = true; donjon.add(q); return q; });
  coffre = new THREE.Mesh(geoDecor('coffre'), matVif); coffre.position.set(D.COFFRE.x, D.SOL, D.COFFRE.z); coffre.scale.setScalar(1.5); donjon.add(coffre);
  lueurs = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#b99cff', 60, 17, 1.6); donjon.add(l); return l; }); const l = new THREE.PointLight('#ffd9a0', 34, 17, 1.4); donjon.add(l); lueurs.push(l);
}
export function montrerDonjon(v) { if (donjon) donjon.visible = v; }
/** etat : { pierres, vaincu, coffre }. Les grilles ouvertes s'enfoncent dans le sol. */
export function animerDonjon(j, dt, temps, etat) {
  D.TORCHES.map(t => [Math.hypot(t[0] - j.x, t[1] - j.z), t]).sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(([, [x, z]], i) => { lueurs[i].position.set(x, D.terrain.sol(x, z) + 3.6, z); lueurs[i].intensity = 60 + Math.sin(temps * 7 + i * 2) * 7; }); lueurs[4].position.set(j.x, j.y + 6.5, j.z + 1.5);
  grilles.forEach((g, i) => { const b = D.ouvertes[i] ? D.SOL - 4.4 : D.SOL; g.position.y += Math.max(-dt * 2.2, Math.min(dt * 6, b - g.position.y)); }); steles.forEach((s, i) => { const q = geoDecor('stele', etat.pierres[i] ? 1 : 0); if (s.geometry !== q) s.geometry = q; }); const q = geoDecor(etat.coffre ? 'coffreOuvert' : 'coffre'); if (coffre.geometry !== q) coffre.geometry = q;
}

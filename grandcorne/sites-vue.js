// Affichage des villages et du donjon des grandes landes.
import * as THREE from 'three';
import { Tas, OMBRE, matiere, hasard } from './voxels.js';
import { scene, matDecor, matVif, geoDecor } from './scene.js';
import { SITES, EMBUSCADES, terrain } from './landes.js';
import { BATIS } from './sites.js';
import { LIEUX } from './lieux.js';

// ---------- Villages ----------
const lieux = [...Object.entries(SITES).map(([id, s]) => ({ id, x: s.x, z: s.z, loin: 460 })), ...EMBUSCADES.map(e => ({ id: e.id, x: e.x, z: e.z, loin: 150 })), ...LIEUX], parLieu = new Map();
const groupes = {}, ailes = new THREE.Group();
const lot = (g, nom, v, mat, l) => { // l : [x, y, z, rot, taille]
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), haut = new THREE.Vector3(0, 1, 0), im = new THREE.InstancedMesh(geoDecor(nom, v), mat, l.length);
  l.forEach(([x, y, z, r, t], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(haut, r), new THREE.Vector3(t, t, t)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); return im;
};
const VIFS = { lanterne: 1, menhir: 1, feu: 1, autel: 1, affleure: 1, amer_phare: 1 }; let pris = () => false;
/** Les lieux se montent à l'approche et se démontent loin derrière. ouvert(id) : ce coffre est-il déjà vidé ? */
export function batir(ouvert) {
  pris = ouvert; for (const b of BATIS) { if (!parLieu.has(b.site)) parLieu.set(b.site, []); parLieu.get(b.site).push(b); }
}
function monter(s) {
  { const id = s.id;
    const g = groupes[id] = new THREE.Group(), n = new Map(); g.position.set(s.x, 0, s.z); scene.add(g);
    for (const b of parLieu.get(id) || []) { const k = b.n + b.v; if (!n.has(k)) n.set(k, []); n.get(k).push(b); }
    for (const l of n.values()) lot(g, l[0].n, l[0].v, VIFS[l[0].n] ? matVif : matDecor, l.map(b => [b.x - s.x, terrain.sol(b.x, b.z) - 0.03, b.z - s.z, b.rot, b.t]));
    const mo = (parLieu.get(id) || []).find(b => b.n === 'moulin'); if (mo) { ailes.clear(); const a = new THREE.Mesh(geoDecor('ailes'), matDecor); a.castShadow = true; a.position.z = 3.8; ailes.add(a); const p = new THREE.Group(); p.position.set(mo.x - s.x, terrain.sol(mo.x, mo.z) + 8.6, mo.z - s.z); p.rotation.y = mo.rot; p.add(ailes); g.add(p); }
    if (s.coffre) { const c = g.coffre = new THREE.Mesh(geoDecor(pris(id) ? 'coffreOuvert' : 'coffre'), matVif); c.position.set(s.coffre[0] - s.x, terrain.sol(...s.coffre), s.coffre[1] - s.z); c.rotation.y = s.vers || 0; c.scale.setScalar(1.2); c.castShadow = true; g.add(c); }
  }
}
export const ouvrirCoffre = id => { const c = groupes[id]?.coffre; if (c) c.geometry = geoDecor('coffreOuvert'); };
export function animerSites(x, z, temps, dehors) {
  let un = false; for (const s of lieux) { const d = Math.hypot(s.x - x, s.z - z), g = groupes[s.id]; if (!g) { if (!un && dehors && d < s.loin + 20) { un = d > 60; monter(s); } continue; } g.visible = dehors && d < s.loin; if (d > s.loin + 160) { g.traverse(o => o.isInstancedMesh && o.dispose()); g.removeFromParent(); delete groupes[s.id]; } }
  if (ailes.children[0]) ailes.children[0].rotation.z = temps * 0.5; }

// ---------- Donjon ----------
const C = c => new THREE.Color(c), sols = [['#5a616a', '#525963', '#636b75'], ['#566150', '#4c5747', '#616d58'], ['#67506a', '#5b4660', '#735b76'], ['#7a746c', '#6e6962', '#857f76']].map(l => l.map(C)), mur = ['#4d5560', '#454c57', '#566069'].map(C), noir = C('#0d1216'), gouffre = C('#1d5f66');
const faits = {}; let ici = null, D = null; export let plan;
const eauxBasses = matiere({ EAU: 1 }, { transparent: true, opacity: 0.82 });
/** Bâtit un donjon à la première descente, puis le garde. */
export function creuser(d) {
  D = d; if (ici) ici.donjon.visible = false; ici = faits[d.ID]; if (ici) { plan = ici.plan; return; } const donjon = new THREE.Group(); scene.add(donjon); const { N, H, DALLE } = D, h = (x, z) => x < 0 || z < 0 || x >= N || z >= N ? D.MUR : H[z * N + x], t = new Tas(), e = new Tas();
  plan = document.createElement('canvas'); plan.width = plan.height = N; const g2 = plan.getContext('2d');
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const y = h(x, z), plein = y === D.MUR; if (plein && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([a, b]) => h(x + a, z + b) === D.MUR)) continue;
    const joint = (x % 2 === 0) !== (z % 2 === 0) ? 0 : 1, c = plein ? noir : sols[DALLE[z * N + x]][(hasard(x >> 1, 5, z >> 1) * 3 + joint) % 3 | 0], o = (a, b) => { const p = h(x + a, z) > y ? 1 : 0, q = h(x, z + b) > y ? 1 : 0, d = h(x + a, z + b) > y ? 1 : 0; return OMBRE[p && q ? 0 : 3 - p - q - d]; };
    t.face([[x, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z]], [0, 1, 0], c, [o(-1, -1), o(-1, 1), o(1, 1), o(1, -1)]);
    for (const [dx, dz, a, b] of [[1, 0, [1, 1], [1, 0]], [-1, 0, [0, 0], [0, 1]], [0, 1, [0, 1], [1, 1]], [0, -1, [1, 0], [0, 0]]]) for (let k = h(x + dx, z + dz); k < y; k++) { const s = k === h(x + dx, z + dz) ? 0.6 : 0.95; t.face([[x + a[0], k, z + a[1]], [x + b[0], k, z + b[1]], [x + b[0], k + 1, z + b[1]], [x + a[0], k + 1, z + a[1]]], [dx, 0, dz], mur[(hasard(x + dz, k, z + dx) * 3) | 0], [s, s, 0.95, 0.95]); }
    if (y < 2) e.face([[x, 0.6, z], [x, 0.6, z + 1], [x + 1, 0.6, z + 1], [x + 1, 0.6, z]], [0, 1, 0], gouffre, [1, 1, 1, 1]);
    g2.fillStyle = plein ? '#2a323a' : y < 2 ? '#2f8583' : y > D.SOL ? '#a39c90' : y < D.SOL ? '#5f7f86' : '#77808a'; g2.fillRect(x, z, 1, 1);
  }
  const m = new THREE.Mesh(t.geometrie(), matiere({ GRAIN: 1, TROUE: 1 })); m.castShadow = m.receiveShadow = true; donjon.add(m, new THREE.Mesh(e.geometrie(), matiere({ EAU: 1 })));
  lot(donjon, 'pilier', 0, matDecor, D.piliers.map(p => [p.x, D.terrain.sol(p.x, p.z) - 0.02, p.z, 0, 1])); lot(donjon, 'torche', 0, matVif, D.TORCHES.map(([x, z]) => [x, D.terrain.sol(x, z) + 1.6, z, 0, 1]));
  const grilles = D.GRILLES.map(({ x, z }) => { const q = new THREE.Mesh(geoDecor('grille'), matVif); q.position.set(x, D.SOL, z); q.castShadow = true; donjon.add(q); return q; });
  const steles = D.PIERRES.map(({ x, z }) => { const q = new THREE.Mesh(geoDecor(D.DECOR), matVif); q.position.set(x, D.terrain.sol(x, z), z); if (D.FROID) q.scale.setScalar(1.35); q.castShadow = true; donjon.add(q); return q; });
  const eaux = D.BASSINS.map(([a, b, c, d]) => { const q = new Tas(); for (let z = b; z < d; z++) for (let x = a; x < c; x++) q.face([[x, 0, z], [x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z]], [0, 1, 0], gouffre, [1, 1, 1, 1]); const m = new THREE.Mesh(q.geometrie(), eauxBasses); m.position.y = D.SOL - 0.2; donjon.add(m); return m; });
  if (D.INDICE) lot(donjon, 'stele', 0, matVif, [[D.INDICE.x, D.SOL, D.INDICE.z, 0, 0.8]]);
  const coffre = new THREE.Mesh(geoDecor('coffre'), matVif); coffre.position.set(D.COFFRE.x, D.SOL, D.COFFRE.z); coffre.scale.setScalar(1.5); donjon.add(coffre);
  const lueurs = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(D.FROID ? '#7fe0c8' : '#b99cff', 60, 17, 1.6); donjon.add(l); return l; }); const l = new THREE.PointLight('#ffd9a0', 34, 17, 1.4); donjon.add(l); lueurs.push(l);
  ici = faits[D.ID] = { donjon, grilles, steles, lueurs, coffre, eaux, plan };
}
export function montrerDonjon(v) { if (ici) ici.donjon.visible = v; }
/** etat : { pierres, vaincu, coffre }. Les grilles ouvertes s'enfoncent dans le sol. */
export function animerDonjon(j, dt, temps, etat) {
  const { grilles, steles, lueurs, coffre, eaux } = ici; eaux.forEach((m, i) => { const b = D.vides[i] ? D.SOL - 1.5 : D.SOL - 0.2; m.position.y += Math.max(-dt * 0.7, Math.min(dt * 1.6, b - m.position.y)); m.visible = m.position.y > D.SOL - 1.45; });
  D.TORCHES.map(t => [Math.hypot(t[0] - j.x, t[1] - j.z), t]).sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(([, [x, z]], i) => { lueurs[i].position.set(x, D.terrain.sol(x, z) + 3.6, z); lueurs[i].intensity = 60 + Math.sin(temps * 7 + i * 2) * 7; }); lueurs[4].position.set(j.x, j.y + 6.5, j.z + 1.5);
  grilles.forEach((g, i) => { const b = D.ouvertes[i] ? D.SOL - 4.4 : D.SOL; g.position.y += Math.max(-dt * 2.2, Math.min(dt * 6, b - g.position.y)); }); steles.forEach((s, i) => { const q = geoDecor(D.DECOR, etat.pierres[i] ? 1 : 0); if (s.geometry !== q) s.geometry = q; }); const q = geoDecor(etat.coffre ? 'coffreOuvert' : 'coffre'); if (coffre.geometry !== q) coffre.geometry = q;
}

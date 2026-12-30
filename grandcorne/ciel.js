// Le ciel des landes : un jour dure vingt-quatre minutes, dont sept de nuit, et le temps change selon le pays.
import * as THREE from 'three';
import { scene, vue } from './scene.js';
import { hasard } from './voxels.js';
export const JOUR = 24 * 60; // secondes de jeu pour vingt-quatre heures
const T = c => new THREE.Color(c), fonds = { nuit: T('#22304a'), aube: T('#e2ac8e'), jour: T('#c9d6c8'), gris: T('#9aa8ab') }, feux = { nuit: T('#9db4ea'), aube: T('#ffb27a'), jour: T('#ffdca6'), gris: T('#cdd6da') };
const borne = v => Math.max(0, Math.min(1, v)), doux = v => { v = borne(v); return v * v * (3 - 2 * v); };
/** Part de nuit et part d'aube ou de couchant, selon l'heure (0 à 24). */
export const nuitA = h => 1 - doux((h - 5) / 1.8) * (1 - doux((h - 20.2) / 1.8)), aubeA = h => Math.max(1 - Math.abs(h - 6.4) / 1.5, 1 - Math.abs(h - 20.4) / 1.5, 0);
const PLUIES = { tourbieres: 0.4, lac: 0.36, cimes: 0.45, marches: 0.32, brulis: 0.12 }, DUREE = 300;
/** Le temps qu'il fait : tiré par pays et par tranche de cinq minutes. */
export function tempsQuIlFait(pays, t) { const r = hasard(Math.floor(t / DUREE), pays.length * 31 + pays.charCodeAt(1), 5), p = PLUIES[pays] ?? 0.22; return r < p ? pays === 'cimes' ? 'neige' : 'pluie' : r < p + 0.14 ? 'brume' : 'clair'; }
const N = 420, R = 13, gouttes = Array.from({ length: N }, () => [Math.random() * R * 2, Math.random() * 14, Math.random() * R * 2, 0.7 + Math.random() * 0.6]);
let pluie = null, lueur = null;
/** Pose une fois la pluie et la lueur des feux. */
export function installer() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); pluie = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dbe8ee', transparent: true, opacity: 0, depthWrite: false })); pluie.frustumCulled = false; pluie.visible = false; scene.add(pluie);
  lueur = new THREE.PointLight('#ffb060', 0, 20, 1.5); lueur.visible = vue.qualite > 0; scene.add(lueur);
}
const etat = { fond: T('#fff'), soleil: T('#fff'), si: 2.7, ai: 1.5, voile: 0, gris: 0, eau: 0, neige: 0 };
/** Avance le ciel. feu : le feu le plus proche, ou rien. Rend les réglages de lumière pour la scène. */
export function avancer(dt, h, temps, J, feu, dehors) {
  const k = 1 - Math.exp(-dt * 0.5), n = nuitA(h), a = aubeA(h), v = { pluie: [0.75, 0.42, 1, 0], neige: [0.6, 0.6, 0, 1], brume: [0.55, 0.78, 0, 0], clair: [0, 0, 0, 0] }[temps];
  ['gris', 'voile', 'eau', 'neige'].forEach((c, i) => { etat[c] += (v[i] - etat[c]) * k; });
  for (const [c, l] of [['fond', fonds], ['soleil', feux]]) etat[c].copy(l.jour).lerp(l.gris, etat.gris).lerp(l.aube, a * (1 - etat.gris * 0.7) * 0.75).lerp(l.nuit, n * 0.92);
  etat.si = (2.7 - etat.gris * 1.1) * (1 - n) + 0.8 * n; etat.ai = (1.5 - etat.gris * 0.1) * (1 - n) + 0.8 * n;
  const q = Math.max(etat.eau, etat.neige); pluie.visible = dehors && q > 0.03; lueur.intensity = dehors && feu ? 46 * n : 0; if (feu) lueur.position.set(feu.x, feu.y + 1.8, feu.z);
  if (pluie.visible) {
    const p = pluie.geometry.attributes.position, m = etat.neige > etat.eau, vit = m ? 2.6 : 21, long = m ? 0.09 : 0.62, vent = m ? 0.9 : 2.2; pluie.material.opacity = q * (m ? 0.9 : 0.42);
    for (let i = 0; i < N; i++) { const g = gouttes[i]; g[1] -= vit * g[3] * dt; g[0] += vent * dt; if (g[1] < 0) g[1] += 14; const x = J.x - R + (((g[0] - J.x) % (2 * R)) + 2 * R) % (2 * R), z = J.z - R + (((g[2] - J.z) % (2 * R)) + 2 * R) % (2 * R), y = J.y - 2 + g[1]; p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x - (m ? 0.05 : 0.06), y + long, z); }
    p.needsUpdate = true;
  }
  return etat;
}

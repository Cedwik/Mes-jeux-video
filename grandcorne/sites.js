// Villages et entrée du donjon des grandes landes : où sont les bâtiments, qui y vit, ce qu'on s'y dit. Aucun affichage.
import { SITES, fixes, terrain, versRoute } from './landes.js';
import { hasard } from './voxels.js';

/** Chaque élément : modèle n, position, orientation, variante v, taille t, rayon r qui arrête le héros. */
export const BATIS = [];
const poser = (site, n, x, z, rot = 0, r = 0, o = {}) => { const b = { site, n, x, z, rot, r, v: 0, t: 1, ...o }; BATIS.push(b); if (r) fixes.push({ x, z, r }); return b; };
const libre = (x, z, r) => fixes.every(f => Math.hypot(f.x - x, f.z - z) > f.r + r) && versRoute(x, z) > r + 3.4;
/** Des maisons en anneaux autour de la place, tournées vers elle, jamais sur une route. */
function maisons(site, anneaux, noms) {
  const s = SITES[site]; let k = 0;
  for (const [rayon, n, dec] of anneaux) for (let i = 0; i < n; i++) { const a = (i + dec) / n * 6.283, x = s.x + Math.cos(a) * rayon, z = s.z + Math.sin(a) * rayon, nom = noms[k % noms.length], r = nom === 'longue' ? 4.6 : 3.2; if (!libre(x, z, r + 0.8)) continue; k++; poser(site, nom, x, z, Math.atan2(s.x - x, s.z - z), r, { v: Math.floor(hasard(x, 3, z) * 2) }); }
}
const C = SITES.drudar, B = SITES.halrouh, D = SITES.tholnar;
// Drudar, bourg du grand carrefour : place du puits, marché, moulin, palissade
poser('drudar', 'puits', C.x + 8, C.z + 9, 0, 1.5);
poser('drudar', 'moulin', C.x - 27, C.z - 25, 0.8, 3.6);
for (const [x, z, rot, v] of [[13, -8, -0.9, 0], [17, -13, -0.9, 1], [-13, 15, 2.3, 2], [-18, 11, 2.0, 0]]) if (versRoute(C.x + x, C.z + z) > 4.6) poser('drudar', 'etal', C.x + x, C.z + z, rot, 1.7, { v });
maisons('drudar', [[25, 14, 0.4], [38, 22, 0.1]], ['hutte', 'longue', 'hutte', 'hutte']);
for (let k = 0; k < 150; k++) { const a = k / 150 * 6.283, x = C.x + Math.cos(a) * 49, z = C.z + Math.sin(a) * 49, d = versRoute(x, z); if (d > 4.4) poser('drudar', 'pieux', x, z, -a + Math.PI / 2, 1.05, { v: k % 3 }); }
// Halrouh, hameau de pêcheurs au nord du lac
poser('halrouh', 'puits', B.x + 9, B.z + 7, 0, 1.5);
for (const [x, z, rot] of [[-9, 12, 0.3], [-14, 8, 0.6], [15, -5, 1.4]]) if (libre(B.x + x, B.z + z, 1.6)) poser('halrouh', 'sechoir', B.x + x, B.z + z, rot, 1.5);
for (const [x, z, rot] of [[-6, 19, 1.1], [18, 14, 2.4]]) if (libre(B.x + x, B.z + z, 1.8)) poser('halrouh', 'barque', B.x + x, B.z + z, rot, 1.7);
maisons('halrouh', [[21, 10, 0.2], [32, 13, 0.6]], ['paille', 'paille', 'hutte']);
// Lanternes au bord des routes, à l'entrée et sur la place
for (const [site, s, l] of [['drudar', C, [12, 30, 46]], ['halrouh', B, [11, 26]]]) for (const r of l) for (let k = 0, av = 9; k < 240; k++) { const a = k / 240 * 6.283, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, d = versRoute(x, z); if (d < 4.4 && av >= 4.4 && fixes.every(f => Math.hypot(f.x - x, f.z - z) > f.r + 0.6)) poser(site, 'lanterne', x, z, a, 0.3); av = d; }
// Tholnar, la porte du donjon
export const PORTE = { x: D.x, z: D.z + 3.4 };
poser('tholnar', 'porte', D.x, D.z, 0, 0); for (const x of [-3.4, -1.2, 1.2, 3.4]) fixes.push({ x: D.x + x, z: D.z - 0.6, r: 1.7 });
for (const x of [-6, 6]) poser('tholnar', 'menhir', D.x + x, D.z + 4, x > 0 ? -0.4 : 0.4, 0.8); for (const x of [-3.6, 3.6]) poser('tholnar', 'lanterne', D.x + x, D.z + 6.5, 0, 0.3);

const F = { roux: { poil: '#b5622d', poilS: '#8f4722', frange: '#d88b4a' }, noir: { poil: '#2b2626', poilS: '#1f1b1c', frange: '#443a38' }, blond: { poil: '#d8a860', poilS: '#b88a48', frange: '#f0cf90' }, clair: { poil: '#d9d0ba', poilS: '#b9ae94', frange: '#f4eedd' }, brun: { poil: '#6b4a35', poilS: '#523726', frange: '#8f6a4c' } };
// quand(l) choisit la réplique selon l : l.quete 0 rien, 1 acceptée, 2 gardien vaincu, 3 récompensée
export const GENS = {
  sorbier: { nom: 'Sorbier, doyen de Drudar', site: 'drudar', x: C.x + 6.5, z: C.z - 6.5, dir: -0.8, o: { ...F.clair, habit: '#7a2f2a', habitC: '#a8483a', cornes: 14, baton: 2 } },
  avoine: { nom: 'Avoine, meunière', site: 'drudar', x: C.x - 21.5, z: C.z - 20.5, dir: 0.8, o: { ...F.blond, habit: '#c9b88a', habitC: '#e6d9b0', cornes: 10, cape: false } },
  galet: { nom: 'Galet, marchand', site: 'drudar', x: C.x + 11, z: C.z - 10.8, dir: -0.9, o: { ...F.brun, habit: '#1f6a6b', habitC: '#2f8a86', cornes: 11 } },
  luzerne: { nom: 'Luzerne', site: 'drudar', x: C.x + 10.6, z: C.z + 7, dir: -1.2, o: { ...F.roux, habit: '#6f8f3a', habitC: '#93ad4c', cornes: 6, cape: false, taille: 0.056 } },
  roseau: { nom: 'Roseau, pêcheur', site: 'halrouh', x: B.x - 6.5, z: B.z + 9, dir: 2.4, o: { ...F.noir, habit: '#2f5a7a', habitC: '#4a7fa3', cornes: 12, cape: false } },
  nenuphar: { nom: 'Nénuphar, guérisseuse', site: 'halrouh', x: B.x + 6.8, z: B.z + 5, dir: -2.4, o: { ...F.clair, habit: '#4a7f6a', habitC: '#6fa88e', cornes: 10 } },
  joncille: { nom: 'Joncille', site: 'halrouh', x: B.x - 12, z: B.z + 4.5, dir: 1.6, o: { ...F.blond, habit: '#c25a2a', habitC: '#e08a4a', cornes: 6, cape: false, taille: 0.056 } },
};
for (const [id, g] of Object.entries(GENS)) { // personne au milieu d'une maison ni dans un mur
  for (let r = 0; r < 12 && fixes.some(f => Math.hypot(f.x - g.x, f.z - g.z) < f.r + 0.6); r += 0.4) for (let k = 0; k < 12; k++) { const x = GENS[id].x + Math.cos(k * 0.524) * r, z = GENS[id].z + Math.sin(k * 0.524) * r; if (fixes.every(f => Math.hypot(f.x - x, f.z - z) >= f.r + 0.6)) { g.x = x; g.z = z; break; } }
  g.y = terrain.sol(g.x, g.z);
}
export const DITS = {
  avoine: ['Le vent vient des monts, cette semaine. Bon pour le grain, mauvais pour les genoux.', 'Drudar, en ohram, c\'est la grande marche. Les quatre routes se croisent ici, et les nouvelles aussi.'],
  luzerne: ['J\'ai fait le tour de la palissade en sautant tout le temps. Quatre cents sauts !', 'Mon grand-père dit que si tu regardes le nord assez longtemps, le nord te regarde.'],
  roseau: ['Le lac Haldar ne gèle jamais. Il écoute. Alors on pêche en silence.', 'Le ruisseau Halel descend des monts. Depuis quelque temps, il descend moins.'],
  joncille: ['Halrouh, ça veut dire l\'eau et la terre. Moi je préfère l\'eau.', 'J\'ai vu une île. Personne n\'y va. Un jour, moi, j\'irai.'],
};

// Tholnar, « la pierre qui a soif » : le donjon sous les monts. Plan, règles de passage et contenu. Aucun affichage.
import { EAU } from './monde.js';

export const N = 100, SOL = 3, MUR = 8;
export const ID = 'donjon', NOM = 'Tholnar', SOUS = 'La pierre qui a soif', DEHORS = 'Les monts Tholdar', DECOR = 'stele', NIVEAU = 2, BASSINS = [], vides = [];
export const H = new Uint8Array(N * N).fill(MUR), DALLE = new Uint8Array(N * N); // DALLE : 0 pierre, 1 mousse, 2 tapis de cendre, 3 marche
const creuser = (x0, z0, x1, z1, h = SOL, d = 0) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { H[z * N + x] = h; DALLE[z * N + x] = d; } };
creuser(43, 82, 57, 94); // l'entrée
creuser(48, 74, 52, 82, SOL, 2); creuser(39, 58, 61, 74); // la salle des quatre portes
creuser(27, 64, 39, 68); creuser(10, 57, 27, 75, SOL, 1); // à l'ouest, la tanière
creuser(61, 64, 73, 68); creuser(73, 56, 91, 76); creuser(79, 56, 81, 76, 0); creuser(85, 56, 87, 76, 0); // à l'est, les deux failles
creuser(16, 49, 20, 57, SOL, 1); creuser(9, 31, 28, 49); // au nord-ouest, les marches
creuser(9, 31, 28, 42, SOL + 2, 3); creuser(9, 31, 28, 36, SOL + 4, 3); 
creuser(48, 48, 52, 58, SOL, 2); // la grille, puis le Veilleur
for (let z = 20; z < 50; z++) for (let x = 34; x < 66; x++) if (Math.hypot(x + 0.5 - 50, z + 0.5 - 34) < 14.5) { H[z * N + x] = SOL; DALLE[z * N + x] = Math.hypot(x + 0.5 - 50, z + 0.5 - 34) < 6 ? 2 : 0; }
creuser(48, 14, 52, 21, SOL, 2); creuser(44, 6, 56, 14); // le trésor
const PILIERS = [[43, 62], [57, 62], [43, 70], [57, 70], [14, 61], [23, 71], [41.5, 27.5], [58.5, 27.5], [41.5, 40.5], [58.5, 40.5], [46, 90], [54, 90]];
export const ENTREE = [50, 89], SORTIE = [50, 92.6];
export const GRILLES = [{ x: 50, z: 57 }, { x: 50, z: 20 }]; // la première s'ouvre avec les trois pierres, la seconde quand le Veilleur tombe
export const PIERRES = [{ x: 13, z: 66, nom: 'de la tanière' }, { x: 89, z: 66, nom: 'des failles' }, { x: 18.5, z: 33.5, nom: 'des marches' }];
export const COFFRE = { x: 50, z: 9 };
export const TORCHES = [[45, 82.4], [55, 82.4], [47, 74.2], [53, 74.2], [39.4, 61], [60.6, 61], [39.4, 71], [60.6, 71], [20, 57.4], [26.6, 62], [11, 73.8], [73.4, 62], [82, 56.4], [90.6, 72], [27.6, 45], [9.4, 45], [12, 31.4], [25, 31.4], [46, 47.3], [54, 47.3], [38, 27], [62, 27], [44.4, 10], [55.6, 10]];
export const BETES_ICI = [['roncier', 50, 60], ['loup', 42, 71], ['loup', 22, 61], ['loup', 13, 71], ['eclat', 76, 60], ['eclat', 83, 71], ['crapaud', 89, 59], ['roncier', 24, 46], ['eclat', 12, 41], ['roncier', 24, 33]]; // jamais deux à moins de douze pas
export const VEILLEUR = [50, 30], GARDIEN = 'veilleur', ARME = { baton: 'baton4', masse: 'masse4', deuxmains: 'grande4' };
const PILES = PILIERS.map(([x, z]) => ({ x, z, r: 1.1 })), barres = GRILLES.map(g => [-1.5, -0.5, 0.5, 1.5].map(d => ({ x: g.x + d, z: g.z, r: 0.75 })));
export const piliers = PILES, ouvertes = [false, false]; let obstacles = [];
export function regler(etat) { ouvertes[0] = etat.pierres.length > 0 && etat.pierres.every(Boolean); ouvertes[1] = !!etat.vaincu; obstacles = [...PILES, ...barres.filter((_, i) => !ouvertes[i]).flat(), ...PIERRES.map(p => ({ ...p, r: 0.8 })), { ...COFFRE, r: 0.7 }]; } regler({ pierres: [] });
const dedans = (x, z) => x >= 0 && z >= 0 && x < N && z < N, h = (x, z) => H[(z | 0) * N + (x | 0)];
export const terrain = { N, dedans, sol: (x, z) => dedans(x, z) ? h(x, z) : MUR, estEau: (x, z) => dedans(x, z) && h(x, z) < EAU, autour: (x, z) => obstacles.filter(o => Math.abs(o.x - x) < o.r + 1 && Math.abs(o.z - z) < o.r + 1) };

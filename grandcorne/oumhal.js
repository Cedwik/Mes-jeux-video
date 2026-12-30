// Oumhal, « l'eau qui écoute » : la nef engloutie sous la cloche noyée. Même contrat que donjon.js : plan, règles de passage et contenu, aucun affichage.
import { EAU } from './monde.js';

export const N = 100, SOL = 4, MUR = 9, FOND = 3;
export const ID = 'oumhal', NOM = 'Oumhal', SOUS = 'L\'eau qui écoute', DEHORS = 'Les tourbières', DECOR = 'clochette', NIVEAU = 11, FROID = true;
export const H = new Uint8Array(N * N).fill(MUR), DALLE = new Uint8Array(N * N); // DALLE : 0 pierre, 1 mousse, 2 tapis de vase, 3 marche
const creuser = (x0, z0, x1, z1, h = SOL, d = 0) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { H[z * N + x] = h; DALLE[z * N + x] = d; } };
creuser(43, 84, 57, 95); creuser(48, 76, 52, 84, SOL, 2); // le bas du clocher
creuser(30, 46, 70, 76); // la nef
creuser(20, 58, 30, 62, SOL, 1); creuser(5, 50, 20, 71, SOL, 1); // à l'ouest, la sacristie
creuser(70, 58, 78, 62); creuser(78, 48, 95, 72); creuser(82, 48, 84, 72, 0); creuser(87, 48, 89, 72, 0); // à l'est, les deux rigoles
creuser(10, 42, 14, 50, SOL, 1); creuser(5, 22, 26, 42); creuser(5, 22, 26, 34, SOL + 1, 3); creuser(5, 22, 26, 28, SOL + 2, 3); // au nord-ouest, la tribune
for (let z = 2; z < 28; z++) for (let x = 36; x < 64; x++) if (Math.hypot(x + 0.5 - 50, z + 0.5 - 15) < 12.5) { H[z * N + x] = SOL; DALLE[z * N + x] = Math.hypot(x + 0.5 - 50, z + 0.5 - 15) < 5 ? 2 : 0; } // le chœur
/** Trois bassins : chaque cloche juste en vide un. Le dernier barre l'allée du chœur, les autres la nef. */
export const BASSINS = [[36, 56, 64, 66], [46, 38, 54, 46], [46, 26, 54, 38]];
BASSINS.forEach(([a, b, c, d]) => creuser(a, b, c, d, FOND, 1));
const PILIERS = [[33, 51], [33, 60], [33, 71], [67, 51], [67, 60], [67, 71], [42, 71], [58, 71], [42, 51], [58, 51], [9, 54], [16, 67], [46, 91], [54, 91], [41.5, 10], [58.5, 10]];
export const ENTREE = [50, 90], SORTIE = [50, 93.6], GRILLES = [];
export const PIERRES = [{ x: 8, z: 61, nom: 'La petite cloche', dit: 'Haute et claire. Elle ne tient pas en place.' }, { x: 92, z: 60, nom: 'La grosse cloche', dit: 'Si basse qu\'on la sent dans les sabots avant de l\'entendre.' }, { x: 15, z: 24.5, nom: 'La cloche fêlée', dit: 'Une fente la traverse. Elle dit toujours une note à côté.' }];
export const ORDRE = [1, 2, 0], INDICE = { x: 46.5, z: 86.5, lire: 'Laisse parler la plus basse. Laisse mentir celle qui sonne faux. Et que la plus petite ait le dernier mot : alors l\'eau s\'en ira.' };
export const COFFRE = { x: 50, z: 5.5 };
export const TORCHES = [[45, 84.4], [55, 84.4], [47, 76.2], [53, 76.2], [30.4, 56], [69.6, 56], [30.4, 66], [69.6, 66], [40, 46.4], [60, 46.4], [19.6, 56], [19.6, 64], [5.4, 66], [78.4, 56], [78.4, 64], [94.6, 54], [94.6, 66], [25.6, 38], [5.4, 38], [8, 22.4], [22, 22.4], [45, 26], [55, 26], [38.6, 14], [61.4, 14], [46, 3.6], [54, 3.6]];
export const BETES_ICI = [['crapaud', 34, 67], ['follet', 66, 67], ['crapaud', 50, 50], ['follet', 25, 60], ['tisseuse', 12, 53], ['crapaud', 12, 68], ['tisseuse', 80, 52], ['crapaud', 80, 68], ['follet', 91, 52], ['roncier', 12, 39], ['tisseuse', 21, 31], ['follet', 8, 25]]; // jamais deux à moins de douze pas
export const VEILLEUR = [50, 12], GARDIEN = 'bourdon', ARME = { baton: 'baton5', masse: 'masse5', deuxmains: 'grande5' };
export const piliers = PILIERS.map(([x, z]) => ({ x, z, r: 1.1 })), ouvertes = [], vides = [false, false, false]; let obstacles = [];
/** Les bassins se vident dans l'ordre, un par cloche juste. */
export function regler(etat) { const n = etat.pierres.filter(Boolean).length; for (let i = 0; i < 3; i++) vides[i] = i < n; obstacles = [...piliers, ...PIERRES.map(p => ({ ...p, r: 0.8 })), { ...COFFRE, r: 0.7 }, { x: INDICE.x, z: INDICE.z, r: 0.6 }]; }
regler({ pierres: [] });
const dedans = (x, z) => x >= 0 && z >= 0 && x < N && z < N, noye = (x, z) => BASSINS.some(([a, b, c, d], i) => !vides[i] && x >= a && x < c && z >= b && z < d), h = (x, z) => H[(z | 0) * N + (x | 0)];
export const terrain = { N, dedans, sol: (x, z) => dedans(x, z) ? noye(x, z) ? 0 : h(x, z) : MUR, estEau: (x, z) => dedans(x, z) && (noye(x, z) || h(x, z) < EAU), autour: (x, z) => obstacles.filter(o => Math.abs(o.x - x) < o.r + 1 && Math.abs(o.z - z) < o.r + 1) };

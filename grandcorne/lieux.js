// Les lieux des grandes landes, hors villages : amers visibles de loin, accueils au bord des routes, petits lieux à l'écart.
// Tout est placé par le calcul, une fois pour toutes. Aucun affichage ici.
import { L, SITES, EMBUSCADES, REGIONS, routes, fixes, cellule, clairiere, sente, auxRoutes } from './landes.js';
import { EAU } from './monde.js';
import { hasard } from './voxels.js';
import { BATIS } from './sites.js';

const o = {}, cel = (x, z) => cellule(x | 0, z | 0, o);
const jalons = routes.flatMap((r, id) => r.l.map((p, i) => ({ x: p[0], z: p[1], id, i })));
const presque = (x, z) => { let m = 1e12, q; for (const j of jalons) { const d = (j.x - x) ** 2 + (j.z - z) ** 2; if (d < m) { m = d; q = j; } } return q; };
/** Un chemin à sec, sans pente folle, du bord de la route au lieu. */
function tracer(a, x, z) {
  const d = Math.hypot(x - a.x, z - a.z), n = Math.max(2, Math.ceil(d / 6)), l = [], f = (hasard(x | 0, 3, z | 0) - 0.5) * d * 0.22; let av = null;
  for (let i = 0; i <= n; i++) { const t = i / n, c = Math.sin(t * Math.PI) * f, X = a.x + (x - a.x) * t - (z - a.z) / d * c, Z = a.z + (z - a.z) * t + (x - a.x) / d * c, q = cel(X, Z); if (i && (q.h < EAU + 1 || q.p || q.l < 3)) return null; if (av !== null && Math.abs(q.l - av) > 5) return null; av = q.l; l.push([X, Z]); } return l;
}
export const LIEUX = [], parId = {};
const ajouter = p => { p.region = REGIONS[cel(p.x, p.z).r].id; LIEUX.push(p); parId[p.id] = p; return p; };
const decor = (p, n, dx, dz, rot = 0, r = 0, q = {}) => { const x = p.x + dx, z = p.z + dz; BATIS.push({ site: p.id, n, x, z, rot, r, v: 0, t: 1, ...q }); if (r) fixes.push({ x, z, r }); };

// ---------- Amers : un géant par pays ----------
const AMERS = [
  ['dent', 'La Dent d\'Ohrdar', 640, 4980, 'Une pierre haute comme dix maisons, penchée vers l\'est. On dit qu\'Ohrdar s\'y est frotté les cornes.'],
  ['roi', 'Le Vieux Roi', 2330, 5080, 'Un hêtre si large que trois familles y ont vécu. Il perd ses feuilles une par une, sans se presser.'],
  ['fourche', 'La Fourche', 4640, 6240, 'Deux troncs, une seule souche. Les gens de Drudar s\'y marient, et s\'y disputent.'],
  ['phare', 'Le phare sans mer', 5130, 4690, 'Quelqu\'un a bâti un phare au bord d\'un lac. Personne ne sait qui il attendait.'],
  ['meuleau', 'La Grande Meule', 2520, 7760, 'La plus vieille meule des charbonniers. Elle fume encore, et plus personne ne l\'allume.'],
  ['cloche', 'La cloche noyée', 5010, 8760, 'Le clocher penche, la tourbe monte. La cloche, elle, n\'a pas bougé.'],
  ['colosse', 'Le Colosse de paille', 6480, 7560, 'Un épouvantail de la taille d\'un moulin. Les corbeaux viennent s\'y poser.'],
  ['os', 'L\'Os du vent', 8330, 5720, 'Les côtes d\'une bête immense. Le vent y joue toujours la même note.'],
  ['couronne', 'La Couronne', 8540, 3420, 'Neuf pierres debout. Il y en avait dix.'],
  ['arche', 'L\'Arche de Tholnar', 4560, 2060, 'Un pont dont la montagne a gardé une seule moitié.'],
  ['escalier', 'L\'Escalier d\'Ohrdar', 4760, 560, 'Des marches taillées pour un pas de géant. Elles montent, puis s\'arrêtent.'],
];
for (const [id, nom, X, Z, texte] of AMERS) {
  let mis = null; for (let r = 0; r < 700 && !mis; r += 25) for (let k = 0; k < (r ? 12 : 1) && !mis; k++) { const x = X + Math.cos(k * 0.5236) * r, z = Z + Math.sin(k * 0.5236) * r; if (Math.min(x, z, L - x, L - z) < 200) continue; const q = cel(x, z), h = q.l; if (q.h < EAU + 1 || h < 4 || auxRoutes(x, z) < 90) continue; if ([0, 1, 2, 3, 4, 5].some(a => cel(x + Math.cos(a) * 16, z + Math.sin(a) * 16).h < EAU + 1)) continue; const l = tracer(presque(x, z), x, z); if (l) mis = { x, z, h, l }; }
  if (!mis) throw new Error('amer sans place : ' + id); clairiere({ x: mis.x, z: mis.z, h: Math.round(mis.h), r: 15, bord: 14 }); sente(mis.l); const p = ajouter({ id, type: 'amer', nom, texte, x: mis.x, z: mis.z, loin: 520 });
  if (id === 'couronne') for (let k = 0; k < 9; k++) { const a = k / 10 * 6.283; decor(p, 'geantpierre', Math.cos(a) * 11, Math.sin(a) * 11, -a, 1.6, { v: k % 3, t: 0.62 + (k * 7 % 9) * 0.075 }); }
  else decor(p, 'amer_' + id, 0, 0, hasard(X, 1, Z) * 6.28, { dent: 4, roi: 5, fourche: 4.2, phare: 4.4, meuleau: 5.6, cloche: 4, colosse: 1.8, os: 0, arche: 0, escalier: 0 }[id]);
  if (id === 'arche') for (const x of [-9, 9]) fixes.push({ x: p.x + x, z: p.z, r: 2.6 }), p.droit = true; decor(p, 'stele', 7.5, 7.5, 0.6, 0.8);
  if (id === 'os') fixes.push({ x: p.x, z: p.z + 14, r: 2.6 }); if (id === 'escalier') for (const z of [-6, -1.5, 3, 7.5]) fixes.push({ x: p.x, z: p.z + z, r: 4.6 });
  p.stele = [p.x + 7.5, p.z + 7.5];
}
for (const b of BATIS) if (['amer_arche', 'amer_escalier', 'amer_os'].includes(b.n)) b.rot = 0;

// ---------- Accueils : une personne, un abri, un feu, au bord de la route ----------
export const ACCUEILS = [['fougere', 0, 0.055, 1, 'Halte du départ'], ['merisier', 0, 0.2, -1, 'Halte du merisier'], ['suie', 6, 0.55, 1, 'Halte des charbonniers'], ['meule', 8, 0.42, 1, 'Halte des trois meules'], ['sphaigne', 10, 0.66, -1, 'Halte de la planche sèche'], ['genevrier', 0, 0.845, 1, 'Halte du genévrier'], ['quartz', 7, 0.7, -1, 'Halte des tailleurs'], ['airelle', 1, 0.6, 1, 'Halte du col'], ['lichen', 1, 0.9, 1, 'Dernière halte avant les cimes']];
const pente = (x, z) => { const q = [0, 1, 2, 3, 4, 5].map(a => cel(x + Math.cos(a) * 6, z + Math.sin(a) * 6).h); return Math.min(...q) < EAU + 1 ? 99 : Math.max(...q) - Math.min(...q); };
for (const [id, ro, part, cote, nom] of ACCUEILS) {
  const l = routes[ro].l; let mis = null; for (let e = 0; e < 60 && !mis; e++) { const i = Math.round(part * (l.length - 1)) + (e % 2 ? -1 : 1) * (e >> 1), a = l[i - 1], b = l[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), c = e % 3 === 2 ? -cote : cote, w = routes[ro].large + 9, x = l[i][0] - (b[1] - a[1]) / d * w * c, z = l[i][1] + (b[0] - a[0]) / d * w * c; if (EMBUSCADES.some(q => Math.hypot(q.x - x, q.z - z) < 160) || auxRoutes(x, z) < routes[ro].large + 6) continue; if (pente(x, z) < 6) mis = { x, z, h: cel(x, z).l, vers: Math.atan2(l[i][0] - x, l[i][1] - z) }; }
  if (!mis) throw new Error('accueil sans place : ' + id); clairiere({ x: mis.x, z: mis.z, h: Math.round(mis.h), r: 7.5, bord: 9 }); const p = ajouter({ id: 'chez_' + id, type: 'halte', accueil: id, nom, x: mis.x, z: mis.z, vers: mis.vers, loin: 260 }), s = Math.sin(mis.vers), c = Math.cos(mis.vers), d = (n, a, b, rot, r, q) => decor(p, n, c * a + s * b, -s * a + c * b, mis.vers + rot, r, q);
  d('tente', -3.4, -4, 0.5, 1.9); d('foyer', 1.6, 0.6, 0, 0.6); d('feu', 1.6, 0.6, 0, 0); d('caisse', -4.6, 0.4, 0.4, 0.6); d('borne', 4.4, 2.6, 0, 0.5); p.feu = [p.x + c * 1.6 + s * 0.6, p.z - s * 1.6 + c * 0.6]; p.place = [p.x - c * 0.6 - s * 2.6, p.z + s * 0.6 - c * 2.6];
}

// ---------- Petits lieux : un tous les trois cents pas environ, jamais deux fois de suite le même ----------
const NOMS = { halte: ['Halte du vieux foyer', 'Halte des trois bancs', 'Halte du dernier fagot', 'Halte des marcheurs', 'Halte de la bonne eau', 'Halte du chapeau perdu', 'Halte des bottes sèches', 'Halte du conteur'], camp: ['Camp éventré'], perchoir: ['Perchoir'], gisement: ['Affleurement'], jardin: ['Carré sauvage'], autel: ['Pierre à vœux'], stele: ['Pierre qui parle'] };
const SUITES = { couchant: ['jardin', 'perchoir', 'halte', 'stele', 'camp'], morven: ['jardin', 'camp', 'halte', 'perchoir', 'autel', 'stele'], carrefour: ['gisement', 'halte', 'camp', 'jardin', 'autel', 'perchoir'], lac: ['jardin', 'halte', 'stele', 'camp', 'autel'], brulis: ['gisement', 'camp', 'halte', 'stele', 'perchoir', 'autel'], tourbieres: ['jardin', 'camp', 'halte', 'autel'], pres: ['jardin', 'camp', 'perchoir', 'halte', 'stele', 'autel'], ventsou: ['gisement', 'camp', 'halte', 'perchoir', 'jardin', 'autel', 'stele'], pierres: ['gisement', 'stele', 'camp', 'halte', 'perchoir', 'autel'], marches: ['gisement', 'camp', 'halte', 'jardin', 'autel', 'perchoir'], cimes: ['gisement', 'halte', 'camp', 'jardin', 'autel', 'stele'] };
const rang = {}; let nh = 0;
routes.forEach((ro, id) => {
  let prochain = 110, s = 0, cote = id % 2 ? 1 : -1, der = '';
  for (let i = 2; i < ro.l.length - 2; i++) {
    const [x0, z0] = ro.l[i]; s += Math.hypot(x0 - ro.l[i - 1][0], z0 - ro.l[i - 1][1]); if (s < prochain) continue;
    const R = REGIONS[cel(x0, z0).r].id, suite = SUITES[R]; let k = rang[R] || 0, type = suite[k % suite.length]; if (type === der) type = suite[++k % suite.length];
    const a = ro.l[i - 1], b = ro.l[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let mis = null;
    for (let e = 0; e < 14 && !mis; e++) { const c = e % 2 ? -cote : cote, w = type === 'camp' ? 84 + (e >> 1) * 7 : type === 'halte' ? 15 + (e >> 1) * 3 : 26 + hasard(i, e, id) * 34, g = (e >> 2) * 9, x = x0 - (b[1] - a[1]) / d * w * c + (b[0] - a[0]) / d * g, z = z0 + (b[0] - a[0]) / d * w * c + (b[1] - a[1]) / d * g; if (Math.min(x, z, L - x, L - z) < 170 || Object.values(SITES).some(q => Math.hypot(q.x - x, q.z - z) < q.r + q.bord + 25) || EMBUSCADES.some(q => Math.hypot(q.x - x, q.z - z) < 80) || LIEUX.some(q => Math.hypot(q.x - x, q.z - z) < (q.type === 'amer' ? 80 : 130))) continue; const pr = auxRoutes(x, z); if (pr < (type === 'camp' ? 76 : type === 'halte' ? 12 : 22) || pente(x, z) > 9) continue; const h = cel(x, z).l; if (h < 3.4) continue; const l = tracer({ x: x0, z: z0 }, x, z); if (l) mis = { x, z, h, l }; }
    if (!mis) { prochain = s + 45; continue; } rang[R] = k + 1; der = type; cote = -cote; prochain = s + 250 + hasard(i, 5, id) * 90;
    clairiere({ x: mis.x, z: mis.z, h: Math.round(mis.h), r: type === 'perchoir' ? 10 : type === 'camp' ? 9 : 6.5, bord: 10, marches: type === 'perchoir' ? 1 : 0 }); sente(mis.l);
    const l = NOMS[type], p = ajouter({ id: `${type}_${id}_${i}`, type, nom: type === 'halte' ? l[nh % l.length] + (nh++ >= l.length ? ' ' + ['', 'd\'en haut', 'd\'en bas', 'du soir', 'du matin'][nh / l.length | 0] : '') : l[0], x: mis.x, z: mis.z, loin: 230 }), vers = Math.atan2(x0 - p.x, z0 - p.z); p.vers = vers;
    if (type === 'halte') { decor(p, 'foyer', 0, 0, 0, 0.6); decor(p, 'feu', 0, 0, 0, 0); decor(p, 'borne', Math.sin(vers + 0.7) * 3.6, Math.cos(vers + 0.7) * 3.6, vers, 0.5); for (const q of [2, 3.4, 4.6]) decor(p, 'banc', Math.sin(vers + q) * 2.7, Math.cos(vers + q) * 2.7, vers + q, 0.6); p.feu = [p.x, p.z]; }
    if (type === 'camp') { decor(p, 'tente', -4, -3, vers + 0.6, 1.8); decor(p, 'tente', 4.6, -2, vers - 0.8, 1.8); decor(p, 'foyer', 0, 1.5, 0, 0.6); decor(p, 'feu', 0, 1.5, 0, 0); decor(p, 'caisse', 5, 3, 0.4, 0.6); decor(p, 'roue', -5, 3.4, 0.6, 0); p.coffre = [p.x, p.z - 4.6]; fixes.push({ x: p.x, z: p.z - 4.6, r: 0.6 }); }
    if (type === 'perchoir') { decor(p, 'fanion', 0.9, -0.9, vers, 0); p.coffre = [p.x - 0.4, p.z + 0.4]; }
    if (type === 'autel') decor(p, 'autel', 0, 0, vers, 1); if (type === 'stele') decor(p, 'menhir', 0, 0, vers, 0.8);
    if (type === 'gisement') for (const q of [0, 1, 2]) decor(p, 'affleure', Math.cos(q * 2.1 + i) * 2.4, Math.sin(q * 2.1 + i) * 2.4, q * 2, 0.6); if (type === 'jardin') for (const q of [0, 1, 2, 3]) decor(p, 'baie', Math.cos(q * 1.57 + i) * 2.4, Math.sin(q * 1.57 + i) * 2.4, q, 0.5);
    if (type === 'gisement') p.noeuds = [0, 1, 2].map(q => [p.x + Math.cos(q * 2.1 + i) * 3.4, p.z + Math.sin(q * 2.1 + i) * 3.4]); if (type === 'jardin') p.noeuds = [0, 1, 2, 3].map(q => [p.x + Math.cos(q * 1.57 + i) * 3, p.z + Math.sin(q * 1.57 + i) * 3]);
  }
});
/** Ce que disent les petites pierres dressées. */
export const PAROLES = [
  'Ici, Ohrdar s\'est arrêté. Il a écouté. Il est reparti sans boire.', 'Celui qui marche seul marche avec ses cornes. C\'est déjà deux compagnons.', 'Nous avons compté les sources. Il en manquait une. Nous avons recompté.',
  'La lande n\'a pas de portes. Frappe quand même.', 'J\'ai gravé ceci pour me souvenir de quelque chose. C\'était important.', 'Le vent ment sur la distance, jamais sur la pluie.', 'Trois générations ont tiré cette pierre. La quatrième l\'a trouvée mal placée.',
  'Pose ta main ici. D\'autres l\'ont fait. La pierre est creuse, à force.', 'Les ronces ne montaient pas jusque-là, avant la soif.', 'Pour aller loin, un pas. Pour revenir, le même.', 'On entend l\'eau sous cette pierre. On l\'entendait.',
  'Ne réveille pas les pierres qui dorment debout.', 'La nuit, un géant passe. Le matin, l\'herbe se relève.', 'Ma fille est née pendant la longue marche. Elle s\'appelle Route.', 'Celle qui a soif a cessé de demander. C\'est là qu\'il fallait s\'inquiéter.', 'Au nord, les marches. Au bout des marches, plus rien. C\'est ce rien qui boit.',
];

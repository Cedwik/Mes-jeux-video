// Le défi du jour (même plateau pour tous) et les succès.
import { tirerPlateau } from './plateau.js';
import { RELIQUES, PRIX_HEROS, profil, garder } from './tresors.js';
import { MONSTRES } from './mondes.js';

// ------------------------------------------------------------------ défi du jour
// Tirage à graine : la même date donne la même suite partout.
export function graine(texte) {
  let h = 1779033703 ^ texte.length;
  for (const c of texte) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const dateDuJour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dateLisible = j => { const [a, m, d] = j.split('-').map(Number); return new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long' }).format(new Date(a, m - 1, d)); };
export function defiDu(jour, heros) {
  const g = graine(`trois-cristaux ${jour}`), reliques = Object.keys(RELIQUES);
  const qui = heros[Math.floor(g() * heros.length)], niveau = 1 + Math.floor(g() * 4);
  for (let i = reliques.length - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [reliques[i], reliques[j]] = [reliques[j], reliques[i]]; }
  return { jour, heros: qui, niveau, plan: tirerPlateau(graine(`plateau ${jour}`)), hasard: graine(`monstres ${jour}`), offres: [0, 3, 6].map(k => reliques.slice(k, k + 3)) };
}
export const scoreDefi = (p, gagne) => p.cristaux * 200 + Math.max(0, p.coeurs) * 40 + p.eclats * 20 + p.pieces * 5 + (gagne ? 300 + Math.max(0, 30 - p.tours) * 15 : 0);
export function noterDefi(jour, score, resume) {
  const d = profil.defis ||= {}, ici = d[jour] ||= { score: -1, essais: 0 }, mieux = score > ici.score;
  ici.essais++; if (mieux) { ici.score = score; ici.resume = resume; }
  Object.keys(d).sort().slice(0, -40).forEach(k => delete d[k]); garder(); return mieux;
}
// Nombre de jours de suite avec un défi terminé, jusqu'à aujourd'hui.
export function serieDefis() {
  const d = new Date(); let n = 0; if (!profil.defis?.[dateDuJour(d)]) return 0;
  while (profil.defis[dateDuJour(d)]) { n++; d.setDate(d.getDate() - 1); } return n;
}

// ------------------------------------------------------------------ succès
const st = c => profil.stats?.[c] || 0;
const compte = (cle, but) => ({ ou: () => Math.min(but, st(cle)), but });
const connus = () => Object.keys(MONSTRES).filter(e => profil.bestiaire?.[e]?.vaincus).length;
export const SUCCES = [
  { id: 'victoire', nom: 'Première couronne', texte: 'Gagner une partie.', prime: 20, ...compte('victoires', 1) },
  { id: 'souffle', nom: 'Dernier souffle', texte: 'Gagner avec un seul cœur.', prime: 40, ...compte('souffle', 1) },
  { id: 'intact', nom: 'Pas une égratignure', texte: 'Gagner avec cinq cœurs ou plus.', prime: 30, ...compte('intact', 1) },
  { id: 'eclair', nom: 'Plus vite que le vent', texte: 'Gagner en huit tours ou moins.', prime: 40, ...compte('eclair', 1) },
  { id: 'riche', nom: 'Poches pleines', texte: 'Finir une partie avec 40 pièces en poche.', prime: 30, ...compte('riche', 1) },
  { id: 'troupe', nom: 'Chacun son tour', texte: 'Gagner avec quatre héros différents.', prime: 60, but: 4, ou: () => Math.min(4, Object.keys(profil.gagnants || {}).length) },
  { id: 'monde2', nom: 'Au bois', texte: 'Ouvrir la Forêt sombre.', prime: 20, but: 2, ou: () => Math.min(2, profil.niveau || 1) },
  { id: 'monde5', nom: 'Le tour du monde', texte: 'Ouvrir le niveau 5.', prime: 80, but: 5, ou: () => Math.min(5, profil.niveau || 1) },
  { id: 'monde9', nom: 'Légende', texte: 'Ouvrir le niveau 9.', prime: 200, but: 9, ou: () => Math.min(9, profil.niveau || 1) },
  { id: 'boss', nom: 'Chasseur de boss', texte: 'Vaincre dix boss.', prime: 50, ...compte('boss', 10) },
  { id: 'monstres', nom: 'Grand ménage', texte: 'Vaincre trente monstres.', prime: 50, ...compte('monstres', 30) },
  { id: 'bestiaire', nom: 'Naturaliste', texte: 'Vaincre chaque espèce du bestiaire.', prime: 80, but: Object.keys(MONSTRES).length, ou: connus },
  { id: 'serie', nom: 'Tête bien faite', texte: 'Réussir dix énigmes de suite.', prime: 50, ...compte('meilleureSerie', 10) },
  { id: 'ruse', nom: 'Fin renard', texte: 'Trouver dix faiblesses.', prime: 40, ...compte('ruses', 10) },
  { id: 'coffres', nom: 'Doigts de fée', texte: 'Ouvrir dix coffres.', prime: 40, ...compte('coffres', 10) },
  { id: 'ecrase', nom: 'Tombé du ciel', texte: 'Écraser un monstre en retombant d’un ressort.', prime: 30, ...compte('ecrases', 1) },
  { id: 'fuite', nom: 'Courage, fuyons', texte: 'Battre en retraite cinq fois.', prime: 15, ...compte('fuites', 5) },
  { id: 'tetu', nom: 'Tête de mule', texte: 'Perdre dix parties, et revenir.', prime: 40, ...compte('defaites', 10) },
  { id: 'defi', nom: 'Rendez-vous du jour', texte: 'Terminer un défi du jour.', prime: 20, but: 1, ou: () => Math.min(1, Object.keys(profil.defis || {}).length) },
  { id: 'defis3', nom: 'Fidèle au poste', texte: 'Terminer le défi trois jours de suite.', prime: 60, but: 3, ou: () => (profil.succes?.includes('defis3') ? 3 : Math.min(3, serieDefis())) },
  { id: 'recrues', nom: 'La troupe au complet', texte: 'Débloquer tous les héros.', prime: 50, but: Object.keys(PRIX_HEROS).length, ou: () => Object.keys(PRIX_HEROS).filter(h => profil.heros.includes(h)).length },
];
export const noter = (cle, n = 1) => { (profil.stats ||= {})[cle] = st(cle) + n; };
// Verse la prime des succès tout juste atteints et les renvoie.
export function nouveauxSucces() {
  const faits = profil.succes ||= [], neufs = SUCCES.filter(s => !faits.includes(s.id) && s.ou() >= s.but);
  neufs.forEach(s => { faits.push(s.id); profil.or += s.prime; }); garder(); return neufs;
}
export function noterEnigme(ok) { const s = profil.stats ||= {}; s.serie = ok ? (s.serie || 0) + 1 : 0; s.meilleureSerie = Math.max(s.meilleureSerie || 0, s.serie); }
export function noterMonstre(espece, cle) { const b = profil.bestiaire ||= {}, e = b[espece] ||= { vus: 0, vaincus: 0 }; e[cle]++; }

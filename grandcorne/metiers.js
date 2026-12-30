// Les trois métiers des grandes landes : ce qu'on récolte et où, les recettes, puis le moteur (récoltes, pêche, préparations).
import { terrain, auxRoutes, SITES, L as COTE, region } from './landes.js';
import { LIEUX } from './lieux.js';
import { GENS } from './sites.js';
import { tenable } from './faune.js';
import { hasard } from './voxels.js';

export const METIERS = {
  cueillette: { nom: 'Cueillette', maitre: 'avoine', ou: 'Avoine, au moulin de Drudar', icone: 'fleur', geste: 'Préparer' },
  taille: { nom: 'Taille', maitre: 'galet', ou: 'Galet, au marché de Drudar', icone: 'griffe', geste: 'Tailler' },
  peche: { nom: 'Pêche', maitre: 'roseau', ou: 'Roseau, à Halrouh', icone: 'poisson', geste: 'Cuire' },
};
export const MATIERES = {
  achillee: { nom: 'achillée', pl: 'achillées', m: 'cueillette', modele: 'achillee', verbe: 'Cueillir l\'achillée', ou: 'couchant, pays de Drudar, prés du sud' }, girolle: { nom: 'girolle', pl: 'girolles', m: 'cueillette', modele: 'girolle', verbe: 'Cueillir les girolles', ou: 'forêt de Morven' },
  menthe: { nom: 'menthe bleue', pl: 'menthes bleues', m: 'cueillette', modele: 'menthe', verbe: 'Cueillir la menthe', ou: 'Haldar, tourbières' }, braisette: { nom: 'braisette', pl: 'braisettes', m: 'cueillette', modele: 'braisette', verbe: 'Cueillir la braisette', ou: 'brûlis, champ des pierres' },
  blanche: { nom: 'bruyère blanche', pl: 'bruyères blanches', m: 'cueillette', modele: 'blanche', verbe: 'Cueillir la bruyère blanche', ou: 'Ventsou, marches, cimes' },
  silex: { nom: 'silex', pl: 'silex', m: 'taille', modele: 'silex', verbe: 'Détacher un silex', ou: 'partout' }, ambre: { nom: 'ambre', pl: 'ambres', m: 'taille', modele: 'ambre', verbe: 'Dégager l\'ambre', ou: 'Morven, brûlis' }, quartz: { nom: 'quartz', pl: 'quartz', m: 'taille', modele: 'quartz', verbe: 'Détacher un quartz', ou: 'affleurements, Ventsou, champ des pierres, marches, cimes' },
  truitelle: { nom: 'truitelle', pl: 'truitelles', m: 'peche', ou: 'toutes les eaux' }, ecrevisse: { nom: 'écrevisse', pl: 'écrevisses', m: 'peche', ou: 'toutes les eaux, dès le rang 2' }, carpe: { nom: 'carpe', pl: 'carpes', m: 'peche', ou: 'pays du Haldar, dès le rang 2' }, anguille: { nom: 'anguille', pl: 'anguilles', m: 'peche', ou: 'tourbières, dès le rang 3' }, omble: { nom: 'omble', pl: 'ombles', m: 'peche', ou: 'haut du ruisseau Halel, au nord du lac, dès le rang 3' },
};
// besoin : matières ; effet : posé quand on s'en sert ; objet : [qualité, place] ; soin : part de la vie rendue
export const RECETTES = [
  { id: 'chardon', m: 'cueillette', rang: 1, nom: 'Infusion de chardon', besoin: { achillee: 2 }, effet: 'chardon', duree: 900, texte: 'Force +15 % pendant 15 minutes.' },
  { id: 'baume', m: 'cueillette', rang: 2, nom: 'Baume à la menthe', besoin: { menthe: 2, achillee: 1 }, soin: 0.6, texte: 'Rend 60 % de la vie et enlève les mauvais effets, même en plein combat.' },
  { id: 'tilleul', m: 'cueillette', rang: 3, nom: 'Infusion de mousse', besoin: { girolle: 2, menthe: 1 }, effet: 'tilleul', duree: 900, texte: 'Vie maximale +20 % pendant 15 minutes.' },
  { id: 'braise', m: 'cueillette', rang: 4, nom: 'Infusion de braisette', besoin: { braisette: 3, girolle: 1 }, effet: 'braise', texte: 'Force +12 % et critiques +8 % pendant 15 minutes.' },
  { id: 'vents', m: 'cueillette', rang: 5, nom: 'Élixir des quatre vents', besoin: { blanche: 2, braisette: 1, menthe: 1, girolle: 1 }, effet: 'vents', texte: 'Force +15 %, vie +15 % et jauges plus rapides pendant 20 minutes.' },
  { id: 'fil', m: 'taille', rang: 1, nom: 'Fil de silex', besoin: { silex: 3 }, effet: 'fil', texte: 'Arme affilée : force +8 % pendant 20 minutes.' },
  { id: 'cloute', m: 'taille', rang: 2, nom: 'Clous de sabot', besoin: { silex: 3, ambre: 1 }, effet: 'cloute', texte: 'Vitesse +8 % et dégâts reçus −5 % pendant 20 minutes.' },
  { id: 'pointe', m: 'taille', rang: 3, nom: 'Pointe de quartz', besoin: { quartz: 2, silex: 2 }, effet: 'pointe', texte: 'Critiques +12 % pendant 20 minutes.' },
  { id: 'pendentif', m: 'taille', rang: 4, nom: 'Talisman taillé', besoin: { quartz: 4, ambre: 3 }, objet: [2, 'talisman'], texte: 'Un talisman ancestral, à votre niveau.' },
  { id: 'viroles', m: 'taille', rang: 5, nom: 'Viroles de corne', besoin: { quartz: 7, ambre: 4 }, objet: [3, 'cornes'], texte: 'Des cornes de la première eau, à votre niveau, avec un pouvoir.' },
  { id: 'grillee', m: 'peche', rang: 1, nom: 'Truitelle grillée', besoin: { truitelle: 1 }, effet: 'grillee', texte: 'Vie +8 % et jauges plus rapides pendant 20 minutes.' },
  { id: 'bouillon', m: 'peche', rang: 2, nom: 'Bouillon d\'écrevisses', besoin: { ecrevisse: 2 }, effet: 'bouillon', texte: 'Soins +25 % pendant 20 minutes.' },
  { id: 'foin', m: 'peche', rang: 3, nom: 'Carpe au foin', besoin: { carpe: 1, truitelle: 1 }, effet: 'foin', texte: 'Vie +15 % et dégâts reçus −5 % pendant 20 minutes.' },
  { id: 'fumee', m: 'peche', rang: 4, nom: 'Anguille fumée', besoin: { anguille: 2 }, effet: 'fumee', texte: 'Force +10 % et vitesse +5 % pendant 20 minutes.' },
  { id: 'cimes', m: 'peche', rang: 5, nom: 'Omble des cimes', besoin: { omble: 2 }, effet: 'cimes', texte: 'Vie +15 % et critiques +8 % pendant 20 minutes.' },
];
const SEUILS = [0, 8, 22, 42, 70];
export const rangDe = n => n == null ? 0 : SEUILS.filter(s => n >= s).length;
export const suite = n => SEUILS[rangDe(n)];
export const compte = (id, n) => `${n} ${n > 1 ? MATIERES[id].pl : MATIERES[id].nom}`;

// ---------- Où poussent les choses : le même endroit pour tous, un carré à la fois ----------
const PLANTE = { couchant: 'achillee', carrefour: 'achillee', pres: 'achillee', morven: 'girolle', lac: 'menthe', tourbieres: 'menthe', brulis: 'braisette', pierres: 'braisette', ventsou: 'blanche', marches: 'blanche', cimes: 'blanche' }, PIERRE = { morven: 'ambre', brulis: 'ambre', ventsou: 'quartz', pierres: 'quartz', marches: 'quartz', cimes: 'quartz' };
const PAS = 34, connus = new Map();
export function pousse(i, j) {
  const k = i * 1000 + j; if (connus.has(k)) return connus.get(k); let r = null; if (connus.size > 4000) connus.clear();
  if (hasard(i, 171, j) < 0.6) for (let e = 0; e < 4 && !r; e++) { const x = (i + 0.12 + hasard(i, 172 + e, j) * 0.76) * PAS, z = (j + 0.12 + hasard(i, 182 + e, j) * 0.76) * PAS; if (Math.min(x, z, COTE - x, COTE - z) < 90 || auxRoutes(x, z) < 7 || Object.values(SITES).some(s => Math.hypot(s.x - x, s.z - z) < s.r) || LIEUX.some(p => Math.abs(p.x - x) < 12 && Math.abs(p.z - z) < 12) || !tenable(x, z)) continue; const p = region(x, z).id, pierre = hasard(i, 192, j) < 0.36; r = { k, x, z, id: pierre ? PIERRE[p] && hasard(i, 193, j) < 0.5 ? PIERRE[p] : 'silex' : PLANTE[p] }; }
  connus.set(k, r); return r;
}
const POISSONS = { lac: [['carpe', 2, 4]], tourbieres: [['anguille', 3, 5]] }, HAUT = [['omble', 3, 6]]; // l'omble descend des cimes par le ruisseau

// ---------- Moteur ----------
// c : { E(), J, U, V, M, son, objets, landes(), sousTerre(), sauver, sentir, soigner, laver, recevoir, genre, quetes() }
export function brancherMetiers(c) {
  const { J, U, V, M } = c, L = () => c.landes(), vus = new Map(); let cherche = 0, pres = null, eau = null, ligne = null, sorti = 0;
  const appris = m => L().metiers[m] != null, rang = m => rangDe(L().metiers[m]), pret = p => !(c.E().temps - L().recolte[p.k] < 600), avoir = id => L().reserve[id] || 0;
  function progresser(m) { const a = rang(m); L().metiers[m]++; if (rang(m) > a) { c.son('niveau'); const r = RECETTES.find(r => r.m === m && r.rang === rang(m)); U.annoncer(`${METIERS[m].nom}, rang ${rang(m)}`, r ? `Nouvelle recette : ${r.nom}` : '', 3400); } }
  function prendre(id, n = 1) { const m = MATIERES[id].m; L().reserve[id] = avoir(id) + n; c.son('objet'); U.avis(`+${compte(id, n)}`, true); progresser(m); c.quetes().recolte(id, n); c.sauver(); }
  function feu() { return LIEUX.some(p => p.type === 'halte' && Math.hypot(p.feu[0] - J.x, p.feu[1] - J.z) < 7) || Object.values(METIERS).some(m => Math.hypot(GENS[m.maitre].x - J.x, GENS[m.maitre].z - J.z) < 7); }
  function lacher() { if (ligne) ligne.m.removeFromParent(); ligne = null; }
  function bord() { for (const r of [2, 3.2, 4.4]) for (let k = 0; k < 12; k++) { const a = J.dir + (k % 2 ? 1 : -1) * (k + 1 >> 1) * 0.524, x = J.x + Math.sin(a) * r, z = J.z + Math.cos(a) * r; if (M.estEau(x, z) && M.estEau(x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2)) return [x + Math.sin(a) * 0.8, z + Math.cos(a) * 0.8, a]; } return null; }
  function pecher() {
    if (!ligne) { const [x, z, a] = eau; J.dir = a; const m = V.objet('bouchon', x, z, { vif: true }); m.position.y = 1.8; ligne = { m, x, z, x0: J.x, z0: J.z, t: 0, mord: 2 + Math.random() * 3.5 }; c.son('plouf'); V.eclats(x, 2, z, ['#8fe0d8', '#f1e7cd'], 8, { haut: 3 }); return; }
    if (ligne.t < ligne.mord) { lacher(); c.son('refus'); U.avis('Trop tôt. Attendez que le bouchon plonge.'); return; }
    const p = region(J.x, J.z).id, r = rang('peche'), l = [['truitelle', 1, 5], ['ecrevisse', 2, 3], ...(J.z < 3800 ? HAUT : POISSONS[p] || [])].filter(o => r >= o[1]); let s = Math.random() * l.reduce((a, o) => a + o[2], 0), id = l[0][0]; for (const o of l) if ((s -= o[2]) < 0) { id = o[0]; break; }
    V.eclats(ligne.x, 2.2, ligne.z, ['#8fe0d8', '#f1e7cd', '#7ff0d0'], 26, { haut: 6 }); lacher(); prendre(id); if (Math.random() < 0.06) { c.E().glands += 5; U.avis('Une vieille botte, avec 5 glands dedans', true); }
  }
  return {
    appris, rang, avoir, feu, pousse, get ligne() { return ligne; }, get pres() { return pres; }, get eau() { return eau; },
    apprendre(m) { if (!appris(m)) { L().metiers[m] = 0; U.avis(`Métier appris : ${METIERS[m].nom.toLowerCase()}`, true); } },
    peut: r => appris(r.m) && rang(r.m) >= r.rang && Object.entries(r.besoin).every(([k, n]) => avoir(k) >= n),
    fabriquer(r) {
      if (!this.peut(r) || !feu()) return false; for (const k in r.besoin) L().reserve[k] -= r.besoin[k];
      if (r.objet) c.recevoir(`~${r.objet[0]}.${r.objet[1]}.-.${c.E().niveau}.${Math.floor(Math.random() * 1e5)}`); else L().produits[r.id] = (L().produits[r.id] || 0) + 1; c.son('soin'); U.avis(`${r.nom} : c'est prêt`, true); progresser(r.m); c.quetes().fait(r.id); c.sauver(); return true;
    },
    utiliser(r) {
      if (!(L().produits[r.id] > 0) || J.mort || J.esprit) return; if (r.soin) { if (J.rech.baume > 0) { c.son('refus'); U.avis(`Le baume agit encore, ${Math.ceil(J.rech.baume)} s`); return; } J.rech.baume = 45; c.laver(J); c.soigner(c.pvMax() * r.soin); } else c.sentir(r.effet, r.duree ? { duree: r.duree } : {});
      L().produits[r.id]--; c.son('soin'); V.eclats(J.x, J.y + 1.2, J.z, ['#7ff0d0', '#f0ad3a', '#f1e7cd'], 24); c.sauver();
    },
    installer() {
      c.objets.push({ x: () => pres?.x ?? -1e9, z: () => pres?.z ?? -1e9, r: 2.6, verbe: () => MATIERES[pres.id].verbe, quand: () => !c.sousTerre() && !!pres && pret(pres), agir: () => {
        const m = MATIERES[pres.id].m; if (!appris(m)) { c.son('refus'); U.avis(`Il faut connaître la ${METIERS[m].nom.toLowerCase()}. Voyez ${METIERS[m].ou}.`); return; }
        L().recolte[pres.k] = Math.round(c.E().temps); V.eclats(pres.x, J.y + 0.6, pres.z, m === 'taille' ? ['#9aa39e', '#d2f4ec', '#f0ad3a'] : ['#a3c25a', '#f1e7cd'], 18, { haut: 4 }); prendre(pres.id, rang(m) >= 3 && Math.random() < 0.4 ? 2 : 1); } });
      c.objets.push({ x: () => J.x + 0.9, z: () => J.z, r: 1, verbe: () => !ligne ? 'Pêcher' : ligne.t < ligne.mord ? 'Attendre que ça morde' : 'Ferrer !', quand: () => !c.sousTerre() && appris('peche') && (!!ligne || !!eau && !J.air), agir: pecher });
      for (const p of LIEUX) if (p.type === 'gisement') c.objets.push({ x: () => p.x, z: () => p.z, r: 3.5, verbe: () => 'Extraire du quartz', quand: () => !c.sousTerre() && appris('taille') && pret({ k: p.id }) && J.effets.affute?.t > 240, agir: () => { L().recolte[p.id] = Math.round(c.E().temps); c.son('lourd'); prendre('quartz', 2); } });
    },
    maj(dt) {
      if (ligne) {
        ligne.t += dt; const plonge = ligne.t >= ligne.mord; ligne.m.position.y = plonge ? 1.42 + Math.sin(ligne.t * 30) * 0.08 : 1.8 + Math.sin(ligne.t * 3) * 0.05; if (plonge && !ligne.dit) { ligne.dit = true; c.son('plouf'); U.chiffre(ligne.x, 3.4, ligne.z, 'Ça mord !', 'crit'); V.eclats(ligne.x, 2, ligne.z, ['#f1e7cd', '#8fe0d8'], 14, { haut: 4 }); }
        if (ligne.t > ligne.mord + 1.6) { lacher(); U.avis('Il est parti avec l\'appât.'); } else if (J.combat || J.mort || Math.hypot(J.x - ligne.x0, J.z - ligne.z0) > 0.7) lacher();
      }
      if ((cherche -= dt) > 0) return; cherche = 0.2; eau = appris('peche') && !J.combat && !J.air ? bord() : null;
      const I = Math.floor(J.x / PAS), K = Math.floor(J.z / PAS); pres = null; let s = 1e9, neufs = 0;
      for (const [k, v] of vus) if (Math.hypot(v.p.x - J.x, v.p.z - J.z) > 78 || !pret(v.p)) { v.m.removeFromParent(); vus.delete(k); }
      for (let i = I - 2; i <= I + 2; i++) for (let j = K - 2; j <= K + 2; j++) { if (!connus.has(i * 1000 + j) && neufs++ > 1) continue; const p = pousse(i, j); if (!p || !pret(p)) continue; const d = Math.hypot(p.x - J.x, p.z - J.z); if (d < s) { s = d; pres = p; } if (d < 70 && !vus.has(p.k)) vus.set(p.k, { p, m: V.objet(MATIERES[p.id].modele, p.x, p.z, { vif: true, rot: p.k % 6, taille: 1.15 }) }); }
      if (pres && s > 8) pres = null; if (pres && (sorti -= 0.2) < 0 && appris(MATIERES[pres.id].m)) { sorti = 1; V.eclats(pres.x, M.sol(pres.x, pres.z) + 0.7, pres.z, ['#fff3b8'], 2, { grav: -1, haut: 1.6, force: 0.5, taille: 0.11 }); }
    },
    oublier() { lacher(); for (const v of vus.values()) v.m.removeFromParent(); vus.clear(); pres = eau = null; },
    /** Ne garde en mémoire que les récoltes récentes. */
    elaguer() { const r = L().recolte; for (const k in r) if (c.E().temps - r[k] > 600) delete r[k]; },
  };
}

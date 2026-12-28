// Règles et textes du jeu : formes, sorts, bêtes, objets, talents, énigmes.
export const FICHES = {
  taureau: { nom: 'Druide', jauge: 'Sève', vitesse: 5.6, attaque: { nom: 'Fronde de graines', icone: 'graine', portee: 11, recharge: 0.62, force: 1, son: 'fronde' },
    sorts: [
      { id: 'racines', nom: 'Racines', icone: 'racines', cout: 25, recharge: 9, texte: 'Des racines jaillissent autour de la cible : les bêtes proches restent clouées 3 secondes.' },
      { id: 'floraison', nom: 'Floraison', icone: 'fleur', cout: 35, recharge: 8, texte: 'Vous rend 40 % de votre vie en 4 secondes.' },
      { id: 'pluie', nom: 'Pluie de feuilles', icone: 'pluie', cout: 40, recharge: 12, niveau: 4, texte: 'Des feuilles tranchantes tombent pendant 3 secondes autour de la cible.' }] },
  ours: { nom: 'Ours', jauge: 'Rage', vitesse: 5.2, attaque: { nom: 'Coup de patte', icone: 'patte', portee: 2.9, recharge: 0.72, force: 1.05, arc: 1.3, son: 'patte' },
    sorts: [
      { id: 'charge', nom: 'Charge', icone: 'charge', cout: 0, recharge: 6, texte: 'Fonce droit devant, assomme les bêtes et brise les rochers fendus. Donne 25 de rage.' },
      { id: 'ecorce', nom: 'Cuir d\'écorce', icone: 'ecorce', cout: 30, recharge: 11, texte: 'Pendant 5 secondes, vous ne subissez que 40 % des dégâts.' },
      { id: 'secousse', nom: 'Secousse', icone: 'secousse', cout: 45, recharge: 8, niveau: 4, texte: 'Frappe le sol : gros dégâts tout autour, bêtes assommées.' }] },
  lynx: { nom: 'Lynx', jauge: 'Souffle', vitesse: 8, attaque: { nom: 'Griffes', icone: 'griffe', portee: 2.4, recharge: 0.34, force: 0.62, arc: 0.9, son: 'griffe' },
    sorts: [
      { id: 'bond', nom: 'Bond', icone: 'bond', cout: 25, recharge: 2.5, texte: 'Saute sept pas en avant, au-dessus de l\'eau et du vide, et blesse à l\'arrivée.' },
      { id: 'ombre', nom: 'Ombre', icone: 'ombre', cout: 0, recharge: 14, texte: 'Les bêtes vous perdent de vue 6 secondes. Le premier coup porté fait triple dégât.' },
      { id: 'lacerer', nom: 'Lacération', icone: 'lacere', cout: 45, recharge: 5, niveau: 4, texte: 'Une plaie profonde : gros dégâts, puis la bête perd de la vie 4 secondes.' }] },
};
// attaque : genre, portée, préparation (s), repos (s), force ; rayon ou longueur selon le genre
export const BETES = {
  sanglier: { nom: 'Sanglier ronceux', pv: 34, force: 10, vitesse: 3.6, vue: 8, xp: 16, r: 0.6, attaques: [{ g: 'charge', portee: 6, prep: 0.8, repos: 2.4, long: 7, large: 1.5, f: 1 }] },
  loup: { nom: 'Loup de ronce', pv: 34, force: 10, vitesse: 6, vue: 10, xp: 18, r: 0.5, attaques: [{ g: 'morsure', portee: 1.9, prep: 0.45, repos: 1.4, f: 1 }] },
  roncier: { nom: 'Roncier marcheur', pv: 40, force: 11, vitesse: 2.6, vue: 11, xp: 20, r: 0.6, attaques: [{ g: 'crachat', portee: 9, prep: 0.6, repos: 2, n: 1, f: 1 }] },
  crapaud: { nom: 'Crapaud des vases', pv: 52, force: 15, vitesse: 2.4, vue: 9, xp: 24, r: 0.7, attaques: [{ g: 'saut', portee: 7, prep: 0.9, repos: 2.2, rayon: 2, f: 1 }] },
  tentacule: { nom: 'Bras de ronce', pv: 40, force: 12, vitesse: 0, vue: 30, xp: 4, r: 0.5, attaques: [{ g: 'fouet', portee: 4.4, prep: 0.8, repos: 1.6, long: 4.6, large: 1.6, f: 1 }] },
  broyeur: { nom: 'Broyeur, gardien du bois', modele: 'sanglier', taille: 2.3, boss: true, pv: 520, force: 22, vitesse: 3.4, vue: 9, xp: 130, r: 1.4, attaques: [{ g: 'charge', portee: 12, prep: 1, repos: 1.7, long: 12, large: 3, f: 1.2 }, { g: 'onde', portee: 5, prep: 1.1, repos: 1.8, rayon: 4.6, f: 1 }] },
  griselune: { nom: 'Griselune, louve des falaises', modele: 'loup', taille: 2.1, boss: true, pv: 950, force: 31, vitesse: 5.4, vue: 8, xp: 190, r: 1.1, attaques: [{ g: 'morsure', portee: 3.2, prep: 0.55, repos: 1.1, f: 1 }, { g: 'saut', portee: 10, prep: 0.9, repos: 1.5, rayon: 3, f: 1.2 }, { g: 'appel', portee: 20, prep: 1.2, repos: 1.6, qui: 'loup', n: 2, max: 3 }] },
  goitre: { nom: 'Vieux-Goître, roi des vases', modele: 'crapaud', taille: 2.6, boss: true, pv: 1400, force: 39, vitesse: 2.6, vue: 8, xp: 260, r: 1.6, attaques: [{ g: 'saut', portee: 13, prep: 1, repos: 1.3, rayon: 4, f: 1.2 }, { g: 'crachat', portee: 14, prep: 0.7, repos: 1.3, n: 7, f: 0.8 }, { g: 'onde', portee: 5, prep: 0.9, repos: 1.4, rayon: 5.2, f: 1 }] },
  mere: { nom: 'La Mère des ronces', modele: 'mere', taille: 1, boss: true, pv: 3000, force: 47, vitesse: 0, vue: 13, xp: 400, r: 1.9, attaques: [{ g: 'grele', portee: 30, prep: 1.2, repos: 1.5, n: 6, rayon: 2.1, f: 1 }, { g: 'crachat', portee: 30, prep: 0.7, repos: 1.3, n: 9, f: 0.75 }, { g: 'onde', portee: 6.5, prep: 1.1, repos: 1.3, rayon: 6.4, f: 1.2 }, { g: 'appel', portee: 30, prep: 1, repos: 1.4, qui: 'tentacule', n: 2, max: 4 }] },
};
export const OBJETS = {
  baton1: { nom: 'Branche d\'apprenti', place: 'baton', force: 0, texte: 'Cueillie le jour de votre première mue.' },
  baton2: { nom: 'Crosse ferrée', place: 'baton', force: 5, modele: 2, texte: 'Force +5. Forgée par Silex avec des crocs de loup.' },
  baton3: { nom: 'Crosse du Vieux-Goître', place: 'baton', force: 9, vie: 20, modele: 3, texte: 'Force +9, vie +20. Elle sent encore la vase.' },
  cape1: { nom: 'Cape de laine', place: 'cape', texte: 'Tissée au village. Un peu courte.' },
  cape2: { nom: 'Cape des brumes', place: 'cape', vie: 35, vitesse: 0.05, texte: 'Vie +35, vitesse +5 %. Cousue par Ajonc pour vous remercier.' },
  cape3: { nom: 'Peau de Griselune', place: 'cape', vie: 25, crit: 0.12, texte: 'Vie +25, coups critiques +12 %.' },
  talisman1: { nom: 'Gland gravé', place: 'talisman', texte: 'Un porte-bonheur, paraît-il.' },
  talisman2: { nom: 'Défense de Broyeur', place: 'talisman', force: 4, vie: 15, texte: 'Force +4, vie +15.' },
  talisman3: { nom: 'Goutte de sève ancienne', place: 'talisman', soin: 0.3, regen: 0.35, texte: 'Soins +30 %, jauges remplies 35 % plus vite. Offerte par Tisane.' },
};
export const TALENTS = [
  { branche: 'Sève', l: [{ id: 'seve1', nom: 'Sève vive', texte: 'La sève remonte 25 % plus vite', max: 2 }, { id: 'seve2', nom: 'Racines profondes', texte: 'Les racines tiennent 1 s de plus et blessent', max: 2 }, { id: 'seve3', nom: 'Double graine', texte: 'La fronde lance une seconde graine', max: 1 }] },
  { branche: 'Écorce', l: [{ id: 'ecorce1', nom: 'Cuir épais', texte: 'Dégâts subis réduits de 8 %', max: 2 }, { id: 'ecorce2', nom: 'Grand cœur', texte: 'Vie maximale +12 %', max: 2 }, { id: 'ecorce3', nom: 'Rage nourricière', texte: 'Les coups de patte rendent 3 % de vie', max: 1 }] },
  { branche: 'Griffe', l: [{ id: 'griffe1', nom: 'Griffes affûtées', texte: 'Coups critiques +8 %', max: 2 }, { id: 'griffe2', nom: 'Pas de velours', texte: 'Lynx 8 % plus rapide, l\'ombre revient plus tôt', max: 2 }, { id: 'griffe3', nom: 'Bond meurtrier', texte: 'Le bond fait double dégât', max: 1 }] },
];
export const ENIGMES = [
  { q: 'Je tombe sans me blesser, je me couche sans dormir, et la terre m\'avale avant le printemps.', r: ['Une feuille morte', 'La pluie', 'La nuit'], indice: 'Regardez ce que le vent fait des arbres, ici.' },
  { q: 'J\'ai un lit mais je ne dors pas, une bouche mais je ne mange pas, et je cours sans jamais me fatiguer.', r: ['Le vent', 'La rivière', 'Le loup'], bonne: 1, indice: 'Vous l\'avez franchie sur un pont.' },
  { q: 'Plus on m\'en retire, plus je grandis.', r: ['Un nid', 'Un secret', 'Un trou'], bonne: 2, indice: 'Un blaireau en fait un en une nuit.' },
];
export const xpPour = n => 40 + n * 35 + n * n * 12; // du niveau n au suivant

// L'ohram, la langue des Grandcornes : l'action d'abord, ha- pour le passé, mo- pour l'avenir, « nou » à la fin pour refuser.
export const LEXIQUE = { oum: 'entendre', ma: 'moi, je', tou: 'toi, tu', dou: 'avec', dru: 'marcher', vel: 'changer', nou: 'non, ne pas', bram: 'ours', lir: 'lynx', hal: 'eau', halom: 'source, « eau-mère »', sou: 'couleur', rouh: 'terre', mor: 'arbre', ven: 'feuille', thol: 'pierre', ohr: 'corne', nar: 'avoir soif', '-el': 'petit, collé à la fin d\'un mot', '-dar': 'grand, collé à la fin d\'un mot' };
export const PROLOGUE = [
  ['Il y a longtemps, la vallée de Rouhsou était grise et sans bruit. Ohrdar, le premier bœuf, la traversa en cherchant à boire.'],
  ['Il s\'arrêta pour écouter. Ses cornes prirent racine et devinrent Mordar, l\'Arbre-cœur. L\'eau monta, et avec elle la couleur.'],
  ['Depuis, les Grandcornes veillent sur l\'arbre et ses trois sources. Cette nuit, vous rêvez d\'eux.'],
  ['Une petite voix, tout près. Vous ne connaissez pas ces mots.', 'Nar ma.'],
];

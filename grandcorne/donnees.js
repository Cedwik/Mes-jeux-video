// Règles et textes du jeu : formes, sorts, bêtes, objets, talents, énigmes.
import { fabriquer } from './butin.js';
export const NIVEAU_MAX = 20;
export const FICHES = {
  taureau: { nom: 'Druide', jauge: 'Sève', vitesse: 5.6, attaque: { nom: 'Fronde de graines', icone: 'graine', portee: 11, recharge: 0.62, force: 1, son: 'fronde' }, // de près, l'arme portée prend le relais
    sorts: [
      { id: 'racines', rangs: [1, 6, 12, 18], nom: 'Racines', icone: 'racines', cout: 25, recharge: 9, texte: 'Des racines jaillissent autour de la cible : les bêtes proches restent clouées 3 secondes.' },
      { id: 'floraison', rangs: [1, 8, 14, 20], nom: 'Floraison', icone: 'fleur', cout: 35, recharge: 8, texte: 'Vous rend 40 % de votre vie en 4 secondes.' },
      { id: 'pluie', rangs: [4, 10, 15, 20], nom: 'Pluie de feuilles', icone: 'pluie', cout: 40, recharge: 12, niveau: 4, texte: 'Des feuilles tranchantes tombent pendant 3 secondes autour de la cible.' },
      { id: 'menthe', rangs: [10, 14, 18], nom: 'Cercle de menthe', icone: 'tasse', cout: 45, recharge: 24, niveau: 10, texte: 'Un cercle pousse à vos pieds pour 6 secondes. Restez dedans : il vous rend 36 % de votre vie et engourdit les bêtes.' }] },
  ours: { nom: 'Ours', jauge: 'Rage', vitesse: 5.2, attaque: { nom: 'Coup de patte', icone: 'patte', portee: 2.9, recharge: 0.72, force: 1.05, arc: 1.3, son: 'patte' },
    sorts: [
      { id: 'charge', rangs: [1, 6, 12, 18], nom: 'Charge', icone: 'charge', cout: 0, recharge: 6, texte: 'Fonce droit devant, assomme les bêtes et brise les rochers fendus. Donne 25 de rage.' },
      { id: 'ecorce', rangs: [1, 8, 14, 20], nom: 'Cuir d\'écorce', icone: 'ecorce', cout: 30, recharge: 11, texte: 'Pendant 5 secondes, vous ne subissez que 40 % des dégâts.' },
      { id: 'secousse', rangs: [4, 10, 15, 20], nom: 'Secousse', icone: 'secousse', cout: 45, recharge: 8, niveau: 4, texte: 'Frappe le sol : gros dégâts tout autour, bêtes assommées.' },
      { id: 'miel', rangs: [10, 14, 18], nom: 'Miel noir', icone: 'gland', cout: 40, recharge: 22, niveau: 10, texte: 'La rage devient de la vie : 30 % en 6 secondes, même sous les coups.' }] },
  lynx: { nom: 'Lynx', jauge: 'Souffle', vitesse: 8, attaque: { nom: 'Griffes', icone: 'griffe', portee: 2.4, recharge: 0.34, force: 0.62, arc: 0.9, son: 'griffe' },
    sorts: [
      { id: 'bond', rangs: [1, 6, 12, 18], nom: 'Bond', icone: 'bond', cout: 25, recharge: 2.5, texte: 'Saute sept pas en avant, au-dessus de l\'eau et du vide, et blesse à l\'arrivée.' },
      { id: 'ombre', rangs: [1, 8, 14, 20], nom: 'Ombre', icone: 'ombre', cout: 0, recharge: 14, texte: 'Les bêtes vous perdent de vue 6 secondes. Le premier coup porté fait triple dégât.' },
      { id: 'lacerer', rangs: [4, 10, 15, 20], nom: 'Lacération', icone: 'lacere', cout: 45, recharge: 5, niveau: 4, texte: 'Une plaie profonde : gros dégâts, puis la bête perd de la vie 4 secondes.' },
      { id: 'perchoir', rangs: [10, 14, 18], nom: 'Chute du pin', icone: 'plume', cout: 40, recharge: 14, niveau: 10, texte: 'Vous tombez sur une bête à dix pas, l\'assommez et gagnez deux points d\'entrain.' }] },
};
// Le cerf ne se bat pas : il court deux fois plus vite que le druide. Frapper ou lancer un sort rend d'abord la forme du druide.
export const NIVEAU_CERF = 6;
FICHES.cerf = { ...FICHES.taureau, nom: 'Cerf', vitesse: 11 };
// Coups d'arme du druide. duree : temps du coup ; touche : moment de l'impact, en part de la durée ; arc : demi-angle ; choc : étourdissement en secondes ; recul : en pas
const coup = (duree, touche, portee, force, arc, o = {}) => ({ duree, touche, portee, force, arc, choc: 0, recul: 0, ...o });
export const ARMES = {
  baton: { nom: 'Coup de bâton', icone: 'baton', son: 'baton', coups: [coup(0.42, 0.45, 2.9, 0.85, 1.25), coup(0.42, 0.45, 2.9, 0.85, 1.25), coup(0.54, 0.52, 3.1, 1.4, 0.7, { recul: 0.8 })] },
  masse: { nom: 'Coup de masse', icone: 'masse', son: 'masse', coups: [coup(0.56, 0.52, 2.6, 1.3, 0.75), coup(0.56, 0.48, 2.6, 1.3, 1.1), coup(0.72, 0.55, 2.7, 2, 0.8, { choc: 1.1, recul: 0.6 })] },
  deuxmains: { nom: 'Coup de masse à deux mains', icone: 'grande', son: 'grande', coups: [coup(1.0, 0.56, 3.4, 2.4, 1.9, { recul: 1.6 }), coup(1.15, 0.6, 3.5, 3.1, 1.0, { choc: 1.2, recul: 1, sol: true })] },
};
/** Coup final de chaque forme. Il dépense tout l'entrain, trois points au moins. */
export const FINALES = {
  taureau: { nom: 'Coup de cornes', icone: 'cornes', son: 'charge', texte: 'Vous plongez cornes en avant et projetez les bêtes devant vous.' },
  get cerf() { return this.taureau; },
  ours: { nom: 'Avalanche', icone: 'secousse', son: 'secousse', texte: 'Vous retombez de tout votre poids : gros dégâts autour de vous, et 3 % de vie rendue par point.' },
  lynx: { nom: 'Curée', icone: 'griffe', son: 'griffe', texte: 'Une rafale de griffes en tournant autour d\'une bête. Moitié plus fort si elle est à bout.' },
};
/** Attaques lentes à lancer, qu'un choc interrompt. */
export const INCANTATIONS = { crachat: 'Crachat', galvanise: 'Fureur des haies', appel: 'Appel des ronces' };
// attaque : genre, portée, préparation (s), repos (s), force ; rayon ou longueur selon le genre
export const BETES = {
  sanglier: { nom: 'Sanglier ronceux', pv: 34, force: 10, vitesse: 3.6, vue: 8, xp: 16, r: 0.6, attaques: [{ g: 'charge', portee: 7, pmin: 2.6, prep: 0.8, repos: 2, long: 8, large: 1.5, f: 1, e: ['essouffle', 1] }, { g: 'fouet', portee: 2, prep: 0.6, repos: 1.4, long: 2.8, large: 2.4, f: 0.8 }], aieul: 'Groin-de-Fer' },
  loup: { nom: 'Loup de ronce', pv: 34, force: 10, vitesse: 6, vue: 10, xp: 18, r: 0.5, attaques: [{ g: 'morsure', portee: 1.9, prep: 0.45, repos: 1.2, f: 1, e: ['saignement', 0.35] }, { g: 'saut', portee: 6.5, pmin: 3, prep: 0.6, repos: 1.6, rayon: 1.4, f: 1 }], aieul: 'Vieille-Dent' },
  roncier: { nom: 'Roncier marcheur', pv: 40, force: 11, vitesse: 2.6, vue: 11, xp: 20, r: 0.6, attaques: [{ g: 'crachat', portee: 9, prep: 0.95, repos: 1.7, n: 1, f: 1, e: ['sevenoire', 0.5] }, { g: 'onde', portee: 2, prep: 0.8, repos: 1.6, rayon: 2.6, f: 0.8 }], aieul: 'Mille-Épines' },
  crapaud: { nom: 'Crapaud des vases', pv: 52, force: 15, vitesse: 2.4, vue: 9, xp: 24, r: 0.7, attaques: [{ g: 'saut', portee: 7, prep: 0.8, repos: 1.8, rayon: 2, f: 1, e: ['embourbe', 1] }, { g: 'fouet', portee: 3.4, prep: 0.6, repos: 1.5, long: 4.4, large: 1.1, f: 0.7 }], aieul: 'Grand-Vase' },
  tentacule: { nom: 'Bras de ronce', pv: 40, force: 12, vitesse: 0, vue: 30, xp: 4, r: 0.5, attaques: [{ g: 'fouet', portee: 4.4, prep: 0.8, repos: 1.6, long: 4.6, large: 1.6, f: 1 }] },
  eclat: { nom: 'Éclat de pierre', pv: 46, force: 13, vitesse: 3.2, vue: 8, xp: 26, r: 0.55, attaques: [{ g: 'morsure', portee: 2, prep: 0.6, repos: 1.3, f: 1 }, { g: 'onde', portee: 2.4, prep: 0.85, repos: 1.6, rayon: 3, f: 1.1 }], aieul: 'Cœur-de-Schiste' },
  // dur : part des dégâts qui passe tant que la bête n'est pas assommée ; varie : alterne ses attaques
  corneille: { nom: 'Corneille de cendre', pv: 24, force: 8, vitesse: 6.4, vue: 11, xp: 16, r: 0.5, attaques: [{ g: 'charge', portee: 6, prep: 0.55, repos: 1.9, long: 7, large: 1.2, f: 1, e: ['decouvert', 1] }], aieul: 'Plume-de-Suie' },
  follet: { nom: 'Follet des tourbes', pv: 30, force: 9, vitesse: 3, vue: 11, xp: 22, r: 0.45, attaques: [{ g: 'crachat', portee: 9, prep: 1.1, repos: 1.8, n: 3, f: 0.75, e: ['feufroid', 1] }], aieul: 'Mèche-Longue' },
  tisseuse: { nom: 'Tisse-bruyère', pv: 46, force: 11, vitesse: 4.2, vue: 10, xp: 26, r: 0.7, varie: true, attaques: [{ g: 'crachat', portee: 8, prep: 0.9, repos: 1, n: 1, f: 0.4, e: ['empetre', 1], toile: true }, { g: 'morsure', portee: 2.2, prep: 0.45, repos: 1.4, f: 1, e: ['sevenoire', 1] }], aieul: 'Dame-aux-Fils' },
  epouvantail: { nom: 'Épouvantail creux', pv: 64, force: 12, vitesse: 2, vue: 11, xp: 34, r: 0.6, varie: true, attaques: [{ g: 'galvanise', portee: 14, prep: 1.7, repos: 2, f: 0 }, { g: 'onde', portee: 3.4, prep: 0.9, repos: 1.6, rayon: 3.6, f: 1, e: ['frayeur', 1] }], aieul: 'Sans-Visage' },
  escargot: { nom: 'Porte-menhir', pv: 72, force: 13, vitesse: 1.5, vue: 8, xp: 32, r: 0.9, dur: 0.45, attaques: [{ g: 'onde', portee: 3, prep: 0.9, repos: 1.7, rayon: 3.2, f: 1, e: ['embourbe', 1] }], aieul: 'Dos-de-Colline' },
  veilleur: { nom: 'Le Veilleur de Tholnar', boss: true, pv: 1000, force: 28, vitesse: 2.7, vue: 11, xp: 260, r: 1.5, attaques: [{ g: 'onde', portee: 5.5, prep: 1.1, repos: 1.5, rayon: 5.6, f: 1.1 }, { g: 'charge', portee: 14, prep: 1, repos: 1.6, long: 13, large: 3, f: 1.1 }, { g: 'grele', portee: 24, prep: 1.1, repos: 1.4, n: 4, rayon: 2.2, f: 0.9 }, { g: 'appel', portee: 24, prep: 1.1, repos: 1.6, qui: 'eclat', n: 1, max: 2 }] },
  narthol: { nom: 'Narthol, celui qui attend', boss: true, pv: 1000, force: 28, vitesse: 2.9, vue: 12, xp: 500, r: 1.7, attaques: [{ g: 'onde', portee: 6, prep: 1.15, repos: 1.4, rayon: 6.2, f: 1.1 }, { g: 'charge', portee: 15, prep: 1.05, repos: 1.5, long: 14, large: 3.2, f: 1.1 }, { g: 'fouet', portee: 7, prep: 0.95, repos: 1.4, long: 9, large: 3.6, f: 1 }, { g: 'grele', portee: 24, prep: 1.1, repos: 1.4, n: 5, rayon: 2.2, f: 0.85 }, { g: 'appel', portee: 24, prep: 1.2, repos: 1.6, qui: 'eclat', n: 1, max: 1 }] },
  bourdon: { nom: 'Le Bourdon, sonneur d\'Oumhal', boss: true, pv: 1000, force: 28, vitesse: 2.4, vue: 11, xp: 300, r: 1.7, attaques: [{ g: 'onde', portee: 6, prep: 1.2, repos: 1.4, rayon: 6.2, f: 1.2, e: ['embourbe', 1] }, { g: 'crachat', portee: 16, prep: 1.1, repos: 1.5, n: 7, f: 0.8 }, { g: 'saut', portee: 13, prep: 1.1, repos: 1.4, rayon: 4, f: 1.1 }, { g: 'appel', portee: 24, prep: 1.2, repos: 1.6, qui: 'follet', n: 1, max: 2 }, { g: 'grele', portee: 24, prep: 1.1, repos: 1.4, n: 5, rayon: 2.2, f: 0.9 }] },
  broyeur: { nom: 'Broyeur, gardien du bois', modele: 'sanglier', taille: 2.3, boss: true, pv: 520, force: 22, vitesse: 3.4, vue: 9, xp: 130, r: 1.4, attaques: [{ g: 'charge', portee: 12, prep: 1, repos: 1.7, long: 12, large: 3, f: 1.2 }, { g: 'onde', portee: 5, prep: 1.1, repos: 1.8, rayon: 4.6, f: 1 }] },
  griselune: { nom: 'Griselune, louve des falaises', modele: 'loup', taille: 2.1, boss: true, pv: 950, force: 31, vitesse: 5.4, vue: 8, xp: 190, r: 1.1, attaques: [{ g: 'morsure', portee: 3.2, prep: 0.55, repos: 1.1, f: 1 }, { g: 'saut', portee: 10, prep: 0.9, repos: 1.5, rayon: 3, f: 1.2 }, { g: 'appel', portee: 20, prep: 1.2, repos: 1.6, qui: 'loup', n: 2, max: 3 }] },
  goitre: { nom: 'Vieux-Goître, roi des vases', modele: 'crapaud', taille: 2.6, boss: true, pv: 1400, force: 39, vitesse: 2.6, vue: 8, xp: 260, r: 1.6, attaques: [{ g: 'saut', portee: 13, prep: 1, repos: 1.3, rayon: 4, f: 1.2 }, { g: 'crachat', portee: 14, prep: 0.7, repos: 1.3, n: 7, f: 0.8 }, { g: 'onde', portee: 5, prep: 0.9, repos: 1.4, rayon: 5.2, f: 1 }] },
  mere: { nom: 'La Mère des ronces', modele: 'mere', taille: 1, boss: true, pv: 3000, force: 47, vitesse: 0, vue: 13, xp: 400, r: 1.9, attaques: [{ g: 'grele', portee: 30, prep: 1.2, repos: 1.5, n: 6, rayon: 2.1, f: 1 }, { g: 'crachat', portee: 30, prep: 0.7, repos: 1.3, n: 9, f: 0.75 }, { g: 'onde', portee: 6.5, prep: 1.1, repos: 1.3, rayon: 6.4, f: 1.2 }, { g: 'appel', portee: 30, prep: 1, repos: 1.4, qui: 'tentacule', n: 2, max: 4 }] },
};
const FAITS = {
  baton1: { nom: 'Branche d\'apprenti', place: 'baton', arme: 'baton', force: 0, texte: 'Bâton : coups rapides et larges. Cueilli le jour de votre première mue.' },
  baton2: { nom: 'Crosse ferrée', place: 'baton', arme: 'baton', force: 5, modele: 2, texte: 'Bâton, force +5. Forgé par Silex avec des crocs de loup.' },
  baton3: { nom: 'Crosse du Vieux-Goître', place: 'baton', arme: 'baton', force: 9, vie: 20, modele: 3, texte: 'Bâton, force +9, vie +20. Il sent encore la vase.' },
  masse1: { nom: 'Masse de galet', place: 'baton', arme: 'masse', force: 0, texte: 'Masse : plus lente que le bâton, le troisième coup assomme.' },
  masse2: { nom: 'Masse à crocs', place: 'baton', arme: 'masse', force: 5, modele: 2, texte: 'Masse, force +5. Silex y a serti vos crocs de loup.' },
  masse3: { nom: 'Masse des vases', place: 'baton', arme: 'masse', force: 9, vie: 20, modele: 3, texte: 'Masse, force +9, vie +20. Toujours un peu humide.' },
  grande1: { nom: 'Masse-menhir', place: 'baton', arme: 'deuxmains', force: 0, texte: 'Masse à deux mains : lente et lourde, elle frappe tout autour et repousse.' },
  grande2: { nom: 'Masse-menhir ferrée', place: 'baton', arme: 'deuxmains', force: 5, modele: 2, texte: 'Masse à deux mains, force +5. Silex a refusé de la porter jusqu\'à vous.' },
  grande3: { nom: 'Enclume du marais', place: 'baton', arme: 'deuxmains', force: 9, vie: 20, modele: 3, texte: 'Masse à deux mains, force +9, vie +20. Repêchée au fond de l\'eau.' },
  baton5: { nom: 'Battant d\'Oumhal', place: 'baton', arme: 'baton', force: 19, vie: 40, modele: 4, niveau: 13, don: 'givre', texte: 'Bâton, force +19, vie +40. Vos coups engourdissent parfois la bête.' },
  masse5: { nom: 'Petite cloche emmanchée', place: 'baton', arme: 'masse', force: 19, vie: 40, modele: 4, niveau: 13, don: 'givre', texte: 'Masse, force +19, vie +40. Elle sonne à chaque coup, et la bête s\'engourdit parfois.' },
  grande5: { nom: 'Le Bourdon renversé', place: 'baton', arme: 'deuxmains', force: 19, vie: 40, modele: 4, niveau: 13, don: 'givre', texte: 'Masse à deux mains, force +19, vie +40. Vos coups engourdissent parfois la bête.' },
  baton4: { nom: 'Crosse de Tholnar', place: 'baton', arme: 'baton', force: 12, vie: 25, modele: 4, texte: 'Bâton, force +12, vie +25. Sa pierre bourdonne quand on s\'approche de l\'eau.' },
  masse4: { nom: 'Poing du Veilleur', place: 'baton', arme: 'masse', force: 12, vie: 25, modele: 4, texte: 'Masse, force +12, vie +25. Il se serre encore, parfois.' },
  grande4: { nom: 'Pilier de Tholnar', place: 'baton', arme: 'deuxmains', force: 12, vie: 25, modele: 4, texte: 'Masse à deux mains, force +12, vie +25. Le plafond a tenu sans lui.' },
  cape1: { nom: 'Cape de laine', place: 'cape', texte: 'Tissée au village. Un peu courte.' },
  cape2: { nom: 'Cape des brumes', place: 'cape', vie: 35, vitesse: 0.05, texte: 'Vie +35, vitesse +5 %. Cousue par Ajonc pour vous remercier.' },
  cape3: { nom: 'Peau de Griselune', place: 'cape', vie: 25, crit: 0.12, texte: 'Vie +25, coups critiques +12 %.' },
  talisman1: { nom: 'Gland gravé', place: 'talisman', texte: 'Un porte-bonheur, paraît-il.' },
  talisman2: { nom: 'Défense de Broyeur', place: 'talisman', force: 4, vie: 15, texte: 'Force +4, vie +15.' },
  talisman3: { nom: 'Goutte de sève ancienne', place: 'talisman', soin: 0.3, regen: 0.35, texte: 'Soins +30 %, jauges remplies 35 % plus vite. Offerte par Tisane.' },
};
/** Objets de l'histoire par leur nom, objets trouvés par leur code. */
export const OBJETS = new Proxy(FAITS, { get: (o, k) => o[k] ?? (typeof k === 'string' && k[0] === '~' ? fabriquer(k) : undefined) });
/** Rang d'un sort au niveau n (0 : pas encore appris), et sa force : 12 % de plus par rang. */
export const rangSort = (s, n) => s.rangs.filter(r => r <= n).length;
export const forceSort = (s, n) => 1 + 0.12 * Math.max(0, rangSort(s, n) - 1);
export const ENIGMES = [
  { q: 'Je tombe sans me blesser, je me couche sans dormir, et la terre m\'avale avant le printemps.', r: ['Une feuille morte', 'La pluie', 'La nuit'], indice: 'Regardez ce que le vent fait des arbres, ici.' },
  { q: 'J\'ai un lit mais je ne dors pas, une bouche mais je ne mange pas, et je cours sans jamais me fatiguer.', r: ['Le vent', 'La rivière', 'Le loup'], bonne: 1, indice: 'Vous l\'avez franchie sur un pont.' },
  { q: 'Plus on m\'en retire, plus je grandis.', r: ['Un nid', 'Un secret', 'Un trou'], bonne: 2, indice: 'Un blaireau en fait un en une nuit.' },
];
export const xpPour = n => 40 + n * 35 + n * n * 12; // du niveau n au suivant

// L'ohram, la langue des Grandcornes : l'action d'abord, ha- pour le passé, mo- pour l'avenir, « nou » à la fin pour refuser.
export const LEXIQUE = { oum: 'entendre', ma: 'moi, je', tou: 'toi, tu', dou: 'avec', dru: 'marcher', vel: 'changer', nou: 'non, ne pas', bram: 'ours', lir: 'lynx', hal: 'eau', halom: 'source, « eau-mère »', sou: 'couleur', rouh: 'terre', mor: 'arbre', ven: 'feuille', thol: 'pierre', ohr: 'corne', nar: 'avoir soif', ohrdou: 'compagnon, « corne-avec »', 'ha-': 'hier, collé au début d\'un mot', 'mo-': 'demain, collé au début d\'un mot', '-el': 'petit, collé à la fin d\'un mot', '-dar': 'grand, collé à la fin d\'un mot' };
export const PROLOGUE = [
  ['Il y a longtemps, la vallée de Rouhsou était grise et sans bruit. Ohrdar, le premier bœuf, la traversa en cherchant à boire.'],
  ['Il s\'arrêta pour écouter. Ses cornes prirent racine et devinrent Mordar, l\'Arbre-cœur. L\'eau monta, et avec elle la couleur.'],
  ['Depuis, les Grandcornes veillent sur l\'arbre et ses trois sources. Cette nuit, vous rêvez d\'eux.'],
  ['Une petite voix, tout près. Vous ne connaissez pas ces mots.', 'Nar ma.'],
];

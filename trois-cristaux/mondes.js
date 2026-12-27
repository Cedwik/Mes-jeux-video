// Mondes, monstres et niveaux de difficulté.

// attaque : le monstre tire une valeur entre les deux à chaque manche ; pas : cases parcourues par tour.
// toile : on ne peut pas fuir ; vol : pièces dérobées à chaque blessure ; braise : laisse un éclat ; soin : rend un cœur.
export const MONSTRES = {
  gluant: { nom: 'Le Gluant', armure: 3, attaque: [2, 3], vie: 2, pas: 0, note: 'Il ne bouge pas, mais il garde les raccourcis.' },
  chauvesouris: { nom: 'La Chauve-souris', armure: 4, attaque: [2, 4], vie: 2, pas: 2, note: 'Elle fond sur vous, deux cases à la fois.' },
  squelette: { nom: 'Le Squelette', armure: 4, attaque: [3, 5], vie: 3, pas: 1, soin: true, note: 'Coriace. Le vaincre rend un cœur.' },
  araignee: { nom: 'L’Araignée', armure: 4, attaque: [2, 4], vie: 2, pas: 1, toile: true, note: 'Sa toile empêche de fuir.' },
  fantome: { nom: 'Le Fantôme', armure: 5, attaque: [3, 4], vie: 2, pas: 2, vol: 2, note: 'Il dérobe deux pièces quand il vous touche.' },
  diablotin: { nom: 'Le Diablotin', armure: 4, attaque: [4, 5], vie: 3, pas: 1, braise: true, note: 'Vaincu, il laisse un éclat.' },
  // Les boss ne bougent pas. Leur armure tombe si leur épreuve est réussie ; une épreuve par cœur.
  golem: { nom: 'Le Golem', armure: 6, attaque: [3, 4], vie: 3, pas: 0, boss: true, note: 'Il pèse les pierres et ceux qui les déplacent.' },
  sorciere: { nom: 'La Sorcière', armure: 6, attaque: [3, 5], vie: 3, pas: 0, boss: true, note: 'Son chaudron ne ment jamais, elle si.' },
  dragon: { nom: 'Le Dragon', armure: 6, attaque: [4, 5], vie: 3, pas: 0, boss: true, note: 'Retenez l’ordre de ses flammes.' },
};

// Chaque monde repeint les mêmes modèles : [couleur Blender, nouvelle couleur]. bande : un gardien par raccourci (rangs 1 et 3), les autres rôdent.
export const MONDES = [
  { nom: 'La Prairie', ciel: '#4a2f1f', soleil: '#fff0d2', force: 2.3, ambiance: ['#fff3dc', '#8a7f9c', 1.5], pastille: '#6fb23b', bande: ['gluant', 'chauvesouris', 'gluant', 'squelette'], teintes: [],
    decor: [[['sapin', -.2, -.2, .9], ['champignon', .55, .5, 1]], [['arbre', 0, 0, .8], ['buisson', .6, .6, .6]], [['buisson', .2, 0, 1], ['rocher', -.5, .4, .8]], [['rocher', 0, 0, 1.3], ['champignon', .6, .5, .8]], [['tonneau', -.35, 0, .75], ['caisse', .4, .2, .75, .4]], [['sapin', .3, .1, .75], ['sapin', -.4, -.2, .95]]] },
  { nom: 'La Forêt sombre', ciel: '#14232a', soleil: '#d5ecff', force: 2.1, ambiance: ['#cfe6ff', '#4a5f86', 1.5], pastille: '#2f8f78', bande: ['araignee', 'chauvesouris', 'gluant', 'araignee', 'araignee'],
    teintes: [['#6fb23b', '#35907a'], ['#5a9a30', '#276a5e'], ['#8acb4a', '#7be0b0'], ['#94643c', '#5b4660'], ['#ad7d4f', '#735a78'], ['#7f5433', '#46354c'], ['#d9b27c', '#a899b8'], ['#4f8c2b', '#2f5f7a'], ['#7fc246', '#4fb09a'], ['#66a837', '#3f9c86'], ['#2f7a4a', '#2a4a78'], ['#378a54', '#345a8c'], ['#41995f', '#4270a4'], ['#d8382e', '#8a4fe0'], ['#2f6470', '#3f3470'], ['#58929b', '#6a5fae'], ['#e9d6ad', '#b4c4b4'], ['#cbb283', '#90a596'], ['#7a4c2c', '#3a3a4a'], ['#84532f', '#424356'], ['#704527', '#323242']],
    decor: [[['champignon', 0, 0, 2.6]], [['sapin', 0, 0, 1.15], ['champignon', .65, .5, 1.2]], [['arbre_mort', 0, 0, .95], ['buisson', .55, .55, .6]], [['champignon', -.3, -.1, 1.8], ['champignon', .55, .45, 1.1, 1]], [['sapin', .35, .1, .85], ['sapin', -.4, -.2, 1.05]], [['buisson', 0, .1, 1.1], ['champignon', .6, -.4, 1.3]]] },
  { nom: 'La Crypte', ciel: '#15131f', soleil: '#e6e0ff', force: 2, ambiance: ['#d9d6ff', '#4d4a78', 1.5], pastille: '#8a8fb0', bande: ['squelette', 'fantome', 'gluant', 'fantome', 'squelette'],
    teintes: [['#6fb23b', '#8b90b4'], ['#5a9a30', '#666b90'], ['#8acb4a', '#b7bcdc'], ['#94643c', '#4c4a62'], ['#ad7d4f', '#62607c'], ['#7f5433', '#3a384e'], ['#d9b27c', '#b9b2cc'], ['#9aa1ab', '#6d6a92'], ['#878f9b', '#5a577e'], ['#a9afb8', '#7e7ba6'], ['#5d636e', '#3a3854'], ['#58c24a', '#b06ad8'], ['#4cae40', '#8f4fb8'], ['#c9f5a8', '#ecd2ff'], ['#2f6470', '#3a1f38'], ['#58929b', '#7a4468'], ['#e9d6ad', '#a9a5c0'], ['#cbb283', '#8681a4'], ['#7a4c2c', '#2f2b3c'], ['#84532f', '#363245'], ['#704527', '#282433']],
    decor: [[['tombe', 0, 0, 1.1], ['bougies', .62, .5, .7]], [['arbre_mort', 0, 0, 1]], [['tombe', -.4, .1, .85, .3], ['tombe', .45, -.2, .95, -.25]], [['bougies', 0, 0, 1.4]], [['rocher', -.3, 0, 1.1], ['bougies', .5, .4, .8]], [['arbre_mort', -.25, -.2, .85], ['tombe', .5, .4, .7, -.3]]] },
  { nom: 'Le Volcan', ciel: '#260c0a', soleil: '#ffd9b0', force: 2.4, ambiance: ['#ffd2b8', '#8a4a52', 1.45], pastille: '#ff7a2a', bande: ['diablotin', 'chauvesouris', 'gluant', 'diablotin'],
    teintes: [['#6fb23b', '#574850'], ['#5a9a30', '#ff7d2a'], ['#8acb4a', '#ffb347'], ['#94643c', '#46323a'], ['#ad7d4f', '#b8442a'], ['#7f5433', '#33232a'], ['#d9b27c', '#c97b52'], ['#9aa1ab', '#74585c'], ['#878f9b', '#614649'], ['#a9afb8', '#876a6c'], ['#5d636e', '#3c2a2e'], ['#969eab', '#5a444a'], ['#58c24a', '#ff9a2e'], ['#4cae40', '#e8702a'], ['#c9f5a8', '#fff0b0'], ['#2f7a2a', '#8f3320'], ['#2f6470', '#6a1f1c'], ['#58929b', '#b8482e'], ['#e9d6ad', '#d3a27c'], ['#cbb283', '#ab7656'], ['#7a4c2c', '#3f2422'], ['#84532f', '#482a27'], ['#704527', '#361e1d'], ['#6a5a6e', '#3a282c']],
    decor: [[['volcan', 0, 0, 1.05]], [['arbre_mort', 0, 0, .95], ['rocher', .6, .5, .7]], [['rocher', -.2, 0, 1.5]], [['volcan', -.25, -.1, .8], ['rocher', .6, .5, .7]], [['rocher', .3, 0, 1.1], ['rocher', -.55, .3, .8, 1]], [['arbre_mort', -.2, 0, .8], ['volcan', .55, .5, .4]]] },
];
// Modèles repeints à chaque changement de monde.
export const REPEINTS = ['case_herbe1', 'case_herbe2', 'case_herbe3', 'case_chemin', 'case_pierre', 'sapin', 'arbre', 'buisson', 'rocher', 'champignon', 'arbre_mort', 'golem', 'gluant', 'table', 'tapis'];

const TOURS = ['', ' maudite', ' interdite', ' oubliée'], TOURS_M = ['', ' maudit', ' interdit', ' oublié'];
// Règles du niveau n (1, 2, 3...). Après le volcan, les mondes reviennent, plus durs.
export function niveau(n) {
  const k = (n - 1) % MONDES.length, tour = Math.floor((n - 1) / MONDES.length), monde = MONDES[k], t = Math.min(tour, 3);
  const bande = [...monde.bande, ...Array(Math.min(3, tour)).fill(monde.bande[3])];
  return { n, monde: k, nom: monde.nom + (monde.nom.startsWith('Le ') ? TOURS_M : TOURS)[t], bande, brise: tour ? 5 : 4, rage: tour > 1 ? 1 : 0, rageBoss: n > 3 ? 1 : 0, prime: 20 + 10 * (n - 1) };
}
// Fiche d'un monstre à un niveau donné : l'attaque monte, sans dépasser 6.
export function ficheMonstre(espece, niv) {
  const f = MONSTRES[espece], plus = f.boss ? niv.rageBoss : niv.rage;
  return { ...f, attaque: f.attaque.map(v => Math.min(6, v + plus)) };
}

// Quêtes des grandes landes : qui demande quoi, où, et ce que l'on gagne. En bas, le moteur qui les fait avancer.
// Étapes : tuer, cueillir (plusieurs objets), fouiller (un seul geste), aller, parler, vaincre (une bête nommée), tenir (une place), course (contre le temps).
import { terrain, auxRoutes, fixes, SITES, L as COTE } from './landes.js';
import { EAU } from './monde.js';
import { GENS, DITS } from './sites.js';
import { LIEUX, parId } from './lieux.js';
import { CHASSES, CALMES, tenable, place } from './faune.js';
import { hasard } from './voxels.js';
import { MATIERES } from './metiers.js';
import { xpPour } from './donnees.js';

// ---------- Ceux qui tiennent les haltes ----------
const hote = (id, nom, o) => { const p = parId['chez_' + id]; GENS[id] = { nom, site: p.id, x: p.place[0], z: p.place[1], dir: p.vers, y: terrain.sol(...p.place), o }; };
hote('fougere', 'Fougère, gardienne de la halte', { poil: '#b5622d', poilS: '#8f4722', frange: '#d88b4a', habit: '#4f6b34', habitC: '#7d9444', cornes: 11, baton: 1 });
hote('merisier', 'Merisier, conteur de Morven', { poil: '#6b4a35', poilS: '#523726', frange: '#8f6a4c', habit: '#6a2f4a', habitC: '#96486a', cornes: 15 });
hote('suie', 'Suie, charbonnière', { poil: '#2b2626', poilS: '#1f1b1c', frange: '#443a38', habit: '#5a5148', habitC: '#d0702c', cornes: 9, cape: false });
hote('meule', 'Glane, moissonneuse', { poil: '#c98f4a', poilS: '#a87034', frange: '#e6b96e', habit: '#7a4c3e', habitC: '#d0a95c', cornes: 10 });
hote('sphaigne', 'Linaigrette, poseuse de planches', { poil: '#8a7f72', poilS: '#6e6459', frange: '#e6dfd0', habit: '#3f5a52', habitC: '#6d8f7c', cornes: 9 });
hote('genevrier', 'Cade, berger du vent', { poil: '#7d5a3c', poilS: '#62452d', frange: '#a8825a', habit: '#3d5a74', habitC: '#7fa3b8', cornes: 13, baton: 1 });
hote('quartz', 'Gneiss, tailleur de pierre', { poil: '#8c8a88', poilS: '#6f6d6c', frange: '#b5b2ae', habit: '#4a4652', habitC: '#9a86b8', cornes: 12, cape: false });
hote('airelle', 'Airelle, gardienne du col', { poil: '#8f3f2c', poilS: '#723021', frange: '#b85a3e', habit: '#5a2434', habitC: '#a83a4a', cornes: 14, baton: 1 });
hote('lichen', 'Lichen, dernier veilleur', { poil: '#d8d2c4', poilS: '#b9b3a5', frange: '#f0ebdf', habit: '#4f6470', habitC: '#a9c0c4', cornes: 16 });
Object.assign(DITS, {
  meule: ['La paille, c\'est de l\'herbe qui a fini de travailler.', 'Les trois meules, c\'est moi, ma sœur et mon frère. La plus penchée, c\'est lui.'],
  sphaigne: ['La tourbe garde tout. Même les conversations, je crois.', 'Regarde où tu poses le sabot. Puis pose-le. Puis regarde encore.'],
  genevrier: ['Le vent tourne. Il tourne toujours, il n\'a que ça à faire.', 'Ne cours pas après une chèvre. Assieds-toi et mange quelque chose de bon.'],
  quartz: ['Je n\'enlève que ce qui dépasse. C\'est tout le métier.', 'Chut. Celle-ci sèche.'],
  airelle: ['Le col est ouvert. Mes genoux disent que non, mais ils disent toujours non.', 'De ce côté, on descend. De l\'autre aussi. C\'est ça, un col.'],
  lichen: ['On me demande si je m\'ennuie. Oui. C\'est très reposant.', 'Au-dessus de moi, il n\'y a que la neige. Elle ne donne pas beaucoup de nouvelles.'],
  fougere: ['Le feu, il faut le nourrir avant d\'avoir froid. Après, c\'est lui qui commande.', 'Tout le monde passe ici. Presque personne ne s\'arrête deux fois, alors reviens.'],
  merisier: ['Une histoire, c\'est comme un arbre. On n\'en voit que la moitié.', 'Morven, c\'est l\'arbre et la feuille. Les anciens ne se fatiguaient pas pour rien.'],
  suie: ['Si ça fume blanc, c\'est de l\'eau. Si ça fume bleu, c\'est du charbon. Si ça ne fume plus, c\'est mon dîner.', 'J\'étais blonde, avant. Ne ris pas.'],
});

// ---------- Trouver une place ----------
/** Au plus près d'un point, un endroit où tenir debout, à bonne distance des routes. */
function coin(x, z, loin = 0) {
  for (let r = 0; r < 900; r += 12) for (let k = 0, n = r ? 10 : 1; k < n; k++) { const X = x + Math.cos(k / n * 6.283 + r) * r, Z = z + Math.sin(k / n * 6.283 + r) * r; if (Math.min(X, Z, COTE - X, COTE - Z) > 180 && auxRoutes(X, Z) >= loin && terrain.sol(X, Z) >= EAU + 1 && !Object.values(SITES).some(s => Math.hypot(s.x - X, s.z - Z) < s.r + s.bord + (loin > 60 ? 110 : 5)) && tenable(X, Z)) return [X, Z]; }
  throw new Error(`quête sans place : ${x}, ${z}`);
}
const chasse = (bete, n, dit, x, z) => { const c = coin(x, z, 135); CHASSES.push({ x: c[0], z: c[1], r: 92, bete }); return { g: 'tuer', bete, n, dit, x: c[0], z: c[1] }; };
const cueillir = (modele, n, dit, verbe, x, z, r, o = {}) => ({ g: 'cueillir', modele, n, dit, verbe, x, z, r, ...o });
const geste = (dit, verbe, [x, z], o = {}) => ({ g: 'fouiller', n: 1, dit, verbe, x, z, ...o });
/** Les pas d'Ohrdar : une empreinte au pied de quatre grands repères. Elle se remplit quand la quête est finie. */
export const PAS = Object.fromEntries([['dent', 'c3'], ['roi', 'm3'], ['fourche', 'd4'], ['phare', 'h4']].map(([id, q]) => { const p = parId[id]; let m = null; for (let k = 0; k < 24 && !m; k++) { const a = 2.4 + k * 0.7, d = 10 + (k >> 3) * 2, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.hypot(x - p.stele[0], z - p.stele[1]) > 6 && tenable(x, z)) m = [x, z]; } return [id, { q, p: m || coin(p.x - 9, p.z + 9) }]; }));

const paire = ([x, z]) => ({ x, z }), la = (x, z, loin) => paire(coin(x, z, loin));
/** Un endroit dégagé au pied d'un grand repère, à l'écart de sa pierre gravée. */
const autourDe = (id, d) => { const p = parId[id]; for (let k = 0; k < 32; k++) { const a = 1.2 + k * 0.5, r = d + (k >> 3) * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (Math.hypot(x - p.stele[0], z - p.stele[1]) > 6 && tenable(x, z)) return [x, z]; } throw new Error('repère sans place : ' + id); };
/** La dixième place de La Couronne, restée vide. */
const placeVide = [parId.couronne.x + Math.cos(5.655) * 11, parId.couronne.z + Math.sin(5.655) * 11];
/** Au pied de l'Escalier d'Ohrdar, devant la première marche. */
export const PIED = (p => { for (let r = 17; r < 34; r++) for (const a of [0, 0.25, -0.25, 0.5, -0.5]) { const x = p.x + Math.sin(a) * r, z = p.z - Math.cos(a) * r; if (tenable(x, z)) return [x, z]; } throw new Error('Escalier sans place'); })(parId.escalier);

/** La trappe d'Oumhal, au pied du clocher. */
export const TRAPPE = (p => { for (let k = 0; k < 40; k++) { const a = 3.6 + k * 0.6, d = 9 + (k >> 3) * 1.5, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.hypot(x - p.stele[0], z - p.stele[1]) > 8 && tenable(x, z) && tenable(x, z + 3)) return { x, z }; } throw new Error('trappe sans place'); })(parId.cloche);

// ---------- Les quêtes ----------
// de : qui la donne ; a : qui la termine (le même, sinon) ; apres : quêtes à finir d'abord ; prix : choix d'un objet, glands, baies, point de talent
export const QUETES = [
  { id: 'c1', pays: 'couchant', nom: 'Quatre fanions couchés', niv: 1, de: 'fougere', oui: 'Je les relève', prix: { glands: 8, baies: 3 },
    offre: ['Oum ma tou. Entre, le feu est à tout le monde. Tu vas loin ?', 'Alors rends-moi service avant. Le vent a couché quatre fanions, un peu plus loin dans la lande. Sans eux, les gens tournent en rond jusqu\'au soir et finissent dans ma soupe. Pour la manger, je veux dire.'],
    rappel: 'Ils sont rouges et jaunes. Couchés dans la bruyère, on dirait des fleurs qui ont trop bu.', fin: ['Je les vois d\'ici ! Tu viens d\'éviter une nuit dehors à je ne sais qui. C\'est le meilleur genre de cadeau, personne ne dira merci.'],
    etapes: [cueillir('fanion', 4, 'Relevez les fanions', 'Relever le fanion', ...coin(parId.chez_fougere.x + 40, parId.chez_fougere.z + 60, 45), 46, { couche: true })] },
  { id: 'c2', pays: 'couchant', nom: 'Le garde-manger', niv: 1, de: 'fougere', oui: 'Je m\'en occupe', prix: { choix: 1, glands: 5 },
    offre: ['Mes navets ont disparu. Puis le sac. Puis la planche où était posé le sac.', 'Ce sont les sangliers ronceux. Chasses-en quatre, au creux de la lande. Et si tu retrouves la planche, je la reprends.'],
    rappel: 'Ils traînent loin de la route. Écarte-toi quand ils baissent la tête, ils ne savent pas tourner.', fin: ['Pas de planche ? Tant pis. Choisis, ce sont des affaires oubliées à la halte. Leurs maîtres ont eu cent ans pour revenir.'],
    etapes: [chasse('sanglier', 4, 'Chassez les sangliers ronceux', 640, 5540)] },
  { id: 'c4', pays: 'couchant', nom: 'Le lynx et la bouilloire', niv: 4, de: 'fougere', apres: ['u1'], forme: 'lynx', oui: 'Mets l\'eau à chauffer', prix: { glands: 12, baies: 2 },
    offre: ['Tu as l\'ours. Il te manque les pattes. Le lynx, on ne l\'appelle pas, on lui court après, et à un moment on s\'aperçoit qu\'on est devant. Vel ma lir.', 'On dit que les druides courent plus vite que le thé ne chauffe. On dit aussi que ma soupe est bonne. Voyons si les gens mentent.', 'J\'ai planté un fanion dans la lande. Touche-le avant que l\'eau bouille. Je mets la bouilloire dès que tu bouges.'],
    rappel: 'L\'eau a bouilli, tu as perdu, et le thé est très bon. On recommence ?', fin: ['Elle chantait à peine ! Tiens, bois quand même. Pour la soupe, tu te feras ton idée.'],
    etapes: [{ g: 'course', temps: 42, dit: 'Touchez le fanion avant que l\'eau bouille', modele: 'fanion', ...(([x, z]) => ({ x, z }))(coin(parId.chez_fougere.x - 190, parId.chez_fougere.z - 150, 20)) }] },
  { id: 'c3', pays: 'couchant', nom: 'Le pas vide', niv: 3, de: 'fougere', apres: ['c1'], fil: 1, oui: 'Je vais voir', prix: { glands: 10, choix: 1 }, mots: ['ohr', 'dru'],
    offre: ['Tu vois la grande pierre penchée, à l\'ouest ? La Dent d\'Ohrdar. Le premier bœuf a marché là, et son sabot a laissé un creux.', 'Quand j\'étais petite, le creux était plein. On y buvait à plat ventre, tous les enfants en rond. Au printemps, il était vide. Je n\'ai pas osé y retourner seule.'],
    rappel: 'Au pied de la Dent. Un creux de sabot, large comme une hutte. Regarde au fond.', fin: ['Léché ? Pas sec, léché.', 'On connaît quatre pas d\'Ohrdar dans les grandes landes : la Dent, le Vieux Roi, la Fourche et le phare. Si quelque chose boit le premier, il voudra les autres.'],
    etapes: [geste('Examinez l\'empreinte, au pied de la Dent d\'Ohrdar', 'Regarder au fond', PAS.dent.p, { lire: ['Le pas d\'Ohrdar', 'Le creux est large comme une hutte. Au fond, la terre n\'est pas craquelée : elle est lisse, et marquée de longs traits.\nCe n\'est pas le soleil qui a vidé ce pas. C\'est une langue.'] })] },
  { id: 'c5', pays: 'couchant', nom: 'Une lettre pour Merisier', niv: 4, de: 'fougere', a: 'merisier', apres: ['c3'], fil: 1, oui: 'Je la porte', prix: { glands: 10 },
    offre: ['Le deuxième pas est sous le Vieux Roi, dans la forêt de Morven. Merisier veille dessus, ou alors il dort dessus, c\'est selon l\'heure.', 'Porte-lui cette lettre. Suis la grand-route vers l\'est, sa halte est au bord. Et s\'il commence une histoire, assieds-toi.'],
    rappel: 'La grand-route, vers l\'est, jusqu\'aux arbres. Sa halte a toujours un feu.', fin: ['Une lettre de Fougère ? Elle écrit comme elle parle. « Viens vite, mange avant. » Voyons la suite.', 'Un pas vide… Assieds-toi. Non, reste debout, c\'est plus grave que je pensais.'],
    etapes: [] },

  { id: 'm1', pays: 'morven', nom: 'Trop de fils', niv: 6, de: 'merisier', oui: 'Je coupe les fils', prix: { choix: 1, glands: 6 },
    offre: ['Une histoire a besoin d\'un fil. Un seul. Ici, il y en a partout, et ils collent aux cornes.', 'Les tisse-bruyère descendent des hautes branches parce que les sources baissent. Fais-en partir quatre. Si l\'une se met à filer, frappe-la, elle perd le compte.'],
    rappel: 'Elles aiment les creux sombres, loin des routes. Regarde en l\'air. Regarde aussi par terre.', fin: ['J\'ai pu traverser la clairière sans me peigner. Choisis ce qui te plaît, tout est tombé d\'un arbre un jour ou l\'autre.'],
    etapes: [chasse('tisseuse', 4, 'Chassez les tisse-bruyère', 1850, 5720)] },
  { id: 'm2', pays: 'morven', nom: 'Les feuilles du Vieux Roi', niv: 5, de: 'merisier', oui: 'Je les ramasse', prix: { glands: 14, baies: 2 },
    offre: ['Le Vieux Roi perd une feuille d\'or par an. Une. On la garde, on la presse, on en fait une fête.', 'Cette semaine, il en a perdu cinq. Ramasse-les avant que le vent ne les prenne. Je dois les compter pour y croire.'],
    rappel: 'Elles brillent dans l\'herbe, autour du grand hêtre. Il y en a cinq, hélas.', fin: ['Une, deux, trois, quatre, cinq. Cinq ans d\'un coup. Un arbre qui se presse comme ça, c\'est un arbre qui a soif.'],
    etapes: [cueillir('feuilledor', 5, 'Ramassez les feuilles d\'or', 'Ramasser la feuille', parId.roi.x, parId.roi.z, 44)] },
  { id: 'm3', pays: 'morven', nom: 'Le Vieux Roi a soif', niv: 6, de: 'merisier', apres: ['c5', 'm2'], fil: 2, oui: 'Je le garderai', prix: { choix: 2, glands: 12 }, mots: ['nar', 'thol'],
    offre: ['Ses racines trempaient dans le deuxième pas d\'Ohrdar. Il est vide aussi, j\'y suis allé ce matin.', 'Voici mon outre. Verse-la dans le creux et reste à côté. Un arbre boit lentement. Les loups, eux, sentent l\'eau de très loin. Il lui faudra un moment, et toi il te faudra de bonnes cornes.'],
    rappel: 'Verse l\'outre au pied du Vieux Roi, puis tiens la place. Ne t\'éloigne pas, il s\'arrêterait de boire.', fin: ['Il a parlé ? Il ne m\'a jamais rien dit, à moi. Trente ans que je lui raconte des histoires.', 'Narthol. Nar, la soif. Thol, la pierre. Une soif de pierre, une soif d\'avant l\'eau. Je connais toutes les légendes de Morven et ce mot n\'est dans aucune. Quelqu\'un l\'a retiré.'],
    etapes: [{ ...geste('Versez l\'outre dans l\'empreinte, au pied du Vieux Roi', 'Verser l\'outre', PAS.roi.p), eau: true }, { g: 'tenir', temps: 40, betes: ['loup', 'loup', 'sanglier'], dit: 'Gardez le Vieux Roi pendant qu\'il boit', x: PAS.roi.p[0], z: PAS.roi.p[1] },
      geste('Écoutez le Vieux Roi', 'Poser l\'oreille au sol', PAS.roi.p, { lire: ['Le Vieux Roi', 'Le bois craque, très loin sous vos sabots. On dirait un mot qui remonte.\n« Nar… thol. »\nPuis toutes les feuilles se taisent en même temps.'] })] },
  { id: 'm4', pays: 'morven', nom: 'Des racines dans le charbon', niv: 6, de: 'suie', oui: 'Je vais déraciner ça', prix: { choix: 1, glands: 6 },
    offre: ['Recule, c\'est chaud. Non, plus loin. Voilà.', 'J\'empile mon bois le soir, et le matin il a marché. Des ronciers se cachent dans mes tas. J\'en ai allumé un la semaine dernière, il s\'est plaint. Chasses-en quatre, tu veux ?'],
    rappel: 'Un tas de bois qui te regarde, ce n\'est pas un tas de bois.', fin: ['Mes tas ne bougent plus. J\'ai vérifié, je leur ai parlé, rien. Sers-toi là-dedans.'],
    etapes: [chasse('roncier', 4, 'Chassez les ronciers marcheurs', 2520, 6960)] },
  { id: 'm5', pays: 'morven', nom: 'Vieille-Faim', niv: 7, de: 'suie', apres: ['m4'], oui: 'Montre-moi où', prix: { choix: 2, glands: 15 },
    offre: ['Il y a une louve. Grande. Elle suit mes convois depuis trois hivers sans jamais attaquer. Je l\'appelle Vieille-Faim.', 'Depuis que les ruisseaux baissent, elle ne suit plus, elle attend. Hier elle attendait devant ma tente. Je préfère que ce soit toi qui la trouves en premier.'],
    rappel: 'Elle dort près d\'une grosse souche, à l\'écart. Garde une roulade d\'avance.', fin: ['Trois hivers. Je crois que je vais regarder derrière moi encore longtemps, par habitude. Prends ce qu\'il y a de mieux.'],
    etapes: [{ g: 'vaincre', bete: 'loup', nom: 'Vieille-Faim', niv: 8, dit: 'Trouvez et affrontez Vieille-Faim', ...(([x, z]) => ({ x, z }))(coin(2060, 7000, 90)) }] },
  { id: 'm6', pays: 'morven', nom: 'Du charbon pour le moulin', niv: 6, de: 'suie', a: 'avoine', apres: ['m4'], oui: 'Donne-moi le sac', prix: { glands: 16, baies: 3 },
    offre: ['Avoine attend ce sac depuis six jours. C\'est la meunière de Drudar, elle fait du pain le matin et des reproches l\'après-midi.', 'Suis la route jusqu\'au bourg. Si on t\'arrête, dis que c\'est du charbon. Si on insiste, montre tes mains.'],
    rappel: 'Avoine, au moulin de Drudar. Vas-y le matin.', fin: ['Six jours ! J\'ai cuit mon pain à la paille, il a le goût de l\'étable. Pose ça là. Merci. Je suis de mauvaise humeur contre elle, pas contre toi.'],
    etapes: [] },

  { id: 'd1', pays: 'carrefour', nom: 'Des habits sans personne', niv: 6, de: 'avoine', oui: 'Je les couche', prix: { choix: 1, glands: 8 },
    offre: ['On met des épouvantails pour chasser les corneilles. Tu connais le principe.', 'Les miens les nourrissent. Ils agitent les bras, elles arrivent, et tout ce monde mange mon blé. Va m\'en coucher trois, au sud du bourg. Fais taire celui qui crie, il excite les autres.'],
    rappel: 'Ils sont plantés loin des routes, au milieu des corneilles. Tu les reconnaîtras, ils portent mes vieux habits.', fin: ['Tu m\'as ramené ma manche ! Bon. Les corneilles, je les préfère quand elles ont peur.'],
    etapes: [chasse('epouvantail', 3, 'Couchez les épouvantails creux', 4330, 6620)] },
  { id: 'd2', pays: 'carrefour', nom: 'La toile du moulin', niv: 6, de: 'avoine', oui: 'Je retrouve la toile', prix: { glands: 14, baies: 4 },
    offre: ['Le vent des monts a déchiré une aile, cette nuit. La toile est partie en quatre morceaux vers le sud, je les ai regardés s\'en aller.', 'Elle vient de ma grand-mère. Je peux la recoudre si tu me rapportes tout. Trois morceaux, ça fait un mouchoir.'],
    rappel: 'Des morceaux de toile claire, accrochés dans la lande au sud du bourg.', fin: ['Quatre. Tu sais ce que ma grand-mère disait en cousant ? Rien. Elle avait des épingles plein la bouche.'],
    etapes: [cueillir('toile', 4, 'Retrouvez les morceaux de toile', 'Décrocher la toile', ...coin(4110, 5890, 42), 52)] },
  { id: 'd3', pays: 'carrefour', nom: 'Quatre cents sauts', niv: 5, de: 'luzerne', oui: 'Tenu', prix: { glands: 10, baies: 2 },
    offre: ['J\'ai fait le tour de la palissade en sautant. Quatre cents sauts. Toi, tu es grand, donc c\'est trop facile.', 'Le vrai truc, c\'est le perchoir, au sud, au bord de la route de la forêt. Tu montes tout en haut et tu cries mon nom. Si je t\'entends, tu as gagné.'],
    rappel: 'Tout en haut, j\'ai dit. La moitié, ça ne compte pas.', fin: ['J\'ai rien entendu ! Mais j\'ai vu les oiseaux s\'envoler. Ça compte. Un peu.'],
    etapes: [geste('Montez en haut du perchoir et criez « Luzerne ! »', 'Crier « Luzerne ! »', [parId.perchoir_2_35.x, parId.perchoir_2_35.z], { haut: 'perchoir_2_35', cri: true })] },
  { id: 'd5', pays: 'carrefour', nom: 'Trois caisses en moins', niv: 7, de: 'galet', oui: 'Combien pour ma peine ?', prix: { choix: 2, glands: 6 },
    offre: ['Un client comme toi, ça mérite la vérité : j\'ai perdu trois caisses. Tombées du chariot dans la descente, à l\'est.', 'Tu me les ouvres, tu me rapportes ce qui n\'est pas cassé, et tu choisis quelque chose dans le lot. Dans le lot, pas dans la boutique.'],
    rappel: 'Trois caisses, à l\'est du bourg, un peu loin de la route. Une caisse, ça roule plus qu\'on ne croit.', fin: ['Un verre sur douze, deux chapeaux, et ça. J\'ai connu pire comme journée. Choisis avant que je réfléchisse.'],
    etapes: [cueillir('caisse', 3, 'Fouillez les caisses de Galet', 'Fouiller la caisse', ...coin(4560, 5930, 46), 60)] },
  { id: 'd4', pays: 'carrefour', nom: 'Ce qui lèche les pas', niv: 8, de: 'sorbier', apres: ['m3'], fil: 3, oui: 'J\'y vais avant la nuit', prix: { choix: 2, glands: 20, point: 1 },
    offre: ['Merisier m\'a fait prévenir. Deux pas vides. Le troisième est à la Fourche, au sud-est d\'ici, et il avait encore de l\'eau hier soir.', 'Alors la bête doit y être, en ce moment, la langue au fond du creux. Va la voir boire. Ensuite, empêche-la.'],
    rappel: 'La Fourche, les deux troncs sur une seule souche. Ne la laisse pas finir de boire.', fin: ['Elle était pleine d\'eau comme une outre, et toute l\'eau est retournée dans le pas ? Alors elle ne buvait pas pour elle.', 'On dresse des chiens à rapporter. Quelqu\'un a dressé ça. Prends, et repose-toi, le dernier pas est au bord du Haldar.'],
    etapes: [{ g: 'vaincre', bete: 'sanglier', nom: 'Lèche-Pas', niv: 8, dit: 'Surprenez la bête à la Fourche', x: PAS.fourche.p[0] + 3, z: PAS.fourche.p[1] + 1 }, geste('Regardez l\'eau revenir dans l\'empreinte', 'Regarder au fond', PAS.fourche.p, { eau: true, lire: ['Le pas d\'Ohrdar', 'L\'eau remonte par le fond, claire, en faisant des ronds. Dans le dernier rond, un reflet qui n\'est pas le vôtre : des cornes de pierre, immenses, tournées vers le nord.\nPuis l\'eau se calme et ce n\'est plus que vous.'] })] },

  { id: 'h1', pays: 'lac', nom: 'Le chœur de la vase', niv: 8, de: 'roseau', oui: 'Je baisse le son', prix: { choix: 1, glands: 9 },
    offre: ['Chut. Tu entends ?', 'Voilà, c\'est le problème. On devrait n\'entendre rien. Les crapauds des vases ont quitté les bords et chantent dans les prés. Les poissons ne dorment plus. Moi non plus. Chasses-en quatre.'],
    rappel: 'Suis le bruit. Moi, je fais l\'inverse.', fin: ['…', 'Pardon, j\'écoutais. C\'est beau, hein ? Prends quelque chose dans la barque.'],
    etapes: [chasse('crapaud', 4, 'Chassez les crapauds des vases', 6050, 4230)] },
  { id: 'h2', pays: 'lac', nom: 'De la menthe pour les gorges', niv: 7, de: 'nenuphar', oui: 'Je te la cueille', prix: { glands: 16, baies: 4 },
    offre: ['Tout le hameau tousse. L\'air du lac s\'assèche, et les gorges avec.', 'La menthe bleue pousse encore dans l\'herbe, autour du hameau. Cinq touffes feront une marmite. Pince la tige, n\'arrache pas la racine.'],
    rappel: 'Des feuilles bleu-vert, dressées. Si tu éternues, c\'est de l\'ortie.', fin: ['Cinq belles touffes. Respire au-dessus de la marmite. Voilà. Maintenant tu sens la menthe pour trois jours, les crapauds vont te trouver charmant.'],
    etapes: [cueillir('menthe', 5, 'Cueillez la menthe bleue', 'Cueillir la menthe', ...coin(6330, 3890, 30), 55)] },
  { id: 'h3', pays: 'lac', nom: 'Gobe-Seau', niv: 9, de: 'joncille', apres: ['h2'], oui: 'Je te rends ton seau', prix: { choix: 2, glands: 14 },
    offre: ['Un crapaud a mangé mon seau. Pas un petit seau.', 'Il est gros comme une barque, il a fait « gloup » et il est parti. Papa dit que j\'invente. Va le voir et tu lui diras, à papa.'],
    rappel: 'Quand il saute, ça fait « blong ». C\'est mon seau.', fin: ['Mon seau ! Il est un peu mâché. Tu lui diras, hein ? Tu lui diras « gros comme une barque ».'],
    etapes: [{ g: 'vaincre', bete: 'crapaud', nom: 'Gobe-Seau', niv: 10, dit: 'Reprenez le seau à Gobe-Seau', ...(([x, z]) => ({ x, z }))(coin(6700, 4000, 90)) }] },
  { id: 'h4', pays: 'lac', nom: 'Le phare sans mer', niv: 9, de: 'roseau', apres: ['d4'], fil: 4, oui: 'Allumons-le', prix: { choix: 3, glands: 25, point: 1 }, mots: ['hal', 'halom'],
    offre: ['Mon grand-père disait que le phare n\'a jamais guidé de bateau. Il guidait l\'eau. On l\'allumait les années sèches, et elle retrouvait son chemin.', 'Le quatrième pas est juste au pied. Allume la lanterne et garde-la, le temps que l\'eau arrive. Tout ce qui a soif verra la lumière. Tout.'],
    rappel: 'Le phare, au nord du grand carrefour, avant le lac. Allume, puis ne lâche pas.', fin: ['J\'ai vu la lumière d\'ici. Et le lac est monté d\'un doigt. Un doigt ! Je l\'ai mesuré trois fois.', 'Tu dis que la flamme s\'est penchée toute seule vers le sud ? Au sud il y a les tourbières, et une cloche au fond. On ne va pas là-bas sans être bien solide. Repose-toi. L\'eau est revenue, pour l\'instant.'],
    etapes: [geste('Allumez le phare', 'Allumer la lanterne', PAS.phare.p, { feu: true }), { g: 'tenir', temps: 50, betes: ['crapaud', 'roncier', 'loup'], dit: 'Gardez la lumière jusqu\'à ce que l\'eau arrive', x: PAS.phare.p[0], z: PAS.phare.p[1] },
      geste('Regardez l\'empreinte', 'Regarder au fond', PAS.phare.p, { eau: true, lire: ['Le pas d\'Ohrdar', 'L\'eau arrive sans bruit et remplit le quatrième pas. En haut, la flamme se couche vers le sud, alors qu\'il n\'y a pas de vent.\nDans l\'eau, une voix très basse compte : « Dent. Roi. Fourche. Phare. » Elle s\'arrête, comme si elle vous attendait pour la suite.'] })] },
  { id: 'b1', pays: 'tourbieres', nom: 'La cloche au fond', niv: 11, de: 'roseau', apres: ['h4'], fil: 5, oui: 'Je descends', prix: { choix: 3, glands: 40, point: 1 },
    offre: ['Elle a sonné cette nuit. La cloche noyée, au sud, dans les tourbières. Personne ne l\'a entendue depuis mon grand-père.', 'Il l\'appelait Oumhal, l\'eau qui écoute. Les anciens y descendaient poser une question, et l\'eau répondait. Là, c\'est quelqu\'un d\'autre qui sonne. Descends voir qui.'],
    rappel: 'Au sud du bourg, dans les tourbières. Le clocher penche. Il y a une trappe à son pied.', fin: ['Une bête dans la cloche… Et l\'eau t\'a parlé ? À toi ?', '« Narthol ». La soif et la montagne. C\'est au nord, sous les cimes, là où même la neige a l\'air d\'avoir soif. Je préviendrai les autres. Toi, dors un peu. Tu sens la tourbe.'],
    etapes: [{ g: 'donjon', quoi: 'oumhal', dit: 'Descendez sous la cloche noyée et faites taire le sonneur', x: TRAPPE.x, z: TRAPPE.z }, { g: 'donjon', quoi: 'oumhal-eau', dit: 'Écoutez l\'eau, au fond du chœur d\'Oumhal', x: TRAPPE.x, z: TRAPPE.z }] },

  { id: 'k1', pays: 'carrefour', nom: 'Les mains vertes', niv: 5, de: 'avoine', apprend: 'cueillette', oui: 'Apprends-moi', prix: { glands: 8, baies: 2 },
    offre: ['Tu marches sur mon achillée depuis tout à l\'heure. Tu ne la vois même pas. C\'est ce qui fait mal.', 'Je vais t\'apprendre à regarder par terre. Rapporte quatre plantes de la lande, puis reviens faire ta première infusion ici, je te prête mon feu.'],
    rappel: 'Ouvre ton carnet, page Métiers, quand tu es près d\'un feu. Le mien, ou celui d\'une halte.', fin: ['Un peu amer, un peu fort. Comme la famille. Tu sais cueillir, maintenant. Chaque pays a sa plante, à toi de les trouver.'],
    etapes: [{ g: 'recolte', m: 'cueillette', n: 4, dit: 'Cueillez des plantes de la lande' }, { g: 'faire', quoi: 'chardon', n: 1, dit: 'Préparez une infusion de chardon près d\'un feu, page Métiers du carnet', chez: 'avoine' }] },
  { id: 'k2', pays: 'carrefour', nom: 'De quoi tenir l\'hiver', niv: 7, de: 'avoine', apres: ['k1'], metier: ['cueillette', 3], oui: 'Deux, sans grumeaux', prix: { choix: 2, glands: 18 },
    offre: ['Tu as les doigts tachés jusqu\'au poignet. Bien. On peut parler sérieusement.', 'Le bourg a besoin d\'infusion de mousse pour l\'hiver. Des girolles de Morven, de la menthe du Haldar. Fais-en deux, et ne les laisse pas bouillir.'],
    rappel: 'Deux girolles et une menthe bleue pour chacune. Et on ne fait pas bouillir.', fin: ['Pas de grumeaux. Ma grand-mère t\'aurait gardé à dîner. Prends, c\'était à elle.'],
    etapes: [{ g: 'faire', quoi: 'tilleul', n: 2, dit: 'Préparez des infusions de mousse' }] },
  { id: 't1', pays: 'carrefour', nom: 'Le bon éclat', niv: 5, de: 'galet', apprend: 'taille', oui: 'Montre-moi', prix: { glands: 8, baies: 2 },
    offre: ['Tu m\'achètes des armes, tu les uses, tu reviens. C\'est très bon pour moi. Mais tu me plais, alors je vais perdre de l\'argent.', 'Une pierre a un sens, comme le bois. Rapporte trois silex, je te montre où taper.'],
    rappel: 'Les silex sont gris foncé, avec une arête claire. Tu en trouveras partout, sauf quand tu en cherches.', fin: ['Regarde-moi ce fil ! Je vais devoir baisser mes prix. Un peu. Dans quelques années.'],
    etapes: [{ g: 'recolte', m: 'taille', quoi: 'silex', n: 3, dit: 'Détachez des silex' }, { g: 'faire', quoi: 'fil', n: 1, dit: 'Taillez un fil de silex près d\'un feu, page Métiers du carnet', chez: 'galet' }] },
  { id: 't2', pays: 'carrefour', nom: 'Une pointe pour Galet', niv: 8, de: 'galet', apres: ['t1'], metier: ['taille', 3], oui: 'Je te taille ça', prix: { choix: 2, glands: 20 },
    offre: ['On m\'a commandé deux pointes de quartz. J\'ai dit oui. Je n\'ai jamais su faire les pointes de quartz.', 'Toi, si. Le quartz sort des affleurements, quand la pierre à aiguiser a bien servi. On partage ? Je dis partage, je pense à un cadeau.'],
    rappel: 'Deux pointes. Le client revient bientôt et il a de grandes cornes.', fin: ['Elles sont parfaites, je vais dire que c\'est moi. Choisis ton cadeau. Voilà, partage.'],
    etapes: [{ g: 'faire', quoi: 'pointe', n: 2, dit: 'Taillez des pointes de quartz' }] },
  { id: 'p1', pays: 'lac', nom: 'Apprendre à se taire', niv: 7, de: 'roseau', apprend: 'peche', oui: '…', prix: { glands: 8, baies: 2 },
    offre: ['La pêche, c\'est facile. Tu te mets au bord. Tu te tais. Tu lances.', 'Quand le bouchon plonge, tu ferres. Pas avant. Tout le monde ferre avant. Trois poissons, et on mange.'],
    rappel: 'Au bord de l\'eau. Tu attends que le bouchon plonge. Tu attends, j\'ai dit.', fin: ['Bonne cuisson.', 'Tu as remarqué ? On n\'a presque pas parlé. C\'était une belle leçon.'],
    etapes: [{ g: 'recolte', m: 'peche', n: 3, dit: 'Pêchez au bord de l\'eau' }, { g: 'faire', quoi: 'grillee', n: 1, dit: 'Grillez une truitelle près d\'un feu, page Métiers du carnet', chez: 'roseau' }] },
  { id: 'p2', pays: 'lac', nom: 'La carpe de grand-père', niv: 8, de: 'roseau', apres: ['p1'], metier: ['peche', 3], oui: 'Je lui fais honneur', prix: { choix: 2, glands: 18 },
    offre: ['Mon grand-père cuisait la carpe dans le foin. Personne n\'a retrouvé la recette. Enfin si, moi, ce matin, dans sa botte.', 'Il me faut deux carpes au foin pour la fête du lac. J\'ai le foin. J\'ai la botte. Il me manque les carpes.'],
    rappel: 'Les carpes vivent dans le Haldar. Il te faut aussi une truitelle pour chaque plat, c\'est écrit dans la botte.', fin: ['C\'est exactement ce goût-là.', 'Excuse-moi. Le vent. Il vient de l\'eau, ça pique.'],
    etapes: [{ g: 'faire', quoi: 'foin', n: 2, dit: 'Cuisez des carpes au foin' }] },
  { id: 'v1', pays: 'couchant', nom: 'Le mot de Bruyère', niv: 1, de: 'fougere', apres: ['arche'], oui: 'Le voici', prix: { glands: 10 }, // reçue en passant l'arche, jamais proposée
    offre: ['Un mot de Bruyère ?'], rappel: 'Bruyère m\'a promis un mot. Tu l\'as ?', fin: ['« Celui-ci sait écouter. Donne-lui du travail. » C\'est bien son écriture, on dirait des pattes de poule.', 'Bienvenue de ce côté de l\'arche. Ici, le pays est grand. Commence près de ma halte, les bêtes y sont encore raisonnables.'], etapes: [] },
  { id: 'c6', pays: 'couchant', nom: 'Trois chaussettes', niv: 2, de: 'fougere', apres: ['c1'], oui: 'Je leur en parle', prix: { choix: 1, glands: 5 },
    offre: ['Une corneille m\'a pris une chaussette. J\'ai laissé faire. Le lendemain, elle est revenue avec des amies, et elles ont pris l\'autre.', 'Hier, elles ont pris celles que j\'avais aux pieds. J\'étais dedans. Chasses-en quatre, dans la lande, à l\'est.'],
    rappel: 'Elles piquent tout droit. Un pas de côté, et tu leur montres ton bâton.', fin: ['Quatre ! Et une chaussette. Ce n\'est pas la mienne. Bah, elle est plus belle.'],
    etapes: [chasse('corneille', 4, 'Chassez les corneilles', 900, 5530)] },
  { id: 'u1', pays: 'couchant', nom: 'Quelqu\'un de plus lourd', niv: 3, de: 'fougere', apres: ['c2'], forme: 'ours', oui: '« Vel ma bram »', prix: { choix: 1, glands: 6 },
    offre: ['Tu te bats bien, pour un petit. Mais tu te bats seul. Un druide n\'est jamais seul, il a du monde à l\'intérieur.', 'Ma tante était druide. Elle fermait les yeux, elle disait « vel ma bram », et il fallait vite pousser les meubles. Vel, c\'est changer. Bram, c\'est l\'ours. Essaie. Doucement avec ma tente. Ensuite, va montrer l\'ours à trois sangliers.'],
    rappel: 'En ours, j\'ai dit. Trois sangliers, et qu\'ils te voient bien.', fin: ['Je t\'ai entendu d\'ici. Les sangliers aussi, je crois : il en est passé six, dans l\'autre sens.'],
    etapes: [{ ...chasse('sanglier', 3, 'En forme d\'ours, chassez les sangliers', 840, 5890), forme: 'ours' }] },
  { id: 'c7', pays: 'couchant', nom: 'Boite-Bas', niv: 4, de: 'fougere', apres: ['u1'], oui: 'Je le trouve', prix: { choix: 2, glands: 10 },
    offre: ['Il y a un vieux loup, au sud. Il boite. Tout le monde le plaint, il s\'assied, il gémit, on s\'approche.', 'Il ne boite pas. J\'ai compté quatre voyageurs plaints cette saison. Va le voir, et ne le plains pas.'],
    rappel: 'Il change de patte quand il oublie laquelle lui fait mal. Garde une roulade pour quand il arrête de jouer.', fin: ['Il boitait vraiment, à la fin ? Alors ça compte pour les quatre autres. Tiens, choisis, tu l\'as mérité.'],
    etapes: [{ g: 'vaincre', bete: 'loup', nom: 'Boite-Bas', niv: 4, dit: 'Trouvez et affrontez Boite-Bas', ...(([x, z]) => ({ x, z }))(coin(420, 6020, 90)) }] },

  // ----- Le brûlis -----
  { id: 'r1', pays: 'brulis', nom: 'Du feu qui se promène', niv: 8, de: 'suie', apres: ['m4'], oui: 'Je les éteins', prix: { choix: 1, glands: 12 },
    offre: ['Viens voir le brûlis. Non, regarde bien. Tu vois les petites lumières ? Ce ne sont pas mes braises.', 'Mes braises, je les compte. Celles-là me suivent, et elles rient. Éteins-en cinq avant qu\'elles ne trouvent mon bois sec.'],
    rappel: 'Des follets. Ils sautent sur le côté quand tu frappes. Attends qu\'ils aient fini de sauter.', fin: ['Cinq de moins. Il en reste une, là, derrière toi. Non, je plaisante. Tu aurais vu ta tête.'],
    etapes: [chasse('follet', 5, 'Éteignez les follets du brûlis', 1700, 8450)] },
  { id: 'r2', pays: 'brulis', nom: 'Elle fume encore', niv: 9, de: 'suie', apres: ['r1'], oui: 'Je vais voir qui l\'allume', prix: { choix: 2, glands: 14 },
    offre: ['La Grande Meule, au milieu du brûlis. Ma mère l\'a montée. Elle est morte il y a neuf ans, et la meule fume toujours.', 'Une meule sans charbonnière, ça s\'éteint en trois jours. Quelqu\'un lui remet du bois. Va regarder par le trou d\'air. Moi, je n\'y arrive pas. J\'ai essayé, hein.'],
    rappel: 'La Grande Meule, tu ne peux pas la rater. Regarde par le trou d\'air, en bas.', fin: ['Une corneille ? Non, attends. Une corneille qui apporte des brindilles, une par une, depuis neuf ans ?', 'Ma mère leur donnait la croûte du pain. Toutes les corneilles du brûlis. Je lui disais que c\'était du gâchis.', 'Bon. J\'ai de la fumée dans l\'œil. C\'est le métier.'],
    etapes: [geste('Regardez par le trou d\'air de la Grande Meule', 'Regarder dedans', autourDe('meuleau', 9), { lire: ['La Grande Meule', 'Il fait rouge là-dedans, un rouge tranquille. Sur le bord du trou, des brindilles rangées par taille.\nUne vieille corneille se pose, en pousse une du bec, vous regarde sans peur, puis repart en chercher une autre.'] }), cueillir('fagot', 5, 'Laissez du petit bois autour de la meule', 'Poser du petit bois', parId.meuleau.x, parId.meuleau.z, 30, { plante: true })] },
  { id: 'r3', pays: 'brulis', nom: 'Semer derrière le feu', niv: 10, de: 'suie', apres: ['r2'], oui: 'Donne-moi les graines', prix: { glands: 22, baies: 4 },
    offre: ['Tout le monde croit qu\'un brûlis, c\'est la fin. C\'est le meilleur endroit pour commencer. La cendre, c\'est de la soupe pour les graines.', 'En voilà six. Un trou, une graine, tu tasses du sabot. Et tu ne reviens pas vérifier le lendemain, elles détestent ça.'],
    rappel: 'Là où la terre brille un peu, c\'est que la cendre est bonne.', fin: ['Six ! Dans cinquante ans, il y aura quelqu\'un pour se plaindre de l\'ombre. J\'aimerais bien être là pour l\'entendre.'],
    etapes: [cueillir('pousse', 6, 'Semez dans la cendre', 'Semer une graine', ...coin(1880, 8180, 40), 60, { plante: true })] },
  { id: 'r4', pays: 'brulis', nom: 'Souche-Colère', niv: 11, de: 'suie', apres: ['r1'], oui: 'Où est-elle ?', prix: { choix: 2, glands: 20 },
    offre: ['Le grand incendie, c\'était il y a longtemps. Tout a brûlé en une nuit. Tout, sauf une souche.', 'Elle a eu le temps d\'y penser, depuis. Elle marche, maintenant, et elle n\'aime pas les gens qui sentent la fumée. Je sens la fumée. Tu comprends mon problème.'],
    rappel: 'Au sud du brûlis. Elle plante ses racines avant de frapper, ça te laisse le temps de bouger.', fin: ['Elle est couchée ? Je vais aller lui porter de la terre. Oui, je sais. Mais la première fois, personne ne lui avait demandé son avis.'],
    etapes: [{ g: 'vaincre', bete: 'roncier', nom: 'Souche-Colère', niv: 11, dit: 'Affrontez Souche-Colère', ...la(1500, 8780, 90) }] },

  // ----- Les marches de Tholnar -----
  { id: 'a1', pays: 'marches', nom: 'Le péage', niv: 9, de: 'airelle', oui: 'Je négocie', prix: { choix: 1, glands: 14 },
    offre: ['Halte ! Bon, tu as l\'air correct. Assieds-toi. Je garde le col. Avant, c\'était un métier où on dormait.', 'Une bande de loups s\'est mise au-dessus de la route. Ils prennent une bête sur cinq. C\'est plus que moi, et moi j\'offre la soupe. Fais-en partir cinq.'],
    rappel: 'Ils tiennent la pente, à l\'écart du chemin. Fais-les venir un par un.', fin: ['La route est libre. Je vais pouvoir me remettre à dormir. Prends ce que tu veux dans la malle, les gens laissent toujours quelque chose en gage.'],
    etapes: [chasse('loup', 5, 'Chassez les loups du col', 3550, 2250)] },
  { id: 'a2', pays: 'marches', nom: 'La montagne perd ses dents', niv: 10, de: 'airelle', oui: 'Je les remets au calme', prix: { choix: 1, glands: 16 },
    offre: ['Tu entends rouler ? Ce n\'est pas l\'orage. Ce sont des pierres qui descendent toutes seules, et qui remontent.', 'Il y en a qui ont pris des bras. Un matin, je les ai trouvées devant ma tente, en rond, sans bouger. Je n\'ai pas rallumé le feu. Fais-en taire quatre.'],
    rappel: 'Quand elles lèvent les deux poings, tu recules. Toujours. Même si tu crois que ça passe.', fin: ['Elles regardaient toutes du même côté, tu as remarqué ? Vers le nord. Comme des vaches avant la pluie.'],
    etapes: [chasse('eclat', 4, 'Brisez les éclats de pierre', 2700, 1900)] },
  { id: 'a3', pays: 'marches', nom: 'Deux feux valent mieux qu\'un', niv: 11, de: 'airelle', apres: ['a1'], oui: 'Je monte', prix: { choix: 2, glands: 18 },
    offre: ['Quand le col est ouvert, on allume deux feux, un sur chaque perchoir. Un seul feu, ça veut dire « neige ». Deux feux, ça veut dire « venez ».', 'Ça fait onze ans qu\'on n\'a allumé que celui de gauche, parce que j\'ai mal aux genoux. Les gens doivent croire à un sacré hiver. Allume les deux.'],
    rappel: 'Deux perchoirs, un de chaque côté des marches. Tout en haut, il y a une vasque et du bois.', fin: ['Je les vois. Les deux ! Onze ans.', 'Il va falloir que je fasse plus de soupe.'],
    etapes: [geste('Allumez le feu du premier perchoir', 'Allumer le feu', [parId.perchoir_1_213.x, parId.perchoir_1_213.z], { haut: 'perchoir_1_213', feu: true }), geste('Allumez le feu du second perchoir', 'Allumer le feu', [parId.perchoir_9_27.x, parId.perchoir_9_27.z], { haut: 'perchoir_9_27', feu: true })] },
  { id: 'a4', pays: 'marches', nom: 'Le nom gratté', niv: 12, de: 'sorbier', a: 'airelle', apres: ['b1'], fil: 6, oui: 'Je vais lire l\'arche', prix: { choix: 2, glands: 30, point: 1 }, mots: ['mo-', 'ha-'],
    offre: ['Roseau a tenu parole. Il a prévenu tout le monde, et maintenant tout le monde est dans ma cuisine.', 'Narthol. J\'ai cherché dans nos livres, il n\'y est pas. J\'ai trouvé des trous. Quelqu\'un a coupé des pages, proprement, au couteau. On ne coupe pas ce qui n\'existe pas.', 'Il reste une chose qu\'on n\'a pas pu couper : l\'Arche de Tholnar. Va lire ce qui est gravé dessus, puis porte-le à Airelle, au col. Elle connaît ces pierres mieux que ses genoux.'],
    rappel: 'L\'Arche de Tholnar, dans les marches du nord. Les gravures sont sur le pied encore debout.', fin: ['Dix marcheurs, et un dont on a gratté la figure. Je suis passée mille fois devant. J\'en ai toujours compté neuf, comme on me l\'a appris.', 'Les légendes disent qu\'Ohrdar a marché seul. Il n\'était pas seul. Il avait quelqu\'un derrière lui, tout près, et on nous a appris à ne pas le voir.', 'Et ce mot, en dessous : « modru ». Marcher, mais demain. C\'est une promesse, ça. Cade, dans la lande de Ventsou, dit que le vent en chante une. Va l\'écouter.'],
    etapes: [geste('Lisez les gravures de l\'Arche de Tholnar', 'Lire les gravures', autourDe('arche', 7), { lire: ['L\'Arche de Tholnar', 'Une file de grandes cornes marche dans la pierre. En tête, le premier bœuf. Vous comptez : neuf derrière lui.\nEntre le premier et le deuxième, la pierre est creuse. On a gratté là longtemps, avec soin, jusqu\'à ce qu\'il ne reste que quatre traces de sabots.'] }), { g: 'tenir', temps: 45, betes: ['eclat', 'loup', 'eclat'], dit: 'Les pierres se lèvent : gardez l\'arche', x: autourDe('arche', 7)[0], z: autourDe('arche', 7)[1] },
      geste('Lisez ce qui reste sous la mousse', 'Écarter la mousse', autourDe('arche', 7), { lire: ['Sous la mousse', 'Celui qui a gratté l\'image a oublié les mots.\n« Modru ma dou tou. »\nMo, c\'est demain. Dru, marcher. Je marcherai avec toi.'] })] },

  // ----- Les prés du sud -----
  { id: 's1', pays: 'pres', nom: 'La relève', niv: 10, de: 'meule', oui: 'Je les couche', prix: { choix: 1, glands: 15 },
    offre: ['Glane, pour te servir. Enfin non, c\'est toi qui vas me servir, j\'ai les deux mains prises.', 'On plante un épouvantail par champ. J\'ai huit champs et vingt épouvantails. Ils montent la garde, ils font la relève, ils se saluent. Couche-m\'en quatre avant qu\'ils n\'élisent un chef.'],
    rappel: 'Ils sont dans les prés, loin de la route. Si l\'un crie, les autres tapent plus fort.', fin: ['Merci. Il y en a un qui portait ma robe de fête. Elle lui allait mieux, ça m\'a vexée.'],
    etapes: [chasse('epouvantail', 4, 'Couchez les épouvantails des prés', 7500, 8250)] },
  { id: 's2', pays: 'pres', nom: 'Rentrer le foin', niv: 10, de: 'meule', oui: 'Je le rentre', prix: { glands: 20, baies: 4 },
    offre: ['L\'air sent le mouillé. Tu ne sens pas ? Moi si, dans les dents.', 'J\'ai six ballots qui traînent autour de la halte. S\'ils prennent la pluie, ils moisissent, et mes bêtes me feront la tête jusqu\'au printemps. Tu as vu leur tête ? Moi, je la vois tous les jours.'],
    rappel: 'Six ballots, tout autour. Tu les prends par la ficelle, pas par la paille.', fin: ['Six ! Et sec. Bon, il ne pleut pas. Mais il aurait pu.'],
    etapes: [cueillir('ballot', 6, 'Rentrez les ballots de foin', 'Prendre le ballot', ...coin(parId.chez_meule.x + 30, parId.chez_meule.z + 50, 30), 62)] },
  { id: 's3', pays: 'pres', nom: 'Le chapeau du Colosse', niv: 12, de: 'meule', apres: ['s2'], oui: 'Compte jusqu\'au bout', prix: { choix: 2, glands: 18 },
    offre: ['Tu as vu le Colosse de paille ? Trente ans de moissons. On ajoute une botte par an, et on met un fanion à son pied le jour de la fête.', 'La tradition, c\'est de partir d\'ici et de toucher le fanion avant que j\'aie fini de compter. Mon frère l\'a fait une fois. Il en parle à table. Tous les jours. Aide-moi à le faire taire.'],
    rappel: 'Trente-neuf, quarante, voilà, j\'ai fini de compter. On recommence ?', fin: ['Je n\'en étais qu\'à… peu importe, tu as gagné ! Ah, son visage, ce soir. Prends ce que tu veux.'],
    etapes: [{ g: 'course', temps: Math.round(Math.hypot(parId.colosse.x - parId.chez_meule.x, parId.colosse.z - parId.chez_meule.z) / 7.4) + 8, dit: 'Touchez le fanion du Colosse avant la fin du compte', perdu: 'Glane a fini de compter', modele: 'fanion', ...paire(autourDe('colosse', 8)) }] },
  { id: 's4', pays: 'pres', nom: 'Dame Croûton', niv: 13, de: 'meule', apres: ['s1'], oui: 'Je lui parle', prix: { choix: 2, glands: 22 },
    offre: ['Il y a une corneille grande comme une porte. On l\'appelle Dame Croûton. Elle prend le pain, le panier, et une fois mon neveu.', 'Elle l\'a rendu. Il avait mangé tout le pain en route. Depuis, elle est en colère contre toute la famille. Va régler ça.'],
    rappel: 'Elle pique droit devant elle. Fais un pas de côté, puis dis-lui ce que tu penses.', fin: ['Elle ne reviendra pas ? Mon neveu est un peu triste. Il dit que la vue était belle.'],
    etapes: [{ g: 'vaincre', bete: 'corneille', nom: 'Dame Croûton', niv: 13, dit: 'Affrontez Dame Croûton', ...la(7050, 8050, 90) }] },

  // ----- Les tourbières -----
  { id: 'o1', pays: 'tourbieres', nom: 'Un pas après l\'autre', niv: 11, de: 'sphaigne', oui: 'Je pose les planches', prix: { glands: 24, baies: 4 },
    offre: ['Arrête. Ne bouge plus. Voilà. Le pas que tu allais faire, il y a une charrette dessous.', 'Je suis Linaigrette, je pose les planches. La tourbe les avale, j\'en repose. Mon père faisait pareil. On n\'avance pas, on ne recule pas non plus. Tiens, pose ces cinq-là, au bord des trous.'],
    rappel: 'Cinq planches, là où ça brille. Tu poses d\'abord, tu marches ensuite. Dans cet ordre.', fin: ['Bien à plat. Tu as le coup de sabot. Elles tiendront bien jusqu\'à l\'été.', 'Je dis « l\'été » comme d\'autres disent « toujours ».'],
    etapes: [cueillir('planches', 5, 'Posez les planches au bord des trous', 'Poser une planche', ...coin(parId.chez_sphaigne.x + 40, parId.chez_sphaigne.z + 60, 25), 58, { plante: true })] },
  { id: 'o2', pays: 'tourbieres', nom: 'Les lumières qui mentent', niv: 12, de: 'sphaigne', apres: ['o1'], oui: 'Je les fais taire', prix: { choix: 2, glands: 18 },
    offre: ['La nuit, je pends une lanterne au bout des planches. Les gens marchent vers la lanterne. Simple.', 'Les follets ont compris. Ils se mettent à côté des planches, bien en rang, et ils attendent. Il y a des gens très polis au fond de cette eau. Éteins-en cinq.'],
    rappel: 'Si une lumière bouge, ce n\'est pas la mienne. La mienne est trop fatiguée.', fin: ['Ce soir, il n\'y aura qu\'une lumière. Merci. Prends ceci, c\'est remonté tout seul de la tourbe, un matin.'],
    etapes: [chasse('follet', 5, 'Éteignez les follets des tourbières', 5080, 8980)] },
  { id: 'o3', pays: 'tourbieres', nom: 'Monsieur Demeure', niv: 13, de: 'sphaigne', apres: ['o1'], oui: 'Je vais le raisonner', prix: { choix: 2, glands: 24 },
    offre: ['Un escargot s\'est couché en travers de mon chemin de planches. Je l\'appelle Monsieur Demeure. Il a des arbres sur le dos.', 'J\'ai attendu qu\'il parte. J\'attends depuis la fonte des neiges. Je ne suis pas pressée, mais lui non plus, et il gagne.'],
    rappel: 'Il se cache dans sa coquille quand on insiste. Alors insiste, puis attends, puis insiste.', fin: ['Il est parti de lui-même, à la fin ? Il a fait demi-tour ?', 'J\'ai marché sur mes planches ce matin, d\'un bout à l\'autre, sans m\'arrêter. Ça m\'a pris trois minutes. Je ne savais pas quoi faire du reste de la journée.'],
    etapes: [{ g: 'vaincre', bete: 'escargot', nom: 'Monsieur Demeure', niv: 13, dit: 'Faites bouger Monsieur Demeure', ...la(5250, 8420, 60) }] },

  // ----- La lande de Ventsou -----
  { id: 'w1', pays: 'ventsou', nom: 'Cinq clochettes', niv: 12, de: 'genevrier', oui: 'Je les retrouve', prix: { glands: 26, baies: 4 },
    offre: ['Parle fort ! Le vent prend un mot sur deux ! Je suis Cade ! Je garde des chèvres !', 'Enfin, je gardais. Hier il a soufflé si fort qu\'il leur a pris leurs clochettes. Sans clochette, une chèvre croit qu\'elle est seule au monde, et elle boude. Il m\'en faut cinq !'],
    rappel: 'Tends l\'oreille ! Non, l\'autre ! Une clochette, ça brille avant de sonner !', fin: ['Cinq ! Écoute ! Non, écoute, elles sonnent.', 'Voilà. Maintenant, je peux parler normalement. C\'est pour couvrir le silence que je criais.'],
    etapes: [cueillir('grelot', 5, 'Retrouvez les clochettes des chèvres', 'Ramasser la clochette', ...coin(parId.chez_genevrier.x - 40, parId.chez_genevrier.z + 70, 30), 66)] },
  { id: 'w2', pays: 'ventsou', nom: 'Contre le vent', niv: 13, de: 'genevrier', oui: 'J\'y vais de face', prix: { choix: 1, glands: 20 },
    offre: ['Les loups d\'ici chassent contre le vent. Tu ne les sens pas, tu ne les entends pas, et puis tu as une chèvre de moins.', 'Il m\'en reste onze. J\'aime bien onze. Fais-en partir cinq, des loups, pas des chèvres.'],
    rappel: 'Mets-toi dos au vent, ils viendront d\'en face. C\'est bête, un loup malin : c\'est toujours malin pareil.', fin: ['Toujours onze. Je les ai comptées deux fois, puis je les ai félicitées. Choisis.'],
    etapes: [chasse('loup', 5, 'Chassez les loups de Ventsou', 7900, 6150)] },
  { id: 'w3', pays: 'ventsou', nom: 'Toujours la même note', niv: 14, de: 'genevrier', apres: ['a4'], fil: 7, oui: 'J\'écouterai', prix: { choix: 2, glands: 30, point: 1 }, mots: ['ohrdou'],
    offre: ['Airelle t\'envoie ? Alors c\'est pour l\'Os du vent. Je l\'entends toutes les nuits. Toujours la même note, et puis elle s\'arrête, comme quelqu\'un qui reprend son souffle.', 'Mon père disait que ce n\'est pas une note, c\'est un mot trop long pour nous. Pour l\'entendre en entier, il faut boucher le trou de la septième côte et attendre. Le vent n\'aime pas qu\'on le retienne, il enverra du monde.'],
    rappel: 'L\'Os du vent, au nord de ma halte. Tu bouches le trou, tu tiens, et tu écoutes.', fin: ['« Ohrdou ». La corne qui est avec. C\'est comme ça qu\'on appelle un compagnon, dans les vieux chants. Un ami, mais un ami qui marche.', 'Alors il avait un nom avant de s\'appeler Soif-de-pierre. C\'est autre chose, de courir après quelqu\'un quand on connaît son nom.', 'Va voir Gneiss, au champ des pierres. Il y a une couronne, là-bas, avec une place vide. Je déteste les places vides. Je suis berger.'],
    etapes: [geste('Bouchez le trou de la septième côte', 'Boucher le trou', autourDe('os', 13), { eau: false }), { g: 'tenir', temps: 50, betes: ['corneille', 'loup', 'corneille'], dit: 'Tenez pendant que le vent cherche son souffle', x: autourDe('os', 13)[0], z: autourDe('os', 13)[1] },
      geste('Écoutez l\'Os du vent', 'Écouter', autourDe('os', 13), { lire: ['L\'Os du vent', 'Le vent entre par le crâne, court le long du dos, et cette fois il va jusqu\'au bout.\n« Ohrdou. »\nLa voix est celle d\'un bœuf très vieux, très fatigué. Elle n\'appelle pas à l\'aide. Elle demande pardon.'] })] },
  { id: 'w4', pays: 'ventsou', nom: 'Plus vite que lui', niv: 15, de: 'genevrier', apres: ['w1'], oui: 'Lâche-le', prix: { choix: 2, glands: 26 },
    offre: ['J\'ai dressé un vent. Un petit. Il fait l\'aller jusqu\'à mon fanion et il revient avec l\'odeur du thym.', 'Personne ne me croit. Cours avec lui. Si tu touches le fanion avant qu\'il revienne, je dirai que tu es rapide. Sinon, tu diras à tout le monde que j\'ai dressé un vent.'],
    rappel: 'Le voilà ! Thym, bruyère, et un peu de chèvre. Il t\'a battu. On recommence ?', fin: ['Tu l\'as battu. Il boude, il est parti souffler dans un trou. Ne le dis à personne : c\'est la première fois qu\'il perd.'],
    etapes: [{ g: 'course', temps: 38, dit: 'Touchez le fanion avant le retour du vent', perdu: 'Le vent est revenu avant vous', modele: 'fanion', ...la(parId.chez_genevrier.x + 170, parId.chez_genevrier.z - 160, 20) }] },

  // ----- Le champ des pierres -----
  { id: 'z1', pays: 'pierres', nom: 'Du travail mal rangé', niv: 14, de: 'quartz', oui: 'Je les range', prix: { choix: 1, glands: 22 },
    offre: ['Ne touche pas à ça. Ni à ça. Ça, tu peux, c\'est mon déjeuner.', 'Je suis Gneiss, je taille. D\'habitude, je pose une pierre le soir et je la retrouve le matin. Cinq sont parties se promener. Je n\'ai rien contre les pierres qui ont du caractère, mais celles-là étaient payées d\'avance.'],
    rappel: 'Tape sur les veines violettes. Une pierre, ça se fend toujours là où elle réfléchit.', fin: ['Je reconnais mes coups de ciseau. Celle-ci devait faire un évier. Elle a dû l\'apprendre.'],
    etapes: [chasse('eclat', 5, 'Brisez les éclats du champ des pierres', 8250, 3000)] },
  { id: 'z2', pays: 'pierres', nom: 'La pierre qui chante juste', niv: 15, de: 'quartz', oui: 'Je t\'apporte ça', prix: { glands: 30, baies: 4 },
    offre: ['Tape sur celle-ci. Tu entends ? Elle est fausse. Je ne peux pas travailler avec une pierre qui chante faux, j\'ai des clients, moi. J\'en ai deux.', 'Il me faut cinq beaux cristaux du haut du champ. Frappe avec l\'ongle avant de les prendre. S\'ils répondent, c\'est bon.'],
    rappel: 'Cinq cristaux. Ils répondent quand on frappe. Les autres te laissent parler tout seul.', fin: ['Ah. Ah oui. Écoute celui-là. J\'aurai moins de bruit dans la tête, cet hiver.'],
    etapes: [cueillir('quartz', 5, 'Cueillez les cristaux qui répondent', 'Prendre le cristal', ...coin(parId.chez_quartz.x + 50, parId.chez_quartz.z - 60, 30), 62)] },
  { id: 'z3', pays: 'pierres', nom: 'La dixième pierre', niv: 16, de: 'quartz', a: 'lichen', apres: ['w3'], fil: 8, oui: 'Je vais voir le trou', prix: { choix: 3, glands: 40, point: 1 },
    offre: ['La Couronne. Neuf pierres debout. Mon maître disait qu\'il y en avait dix, et que la dixième était tombée. C\'est ce qu\'on dit d\'une pierre qui manque.', 'Seulement voilà, une pierre tombée, on la retrouve par terre. J\'ai cherché quarante ans. Va regarder le trou, toi qui sais lire. Moi, j\'ai trop peur d\'avoir raison.'],
    rappel: 'Neuf pierres en rond, et une place vide, du côté du nord. Regarde le trou, pas les pierres.', fin: ['Des pas ? Qui partent du trou. Alors c\'est lui.', 'Je suis Lichen, je tiens la dernière halte. Après moi, il n\'y a plus que l\'Escalier. La nuit, quelqu\'un marche sur les marches. Il monte, il arrive en haut, il redescend. Je croyais que c\'était la glace.', 'Dix ont marché. Neuf se sont assis en rond pour attendre le retour d\'Ohrdar, et ils sont devenus des pierres, tranquillement. Le dixième n\'a pas pu s\'asseoir. Il avait trop soif.'],
    etapes: [geste('Examinez la place vide de La Couronne', 'Regarder le trou', placeVide, { lire: ['La place vide', 'Le trou est net. La terre n\'a pas été creusée, elle a été quittée.\nDevant, deux creux de genoux. Puis des pas, lourds, larges comme des tables. Ils s\'en vont droit vers le nord et ils ne reviennent pas.'] }), { g: 'vaincre', bete: 'eclat', nom: 'Le Neuvième', niv: 16, dit: 'La pierre voisine s\'est levée : affrontez-la', ...paire(coin(parId.couronne.x - 24, parId.couronne.z - 6, 0)) },
      geste('Écoutez la pierre qui se rassied', 'Poser la main', placeVide, { lire: ['Le Neuvième', 'La pierre reprend sa place en grinçant, comme un vieux dans son fauteuil.\n« Il lui a donné sa dernière gorgée. Ohrdar a dit : attends-moi, je reviendrai avec de l\'eau. »\n« Et il est revenu ? »\nLa pierre ne répond plus. C\'est une réponse.'] })] },
  { id: 'z4', pays: 'pierres', nom: 'Chef-d\'Œuvre', niv: 17, de: 'quartz', apres: ['z1'], oui: 'Je ferai attention au nez', prix: { choix: 3, glands: 32 },
    offre: ['J\'ai sculpté une statue. La plus belle de ma vie. Je lui ai fait les mains en dernier, et c\'est là que ça s\'est gâté.', 'Elle m\'a pris le ciseau et elle a corrigé son nez. Il est mieux, d\'ailleurs. Depuis, elle corrige les voyageurs. Arrête-la. Doucement, si tu peux. Non, tape, tape.'],
    rappel: 'Elle est au fond du champ. Garde tes distances quand elle lève le bras, elle vise le nez.', fin: ['Elle est en morceaux ? En combien ? Sept ? J\'ai toujours pensé que ce serait plus fort en sept morceaux.', 'J\'arrête les mains. Je ferai des canards.'],
    etapes: [{ g: 'vaincre', bete: 'eclat', nom: 'Chef-d\'Œuvre', niv: 17, dit: 'Affrontez Chef-d\'Œuvre', ...la(8650, 2800, 90) }] },

  // ----- Les cimes Tholdar et la fin du fil -----
  { id: 'y1', pays: 'cimes', nom: 'La dernière soupe', niv: 16, de: 'lichen', oui: 'Je t\'en rapporte', prix: { glands: 32, baies: 5 },
    offre: ['Entre, ferme derrière toi. Oui, je sais, il n\'y a pas de porte. Ferme quand même, c\'est une question d\'attitude.', 'La soupe d\'ici se fait avec de la perce-neige. Il en faut cinq pieds. Dessous, il y a la neige, dessous la glace, et dessous on ne sait pas. Ne creuse pas trop.'],
    rappel: 'Des fleurs blanches sur du blanc. Je sais. Cherche ce qui brille un peu trop.', fin: ['Cinq. Assieds-toi, c\'est prêt dans un moment. Un moment d\'ici, ça fait une heure de chez toi.'],
    etapes: [cueillir('blanche', 5, 'Cueillez la perce-neige', 'Cueillir la perce-neige', ...coin(parId.chez_lichen.x + 50, parId.chez_lichen.z + 40, 30), 62)] },
  { id: 'y2', pays: 'cimes', nom: 'Ceux qui n\'ont pas froid', niv: 17, de: 'lichen', oui: 'Je les tiens loin', prix: { choix: 2, glands: 26 },
    offre: ['Les loups d\'en haut ne hurlent pas. Ils n\'ont pas le souffle à gaspiller. Tu les entends quand ils s\'arrêtent de marcher.', 'Cette semaine, ils dorment contre ma tente. J\'ai trouvé ça gentil. Puis j\'ai compris que c\'était moi, le poêle. Fais-en partir six.'],
    rappel: 'Regarde la neige, pas les loups. La neige bouge avant.', fin: ['Six. J\'ai eu froid, cette nuit. Je ne regrette rien, mais j\'ai eu froid.'],
    etapes: [chasse('loup', 6, 'Chassez les loups des cimes', 5600, 900)] },
  { id: 'y3', pays: 'cimes', nom: 'Pour ceux qui redescendent', niv: 18, de: 'lichen', apres: ['y1'], oui: 'Je les plante', prix: { choix: 2, glands: 28 },
    offre: ['Tout le monde sait monter. On regarde en haut et on met un sabot devant l\'autre. C\'est pour redescendre qu\'il faut des fanions.', 'Plante ces cinq-là autour de la halte, sur la pente. Moi, je les plante face au nord. Comme ça, si quelqu\'un doit revenir de là-bas un jour, il verra qu\'on l\'attend.'],
    rappel: 'Cinq fanions. Enfonce-les bien, le vent d\'ici fait collection.', fin: ['Je les vois d\'ici, tous les cinq. Fougère fait ça aussi, à l\'autre bout, tout à l\'ouest. On ne s\'est jamais rencontrés. On plante des fanions chacun de notre côté.'],
    etapes: [cueillir('fanion', 5, 'Plantez les fanions sur la pente', 'Planter un fanion', ...coin(parId.chez_lichen.x - 20, parId.chez_lichen.z - 60, 25), 70, { plante: true })] },
  { id: 'y4', pays: 'cimes', nom: 'Froid-Dedans', niv: 19, de: 'lichen', apres: ['y2'], oui: 'Je le réchauffe', prix: { choix: 3, glands: 36 },
    offre: ['Il y a une lumière bleue, plus haut. Un follet qui a gelé sans s\'éteindre. Je l\'appelle Froid-Dedans.', 'Il passe la nuit au-dessus des gens qui dorment dehors. Le matin, ils sont très beaux et ils ne bougent plus. J\'en ai réveillé trois. J\'aurais voulu en réveiller quatre.'],
    rappel: 'Ne dors pas, ne t\'assieds pas, et ne le laisse pas finir son sort.', fin: ['C\'est fini ? Je vais dormir dehors, ce soir. Une fois. Pour voir les étoiles sans compter les minutes.'],
    etapes: [{ g: 'vaincre', bete: 'follet', nom: 'Froid-Dedans', niv: 19, dit: 'Éteignez Froid-Dedans', ...la(4900, 1000, 80) }] },
  { id: 'n1', pays: 'cimes', nom: 'Quatre gourdes', niv: 18, de: 'lichen', apres: ['z3'], fil: 9, oui: 'Je les porte aux marches', prix: { choix: 3, glands: 40, baies: 5 },
    offre: ['Il y a un colis pour toi. Il est arrivé avant toi, je n\'ai pas demandé comment.', 'Quatre gourdes. Une de Fougère, puisée au pas de la Dent. Une de Merisier, du Vieux Roi. Une de Sorbier, de la Fourche. Une de Roseau, du phare. Il y a un mot avec : « C\'était pour lui depuis le début. »', 'Quatre pas pleins d\'eau, tournés vers le nord. Ohrdar ne se promenait pas. Il revenait. Pose les gourdes au pied de l\'Escalier, et laisse la nuit faire.'],
    rappel: 'L\'Escalier d\'Ohrdar, tout au nord. Pose les quatre gourdes en bas, et reste près d\'elles.', fin: ['Il a senti l\'eau et il ne l\'a pas prise ? Il a reculé ?', 'Je crois que je comprends. On lui a promis de l\'eau, il y a très longtemps, et il a envoyé des bêtes la voler. Il a honte. Quand on a honte, on préfère se battre.'],
    etapes: [cueillir('gourde', 4, 'Posez les quatre gourdes au pied de l\'Escalier', 'Poser une gourde', PIED[0], PIED[1], 9, { plante: true }), { g: 'tenir', temps: 60, betes: ['loup', 'follet', 'eclat'], dit: 'Gardez les gourdes jusqu\'à ce qu\'il descende', x: PIED[0], z: PIED[1] },
      geste('Levez les yeux vers l\'Escalier', 'Lever les yeux', PIED, { lire: ['L\'Escalier d\'Ohrdar', 'Quelque chose descend. Une marche, un long silence, une marche. Des cornes de pierre bouchent les étoiles.\nIl s\'arrête au-dessus des gourdes. Vous entendez sa gorge, sèche comme un moulin sans grain.\nPuis il remonte, à reculons, sans vous quitter des yeux.'] })] },
  { id: 'n2', pays: 'cimes', nom: 'Celui qui attend', niv: 20, de: 'lichen', apres: ['n1'], fil: 10, oui: 'Je monte lui parler', prix: { choix: 3, glands: 60, point: 1 },
    offre: ['C\'est ce soir, je crois. Il ne marche plus. Il est au pied de l\'Escalier et il regarde vers ici.', 'Personne n\'a jamais refusé de l\'eau aussi longtemps. Il ne va pas te laisser approcher. Quand il sera fatigué, vraiment fatigué, alors tu pourras lui parler. Tu sais son nom. Le vrai.', 'Mange d\'abord. Je sais que Fougère te l\'aurait dit.'],
    rappel: 'Il frappe le sol, il appelle les pierres. Garde tes roulades, prends des infusions, et reviens manger ici si ça tourne mal.',
    fins: [['Il a bu ?', 'Tous les ruisseaux ont baissé d\'un doigt, cette nuit. D\'un doigt, pas plus. Le monde entier a payé sa tournée.', 'Depuis ce matin, il y a de la mousse sur la troisième marche. Ça ne pousse pas, la mousse, ici. Va le dire à Fougère. C\'est chez elle que tu as commencé, c\'est là que ça doit finir.'],
      ['Il dort ?', 'Cette nuit, je n\'ai rien entendu sur les marches. C\'est la première fois de ma vie. J\'ai mis du temps à m\'endormir.', 'Tu as gardé l\'eau pour les vivants, et tu lui as laissé son nom. Je ne sais pas si c\'est juste. Je sais que quelqu\'un le savait et l\'a fait quand même. Va le dire à Fougère. C\'est chez elle que tu as commencé.']],
    etapes: [{ g: 'vaincre', bete: 'narthol', nom: 'Narthol, celui qui attend', niv: 20, dit: 'Affrontez Narthol au pied de l\'Escalier', x: PIED[0], z: PIED[1], paroles: [[0.75, '« Modru ma dou tou. » Il l\'a dit. Il a dit qu\'il reviendrait.'], [0.45, '« Nar ma… » J\'ai compté les hivers. Puis j\'ai oublié les nombres.'], [0.18, 'Il ralentit. Il regarde les gourdes, derrière vous.']] },
      geste('Parlez à celui qui attend', 'Lui parler', PIED, { choix: { titre: 'Ohrdou', texte: ['Il est à genoux, comme dans la terre de La Couronne. De près, ce n\'est pas un monstre. C\'est quelqu\'un qui a eu soif trop longtemps.', '« Ohrdou. »\nLa tête de pierre se lève. Personne ne l\'a appelé ainsi depuis avant la pluie.', '« Il n\'est pas revenu, dit la pierre. Il a trouvé l\'eau, et il s\'est assis pour l\'écouter. »\nLes quatre gourdes sont là. Les lui donner, c\'est tenir la promesse, et chaque ruisseau des landes y laissera un peu de lui. Les garder, c\'est le laisser dormir enfin, sans avoir bu.'],
        options: [['Lui donner les quatre gourdes', ['Il boit lentement, une gourde après l\'autre, sans en perdre une goutte. À la quatrième, il s\'arrête et vous en tend la moitié.\n« Dou », dit-il. Avec.', 'Quand vous avez bu, il ne reste qu\'un grand bœuf de pierre, assis au pied des marches, avec de la mousse dans les cornes. Il a l\'air d\'attendre quelqu\'un qui est arrivé.']], ['Le laisser dormir', ['Vous posez la main sur son front. Il est brûlant, puis tiède, puis froid comme une pierre ordinaire.\n« Il voulait revenir, Ohrdou. On me l\'a dit dans le vent. »', 'Il baisse la tête. « Alors ça va », dit la pierre.\nLa neige commence à tomber sur ses cornes, et cette fois il la laisse faire.']]] } })] },
  { id: 'n3', pays: 'couchant', nom: 'Le feu est à tout le monde', niv: 20, de: 'lichen', a: 'fougere', apres: ['n2'], fil: 11, oui: 'Je rentre', prix: { choix: 3, glands: 50, baies: 10 },
    offre: ['Tiens, porte-lui un de mes fanions. Dis-lui que c\'est de la part de l\'autre bout.'],
    rappel: 'Tout à l\'ouest, chez Fougère. Prends ton temps, pour une fois.', fin: ['Un fanion bleu ? Les miens sont rouges. Alors il y a quelqu\'un, là-haut, qui fait la même chose que moi.', 'Ce matin, les enfants étaient à plat ventre autour du pas de la Dent. Tous en rond. L\'eau est un peu plus basse qu\'avant. Il y en a un qui a demandé pourquoi. Je leur ai raconté. Avec les dix marcheurs, cette fois. Avec son nom.', 'Allez, entre. Le feu est à tout le monde. Tu vas loin ?'],
    etapes: [] },
];
for (const q of QUETES) for (const s of q.etapes) if (s.g === 'vaincre' || s.g === 'tenir') CALMES.push(s); // aucune bête sauvage autour des combats annoncés
export const parCode = Object.fromEntries(QUETES.map(q => [q.id, q]));
const but = q => q.a || q.de;

// ---------- Moteur ----------
// c : { E(), J, U, V, M, son, objets, landes(), creer, retirer, gagnerXp, recevoir, laver, sauver, apprendre, dire, genre, objetDe }
export function brancherQuetes(c) {
  const { J, U, V, M } = c, L = () => c.landes(), etat = id => L().quetes[id], faite = id => L().faites.includes(id), decors = [], nommees = new Map(); let siege = null, scintille = 0;
  const etape = q => q.etapes[etat(q.id)?.e], prete = q => !!etat(q.id) && !etape(q), actives = () => QUETES.filter(q => etat(q.id));
  const offerte = q => !etat(q.id) && !faite(q.id) && (q.apres || []).every(faite) && (!q.metier || c.metiers().rang(q.metier[0]) >= q.metier[1]) && c.E().niveau >= q.niv - 2;
  const points = s => s.points ||= Array.from({ length: s.n }, (_, k) => { const a = k * 2.4 + 0.7, d = s.r * Math.sqrt((k + 0.6) / s.n); for (let e = 0; e < 9; e++) { const p = place(s.x + Math.cos(a + e) * d, s.z + Math.sin(a + e) * d, k + e * 7, 8); if (p && auxRoutes(...p) > 6) return p; } return coin(s.x, s.z, 8); });
  const texte = q => {
    const s = etape(q), t = etat(q.id); if (!s) return `Parlez à ${GENS[but(q)].nom.split(',')[0]}.`;
    if (['tuer', 'cueillir', 'recolte', 'faire'].includes(s.g)) return `${s.dit} (${t.n} sur ${s.n}).`;
    if (s.g === 'course') return t.rate ? `${s.perdu || 'L\'eau a bouilli'}. Reparlez à ${GENS[q.de].nom.split(',')[0]}.` : `${s.dit} : ${Math.ceil(t.t ?? s.temps)} s.`;
    if (s.g === 'tenir') return siege?.q === q ? `${s.dit} : encore ${Math.ceil(s.temps - siege.t)} s.` : `${s.dit}. Approchez-vous.`; return s.dit + '.';
  };
  const visee = q => {
    const s = etape(q), t = etat(q.id), g = id => [GENS[id].x, GENS[id].z]; if (!s) return g(but(q)); if (s.g === 'course' && t.rate) return g(q.de);
    if (s.g === 'recolte' || s.g === 'faire') return s.chez && Math.hypot(GENS[s.chez].x - J.x, GENS[s.chez].z - J.z) < 700 ? g(s.chez) : null;
    if (s.g === 'cueillir') { const l = points(s).filter((_, i) => !t.pris.includes(i)); return l.sort((a, b) => Math.hypot(a[0] - J.x, a[1] - J.z) - Math.hypot(b[0] - J.x, b[1] - J.z))[0]; }
    if (s.g === 'vaincre' && nommees.has(q)) { const b = nommees.get(q); return [b.x, b.z]; }
    if (s.g === 'tuer') { const b = c.betes.filter(b => !b.mort && b.type === s.bete).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0]; if (b && Math.hypot(b.x - J.x, b.z - J.z) < 80) return [b.x, b.z]; } return [s.x, s.z];
  };
  function avancer(q) {
    const t = etat(q.id); t.e++; t.n = 0; t.pris = []; delete t.t; c.son(etape(q) ? 'objet' : 'quete'); if (etape(q)) U.avis(texte(q), true); else U.annoncer(q.nom, `Retournez voir ${GENS[but(q)].nom.split(',')[0]}.`, 3000); c.sauver();
  }
  function compter(q, n = 1) { const s = etape(q), t = etat(q.id); t.n = Math.min(s.n, t.n + n); if (t.n >= s.n) avancer(q); else { U.avis(`${s.dit} : ${t.n} sur ${s.n}`, true); c.sauver(); } }
  function accepter(q) { L().quetes[q.id] = { e: 0, n: 0, pris: [] }; L().suivie = q.id; L().vers = null; if (q.apprend) c.metiers().apprendre(q.apprend); c.son('quete'); U.annoncer(q.nom, texte(q), 3600); if (q.forme) c.prendreForme(q.forme); c.sauver(); }
  /** Trois objets au choix, toujours les mêmes pour une quête et un niveau donnés. */
  const lots = q => { const n = Math.max(q.niv, c.E().niveau), g = QUETES.indexOf(q); return ['baton', 'cape', ['talisman', 'cornes', 'sabots'][g % 3]].map((p, i) => `~${q.prix.choix}.${p}.${p === 'baton' ? c.genre() : '-'}.${n}.${g * 131 + i * 17 + 5}`); };
  async function rendre(q) {
    const id = but(q); for (const l of q.fins ? q.fins[L().choix?.[q.id] || 0] : q.fin) await c.dire(id, l); const p = q.prix;
    if (p.choix) { const l = lots(q), k = await c.dire(id, 'Que prends-tu ?', l.map(i => { const o = c.objetDe(i); return `${o.nom} : ${o.texte.replace(/\.$/, '').toLowerCase()}`; })); c.recevoir(l[k] || l[0]); }
    const E = c.E(); delete L().quetes[q.id]; L().faites.push(q.id); E.glands += p.glands || 0; E.baies += p.baies || 0; if (p.point) E.points += p.point; if (q.mots) c.apprendre(...q.mots);
    const fil = q.fil && QUETES.find(o => o.fil && offerte(o)); if (L().suivie === q.id) L().suivie = null; if (!L().suivie) L().suivie = actives()[0]?.id || null;
    c.son('source'); V.eclats(J.x, J.y + 1.4, J.z, ['#f0ad3a', '#f1e7cd', '#7ff0d0'], 40, { haut: 6 }); U.annoncer(q.nom, 'Quête terminée', 2800); U.avis([p.glands && `${p.glands} glands`, p.baies && `${p.baies} poignées de baies`, p.point && 'un point de talent'].filter(Boolean).join(', '), true);
    c.gagnerXp(Math.round(xpPour(q.niv) * (q.niv < 8 ? 0.32 : 0.55))); /* aux hauts niveaux, l'essentiel vient des quêtes, pas des bêtes */ c.rendue?.(q); if (fil && fil.de !== id) U.avis(`${GENS[fil.de].nom.split(',')[0]} voudra savoir la suite.`); c.sauver();
  }
  async function proposer(q) { for (const [i, l] of q.offre.entries()) { const fin = i === q.offre.length - 1, k = await c.dire(q.de, l, fin ? [q.oui, 'Plus tard'] : undefined); if (fin && k) return false; } accepter(q); return true; }
  return {
    actives, offerte, prete, texte, visee, points, etape, accepter, avancer, rendre, lots,
    suivie: () => { const q = parCode[L().suivie]; return q && etat(q.id) ? q : null; },
    signe: id => QUETES.some(q => prete(q) && but(q) === id) ? '?' : QUETES.some(q => q.de === id && offerte(q)) ? '!' : '',
    abandonner(q) { delete L().quetes[q.id]; if (L().suivie === q.id) L().suivie = actives()[0]?.id || null; this.oublier(); c.sauver(); },
    /** Rend vrai si la conversation a porté sur une quête. commerce : la personne a aussi autre chose à offrir. */
    async parler(id, commerce) {
      let fait = false;
      for (let q; (q = QUETES.find(q => prete(q) && but(q) === id));) { await rendre(q); fait = true; }
      const rate = actives().find(q => q.de === id && etat(q.id).rate); if (rate) { if (await c.dire(id, rate.rappel, ['On recommence', 'Plus tard']) === 0) { const t = etat(rate.id); t.rate = false; delete t.t; L().suivie = rate.id; } return true; }
      const l = QUETES.filter(q => q.de === id && offerte(q));
      if (l.length) { if (!commerce && l.length === 1) { await proposer(l[0]); return true; } const k = await c.dire(id, fait ? 'Autre chose ?' : 'Oum ma tou. Que veux-tu savoir ?', [...l.map(q => q.nom), commerce ? 'Je viens pour autre chose' : 'Une autre fois']); if (l[k]) { await proposer(l[k]); return true; } return fait || !commerce; }
      if (fait) return true; const q = actives().find(q => q.de === id && !prete(q)); if (q && !commerce) { await c.dire(id, q.rappel); return true; } return false;
    },
    recolte(id, n) { for (const q of actives()) { const s = etape(q); if (s?.g === 'recolte' && MATIERES[id].m === s.m && (!s.quoi || s.quoi === id)) compter(q, n); } },
    fait(id) { for (const q of actives()) { const s = etape(q); if (s?.g === 'faire' && s.quoi === id) compter(q); } },
    /** Ce qui s'accomplit sous terre. */
    donjon(quoi) { for (const q of actives()) { const s = etape(q); if (s?.g === 'donjon' && s.quoi === quoi) avancer(q); } },
    tuee(b) { for (const q of actives()) { const s = etape(q); if (s?.g === 'tuer' && s.bete === b.type && !b.siege) { if (s.forme && J.forme !== s.forme) U.avis('Celui-là ne compte pas : prenez votre forme d\'ours'); else compter(q); } if (s?.g === 'vaincre' && b.quete === q.id) { nommees.delete(q); c.butin(b); avancer(q); } } },
    /** Pose les gestes et les décors ; une seule fois par partie. */
    installer() {
      for (const q of QUETES) q.etapes.forEach((s, i) => {
        const la = () => etat(q.id)?.e === i; if (s.g === 'course') decors.push({ x: s.x, z: s.z, n: 'fanion', la, taille: 1.4 }); if (s.g !== 'cueillir' && s.g !== 'fouiller') return;
        const l = s.g === 'cueillir' ? points(s) : [[s.x, s.z]], p = s.haut && parId[s.haut];
        l.forEach(([x, z], k) => { const pris = () => etat(q.id)?.pris.includes(k);
          if (s.modele) decors.push({ x, z, n: s.modele, la: () => s.plante ? faite(q.id) || etat(q.id)?.e > i || la() && pris() : la() && (s.couche || !pris()) || s.couche && (faite(q.id) || etat(q.id)?.e > i), penche: () => s.couche && la() && !pris(), brille: () => la() && !pris(), rot: k * 1.7 });
          if (s.plante) decors.push({ x, z, n: 'motte', la: () => la() && !pris(), brille: () => true, rot: k });
          c.objets.push({ x: () => x, z: () => z, r: s.modele === 'caisse' ? 2.6 : 2.4, verbe: () => s.verbe, quand: () => !c.sousTerre() && la() && !pris() && (!p || J.y > p.sol0 + 3), agir: async () => {
            c.son(s.eau || s.feu ? 'source' : 'objet'); V.eclats(x, M.sol(x, z) + 0.8, z, s.feu ? ['#f0ad3a', '#ff8f5a', '#fff3b8'] : ['#7ff0d0', '#f0ad3a'], s.eau || s.feu ? 50 : 20, { haut: 5 }); if (s.cri) for (let n = 0; n < 5; n++) V.eclats(x + n * 2 - 4, M.sol(x, z) + 3, z - 4, ['#2b2626', '#443a38'], 6, { haut: 9, force: 7 });
            if (s.lire) await U.dire(...s.lire); if (s.choix) { const o = s.choix; for (const l of o.texte.slice(0, -1)) await U.dire(o.titre, l); const v = await U.dire(o.titre, o.texte.at(-1), o.options.map(p => p[0])); (L().choix ??= {})[q.id] = v; c.son(v ? 'niveau' : 'source'); V.eclats(x, M.sol(x, z) + 2, z, v ? ['#e8ebe9', '#c39bff'] : ['#7ff0d0', '#bff7e6'], 80, { haut: 8, large: 3 }); for (const l of o.options[v][1]) await U.dire(o.titre, l); } if (!etat(q.id)) return; etat(q.id).pris.push(k); compter(q); } }); });
      });
      // Ohrdou, au pied des marches : à genoux après le combat, puis comme on l'a laissé
      const la = () => faite('n2') || etat('n2')?.e > 0, comment = () => L().choix?.n2 === undefined ? 0 : L().choix.n2 + 1, [ox, oz] = PIED; decors.push({ x: ox, z: oz + 3.4, n: 'ohrdou', la, v: comment, rot: Math.PI, r: 1.9 });
      c.objets.push({ x: () => ox, z: () => oz, r: 3.4, verbe: () => 'S\'asseoir près d\'Ohrdou', quand: () => !c.sousTerre() && faite('n2'), agir: async () => { const l = comment() === 1 ? ['Il ne dit rien. Il écoute couler quelque chose, très loin en dessous.', '« Dou », dit la pierre, au bout d\'un long moment. Avec.', 'Une mésange s\'est installée dans sa corne gauche. Il ne bouge plus du tout, exprès.'] : ['La neige lui fait une couverture. Il respire une fois par heure, peut-être.', 'Quelqu\'un a posé une gourde vide près de sa main. Au cas où.', 'Vous dites son nom, doucement. Rien ne bouge. C\'est bien.']; await U.dire('Ohrdou', l[Math.floor(c.E().temps / 40) % l.length], ['Reprendre la route']); } });
      for (const { q, p } of Object.values(PAS)) decors.push({ x: p[0], z: p[1], n: 'empreinte', la: () => true, v: () => faite(q) || etat(q)?.e > 0 && q !== 'h4' && q !== 'd4' ? 1 : 0, brille: () => { const e = parCode[q], s = etat(q) && etape(e); return s?.g === 'fouiller'; } });
    },
    maj(dt) {
      if ((scintille -= dt) < 0) scintille = 0.7;
      for (const d of decors) { const l = Math.hypot(d.x - J.x, d.z - J.z), v = l < 95 && d.la(); if (v && !d.m) { d.m = V.objet(d.n, d.x, d.z, { v: d.vu = d.v?.() || 0, rot: d.rot || 0, taille: d.taille || 1, vif: true }); d.m.rotation.order = 'YXZ'; if (d.r) { fixes.push({ x: d.x, z: d.z, r: d.r }); d.r = 0; } } else if (!v && d.m) { d.m.removeFromParent(); d.m = null; } if (d.m) { d.m.rotation.x = d.penche?.() ? 1.4 : 0; const w = d.v?.() || 0; if (w !== d.vu) { d.vu = w; d.m.geometry = V.geoDecor(d.n, w); } if (scintille === 0.7 && l < 50 && d.brille?.()) V.eclats(d.x, M.sol(d.x, d.z) + 0.8, d.z, ['#f0ad3a', '#fff3b8'], 3, { grav: -1, haut: 2, force: 0.6, large: 0.8, taille: 0.13 }); } }
      for (const q of actives()) {
        const s = etape(q), t = etat(q.id); if (!s) continue; const d = Math.hypot(s.x - J.x, s.z - J.z);
        if (s.g === 'course' && !t.rate) { t.t = (t.t ?? s.temps) - dt; if (d < 3) { V.eclats(s.x, J.y + 2, s.z, ['#cf3f35', '#f0ad3a'], 40, { haut: 7 }); avancer(q); } else if (t.t <= 0) { t.rate = true; c.son('refus'); U.avis(texte(q)); } }
        if (s.g === 'vaincre') { const b = nommees.get(q); if (b && (!c.betes.includes(b) || d > 110)) { if (c.betes.includes(b)) c.retirer(b); nommees.delete(q); } else if (!b && d < 60 && !J.mort) { const maitre = s.bete === 'narthol', n = c.creer(s.bete, s.x, s.z, s.niv, { aieul: !maitre, enfant: true, nom: s.nom, quete: q.id }); n.pv = n.pvMax = maitre ? 2200 + 370 * s.niv : 260 + 190 * s.niv; if (maitre) n.force = 20 + 4.4 * s.niv; else n.force *= 1.45; n.dits = 0; nommees.set(q, n); } else if (b && s.paroles?.[b.dits] && b.pv < b.pvMax * s.paroles[b.dits][0]) { const [, l] = s.paroles[b.dits++]; c.son('rocher'); U.annoncer(s.nom.split(',')[0], l, 5200); V.eclats(b.x, b.y + 4, b.z, ['#c39bff', '#e8ebe9'], 40, { haut: 6, large: 2 }); } }
        if (s.g === 'tenir') {
          if (siege && siege.q !== q) continue; if (!siege) { if (d < 9 && !J.mort && !J.combat) { siege = { q, t: 0, vague: 2.5, i: 0, l: [] }; U.annoncer('Tenez la place', `${s.temps} secondes, sans vous éloigner.`, 2600); c.son('racines'); } continue; }
          if (J.mort || d > 26) { this.lever(false); U.avis('Vous avez quitté la place. Il faut recommencer.'); continue; } siege.t += dt; siege.l = siege.l.filter(b => !b.mort); if (!siege.l.length) siege.vague -= dt;
          if (siege.vague <= 0 && siege.t < s.temps - 5 && !siege.l.length) { siege.vague = 2; const a = hasard(siege.i, 4, s.x | 0) * 6.283, p = place(s.x + Math.cos(a) * 13, s.z + Math.sin(a) * 13, siege.i + 3, 7); if (p) { const b = c.creer(s.betes[siege.i++ % s.betes.length], ...p, q.niv, { enfant: true, siege: true, etat: 'chasse', rep: 0.8 }); siege.l.push(b); V.eclats(b.x, b.y + 1, b.z, ['#c86a2b', '#d8a43a'], 20, { haut: 5 }); } }
          if (siege.t >= s.temps) { this.lever(true); avancer(q); }
        }
      }
      if (siege && !(etat(siege.q.id) && etape(siege.q)?.g === 'tenir')) this.lever(false);
    },
    lever(gagne) { if (!siege) return; for (const b of siege.l) if (c.betes.includes(b) && !b.mort) { if (gagne) V.eclats(b.x, b.y + 1, b.z, ['#c86a2b', '#d8a43a'], 16, { haut: 4 }); c.retirer(b); } siege = null; if (gagne) J.combat = 0; },
    oublier() { this.lever(false); for (const b of nommees.values()) if (c.betes.includes(b)) c.retirer(b); nommees.clear(); },
  };
}

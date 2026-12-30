// Quêtes des grandes landes : qui demande quoi, où, et ce que l'on gagne. En bas, le moteur qui les fait avancer.
// Étapes : tuer, cueillir (plusieurs objets), fouiller (un seul geste), aller, parler, vaincre (une bête nommée), tenir (une place), course (contre le temps).
import { terrain, auxRoutes, SITES, L as COTE } from './landes.js';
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
Object.assign(DITS, {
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
    if (s.g === 'course') return t.rate ? `L'eau a bouilli. Reparlez à ${GENS[q.de].nom.split(',')[0]}.` : `${s.dit} : ${Math.ceil(t.t ?? s.temps)} s.`;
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
    const id = but(q); for (const l of q.fin) await c.dire(id, l); const p = q.prix;
    if (p.choix) { const l = lots(q), k = await c.dire(id, 'Que prends-tu ?', l.map(i => { const o = c.objetDe(i); return `${o.nom} : ${o.texte.replace(/\.$/, '').toLowerCase()}`; })); c.recevoir(l[k] || l[0]); }
    const E = c.E(); delete L().quetes[q.id]; L().faites.push(q.id); E.glands += p.glands || 0; E.baies += p.baies || 0; if (p.point) E.points += p.point; if (q.mots) c.apprendre(...q.mots);
    const fil = q.fil && QUETES.find(o => o.fil && offerte(o)); if (L().suivie === q.id) L().suivie = null; if (!L().suivie) L().suivie = actives()[0]?.id || null;
    c.son('source'); V.eclats(J.x, J.y + 1.4, J.z, ['#f0ad3a', '#f1e7cd', '#7ff0d0'], 40, { haut: 6 }); U.annoncer(q.nom, 'Quête terminée', 2800); U.avis([p.glands && `${p.glands} glands`, p.baies && `${p.baies} poignées de baies`, p.point && 'un point de talent'].filter(Boolean).join(', '), true);
    c.gagnerXp(Math.round(xpPour(q.niv) * 0.32)); c.rendue?.(q); if (fil && fil.de !== id) U.avis(`${GENS[fil.de].nom.split(',')[0]} voudra savoir la suite.`); c.sauver();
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
          if (s.modele) decors.push({ x, z, n: s.modele, la: () => la() && (s.couche || !pris()) || s.couche && (faite(q.id) || etat(q.id)?.e > i), penche: () => s.couche && la() && !pris(), brille: () => la() && !pris(), rot: k * 1.7 });
          c.objets.push({ x: () => x, z: () => z, r: s.modele === 'caisse' ? 2.6 : 2.4, verbe: () => s.verbe, quand: () => !c.sousTerre() && la() && !pris() && (!p || J.y > p.sol0 + 3), agir: async () => {
            c.son(s.eau || s.feu ? 'source' : 'objet'); V.eclats(x, M.sol(x, z) + 0.8, z, s.feu ? ['#f0ad3a', '#ff8f5a', '#fff3b8'] : ['#7ff0d0', '#f0ad3a'], s.eau || s.feu ? 50 : 20, { haut: 5 }); if (s.cri) for (let n = 0; n < 5; n++) V.eclats(x + n * 2 - 4, M.sol(x, z) + 3, z - 4, ['#2b2626', '#443a38'], 6, { haut: 9, force: 7 });
            if (s.lire) await U.dire(...s.lire); etat(q.id).pris.push(k); compter(q); } }); });
      });
      for (const { q, p } of Object.values(PAS)) decors.push({ x: p[0], z: p[1], n: 'empreinte', la: () => true, v: () => faite(q) || etat(q)?.e > 0 && q !== 'h4' && q !== 'd4' ? 1 : 0, brille: () => { const e = parCode[q], s = etat(q) && etape(e); return s?.g === 'fouiller'; } });
    },
    maj(dt) {
      if ((scintille -= dt) < 0) scintille = 0.7;
      for (const d of decors) { const l = Math.hypot(d.x - J.x, d.z - J.z), v = l < 95 && d.la(); if (v && !d.m) { d.m = V.objet(d.n, d.x, d.z, { v: d.vu = d.v?.() || 0, rot: d.rot || 0, taille: d.taille || 1, vif: true }); d.m.rotation.order = 'YXZ'; } else if (!v && d.m) { d.m.removeFromParent(); d.m = null; } if (d.m) { d.m.rotation.x = d.penche?.() ? 1.4 : 0; const w = d.v?.() || 0; if (w !== d.vu) { d.vu = w; d.m.geometry = V.geoDecor(d.n, w); } if (scintille === 0.7 && l < 50 && d.brille?.()) V.eclats(d.x, M.sol(d.x, d.z) + 0.8, d.z, ['#f0ad3a', '#fff3b8'], 3, { grav: -1, haut: 2, force: 0.6, large: 0.8, taille: 0.13 }); } }
      for (const q of actives()) {
        const s = etape(q), t = etat(q.id); if (!s) continue; const d = Math.hypot(s.x - J.x, s.z - J.z);
        if (s.g === 'course' && !t.rate) { t.t = (t.t ?? s.temps) - dt; if (d < 3) { V.eclats(s.x, J.y + 2, s.z, ['#cf3f35', '#f0ad3a'], 40, { haut: 7 }); avancer(q); } else if (t.t <= 0) { t.rate = true; c.son('refus'); U.avis(texte(q)); } }
        if (s.g === 'vaincre') { const b = nommees.get(q); if (b && (!c.betes.includes(b) || d > 110)) { if (c.betes.includes(b)) c.retirer(b); nommees.delete(q); } else if (!b && d < 60 && !J.mort) { const n = c.creer(s.bete, s.x, s.z, s.niv, { aieul: true, enfant: true, nom: s.nom, quete: q.id }); n.pv = n.pvMax = 260 + 190 * s.niv; n.force *= 1.45; nommees.set(q, n); } }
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

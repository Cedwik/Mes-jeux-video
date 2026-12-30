// Les trois arbres de talents : six rangées, une rangée de plus tous les trois points placés dans l'arbre, et des talents qui en ouvrent d'autres (trait vertical).
// l : rangée, c : colonne, apres : talent à finir d'abord.
import { h, icone } from './interface.js';
const t = (id, l, c, max, icone, nom, texte, apres) => ({ id, l, c, max, icone, nom, texte, apres });
export const PALIER = 3;
export const TALENTS = [
  { branche: 'Sève', dit: 'Graines, pluies et soins, de loin.', icone: 'fleur', l: [
    t('seve1', 0, 0, 2, 'vent', 'Sève vive', 'La sève remonte 25 % plus vite par point.'),
    t('seve7', 0, 1, 3, 'graine', 'Graine dure', 'La fronde frappe 6 % plus fort par point.'),
    t('seve2', 1, 0, 2, 'racines', 'Racines profondes', 'Les racines tiennent 1 s de plus et blessent davantage, par point.'),
    t('seve3', 1, 1, 1, 'pluie', 'Double graine', 'La fronde lance une seconde graine.', 'seve7'),
    t('seve8', 1, 2, 2, 'fleur', 'Grande floraison', 'Floraison soigne 15 % de plus par point.'),
    t('seve4', 2, 1, 2, 'spore', 'Spores', 'Les graines posent des spores, qui rongent la bête puis sautent sur sa voisine.', 'seve3'),
    t('seve5', 2, 2, 2, 'ecorce', 'Manteau de mousse', 'Floraison retire un mauvais effet et absorbe 12 % de votre vie en dégâts, par point.', 'seve8'),
    t('seve9', 3, 0, 2, 'tasse', 'Rosée du matin', 'Vie et sève remontent 30 % plus vite par point, même en combat.'),
    t('seve10', 3, 2, 2, 'pluie', 'Feuilles coupantes', 'Pluie de feuilles et Racines font 12 % de dégâts de plus par point.'),
    t('seve11', 4, 0, 2, 'souche', 'Sève patiente', 'Les sorts du druide reviennent 8 % plus tôt par point.'),
    t('seve6', 4, 2, 1, 'givre', 'Pluie nourricière', 'La pluie de feuilles engourdit les bêtes et vous soigne.', 'seve10'),
    t('seve12', 5, 1, 1, 'talisman', 'Cœur de forêt', 'Une fois sur quatre, un sort du druide rend le suivant gratuit et immédiat.')] },
  { branche: 'Écorce', dit: 'L\'ours : tenir, et cogner lourd.', icone: 'patte', l: [
    t('ecorce1', 0, 0, 2, 'ecorce', 'Cuir épais', 'Dégâts subis réduits de 8 % par point.'),
    t('ecorce7', 0, 1, 3, 'patte', 'Patte lourde', 'Les coups de patte frappent 6 % plus fort par point.'),
    t('ecorce2', 1, 0, 2, 'baie', 'Grand cœur', 'Vie maximale +12 % par point.'),
    t('ecorce3', 1, 1, 1, 'sang', 'Rage nourricière', 'Les coups de patte rendent 3 % de vie.', 'ecorce7'),
    t('ecorce8', 1, 2, 2, 'flamme', 'Sang chaud', 'Coups donnés et reçus rapportent 20 % de rage en plus par point.'),
    t('ecorce4', 2, 0, 2, 'poing', 'Vieille colère', 'Chaque coup reçu donne 3 % de force par point, jusqu\'à cinq fois.', 'ecorce2'),
    t('ecorce5', 2, 2, 1, 'peur', 'Pas lourd', 'La secousse et la masse abattue au sol intimident les bêtes.'),
    t('ecorce9', 3, 1, 2, 'souche', 'Aubier', 'Cuir d\'écorce dure 1 s de plus par point.'),
    t('ecorce10', 3, 2, 2, 'secousse', 'Tremblement', 'Charge et Secousse font 15 % de dégâts de plus par point.', 'ecorce5'),
    t('ecorce6', 4, 0, 1, 'souche', 'Vieille souche', 'Au bord de la mort, vous tenez bon : soin de 20 % et 4 s presque sans dégâts, une fois par minute.', 'ecorce4'),
    t('ecorce11', 4, 2, 2, 'boue', 'Cuir d\'hiver', 'Les mauvais effets durent 20 % moins longtemps par point.'),
    t('ecorce12', 5, 1, 1, 'gland', 'Montagne qui marche', 'Après une Avalanche, il vous reste deux points d\'entrain.', 'ecorce9')] },
  { branche: 'Griffe', dit: 'Le lynx : vite, fort, dans le dos.', icone: 'griffe', l: [
    t('griffe1', 0, 0, 2, 'griffe', 'Griffes affûtées', 'Coups critiques +8 % par point.'),
    t('griffe7', 0, 1, 3, 'lacere', 'Muscles longs', 'Les griffes frappent 6 % plus fort par point.'),
    t('griffe8', 0, 2, 2, 'vent', 'Long souffle', 'Le souffle remonte 20 % plus vite par point.'),
    t('griffe3', 1, 1, 1, 'bond', 'Bond meurtrier', 'Le bond fait double dégât.', 'griffe7'),
    t('griffe2', 1, 2, 2, 'ombre', 'Pas de velours', 'Lynx 8 % plus rapide, et l\'ombre revient 20 % plus tôt, par point.'),
    t('griffe4', 2, 0, 2, 'sang', 'Plaies ouvertes', 'Un coup critique ouvre une entaille, sous toutes les formes.', 'griffe1'),
    t('griffe9', 2, 2, 2, 'esquive', 'Pas de côté', 'L\'esquive revient 15 % plus tôt par point.'),
    t('griffe5', 3, 0, 2, 'poison', 'Flair du sang', 'Dégâts +10 % par point sur une bête entaillée.', 'griffe4'),
    t('griffe10', 3, 1, 2, 'lacere', 'Longue lacération', 'Lacération fait 15 % de dégâts de plus par point.'),
    t('griffe6', 4, 0, 1, 'plume', 'Élan du chasseur', 'Une bête vaincue vous met le vent dans le dos et rend l\'ombre disponible.', 'griffe5'),
    t('griffe11', 4, 2, 2, 'poing', 'Sang-froid', 'Vos coups critiques font 10 % de dégâts de plus par point.'),
    t('griffe12', 5, 1, 1, 'cornes', 'Dernier pas', 'Un coup critique donne un point d\'entrain de plus.', 'griffe10')] },
];
const PAR = Object.fromEntries(TALENTS.flatMap(b => b.l.map(t => [t.id, { ...t, b }])));
export const places = (E, b) => b.l.reduce((s, t) => s + (E.talents[t.id] || 0), 0);
/** Pourquoi un talent ne peut pas encore être appris, ou '' s'il est ouvert. */
export function ferme(E, id) {
  const t = PAR[id], n = places(E, t.b), a = t.apres && PAR[t.apres]; if (n < t.l * PALIER) return `Il faut ${t.l * PALIER} points dans ${t.b.branche} (vous : ${n}).`;
  return a && (E.talents[a.id] || 0) < a.max ? `Il faut d'abord finir ${a.nom}.` : '';
}
export const total = E => Object.values(E.talents).reduce((s, n) => s + n, 0);
/** Les parties d'avant les grands arbres : tous les points déjà placés sont rendus. */
export function rendre(heros) { if (!heros || heros.arbres === 2) return heros; const n = heros.talents ? total(heros) : 0; return { ...heros, points: (heros.points || 0) + n, talents: {}, arbres: 2, rendus: n }; }
let montre = 0, choisi = null;
/** c : { E, combat, apprendre(id), reprendre() } */
export function pageTalents(c) {
  const { E } = c, n = id => E.talents[id] || 0; choisi ??= TALENTS[montre].l[0].id;
  const carreau = t => { const v = n(t.id), f = ferme(E, t.id), e = h('button', { type: 'button', className: `talent${v >= t.max ? ' plein' : v ? ' pris' : ''}${f ? ' ferme' : ''}${choisi === t.id ? ' vu' : ''}${!f && v < t.max && E.points ? ' libre' : ''}`, title: t.nom, onclick: () => { choisi = t.id; c.refaire(); } }, h('img', { src: icone(t.icone), alt: '' }), h('b', {}, `${v}/${t.max}`)); e.setAttribute('aria-label', `${t.nom}, ${v} sur ${t.max}${f ? ', verrouillé' : ''}`); e.style.gridArea = `${t.l + 1}/${t.c + 1}`; return e; };
  const lien = t => { const a = PAR[t.apres], e = h('i', { className: 'lien' + (n(a.id) >= a.max ? ' la' : '') }); e.style.gridArea = `${a.l + 1}/${t.c + 1}/${t.l + 2}/${t.c + 2}`; return e; };
  const fiche = () => { const t = PAR[choisi], v = n(t.id), f = ferme(E, t.id); return h('div', { className: 'fiche' }, h('div', {}, h('b', {}, `${t.nom}, ${v} sur ${t.max}`), h('span', {}, t.texte), f && v < t.max && h('em', {}, f)), h('button', { type: 'button', className: 'petit', disabled: !!f || !E.points || v >= t.max, onclick: () => c.apprendre(t.id) }, v >= t.max ? 'Acquis' : f ? 'Verrouillé' : E.points ? 'Apprendre' : 'Aucun point libre')); };
  return [h('h2', {}, E.points ? `Talents : ${E.points} point${E.points > 1 ? 's' : ''} à placer` : 'Talents'), h('p', {}, 'Un point à chaque niveau. Trois points placés dans un arbre ouvrent sa rangée suivante.'),
    h('div', { className: 'choixarbre' }, ...TALENTS.map((b, i) => h('button', { type: 'button', className: 'petit' + (montre === i ? '' : ' calme'), onclick: () => { montre = i; if (PAR[choisi].b.branche !== b.branche) choisi = b.l[0].id; c.refaire(); } }, `${b.branche} ${places(E, b)}`))),
    h('div', { className: 'arbres' }, ...TALENTS.map((b, i) => h('section', { className: 'arbre' + (montre === i ? ' montre' : '') }, h('header', {}, h('img', { src: icone(b.icone), alt: '' }), h('div', {}, h('b', {}, `${b.branche}, ${places(E, b)} point${places(E, b) > 1 ? 's' : ''}`), h('span', {}, b.dit))), h('div', { className: 'grille' }, ...b.l.filter(t => t.apres).map(lien), ...b.l.map(carreau))))), fiche(),
    total(E) > 0 && h('div', { className: 'ligne' }, h('div', {}, h('b', {}, 'Tout reprendre'), h('span', {}, 'Rend tous vos points, pour essayer autre chose. Hors combat.')), h('button', { type: 'button', className: 'petit calme', disabled: c.combat, onclick: c.reprendre }, 'Reprendre'))].filter(Boolean);
}

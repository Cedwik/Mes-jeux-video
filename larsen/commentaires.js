// Ondine et Marcel commentent les matchs. {j} : musicien, {e} : son équipe, {a} : l'autre équipe, {n} : un nombre.
const MOTS = {
  debut: [['M', 'Bonsoir à tous ! Les amplis sont chauds, le palet aussi.'], ['O', 'Un quart de ton d’écart et c’est le but. Que le meilleur groupe gagne !']],
  but: [['M', '{j} la met au fond ! Les amplis tremblent !'], ['O', 'Quel solo de {j} !'], ['M', 'But pour {e} ! On l’a entendu jusqu’au parking.'], ['O', '{j} joue juste, et ça fait mal.'], ['M', 'Dans le mur du son ! Bravo {j}.']],
  bolide: [['M', 'Vous l’avez vu, vous ? Moi, j’ai seulement entendu.'], ['O', 'Trop rapide pour le batteur, trop rapide pour tout le monde.']],
  contre: [['O', 'Aïe. {j} marque contre son propre groupe.'], ['M', '{j}, l’autre côté, le but. L’autre côté.'], ['O', 'Fausse note de {j}, et {e} dit merci.']],
  egalite: [['O', 'Égalité ! On remet les compteurs au diapason.'], ['M', 'Tout est à refaire, et le public adore ça.']],
  ecart: [['M', '{e} mène largement. {a} joue encore ou range déjà ?'], ['O', '{a} ne doit pas se relâcher, rien n’est joué.']],
  balle: [['O', 'Encore un but et {e} gagne le concert.'], ['M', 'Balle de match pour {e}. Je ne respire plus.']],
  echange: [['M', '{n} touches de suite ! Quel duo !'], ['O', 'Quel échange ! {n} touches et personne ne lâche.']],
  parade: [['O', 'Le rideau tombe pile à temps !'], ['M', 'Arrêté par le rideau. C’est beau, le théâtre.']],
  larsen: [['O', 'Trop longtemps du même côté : ça siffle, le palet repart !']],
  ampli: [['M', '{e} monte le son : disques géants !']], rappel: [['O', 'Le public veut un rappel : deux palets en jeu !']], rideau: [['O', '{e} tire le rideau devant son but.']], bemol: [['M', 'Un bémol pour {a} : tout le monde au ralenti.']],
  fin: [['M', '{e} remporte le concert ! Rallumez les lumières, on n’y croit pas !'], ['O', 'Victoire de {e} ! Le poulpe en perd ses casques.']],
};
export const VOIX = { M: 'Marcel', O: 'Ondine' };
const dernier = {};
export function dire(type, v = {}) {
  const l = MOTS[type]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === dernier[type]) i = (i + 1) % l.length; dernier[type] = i;
  const t = l[i][1].replace(/\{(\w)\}/g, (_, k) => v[k] ?? ''); return { qui: l[i][0], texte: t[0].toUpperCase() + t.slice(1) };
}

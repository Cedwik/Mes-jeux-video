// Les niveaux du jeu. Le terrain, les collisions et la place de chaque chose viennent de
// niveaux/<id>-sol.js, écrit par outils/chevalier/niveau_<id>.py ; ici, ce qui se règle à la main.
export const NIVEAUX = [
  {
    id: 'table', nom: 'La table du géant', entrer: 'Grimper sur la table', vue: 780,
    fin: 'L’horloge s’ouvre', poussiere: '#d2a56a', geant: true, ambiance: 'maison',
    intro: 'Minuit passé. Le géant s’est endormi à table.',
    manque: 'L’horloge attend trois cristaux. Il manque le ',
    porte: 'heure',
    // La réponse est une heure, de 1 à 12.
    enigmes: [
      ['Autant que les pattes de l’araignée qui dort derrière moi.', 8],
      ['Autant que les faces d’un dé.', 6],
      ['Autant que les doigts d’une seule main.', 5],
      ['Autant que les jours de la semaine.', 7],
      ['Autant que les pieds de cette table.', 4],
      ['Autant que les œufs d’une douzaine.', 12],
      ['Une paire de bottes et une paire de gants : comptez les pièces, puis retirez-en une.', 3],
      ['Les doigts de vos deux mains, moins le pouce perdu par le géant.', 9],
      ['Autant que les nez au milieu d’une figure.', 1],
      ['Tous vos orteils réunis.', 10],
      ['Une équipe de football.', 11],
      ['Autant que les yeux qui vous cherchent quand il s’éveille.', 2],
    ],
  },
  {
    id: 'foret', nom: 'La forêt des géants', entrer: 'Entrer dans la forêt', vue: 700,
    fin: 'La porte est ouverte', poussiere: '#94a744', herbe: true, feuilles: true, ambiance: 'foret',
    intro: 'Trois cristaux ouvrent la porte de pierres, tout au bout de la forêt.',
    manque: 'La porte attend trois cristaux. Il manque le ',
    porte: 'ordre',
    // Une énigme par ordre possible : b = bleu, v = vert, r = rouge.
    enigmes: [
      ['Le ciel s’éveille d’abord, puis l’herbe pousse. Le feu ferme la marche.', 'bvr'],
      ['La mer d’abord. La cerise ensuite. Sa feuille pour finir.', 'brv'],
      ['La feuille naît au printemps, rougit à l’automne, et l’hiver la prend dans la glace.', 'vrb'],
      ['Je commence comme une pomme trop jeune, je continue comme la pluie, je finis comme une pomme mûre.', 'vbr'],
      ['La braise d’abord. La mousse la recouvre. La rivière emporte tout.', 'rvb'],
      ['Au coucher du soleil, puis au fond du lac, puis sous les feuilles.', 'rbv'],
    ],
  },
];

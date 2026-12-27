// Niveau 1, « La forêt des géants » : où se trouve quoi. Le décor peint et les
// collisions viennent de outils/chevalier/niveau.py ; ici, on pose les choses dessus.
// Un y absent signifie « posé au sol à cet endroit ».
export const NIVEAU = {
  depart: 130,
  relais: [130, 1330, 2790, 3480, 4720],          // où l'on reprend quand il n'y a plus de cœurs
  echelle: { x: 1912, bas: 905 },
  ravins: 1004,                                    // en dessous : les ronces
  porte: { x: 5642, bloque: 5520, approche: 5360 },
  stele: 5218,
  coffre: { x: 2960, sousY: 800 },
  cle: { x: 2303, y: 452 },
  cristaux: [
    { nom: 'bleu', x: 2310, sousY: 780 },
    { nom: 'vert', x: 4572, sousY: 200 },
  ],
  champignons: [{ x: 4122, sousY: 600 }],
  ombres: [
    { x: 1500, de: 1400, a: 1620 },
    { x: 2830, sousY: 800, de: 2730, a: 3010, dort: true },
    { x: 3050, sousY: 800, de: 2760, a: 3050, dort: true },
    { x: 3120, de: 2900, a: 3320 },
    { x: 4860, de: 4740, a: 5040 },
    { x: 5330, de: 5270, a: 5460 },
  ],
  casse: [
    { quoi: 'tonneau', x: 470 }, { quoi: 'caisse', x: 575 }, { quoi: 'caisse2', x: 1690, coeur: true },
    { quoi: 'caisse', x: 3400 }, { quoi: 'tonneau', x: 3495, coeur: true }, { quoi: 'caisse2', x: 4980, coeur: true },
  ],
  pieces: [
    [700, 560], [770, 552], [840, 560], [1040, 470], [1100, 440], [1160, 462],
    [1820, 560], [2010, 520], [2090, 508], [2500, 440], [2560, 430],
    [2080, 790], [2140, 760], [2200, 780], [2450, 800], [2510, 790],
    [3000, 420], [3070, 412], [3620, 500], [3740, 470], [3990, 500],
    [4120, 440], [4120, 370], [4120, 300], [3985, 330], [4060, 340],
    [4260, 520], [4510, 490], [4820, 530], [5090, 540], [5420, 440],
  ],
  // Six énigmes, une par ordre possible : b = bleu, v = vert, r = rouge.
  enigmes: [
    ['Le ciel s’éveille d’abord, puis l’herbe pousse. Le feu ferme la marche.', 'bvr'],
    ['La mer d’abord. La cerise ensuite. Sa feuille pour finir.', 'brv'],
    ['La feuille naît au printemps, rougit à l’automne, et l’hiver la prend dans la glace.', 'vrb'],
    ['Je commence comme une pomme trop jeune, je continue comme la pluie, je finis comme une pomme mûre.', 'vbr'],
    ['La braise d’abord. La mousse la recouvre. La rivière emporte tout.', 'rvb'],
    ['Au coucher du soleil, puis au fond du lac, puis sous les feuilles.', 'rbv'],
  ],
};

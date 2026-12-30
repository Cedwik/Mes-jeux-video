// Bons et mauvais effets, sur le héros comme sur les bêtes. Règles seules, sans affichage.
// Parts ajoutées tant que l'effet dure : force, vitesse, subit (dégâts reçus), soin, crit, regen, vie, cadence. mal : blesse chaque seconde. max : cumul.
export const EFFETS = {
  // sur vous, mauvais
  saignement: { nom: 'Saignement', icone: 'sang', duree: 5, max: 3, mal: true, texte: 'Vous perdez de la vie chaque seconde. Se cumule trois fois.' },
  sevenoire: { nom: 'Sève noire', icone: 'poison', duree: 6, max: 2, mal: true, soin: -0.25, texte: 'Blesse chaque seconde et affaiblit vos soins.' },
  embourbe: { nom: 'Embourbé', icone: 'boue', duree: 3.5, vitesse: -0.35, texte: 'Vous marchez un tiers moins vite.' },
  empetre: { nom: 'Empêtré', icone: 'toile', duree: 2.6, vitesse: -0.6, texte: 'La toile vous tient presque sur place.' },
  feufroid: { nom: 'Feu froid', icone: 'flamme', duree: 5, max: 2, mal: true, regen: -0.5, texte: 'Brûle sans chaleur. Sève et souffle remontent deux fois moins vite.' },
  frayeur: { nom: 'Frayeur', icone: 'peur', duree: 6, force: -0.2, texte: 'Votre force baisse d\'un cinquième.' },
  decouvert: { nom: 'À découvert', icone: 'plume', duree: 5, max: 3, subit: 0.1, texte: 'Des plumes plein les yeux : vous encaissez 10 % de plus. Se cumule trois fois.' },
  essouffle: { nom: 'Souffle coupé', icone: 'charge', duree: 1.6, vitesse: -0.45, texte: 'Un choc en plein ventre.' },
  souchelasse: { nom: 'Souche fatiguée', icone: 'souche', duree: 60, neutre: true, texte: 'Le talent Vieille souche se repose.' },
  // sur vous, bons
  mousse: { nom: 'Manteau de mousse', icone: 'ecorce', duree: 8, bon: true, texte: 'Absorbe les prochains dégâts.' },
  colere: { nom: 'Vieille colère', icone: 'poing', duree: 7, max: 5, bon: true, force: 0.03, texte: 'Chaque coup reçu vous rend plus fort. Se cumule cinq fois.' },
  souche: { nom: 'Vieille souche', icone: 'souche', duree: 4, bon: true, subit: -0.7, texte: 'Vous encaissez 70 % de moins.' },
  contretemps: { nom: 'Contretemps', icone: 'esquive', duree: 3, bon: true, texte: 'Esquive au dernier moment : votre prochain coup est critique et porte 30 % de plus.' },
  montee: { nom: 'Sève montante', icone: 'fleur', duree: 8, bon: true, texte: 'Votre prochain sort est gratuit et n\'attend pas sa recharge.' },
  vent: { nom: 'Vent dans le dos', icone: 'vent', duree: 6, bon: true, vitesse: 0.2, crit: 0.1, texte: 'Plus rapide, et plus de coups critiques.' },
  affute: { nom: 'Pierre à aiguiser', icone: 'griffe', duree: 300, bon: true, force: 0.06, crit: 0.06, texte: 'Armes, griffes et cornes affûtées : force et coups critiques +6 % pendant cinq minutes.' },
  chardon: { nom: 'Infusion de chardon', icone: 'tasse', duree: 300, bon: true, infusion: true, force: 0.15, texte: 'Force +15 % pendant cinq minutes.' },
  tilleul: { nom: 'Infusion de mousse', icone: 'tasse', duree: 300, bon: true, infusion: true, vie: 0.2, texte: 'Vie maximale +20 % pendant cinq minutes.' },
  bruyere: { nom: 'Infusion de bruyère', icone: 'tasse', duree: 300, bon: true, infusion: true, vitesse: 0.1, regen: 0.3, texte: 'Plus rapide, et des jauges qui remontent mieux, pendant cinq minutes.' },
  // sur les bêtes
  entaille: { nom: 'Entaille', icone: 'sang', duree: 4, max: 3, mal: true, bete: true, texte: 'La bête perd de la vie chaque seconde. Se cumule trois fois.' },
  spores: { nom: 'Spores', icone: 'spore', duree: 6, mal: true, bete: true, texte: 'Rongent la bête, puis sautent sur sa voisine quand elle meurt.' },
  engourdi: { nom: 'Engourdie', icone: 'givre', duree: 4, vitesse: -0.4, cadence: -0.35, bete: true, texte: 'La bête marche et frappe plus lentement.' },
  intimide: { nom: 'Intimidée', icone: 'peur', duree: 6, force: -0.25, bete: true, texte: 'La bête frappe un quart moins fort.' },
  fureur: { nom: 'Fureur des haies', icone: 'poing', duree: 9, bon: true, force: 0.3, vitesse: 0.2, bete: true, texte: 'Donnée par un épouvantail : la bête frappe plus fort et court plus vite.' },
};
/** Pose un effet, ou le relance et le cumule. o : { mal } dégâts par seconde, { k } puissance. Rend vrai s'il est nouveau. */
export function poser(e, id, o = {}) {
  const d = EFFETS[id], l = e.effets ||= {}, a = l[id]; if (d.infusion) for (const k in l) if (EFFETS[k].infusion) delete l[k];
  if (a) { a.t = a.d = Math.max(a.t, o.duree || d.duree); a.n = Math.min(d.max || 1, a.n + 1); a.mal = Math.max(a.mal, o.mal || 0); a.k = Math.max(a.k, o.k || 1); return false; }
  l[id] = { t: o.duree || d.duree, d: o.duree || d.duree, n: 1, mal: o.mal || 0, k: o.k || 1, tic: 1 }; return true;
}
export const a = (e, id) => !!e.effets?.[id];
export const somme = (e, cle) => { let s = 0; for (const id in e.effets) if (EFFETS[id][cle] && cle !== 'mal') s += EFFETS[id][cle] * e.effets[id].n * e.effets[id].k; return s; };
/** Fait passer le temps. blesse(n, id) est appelé une fois par seconde pour les effets qui font mal. */
export function passer(e, dt, blesse) { for (const id in e.effets) { const x = e.effets[id]; if (!x) continue; x.t -= dt; if (x.mal && (x.tic -= dt) <= 0) { x.tic += 1; blesse(x.mal * x.n, id); } if (x.t <= 0) delete e.effets?.[id]; } }
/** Retire les mauvais effets, au plus n. Rend combien sont partis. */
export function laver(e, n = 99) { let r = 0; for (const id in e.effets) if (r < n && !EFFETS[id].bon && !EFFETS[id].neutre) { delete e.effets[id]; r++; } return r; }

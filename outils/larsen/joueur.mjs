// Que vaut une partie en solo ? On remplace la personne par un joueur immobile, maladroit ou bon.
import { Match } from '../../larsen/regles.js';
import { Cerveau } from '../../larsen/ia.js';
for (const salle of ['garage', 'club', 'stade']) for (const moi of [null, 'garage', 'club', 'stade']) {
  let g = 0, d = 0, t = 0; const N = 40;
  for (let i = 0; i < N; i++) {
    const m = new Match({ equipes: [['gaspard', 'igor'], ['lupin', 'berthe']] }), c = m.joueurs.map((j, k) => k === 0 ? moi && new Cerveau(j, moi) : new Cerveau(j, k === 1 ? 'club' : salle));
    while (m.phase !== 'fin') { c.forEach(x => x && x.avancer(m, 1 / 60)); m.avancer(1 / 60); }
    g += m.score[0] > m.score[1]; d += m.score[0] - m.score[1]; t += m.temps;
  }
  console.log(`${salle} : personne ${moi || 'immobile'} gagne ${Math.round(g / N * 100)} %, écart ${(d / N).toFixed(1)}, ${Math.round(t / N)} s`);
}

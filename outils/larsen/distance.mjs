// Simule un hôte et un invité avec du retard et des pertes : l'invité voit-il le même match ?
import { Match } from '../../larsen/regles.js';
import { Cerveau } from '../../larsen/ia.js';
import { photographier, recaler, guider } from '../../larsen/synchro.js';
for (const [retard, perte] of [[0.03, 0], [0.08, 0.05], [0.15, 0.1]]) {
  let ecP = [], ecJ = [], buts = 0, taille = 0;
  for (let k = 0; k < 12; k++) {
    const eq = [['gaspard', 'igor'], ['lupin', 'berthe']], h = new Match({ equipes: eq }), g = new Match({ equipes: eq }); g.invite = true;
    const c = h.joueurs.map((j, i) => i === 2 ? null : new Cerveau(j, 'club')), ci = new Cerveau(g.joueurs[2], 'club'), aller = [], retour = [], passe = []; let env = 0, elans = 0, vus = 0;
    for (let t = 0; h.phase !== 'fin' && t < 300; t += 1 / 60) {
      ci.avancer(g, 1 / 60); const o = g.joueurs[2].ordre; if (o.elan && !g.joueurs[2].recharge) elans++;
      if ((env -= 1 / 60) <= 0) { env = 0.04; const s = JSON.stringify(photographier(h)); taille = Math.max(taille, s.length); if (Math.random() > perte) retour.push([t + retard, JSON.parse(s)]); if (Math.random() > perte) aller.push([t + retard, { mx: o.mx, mz: o.mz, e: elans, q: [g.joueurs[2].x, g.joueurs[2].z, g.joueurs[2].vx, g.joueurs[2].vz] }]); }
      while (aller[0]?.[0] <= t) { const [, d] = aller.shift(); Object.assign(h.joueurs[2].ordre, { mx: d.mx, mz: d.mz, elan: d.e > vus }); vus = d.e; if (h.phase === 'jeu') guider(h.joueurs[2], d.q, retard); }
      while (retour[0]?.[0] <= t) recaler(g, retour.shift()[1], 2, retard);
      c.forEach(x => x?.avancer(h, 1 / 60)); h.avancer(1 / 60); g.avancer(1 / 60);
      if (h.phase === 'jeu' && g.phase === 'jeu' && h.palets[0] && g.palets[0]?.id === h.palets[0].id) { ecP.push(Math.hypot(h.palets[0].x - g.palets[0].x, h.palets[0].z - g.palets[0].z)); ecJ.push(Math.hypot(h.joueurs[2].x - g.joueurs[2].x, h.joueurs[2].z - g.joueurs[2].z)); }
    }
    buts += h.score[1] / (h.score[0] + h.score[1]);
  }
  const med = (a, q) => a.sort((x, y) => x - y)[Math.floor(a.length * q)].toFixed(2);
  console.log(`retard ${retard * 1000} ms, pertes ${perte * 100} % : écart du palet médian ${med(ecP, 0.5)}, 90e centile ${med(ecP, 0.9)} ; écart de mon disque ${med(ecJ, 0.5)} / ${med(ecJ, 0.9)} ; part des buts de l'équipe distante ${(buts / 12 * 100).toFixed(0)} % ; photo ${taille} octets`);
}

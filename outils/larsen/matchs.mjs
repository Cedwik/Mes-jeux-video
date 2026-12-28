// Matchs entre ordinateurs, sans affichage : durée, équilibre, blocages.
// node matchs.mjs [nombre]
import { Match, PERSOS, L, W } from '../../larsen/regles.js';
import { Cerveau } from '../../larsen/ia.js';
const N = +process.argv[2] || 60;
let graine = 7; const hasard = () => { graine = (graine * 1664525 + 1013904223) % 4294967296; return graine / 4294967296; };
function jouer(equipes, niveaux) {
  const m = new Match({ equipes, hasard }), c = m.joueurs.map(j => new Cerveau(j, niveaux[j.eq])), n = {};
  let lent = 0, calme = 0;
  while (m.phase !== 'fin' && m.temps < 400) {
    c.forEach(x => x.avancer(m, 1 / 60));
    for (const e of m.avancer(1 / 60)) n[e.type + (e.contre ? ' contre' : '')] = (n[e.type + (e.contre ? ' contre' : '')] || 0) + 1;
    for (const p of m.palets) {
      if (!Number.isFinite(p.x + p.z + p.vx) || Math.abs(p.x) > L + 1 || Math.abs(p.z) > W) throw Error('palet perdu ' + JSON.stringify(p));
      calme = m.phase === 'jeu' && Math.hypot(p.vx, p.vz) < 0.6 ? calme + 1 / 60 : 0; lent = Math.max(lent, calme); if (process.env.VOIR && calme > 2 && calme < 2.017) console.log(p.x.toFixed(2), p.z.toFixed(2), m.joueurs.map(j => [j.x, j.z].map(v => v.toFixed(1)).join()).join(' | '));
    }
  }
  return { m, n, lent };
}
const noms = Object.keys(PERSOS), melange = () => noms.map(n => [hasard(), n]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
for (const niv of [['garage', 'garage'], ['club', 'club'], ['stade', 'stade'], ['club', 'garage'], ['stade', 'club']]) {
  let t = 0, g = 0, lent = 0, sansFin = 0, ech = 0; const tot = {}, vic = {};
  for (let i = 0; i < N; i++) {
    const p = melange(), r = jouer([p.slice(0, 2), p.slice(2)], niv);
    t += r.m.temps; lent = Math.max(lent, r.lent); sansFin += r.m.phase !== 'fin'; ech += r.m.stats.echange;
    const v = r.m.score[0] > r.m.score[1] ? 0 : 1; g += !v; (v ? p.slice(2) : p.slice(0, 2)).forEach(n => vic[n] = (vic[n] || 0) + 1);
    for (const k in r.n) tot[k] = (tot[k] || 0) + r.n[k];
  }
  for (const k in tot) tot[k] = +(tot[k] / N).toFixed(1);
  console.log(niv.join(' / '), `durée ${(t / N).toFixed(0)} s, gauche gagne ${Math.round(g / N * 100)} %, sans fin ${sansFin}, arrêt max ${lent.toFixed(1)} s, plus long échange ${(ech / N).toFixed(0)}`, JSON.stringify(tot), JSON.stringify(vic));
}

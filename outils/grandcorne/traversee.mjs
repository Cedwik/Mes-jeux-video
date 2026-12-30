// Marche d'un bord à l'autre des grandes landes par chaque route, au pas du druide, avec les vraies règles de passage.
import './lancement.mjs';
await import('../../grandcorne/sites.js'); // maisons, murs et chariots compris
const M = await import('../../grandcorne/monde.js'), W = await import('../../grandcorne/landes.js'), { FICHES } = await import('../../grandcorne/donnees.js');
M.changerDePays(W.terrain); const v = FICHES.taureau.vitesse, dt = 1 / 30; let faux = 0;
for (const r of W.routes) {
  const j = { x: r.l[0][0], z: r.l[0][1] }, t0 = process.hrtime.bigint(); let i = 1, t = 0, long = 0, bute = 0, ponts = 0, sur = false;
  while (i < r.l.length && bute < 120) {
    const [x, z] = r.l[i], d = Math.hypot(x - j.x, z - j.z); if (d < 1) { i++; continue; } const a = Math.min(v * dt, d), ox = j.x, oz = j.z;
    M.bouger(j, (x - j.x) / d * a, (z - j.z) / d * a, 0.42); const f = Math.hypot(j.x - ox, j.z - oz); long += f; t += dt; bute = f < a * 0.3 ? bute + 1 : 0;
    const p = !!W.terrain.sol(j.x, j.z) && W.cellule(j.x | 0, j.z | 0).p > 0; if (p && !sur) ponts++; sur = p;
  }
  const ok = i >= r.l.length; if (!ok) faux = 1;
  console.log(ok ? 'ok  ' : 'FAUX', r.nom, `${Math.round(long)} pas, ${(t / 60).toFixed(1)} min, ${ponts} pont(s)`, ok ? '' : `bloqué en ${j.x.toFixed(0)}, ${j.z.toFixed(0)}`, `(calcul ${Number(process.hrtime.bigint() - t0) / 1e6 | 0} ms)`);
}
process.exitCode = faux;

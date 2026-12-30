// Déclenche et combat chaque embuscade, ramasse le butin, puis marche hors des routes et sur la grand-route en comptant les rencontres.
// Usage, serveur lancé à la racine du dépôt : node embuscades.cjs [niveau du héros]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 700, height: 460 } }); let erreurs = 0;
  p.on('pageerror', e => { erreurs++; console.log('ERREUR', e.stack); }); p.on('console', m => (m.type() === 'error' || m.text().startsWith('>')) && console.log(m.text()));
  await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
  const ok = await p.evaluate(async niveau => {
    jeu.horloge.arret = true; jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); const { J, M, W, betes, pilote } = jeu, dt = 1 / 30, l = jeu.landes; pilote.actif = true; jeu.E.niveau = niveau; jeu.E.baies = 3; let bon = true;
    const pvM = () => 92 + 16 * jeu.E.niveau, attendre = ms => new Promise(r => setTimeout(r, ms)), place = (x, z) => { [J.x, J.z] = W.pied(x, z); J.y = M.sol(J.x, J.z); };
    const vers = (x, z) => { const d = Math.hypot(x - J.x, z - J.z) || 1; pilote.x = (x - J.x) / d; pilote.z = (z - J.z) / d; return d; };
    const combat = () => { const q = betes.filter(a => !a.mort && !['repos', 'retour'].includes(a.etat)).sort((a, c) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(c.x - J.x, c.z - J.z)); pilote.tape = false; if (!q.length) return false; const c = q[0], d = vers(c.x, c.z) - c.r; if (d > 14) return false; const pv = J.pv / pvM(); if (pv < 0.4) { jeu.manger(); jeu.lancer(1); } if (J.entrain > 3 && d < 5) jeu.finir(); jeu.lancer(0); jeu.lancer(2); pilote.tape = d < 9; if (d < 1.6) pilote.x = pilote.z = 0; return true; };
    for (const e of W.EMBUSCADES) {
      const s = Math.sin(e.cap), c = Math.cos(e.cap); place(e.x - s * 14, e.z - c * 14); J.pv = pvM(); let t = 0, bas = 1, n = 0; const mort0 = () => !!J.mort;
      for (let i = 0; t < 90 && !l.libres.includes(e.id) && !mort0(); i++) { if (!combat() && !jeu.piege) vers(e.x, e.z); jeu.maj(dt); t += dt; bas = Math.min(bas, J.pv / pvM()); n = Math.max(n, jeu.piege?.l.length || 0); if (i % 90 === 0) await attendre(0); }
      const gagne = l.libres.includes(e.id); pilote.tape = false; pilote.x = pilote.z = 0; for (let i = 0; i < 240; i++) jeu.maj(dt);
      const but = jeu.objets.find(o => o.quand() && Math.hypot(o.x() - e.x, o.z() - e.z) < 9), avant = jeu.E.baies; if (but) { J.x = but.x() + 0.4; J.z = but.z() + 0.4; jeu.maj(dt); if (jeu.proche) jeu.agir(); await attendre(30); for (let k = 0; k < 5 && !document.getElementById('dialogue').hidden; k++) { document.getElementById('d-choix').children[0]?.click(); await attendre(30); } }
      const juste = gagne && l.butins.includes(e.id) && n === e.betes.length; bon &&= juste; console.log(`> ${juste ? 'ok  ' : 'FAUX'} ${e.id} : ${n} bêtes, ${t.toFixed(0)} s, vie au plus bas ${Math.round(bas * 100)} %, baies +${jeu.E.baies - avant}${J.mort ? ', mort' : ''} ${jeu.piege ? jeu.piege.l.filter(b => !b.mort).map(b => b.type + ' ' + b.etat + ' ' + (b.x - J.x | 0) + ',' + (b.z - J.z | 0)) : ''}`);
      if (J.mort) { for (let i = 0; i < 200; i++) jeu.maj(dt); jeu.R.debout(); }
    }
    // marche : on compte les alertes sans se battre
    const marche = async (points, nom) => { let vues = new Set(), pas = 0; place(...points[0]); pilote.x = pilote.z = 0; for (let i = 0; i < 40; i++) jeu.maj(0.05); for (const [x, z] of points.slice(1)) { for (let i = 0; i < 400 && vers(x, z) > 1.2; i++) { const ox = J.x, oz = J.z; J.pv = pvM(); jeu.maj(0.05); pas += Math.hypot(J.x - ox, J.z - oz); for (const q of betes) if (!q.mort && q.etat === 'chasse' && !vues.has(q)) { vues.add(q); if (nom === 'grand-route') console.log(`> ALERTE ${q.type} en ${q.x | 0},${q.z | 0} (née en ${q.x0 | 0},${q.z0 | 0}), héros en ${J.x | 0},${J.z | 0}`); } } if (Math.hypot(x - J.x, z - J.z) > 1.3) place(x, z); await attendre(0); } console.log(`> ${nom} : ${pas | 0} pas, ${vues.size} bête(s) alertée(s), ${betes.length} présentes à la fin`); return vues.size; };
    const route = W.routes[0].l.slice(100, 190); if (await marche(route, 'grand-route') > 0) bon = false;
    if (await marche(Array.from({ length: 80 }, (_, i) => [7000 + i * 15, 6200 + (i % 9) * 4]), 'landes, hors des routes') < 2) bon = false; return bon;
  }, +(process.argv[2] ?? 4));
  console.log(ok && !erreurs ? 'ok' : 'FAUX'); process.exitCode = ok && !erreurs ? 0 : 1; await b.close();
})();

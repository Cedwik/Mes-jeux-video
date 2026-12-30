// Tâches du jour, renom et remises ; jour, nuit et temps qu'il fait.
// Usage, serveur lancé à la racine du dépôt : node renom.cjs [dossier pour les images]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), D = process.argv[2]; let faux = 0;
  await Promise.all([['ordinateur', { viewport: { width: 1280, height: 720 } }], ['telephone', { viewport: { width: 420, height: 760 }, hasTouch: true, isMobile: true }]].map(async ([nom, o]) => {
    const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); const test = (n, v, d = '') => { if (!v) faux++; console.log(`${v ? 'ok  ' : 'FAUX'} ${nom} : ${n} ${d}`); }, photo = async n => { if (D) await p.screenshot({ path: `${D}/${n}-${nom}.png` }); };
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
    await p.evaluate(async () => {
      jeu.horloge.arret = true; jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); const { J, M, W } = jeu, VS = await import('/grandcorne/sites-vue.js'); window.av = s => { for (let t = 0; t < s; t += 1 / 30) jeu.maj(1 / 30); }; window.poser = (x, z) => { [J.x, J.z] = W.pied(x, z); J.y = M.sol(J.x, J.z); J.combat = 0; };
      window.voir = (d = 13, pente = 0.3, a = 0.9) => { for (let i = 0; i < 80; i++) { VS.animerSites(J.x, J.z, 1, true); jeu.VL.suivre(J.x, J.z, true); } document.getElementById('annonce').style.display = 'none'; for (let i = 0; i < 60; i++) jeu.veillerCiel(0.3); Object.assign(jeu.V.vue, { angle: a, dist: d, pente }); jeu.V.recaler(); jeu.V.placerCamera(J, 0.02, 0); jeu.afficher(0.02); jeu.V.dessiner(0.02, 1); };
      jeu.E.niveau = 8; for (const r of jeu.Y.RELAIS.slice(0, 5)) jeu.landes.relais.push(r.id); jeu.landes.taches = null;
    });
    const r = await p.evaluate(async () => {
      const { N, Y, E, J, W, K } = jeu, F = {}, t = N.taches(), l = Object.entries(t); F.neuf = l.length === 9; F.fixe = JSON.stringify(t) === JSON.stringify(N.taches()); F.genres = [...new Set(l.map(([, t]) => t.g))].length === 3;
      const d = Y.RELAIS[0]; poser(d.x - 3.2, d.z + 5); av(0.3); F.panneau = jeu.proche?.verbe() === 'Lire le panneau';
      for (const [k, x] of l) { N.accepter(k); if (x.g === 'tuer') { let q; for (let i = 0; !q; i++) { const X = (i * 397) % 9600, Z = (i * 811) % 9600; if (W.region(X, Z).id === x.r) q = { x: X, z: Z }; } for (let i = 0; i < 6; i++) N.tuee({ type: x.b, x: q.x, z: q.z }); } else { const q = N.lieu(x); poser(q.x + 3, q.z + 3); av(0.2); } if (x.e !== 2) F['tâche ' + k + ' ' + x.g] = false; }
      F.refus = !N.payer('rien0'); const g = E.glands, n0 = N.points('drudar'), x0 = E.xp; for (const [k] of l) N.payer(k); F.payees = E.glands === g + 9 * 16 && N.points('drudar') === n0 + 225 && E.xp > x0 && !N.payer(l[0][0]);
      F.connu = N.rang('drudar') === 1; const a = K.etal('galet')[0].prix, s = E.sac.length; N.gagner('drudar', 2000); F.remise = N.remise('galet') === 0.2 && K.etal('galet')[0].prix < a; F.cadeaux = E.sac.length === s + 2;
      const h = jeu.landes.taches.j; jeu.landes.taches.j = h - 1; const v = Object.values(N.taches()); F.lendemain = v.every(t => t.e === 0) && jeu.landes.taches.j === h; return F;
    }); for (const k in r) test(k, r[k]);
    const c = await p.evaluate(() => { const { CIEL } = jeu, tout = {}; for (const r of jeu.W.REGIONS) for (let i = 0; i < 400; i++) { const k = CIEL.tempsQuIlFait(r.id, i * 300); (tout[r.id] ??= {})[k] = (tout[r.id][k] || 0) + 1; } return { midi: CIEL.nuitA(12), minuit: CIEL.nuitA(0), soir: CIEL.aubeA(20.4), clair: Object.values(tout).every(t => t.clair > 120), neige: !!tout.cimes.neige && !tout.lac.neige }; }); test('jour et nuit', c.midi === 0 && c.minuit === 1 && c.soir === 1); test('temps varié selon le pays', c.clair && c.neige);
    test('l\'heure avance', await p.evaluate(() => { const a = jeu.landes.heure; av(2); return Math.abs(jeu.landes.heure - a - 2) < 0.1; }));
    if (D) {
      for (const [n, h, m, x] of [['jour', 12, 'clair', 0], ['couchant', 20.4, 'clair', 0], ['nuit', 0, 'clair', 0], ['pluie', 14, 'pluie', 1], ['brume', 9, 'brume', 1]]) { await p.evaluate(([h, m, x]) => { jeu.landes.heure = h * 60; jeu.landes.meteo = m; const d = jeu.Y.RELAIS[0]; if (x) poser(2250, 5000); else poser(d.x - 2, d.z + 6); av(0.2); voir(); }, [h, m, x]); await photo('ciel-' + n); }
      await p.evaluate(() => { jeu.landes.meteo = 'neige'; jeu.landes.heure = 12 * 60; poser(6600, 800); av(0.2); voir(); }); await photo('ciel-neige');
      await p.evaluate(() => { delete jeu.landes.meteo; jeu.N.accepter('drudar0'); jeu.N.accepter('drudar1'); jeu.N.ouvrir('drudar'); }); await photo('panneau'); await p.evaluate(() => { jeu.U.fermerCarnet(); jeu.U.ouvrirCarnet(0); const t = [...document.querySelectorAll('#page h3')].find(e => /Tâches/.test(e.textContent)); t.scrollIntoView(); }); await photo('taches');
    }
  }));
  await b.close(); console.log(faux ? `${faux} faux` : 'ok'); process.exit(faux ? 1 : 0);
})();

// Ouvrir, cueillir, fouiller : la barre se remplit, et s'arrête si l'on bouge, saute, frappe ou reçoit un coup.
// Usage, serveur lancé à la racine du dépôt : node gestes.cjs [dossier pour les images]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let faux = 0;
  for (const [nom, o] of [['ordinateur', { viewport: { width: 1280, height: 720 } }], ['telephone', { viewport: { width: 420, height: 760 }, hasTouch: true, isMobile: true }]]) {
    const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); p.on('console', m => { if (m.text().startsWith('>')) { console.log(m.text()); if (m.text().startsWith('> FAUX')) faux++; } });
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
    await p.evaluate(async () => {
      jeu.horloge.arret = true; jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); const { J, M, W, V, pilote } = jeu, { LIEUX } = await import('/grandcorne/lieux.js'), VS = await import('/grandcorne/sites-vue.js'), test = (n, v, d = '') => console.log(`> ${v ? 'ok  ' : 'FAUX'} ${n} ${d}`), avance = s => { for (let t = 0; t < s; t += 1 / 30) jeu.maj(1 / 30); };
      const l = LIEUX.filter(p => p.coffre && p.type !== 'camp').sort((a, b) => a.x - b.x)[0], [x, z] = l.coffre, pris = () => jeu.landes.coffres.length, venir = () => { pilote.actif = true; pilote.x = pilote.z = 0; for (let a = 0; a < 6.3; a += 0.5) { [J.x, J.z] = W.pied(x + Math.sin(a) * 1.9, z + Math.cos(a) * 1.9); J.y = M.sol(J.x, J.z); Object.assign(J, { combat: 0, air: null, repit: 0, veutSauter: 0 }); for (const b of jeu.betes) b.etourdi = 99; avance(0.6); if (jeu.proche?.verbe() === 'Ouvrir le coffre') return true; } return false; }; const n = pris();
      test('au coffre', venir(), l.type); jeu.geste(); avance(1); test('la barre avance', !!J.geste && pris() === n); pilote.x = 1; avance(0.2); pilote.x = 0; test('bouger arrête', !J.geste && pris() === n);
      venir(); jeu.geste(); avance(1); J.repit = 0; J.sauf = 0; jeu.subir(5, null); avance(0.1); test('un coup reçu arrête', !J.geste && pris() === n);
      venir(); jeu.geste(); avance(0.5); jeu.sauter(); avance(0.1); test('sauter arrête', !J.geste && pris() === n); avance(1);
      venir(); jeu.geste(); avance(0.5); pilote.tape = true; avance(0.1); pilote.tape = false; test('frapper arrête', !J.geste && pris() === n);
      venir(); jeu.geste(); avance(1.4); for (let i = 0; i < 40; i++) { VS.animerSites(J.x, J.z, 1, true); jeu.VL.suivre(J.x, J.z, true); } V.vue.dist = 11; V.recaler(); V.placerCamera(J, 0.02, 0); jeu.afficher(0.02); V.dessiner(0.02, 1);
    });
    if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/geste-${nom}.png` });
    await p.evaluate(() => { const n = jeu.landes.coffres.length; for (let i = 0; i < 45; i++) jeu.maj(1 / 30); console.log(jeu.landes.coffres.length === n + 1 ? '> ok   sans bouger, le coffre s\'ouvre' : '> FAUX le coffre reste fermé'); });
  }
  await b.close(); console.log(faux ? `${faux} faux` : 'ok'); process.exit(faux ? 1 : 0);
})();

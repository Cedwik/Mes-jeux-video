// S'asseoir : la vie remonte plus vite, et l'on se relève si l'on bouge, si l'on saute, si l'on frappe ou si l'on est touché.
// Usage, serveur lancé à la racine du dépôt : node assis.cjs [dossier pour les images]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let faux = 0;
  for (const [nom, o] of [['ordinateur', { viewport: { width: 1280, height: 720 } }], ['telephone', { viewport: { width: 420, height: 760 }, hasTouch: true, isMobile: true }]]) {
    const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); const test = (n, v, d = '') => { if (!v) faux++; console.log(`${v ? 'ok  ' : 'FAUX'} ${n} ${d}`); };
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
    await p.evaluate(async () => { jeu.horloge.arret = true; jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); jeu.E.niveau = 10; const { J, M, W } = jeu, VS = await import('/grandcorne/sites-vue.js'); [J.x, J.z] = W.pied(300, 5480); J.y = M.sol(J.x, J.z); window.av = s => { for (let t = 0; t < s; t += 1 / 30) jeu.maj(1 / 30); }; av(0.5); for (let i = 0; i < 80; i++) { VS.animerSites(J.x, J.z, 1, true); jeu.VL.suivre(J.x, J.z, true); } document.getElementById('annonce').style.display = 'none'; jeu.afficher(0.02); });
    if (nom === 'ordinateur') await p.keyboard.press('x'); else await p.locator('.act.assis').tap(); test(`${nom} : assis`, await p.evaluate(() => !!jeu.J.assis));
    const t = await p.evaluate(() => { const { J } = jeu; J.pv = 1; J.jauge.taureau = 0; let t = 0; while (J.pv < jeu.pvMax() - 0.5 && t < 60) { jeu.maj(1 / 30); t += 1 / 30; } return t; }); test('vie pleine, assis', t > 8 && t < 14, `${t.toFixed(0)} s`);
    for (const f of ['taureau', 'ours', 'lynx']) { await p.evaluate(f => { const { J, V } = jeu; if (J.forme !== f) jeu.changer(f); J.combat = 0; av(1); if (!J.assis) jeu.asseoir(); av(0.6); Object.assign(V.vue, { angle: J.dir + 0.8, dist: 9, pente: 0.35 }); V.recaler(); V.placerCamera(J, 0.02, 0); jeu.afficher(0.02); V.dessiner(0.02, 1); }, f); if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/assis-${nom}-${f}.png` }); }
    for (const [n, f] of [['bouger', () => { jeu.pilote.actif = true; jeu.pilote.x = 1; av(0.1); jeu.pilote.x = 0; }], ['sauter', () => { jeu.sauter(); av(0.1); }], ['frapper', () => { jeu.attaquer(); av(0.1); }], ['un coup reçu', () => { jeu.J.repit = 0; jeu.J.sauf = 0; jeu.subir(4, null); av(0.1); }]]) { const avant = await p.evaluate(() => { av(1.5); jeu.J.combat = 0; jeu.J.assis = 0; jeu.asseoir(); av(0.3); return !!jeu.J.assis; }); await p.evaluate(f); test(`${n} relève`, avant && !(await p.evaluate(() => jeu.J.assis))); }
    test('impossible en combat', await p.evaluate(() => { jeu.J.combat = 5; jeu.asseoir(); return !jeu.J.assis; }));
  }
  await b.close(); console.log(faux ? `${faux} faux` : 'ok'); process.exit(faux ? 1 : 0);
})();

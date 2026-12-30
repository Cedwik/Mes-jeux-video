// Voyager : forme de cerf, caravane d'un relais à l'autre, galet du retour, repos qui double l'expérience des bêtes.
// Usage, serveur lancé à la racine du dépôt : node caravane.cjs [dossier pour les images]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let faux = 0; const D = process.argv[2];
  for (const [nom, o] of [['ordinateur', { viewport: { width: 1280, height: 720 } }], ['telephone', { viewport: { width: 420, height: 760 }, hasTouch: true, isMobile: true }]]) {
    const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); const test = (n, v, d = '') => { if (!v) faux++; console.log(`${v ? 'ok  ' : 'FAUX'} ${nom} : ${n} ${d}`); };
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
    await p.evaluate(async () => {
      jeu.horloge.arret = true; jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); const { J, M, W, E } = jeu, VS = await import('/grandcorne/sites-vue.js'); window.av = s => { for (let t = 0; t < s; t += 1 / 30) jeu.maj(1 / 30); }; window.dort = ms => new Promise(r => setTimeout(r, ms));
      window.poser = (x, z) => { [J.x, J.z] = W.pied(x, z); J.y = M.sol(J.x, J.z); J.combat = 0; av(0.5); }; window.voir = () => { for (let i = 0; i < 80; i++) { VS.animerSites(J.x, J.z, 1, true); jeu.VL.suivre(J.x, J.z, true); } document.getElementById('annonce').style.display = 'none'; Object.assign(jeu.V.vue, { angle: J.dir + 0.9, dist: 10, pente: 0.3 }); jeu.V.recaler(); jeu.V.placerCamera(J, 0.02, 0); jeu.afficher(0.02); jeu.V.dessiner(0.02, 1); };
      jeu.E.niveau = 5; poser(300, 5480);
    });
    // Le cerf
    test('pas de cerf au niveau 5', await p.evaluate(() => { jeu.changer('cerf'); return jeu.J.forme === 'taureau'; }));
    await p.evaluate(() => { jeu.E.niveau = 8; av(0.2); jeu.afficher(0.02); }); if (nom === 'ordinateur') await p.keyboard.press('g'); else await p.locator('.act.cerf').tap();
    test('forme de cerf', await p.evaluate(() => jeu.J.forme === 'cerf'));
    const v = await p.evaluate(() => { const { J, pilote } = jeu, court = () => { poser(300, 5480); const x = J.x, z = J.z; pilote.actif = true; pilote.x = 1; pilote.z = 0; let m = 0; for (let i = 0; i < 60; i++) { jeu.maj(1 / 30); m = Math.max(m, J.vitesse); } pilote.x = 0; pilote.actif = false; return Math.hypot(J.x - x, J.z - z) / 2; }; const c = court(); jeu.changer('taureau'); av(0.5); const t = court(); jeu.changer('cerf'); av(0.5); return [c, t]; }); test('deux fois plus rapide', v[0] / v[1] > 1.6, v.map(x => x.toFixed(1)).join(' contre '));
    await p.evaluate(() => voir()); if (D) await p.screenshot({ path: `${D}/cerf-${nom}.png` });
    test('un coup reçu rend la forme', await p.evaluate(() => { jeu.J.repit = jeu.J.sauf = 0; jeu.subir(3, null); return jeu.J.forme === 'taureau'; }));
    test('pas de cerf en combat', await p.evaluate(() => { jeu.J.rep = 0; jeu.J.combat = 5; jeu.changer('cerf'); const r = jeu.J.forme; jeu.J.combat = 0; return r === 'taureau'; }));
    test('frapper rend la forme', await p.evaluate(() => { av(6); jeu.J.combat = 0; jeu.changer('cerf'); const a = jeu.J.forme; av(0.4); jeu.attaquer(); return a === 'cerf' && jeu.J.forme === 'taureau'; }));
    // La caravane
    const r = await p.evaluate(async () => { const { Y, E, J } = jeu, [dr, ha] = Y.RELAIS; poser(dr.x + 2.2, dr.z + 1); av(1); const seul = Y.connu(dr) && !Y.connu(ha), refus = !Y.partir(ha); poser(ha.x + 2, ha.z + 2); av(1); E.glands = 1; const pauvre = !Y.partir(dr); E.glands = 50; const prix = Y.prix(dr), parti = Y.partir(dr); await dort(900); av(0.2); return { seul, refus, pauvre, parti, prix, reste: E.glands, d: Math.hypot(J.x - dr.x, J.z - dr.z) }; });
    test('relais inconnu refusé', r.seul && r.refus); test('sans glands, pas de départ', r.pauvre); test('la caravane dépose et se paie', r.parti && r.reste === 50 - r.prix && r.d < 12, JSON.stringify(r));
    await p.evaluate(() => { const d = jeu.Y.RELAIS[0]; poser(d.x + 2.2, d.z + 1); av(0.3); jeu.afficher(0.02); jeu.agir(); }); await p.waitForTimeout(700); test('le puits ouvre le choix', await p.evaluate(() => /Halrouh/.test(document.body.innerText)));
    if (D) { await p.evaluate(() => voir()); await p.screenshot({ path: `${D}/caravane-${nom}.png` }); }
    await p.locator('button:visible', { hasText: 'Rester ici' }).click(); await p.waitForTimeout(300);
    // Le galet
    const g = await p.evaluate(async () => { const { Y, J } = jeu, h = Y.RELAIS.filter(r => !r.village).at(-1); // sur la route, sans bête
      jeu.landes.halte = h.id; poser(300, 5480); jeu.Y.rentrer(); av(2); const enCours = !!J.geste; J.x += 1; av(0.2); const coupe = !J.geste && !Y.attente(); av(1); Y.rentrer(); av(7); await dort(900); av(0.2); const d = Math.hypot(J.x - h.x, J.z - h.z), att = Y.attente(); Y.rentrer(); return { enCours, coupe, d, att, refuse: !J.geste }; });
    test('galet interrompu si on bouge', g.enCours && g.coupe); test('galet ramène au feu', g.d < 12 && g.att > 5e5 && g.refuse, JSON.stringify(g));
    // Le repos
    const q = await p.evaluate(() => { const { Y } = jeu, L = jeu.landes; L.repos = 0; av(60); const minute = L.repos; L.repos = 0.1; const n = Y.repose(10), apres = L.repos; L.repos = 0; const rien = Y.repose(10); L.repos = 5; av(0.1); const max = L.repos; L.repos = 0.32; return { minute, n, apres, rien, max }; });
    test('repos', q.minute > 0.012 && q.minute < 0.03 && q.n === 10 && q.apres < 0.1 && q.rien === 0 && q.max <= 0.5, JSON.stringify(q));
    if (D) for (const [k, i] of [['druide', 2], ['sac', 3], ['carte', 4]]) { await p.evaluate(i => jeu.U.ouvrirCarnet(i), i); await p.waitForTimeout(300); await p.screenshot({ path: `${D}/${k}-${nom}.png` }); await p.evaluate(() => jeu.U.fermerCarnet()); }
  }
  await b.close(); console.log(faux ? `${faux} faux` : 'ok'); process.exit(faux ? 1 : 0);
})();

// Tomber, marcher en esprit, reprendre corps ou renaître ; usure et réparation ; étals, rachat, sacs, coffre.
// Usage, serveur lancé à la racine du dépôt : node commerce.cjs [dossier pour les images]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), D = process.argv[2]; let faux = 0;
  await Promise.all([['ordinateur', { viewport: { width: 1280, height: 720 } }], ['telephone', { viewport: { width: 420, height: 760 }, hasTouch: true, isMobile: true }]].map(async ([nom, o]) => {
    const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); const test = (n, v, d = '') => { if (!v) faux++; console.log(`${v ? 'ok  ' : 'FAUX'} ${nom} : ${n} ${d}`); };
    const ouvrir = async () => {
      await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
      await p.evaluate(async () => {
        jeu.horloge.arret = true; jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); const { J, M, W } = jeu, VS = await import('/grandcorne/sites-vue.js'); window.av = s => { for (let t = 0; t < s; t += 1 / 30) jeu.maj(1 / 30); }; window.poser = (x, z) => { [J.x, J.z] = W.pied(x, z); J.y = M.sol(J.x, J.z); };
        window.voir = (d = 9) => { for (let i = 0; i < 80; i++) { VS.animerSites(J.x, J.z, 1, true); jeu.VL.suivre(J.x, J.z, true); } document.getElementById('annonce').style.display = 'none'; Object.assign(jeu.V.vue, { angle: J.dir + 0.9, dist: d, pente: 0.4 }); jeu.V.recaler(); jeu.V.placerCamera(J, 0.02, 0); jeu.afficher(0.02); jeu.V.dessiner(0.02, 1); };
      });
    };
    const photo = async n => { if (D) await p.screenshot({ path: `${D}/${n}-${nom}.png` }); };
    await ouvrir();
    // Tomber, puis marcher en esprit
    const a = await p.evaluate(() => { const { J, R, E } = jeu; E.niveau = 8; poser(300, 5480); av(0.5); const x = J.x, z = J.z; J.repit = J.sauf = 0; jeu.subir(1e5, null); av(4); const l = jeu.landes, u = R.usure(E.porte.cape); jeu.attaquer(); jeu.lancer(0); jeu.changer('ours'); const calme = J.rep === 0 && J.forme === 'taureau'; const pv = J.pv; jeu.subir(50, null); av(0.2); const x1 = J.x, z1 = J.z; return { esprit: J.esprit, corps: Math.hypot(l.corps.x - x, l.corps.z - z), loin: Math.hypot(J.x - x, J.z - z), u, calme, sain: J.pv >= pv, relais: jeu.Y.RELAIS.some(r => Math.hypot(r.x - x1, r.z - z1) < 14), proche: jeu.proche?.verbe() }; });
    test('l\'esprit se lève au feu', a.esprit && a.corps < 0.5 && a.relais && a.proche === 'Renaître ici', JSON.stringify(a)); test('un esprit ne frappe pas et n\'est pas frappé', a.calme && a.sain); test('tomber use de 10 %', Math.abs(a.u - 0.1) < 0.012, a.u);
    await ouvrir(); test('encore en esprit après rechargement', await p.evaluate(() => !!jeu.J.esprit && !!jeu.landes.corps));
    const v = await p.evaluate(() => { const { J, pilote } = jeu; const l = jeu.landes.corps; poser(l.x + 40, l.z); const x = J.x; pilote.actif = true; pilote.x = -1; av(2); pilote.x = 0; pilote.actif = false; return Math.abs(J.x - x) / 2; }); test('l\'esprit court', v > 7, v.toFixed(1));
    await p.evaluate(() => { const l = jeu.landes.corps; poser(l.x + 2, l.z + 1); av(0.3); jeu.J.dir = 2; voir(); }); await photo('esprit');
    const r = await p.evaluate(() => { const v = jeu.proche?.verbe(); jeu.agir(); return { v, esprit: jeu.J.esprit, part: jeu.J.pv / jeu.pvMax(), corps: jeu.landes.corps, cache: jeu.J.cache }; }); test('reprendre corps', r.v === 'Reprendre corps' && !r.esprit && !r.corps && r.part > 0.55 && r.part < 0.7 && r.cache > 3, JSON.stringify(r));
    // Renaître
    await p.evaluate(() => { const { J } = jeu; av(1); J.repit = J.sauf = 0; J.combat = 0; jeu.subir(1e5, null); av(4); jeu.agir(); }); await p.locator('#dialogue button', { hasText: 'Renaître ici' }).click(); await p.waitForTimeout(200);
    const n = await p.evaluate(() => ({ e: jeu.J.esprit, u: jeu.R.usure(jeu.E.porte.cape), pv: jeu.J.pv === jeu.pvMax() })); test('renaître use d\'un quart de plus', !n.e && n.pv && n.u > 0.43 && n.u < 0.48, JSON.stringify(n));
    test('hors d\'usage, l\'objet ne donne plus rien', await p.evaluate(() => { const { E, R } = jeu, id = '~1.cape.-.8.77'; E.sac.push(id); jeu.porter(id); const a = jeu.pvMax(); R.user(1, id); const z = jeu.pvMax(); E.glands = 500; const ok = R.reparer(id); return a > z && ok && jeu.pvMax() === a; }));
    // Commerce
    const k = await p.evaluate(() => { const { E, K, R } = jeu, F = {}; E.glands = 1000; const l = K.etal('galet'); F.meme = JSON.stringify(l) === JSON.stringify(K.etal('galet')); const g = E.glands; F.achat = K.acheter('galet', 0) && E.glands === g - l[0].prix && E.sac.includes(l[0].id) && !K.acheter('galet', 0); F.perte = Object.keys({ galet: 1, nenuphar: 1, fougere: 1, suie: 1 }).every(q => K.etal(q).every(o => K.revente(o.id) < o.prix)); const h = E.glands; F.vente = K.vendre(l[0].id) && E.glands === h + K.revente(l[0].id) && !E.sac.includes(l[0].id); F.rachat = K.racheter(0) && E.glands === h && E.sac.includes(l[0].id); F.porte = !K.vendre(E.porte.cape); F.range = K.ranger(l[0].id) && !E.sac.includes(l[0].id) && jeu.landes.coffre.length === 1; F.rendu = K.reprendre(l[0].id) && jeu.landes.coffre.length === 0; F.sac = K.places() === 24 && K.agrandir() && K.places() === 32; for (let i = 0; E.sac.length < 60; i++) E.sac.push(`~0.cape.-.5.${i}`); F.plein = !K.acheter('galet', 1); E.sac = E.sac.filter(s => !/^~0\.cape\.-\.5\./.test(s)); E.glands = 0; F.pauvre = !K.acheter('galet', 1); E.glands = 300; R.user(0.3); return F; });
    for (const q in k) test('commerce, ' + q, k[q]);
    await p.evaluate(async () => { const { GENS } = await import('/grandcorne/sites.js'), g = GENS.galet; poser(g.x + Math.sin(g.dir) * 1.8, g.z + Math.cos(g.dir) * 1.8); av(0.3); voir(); jeu.K.ouvrir('galet'); }); await photo('etal'); for (const t of ['Vendre', 'Réparer', 'Coffre']) { await p.locator('#onglets button', { hasText: t }).click(); await p.waitForTimeout(150); await photo(t.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase()); }
    await p.locator('#onglets button', { hasText: 'Réparer' }).click(); await p.locator('#page button').first().click(); test('le bouton répare tout', await p.evaluate(() => jeu.R.prixTout() === 0 && jeu.E.glands < 300));
    await p.locator('#fermer').click(); test('le carnet revient', await p.evaluate(() => { jeu.U.ouvrirCarnet(0); const t = document.getElementById('onglets').innerText; jeu.U.fermerCarnet(); return /Talents/.test(t); }));
    await p.evaluate(() => { jeu.sauver(); }); await ouvrir(); test('sac et glands gardés', await p.evaluate(() => jeu.K.places() === 32 && jeu.E.glands > 0));
  }));
  await b.close(); console.log(faux ? `${faux} faux` : 'ok'); process.exit(faux ? 1 : 0);
})();

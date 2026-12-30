// Vérifie qu'un clic (ou un toucher) sur un personnage ouvre son dialogue, de près comme de loin, sans attaquer ni tourner la vue.
// Usage, serveur lancé à la racine du dépôt : node parler.cjs [dossier pour les images]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let faux = 0; const test = (n, v, d = '') => { if (!v) faux++; console.log(`${v ? 'ok  ' : 'FAUX'} ${n} ${d}`); };
  for (const [nom, o] of [['souris', { viewport: { width: 1280, height: 720 } }], ['doigt', { viewport: { width: 420, height: 760 }, hasTouch: true, isMobile: true }]]) for (const monde of ['landes', 'vallée']) {
    const c = await b.newContext(o), p = await c.newPage(); p.on('console', m => m.text().startsWith('>') && console.log(m.text())); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); });
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
    await p.evaluate(async m => {
      jeu.horloge.arret = true; const { J, M, V, W, U } = jeu; if (m === 'landes') { jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); } else { jeu.commencerPartie(null); jeu.finirReve(); }
      const VS = await import('/grandcorne/sites-vue.js'); window.L = m === 'landes'; window.coups = 0; const S = window.S = {};
      S.tour = (n = 1) => { for (let i = 0; i < n; i++) { const r = J.rep; jeu.maj(1 / 30); if (J.rep > r) coups++; } };
      S.poser = (g, d, a, vue) => { const x = g.x + Math.sin(a) * d, z = g.z + Math.cos(a) * d; [J.x, J.z] = L ? W.pied(x, z) : [x, z]; J.y = M.sol(J.x, J.z); Object.assign(J, { combat: 0, air: null, repit: 99, vitesse: 0 }); for (const b of jeu.betes) b.etourdi = 99; V.vue.angle = vue; V.vue.pente = 0.5; V.vue.dist = 13; S.tour(6); if (L) for (let i = 0; i < 40; i++) { VS.animerSites(J.x, J.z, 1, true); jeu.VL.suivre(J.x, J.z, true); } V.recaler(); V.placerCamera(J, 0.02, 0); jeu.afficher(0.02); V.dessiner(0.02, 1); };
      S.point = g => { const m = jeu.gens.find(q => q.id === g.id).m, [x, y] = V.ecran(g.x, m.racine.position.y + m.haut * 0.55, g.z); return [x, y]; };
      S.clos = async () => { for (let i = 0; i < 30 && U.enDialogue(); i++) { const l = document.getElementById('d-choix').children; l[l.length - 1].click(); await new Promise(r => setTimeout(r, 8)); } return !U.enDialogue(); };
    }, monde);
    await p.waitForTimeout(700); await p.evaluate(() => S.clos());
    const taper = async (x, y) => nom === 'doigt' ? p.touchscreen.tap(x, y) : p.mouse.click(x, y, { delay: 60 });
    const etat = () => p.evaluate(() => ({ dit: jeu.U.enDialogue(), qui: document.getElementById('d-nom')?.textContent || '', coups, angle: jeu.V.vue.angle }));
    for (const id of await p.evaluate(() => jeu.gens.map(g => g.id))) for (const loin of [2, 9]) {
      const pt = await p.evaluate(([id, d]) => { const g = jeu.gens.find(g => g.id === id); let r; for (let k = 0; k < 9; k++) { const a = g.dir + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.7; S.poser(g, d, a, a + 0.5); const e = Math.hypot(jeu.J.x - g.x, jeu.J.z - g.z); r = S.point(g); const el = document.elementFromPoint(...r); if (Math.abs(e - d) < 1 && el?.id === 'scene' && jeu.sousPointeur(...r)?.id === id) break; } window.coups = 0; if (jeu.sousPointeur(...r)?.id !== id) console.log('> mal placé', id, d, r.map(Math.round), jeu.J.combat, jeu.bloque?.()); return r; }, [id, loin]);
      if (process.argv[2] && id === 'sorbier' && loin === 9) { if (nom === 'souris') await p.mouse.move(...pt); await p.screenshot({ path: `${process.argv[2]}/parler-${nom}-${monde}.png` }); }
      const a0 = (await etat()).angle; await taper(...pt); await p.waitForTimeout(170); const t = await p.evaluate(() => { let i = 0; for (; i < 390 && !jeu.U.enDialogue(); i++) S.tour(); return i / 30; }); await p.waitForTimeout(350); const e = await etat();
      test(`${nom}, ${monde}, ${id} à ${loin} pas`, e.dit && !e.coups && Math.abs(e.angle - a0) < 1e-6, `${t.toFixed(1)} s, ${e.qui}, ${e.coups} coup`); if (!await p.evaluate(() => S.clos())) test('refermer ' + id, false);
    }
    if (nom === 'souris') { // à côté d'eux, le clic frappe toujours ; en glissant depuis eux, la vue tourne
      const g = await p.evaluate(() => { const g = jeu.gens[0]; S.poser(g, 6, g.dir, g.dir + 0.5); coups = 0; return S.point(g); }); await p.mouse.move(...g); test('curseur', await p.evaluate(() => document.getElementById('scene').style.cursor === 'pointer')); const a = (await etat()).angle;
      await p.mouse.down(); await p.mouse.move(g[0] + 90, g[1], { steps: 5 }); await p.mouse.up(); await p.evaluate(() => S.tour(90)); let e = await etat(); test('glisser depuis la personne', !e.dit && e.angle !== a && !e.coups);
      await p.mouse.click(300, 600); await p.evaluate(() => S.tour(20)); e = await etat(); test('clic ailleurs', !e.dit && e.coups > 0, `${e.coups} coup`);
    }
    await c.close();
  }
  await b.close(); console.log(faux ? `${faux} faux` : 'ok'); process.exit(faux ? 1 : 0);
})();

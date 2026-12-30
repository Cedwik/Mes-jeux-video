// Vérifie les arbres de talents (paliers, talents à finir d'abord, points rendus aux vieilles parties), les sorts de niveau 10, les rangs, la vie et la sève qui remontent, et le rythme des niveaux.
// Usage, serveur lancé à la racine du dépôt : node talents.cjs [dossier pour les images]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let faux = 0;
  for (const [nom, o] of [['ordinateur', { viewport: { width: 1280, height: 720 } }], ['telephone', { viewport: { width: 420, height: 760 }, hasTouch: true, isMobile: true }]]) {
    const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); p.on('console', m => { if (m.text().startsWith('>')) { console.log(m.text()); if (m.text().startsWith('> FAUX')) faux++; } });
    await p.addInitScript(() => { if (!localStorage.getItem('grandcorne-landes')) localStorage.setItem('grandcorne-landes', JSON.stringify({ heros: { niveau: 9, xp: 12, points: 2, talents: { seve1: 2, seve3: 1, griffe1: 2 }, sac: ['baton1', 'cape1', 'talisman1'], porte: { baton: 'baton1', cape: 'cape1', talisman: 'talisman1' }, baies: 3, crocs: 0, glands: 0 } })); });
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
    await p.evaluate(async () => {
      jeu.horloge.arret = true; jeu.commencerLandes(); jeu.E.formes = 3; const { J, M, W, betes, pilote } = jeu, E = jeu.E, D = await import('/grandcorne/donnees.js'), { TALENTS, ferme } = await import('/grandcorne/talents.js'), test = (n, v, d = '') => console.log(`> ${v ? 'ok  ' : 'FAUX'} ${n} ${d}`), avance = s => { for (let t = 0; t < s; t += 1 / 30) jeu.maj(1 / 30); };
      test('vieille partie : 5 points rendus', E.points === 7 && !Object.keys(E.talents).length, `${E.points} points, niveau ${E.niveau}`);
      for (const a of TALENTS) { // on remplit chaque arbre en suivant ses règles, comme un joueur
        E.talents = {}; let n = 0; for (let k = 0; k < 40; k++) { const t = a.l.find(t => (E.talents[t.id] || 0) < t.max && !ferme(E, t.id)); if (!t) break; E.talents[t.id] = (E.talents[t.id] || 0) + 1; n++; } test(`arbre ${a.branche} jouable en entier`, a.l.every(t => E.talents[t.id] === t.max), `${n} points`);
        const cases = a.l.map(t => t.l + '/' + t.c); test('  cases distinctes', new Set(cases).size === cases.length); E.talents = {}; test('  dernier talent fermé au départ', !!ferme(E, a.l.at(-1).id));
      }
      E.talents = {}; const lieu = () => { J.x = 7200.5; J.z = 6300.5; J.y = M.sol(J.x, J.z); J.combat = 0; J.pv = jeu.pvMax(); J.effets = {}; for (const q of betes) { q.etourdi = 99; } }; pilote.actif = true; pilote.x = pilote.z = 0; lieu(); avance(0.3);
      const cible = (d = 2) => { const q = jeu.creer('sanglier', J.x + d, J.z, 9, { enfant: true }); q.pv = q.pvMax = 1e6; q.etourdi = 99; J.dir = Math.PI / 2; J.cible = q; return q; }, oter = q => { q.pv = 0; q.mort = 1; q.m.racine.visible = false; };
      // vie et sève
      lieu(); J.pv = 20; J.jauge.taureau = 0; J.combat = 5; let a = J.pv; J.combat = 5; avance(4); test('en combat, un filet de vie', J.pv > a && J.pv < a + jeu.pvMax() * 0.03, `${(100 * (J.pv - a) / jeu.pvMax()).toFixed(1)} % en 4 s, sève ${J.jauge.taureau.toFixed(0)}`); J.pv = 1; J.combat = 0; J.calme = 0; J.jauge.taureau = 0; let t = 0, ts = 0; while (J.pv < jeu.pvMax() - 0.5 && t < 200) { jeu.maj(1 / 30); t += 1 / 30; if (!ts && J.jauge.taureau > 99) ts = t; } test('au calme, vie pleine doucement', t > 25 && t < 45, `${t.toFixed(0)} s, sève pleine en ${ts.toFixed(0)} s`);
      // rangs et sorts de niveau 10
      const mesure = (forme, i, niv, tal = {}, d = 2) => { lieu(); E.niveau = niv; E.talents = tal; if (J.forme !== forme) jeu.changer(forme); const q = cible(d); J.jauge[forme] = 100; J.rech = {}; J.effets = {}; J.pv = 60; avance(0.3); const pv = J.pv, v = q.pv, e = J.entrain; J.jauge[forme] = 100; jeu.lancer(i); let assomme = q.etourdi; avance(7); const r = { degats: (v - q.pv) / jeu.puissance(), soin: J.pv - pv, entrain: J.entrain - e }; oter(q); return r; };
      const s1 = mesure('ours', 2, 9), s2 = mesure('ours', 2, 10); let S1 = 0, S2 = 0; for (let k = 0; k < 14; k++) { S1 += mesure('ours', 2, 9).degats; S2 += mesure('ours', 2, 20).degats; } test('Secousse, rang 4 plus forte', S2 > S1 * 1.12, `${(S1 / 14).toFixed(2)} puis ${(S2 / 14).toFixed(2)} fois la force`);
      let r = mesure('taureau', 3, 9); test('pas de quatrième sort au niveau 9', !J.rech.menthe); r = mesure('taureau', 3, 10); test('Cercle de menthe soigne', J.rech.menthe > 0 && r.soin > jeu.pvMax() * 0.3, `${Math.round(r.soin)} sur ${jeu.pvMax()}`); r = mesure('ours', 3, 10); test('Miel noir soigne', J.rech.miel > 0 && r.soin > jeu.pvMax() * 0.25, Math.round(r.soin)); r = mesure('lynx', 3, 10, {}, 8); test('Chute du pin touche de loin', r.degats > 0.8 && r.entrain >= 2, `${r.degats.toFixed(2)}, entrain ${r.entrain}`);
      // quelques talents nouveaux
      E.niveau = 10; lieu(); E.talents = { ecorce12: 1 }; if (J.forme !== 'ours') jeu.changer('ours'); let q = cible(); avance(0.4); J.entrain = 5; jeu.finir(); test('Montagne qui marche', J.entrain === 2); avance(1); oter(q); q = cible(); J.entrain = 0; E.talents = { griffe12: 1 }; jeu.blesser(q, 1, { crit: true }); test('Dernier pas', J.entrain === 1); E.talents = {}; oter(q);
      lieu(); E.talents = { ecorce11: 2 }; jeu.sentir('frayeur'); test('Cuir d\'hiver', Math.abs(J.effets.frayeur.t - 3.6) < 0.1); E.talents = {};
      // rythme : bêtes de son niveau pour passer au suivant
      const f = n => Math.round(D.xpPour(n) / (0.5 * 24 * (1 + 0.14 * (n - 1)))); console.log(`>   bêtes pour un niveau, sans quête : ${[4, 7, 10, 13, 16, 19].map(n => `niveau ${n} : ${f(n)}`).join(', ')}`); E.niveau = 6; E.xp = 0; jeu.gagnerXp(100); test('expérience ralentie dans les landes', E.xp === 50);
      E.niveau = 12; E.points = 6; E.talents = { seve7: 3, seve1: 2, seve3: 1, seve4: 1 }; document.getElementById('annonce').style.display = 'none'; if (J.forme !== 'taureau') jeu.changer('taureau'); lieu(); avance(1); jeu.afficher(0.02);
    });
    if (process.argv[2]) { await p.waitForTimeout(300); await p.screenshot({ path: `${process.argv[2]}/jeu-${nom}.png` }); await p.evaluate(() => jeu.U.ouvrirCarnet(1)); await p.waitForTimeout(300); await p.screenshot({ path: `${process.argv[2]}/talents-${nom}.png` }); await p.evaluate(() => { jeu.U.ouvrirCarnet(2); }); await p.waitForTimeout(200); await p.screenshot({ path: `${process.argv[2]}/druide-${nom}.png` }); }
  }
  await b.close(); console.log(faux ? `${faux} faux` : 'ok'); process.exit(faux ? 1 : 0);
})();

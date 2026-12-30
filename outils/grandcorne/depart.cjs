// Vérifie le début du jeu : nouvelle partie dans les grandes landes, niveau 1, premières quêtes, formes apprises, reprises des anciennes parties. Usage : node depart.cjs [pc|tel] [neuf|reprises] [dossier d'images]
const { chromium } = require('playwright'), [, , appareil, partie, dossier] = process.argv;
(async () => {
  const b = await chromium.launch(); let faux = 0;
  await Promise.all([['pc', { viewport: { width: 1600, height: 900 } }], ['tel', { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }]].filter(([n]) => !appareil || n === appareil).map(async ([n, o]) => {
    const p = await b.newPage(o); p.setDefaultTimeout(40000); const test = (t, v, d = '') => { if (!v) faux++; console.log(n, v ? 'ok  ' : 'FAUX', t, d); }, img = k => dossier && p.screenshot({ path: `${dossier}/dep-${n}-${k}.png` });
    p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); const pret = () => p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 });
    const boutons = () => p.evaluate(() => [...document.querySelectorAll('#depart button')].filter(b => !b.hidden).map(b => b.innerText.replace('\n', ' : ')).join(' / '));
    await p.goto('http://localhost:8123/grandcorne/'); await pret(); await p.waitForTimeout(300); await img('accueil'); test('accueil neuf', !(await boutons()).includes('/'), await boutons());
    if (partie !== 'reprises') {
    await p.click('#nouvelle'); await p.waitForTimeout(900); await img('reve'); for (let k = 0; k < 4; k++) { await p.click('#r-suite'); await p.waitForTimeout(200); }
    await p.waitForFunction(() => jeu.landes && !document.getElementById('dialogue').hidden); await p.waitForTimeout(1500); await img('reveil');
    const e = await p.evaluate(() => { const m = jeu.modele().racine; return { niv: jeu.E.niveau, loin: Math.hypot(m.position.x - jeu.J.x, m.position.z - jeu.J.z), vu: m.visible, f: jeu.E.formes, sac: jeu.E.sac.length, x: jeu.J.x | 0, z: jeu.J.z | 0 }; }); test('réveil chez Fougère, niveau 1, héros en place', e.niv === 1 && e.loin < 0.1 && e.vu && e.f === 1 && Math.abs(e.x - 601) < 12, JSON.stringify(e));
    for (let k = 0; k < 3; k++) { await p.click('#d-choix button'); await p.waitForTimeout(150); } await p.waitForTimeout(700); await img('debut'); await p.waitForTimeout(3800); await img('aide');
    // les bêtes autour de la halte, en marchant
    const l = await p.evaluate(async () => { const { J, M, W } = jeu, vues = {}; for (let r = 80; r <= 1250; r += 90) for (let a = 0; a < 6.2; a += 0.9) { [J.x, J.z] = W.pied(601 + Math.cos(a) * r, 5390 + Math.sin(a) * r); J.y = M.sol(J.x, J.z); for (const b of jeu.betes) if (!b.mort) b.etourdi = 9; for (let k = 0; k < 6; k++) { jeu.J.pv = 999; jeu.maj(0.41); } for (const b of jeu.betes) if (W.region(b.x, b.z).id === 'couchant') { const d = Math.hypot(b.x0 - 601, b.z0 - 5390), t = d / 250 | 0; (vues[t] ??= {})[b.type + b.niveau] = 1; } } return vues; });
    if (n === 'pc') console.log(JSON.stringify(l)); test('près de la halte, des bêtes de niveau 1 et aucun loup', Object.keys(l[0] || {}).length > 0 && Object.keys(l[0]).every(k => /^(sanglier|corneille)1$/.test(k))); test('plus loin, niveau 4 ou 5', Object.keys(l[4] || {}).some(k => /[45]$/.test(k)));
    await p.evaluate(() => jeu.sauver()); await p.reload(); await pret(); test('continuer', (await boutons()).startsWith('Continuer : Les grandes landes, niveau 1'), await boutons());
    }
    if (partie !== 'neuf') {
    // une vieille partie arrêtée dans la vallée, au niveau 3, avec l'ours
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('grandcorne', JSON.stringify({ v: 1, etape: 3, niveau: 3, xp: 20, points: 1, talents: {}, arbres: 2, sac: ['baton1', 'cape1', 'talisman1', '~2.cape.-.3.99'], porte: { baton: 'baton1', cape: 'cape1', talisman: 'talisman1' }, baies: 5, glands: 37, fleurs: 2, crocs: 1, tues: 4, tisane: 1, silex: 0, ajonc: 0, sources: [false, false, false], vaincus: [], enigmes: [true, false, false], coffres: [], mots: ['oum', 'vel'], x: 80, z: 120, temps: 900 })); });
    const cle = await p.evaluate(() => Object.keys(localStorage).join()); await p.reload(); await pret(); await img('continuer'); test('partie de la vallée reconnue', (await boutons()).includes('Les grandes landes, niveau 3'), cle + ' ' + await boutons()); await p.click('#continuer'); await p.waitForTimeout(2500); await img('venu');
    const v = await p.evaluate(() => ({ niv: jeu.E.niveau, g: jeu.E.glands, f: jeu.E.formes, m: jeu.E.mots.join(), s: jeu.E.sac.includes('~2.cape.-.3.99'), v1: !!jeu.landes.quetes.v1, u1: jeu.landes.faites.includes('u1') })); test('rien de perdu', v.niv === 3 && v.g === 37 && v.f === 2 && v.m === 'oum,vel' && v.s && v.v1 && v.u1, JSON.stringify(v));
    // la vallée, facultative : on y entre par l'arche, l'histoire y est où on l'avait laissée, et on en revient
    await p.evaluate(() => { jeu.E.niveau = 6; jeu.E.formes = 3; jeu.traverser('vallee'); }); await p.waitForTimeout(1500); await p.waitForFunction(() => window.jeu && !jeu.landes && !document.getElementById('hud').hidden, null, { timeout: 60000 }); await p.waitForTimeout(1200); await img('vallee'); test('vallée gardée', await p.evaluate(() => jeu.E.etape === 3 && jeu.E.niveau === 6 && jeu.E.enigmes[0] && jeu.E.fleurs === 2));
    await p.evaluate(() => { jeu.changer('lynx'); }); test('formes gardées dans la vallée', await p.evaluate(() => jeu.J.forme === 'lynx')); await p.evaluate(() => { jeu.sauver(); }); await p.reload(); await pret(); await p.click('#continuer'); await p.waitForTimeout(1500); test('continuer ramène dans les landes', await p.evaluate(() => !!jeu.landes && jeu.E.niveau === 6 && jeu.E.formes === 3 && !!jeu.landes.quetes.v1));
    // une vieille partie des landes seule (sans formes notées) garde l'ours et le lynx
    await p.reload(); await pret(); // quitter le jeu garde la partie : on la retouche depuis l'accueil
    await p.evaluate(() => { const g = JSON.parse(localStorage.getItem('grandcorne-landes')); delete g.heros.formes; delete g.heros.mots; g.heros.niveau = 9; localStorage.clear(); localStorage.setItem('grandcorne-landes', JSON.stringify(g)); }); await p.reload(); await pret(); await p.click('#continuer'); await p.waitForTimeout(1500); test('ancienne partie des landes', await p.evaluate(() => jeu.E.niveau === 9 && jeu.E.formes === 3 && Array.isArray(jeu.E.mots)));
    // première visite de la vallée depuis les landes
    await p.evaluate(() => jeu.traverser('vallee')); await p.waitForTimeout(1500); await p.waitForFunction(() => window.jeu && !jeu.landes && !document.getElementById('hud').hidden, null, { timeout: 60000 }); await p.waitForFunction(() => !document.getElementById('dialogue').hidden); test('Brindille accueille le visiteur', (await p.innerText('#dialogue')).includes('Brindille')); await img('visite');
    // effacer et recommencer
    await p.reload(); await pret(); await p.click('#nouvelle'); await p.click('#nouvelle'); await p.click('#r-passer'); await p.waitForFunction(() => jeu.landes && !document.getElementById('dialogue').hidden); test('recommencer', await p.evaluate(() => jeu.E.niveau === 1 && jeu.E.formes === 1 && !jeu.landes.faites.length)); }
    await p.close();
  })); console.log(faux ? 'FAUX' : 'ok'); process.exitCode = faux ? 1 : 0; await b.close();
})();

// Vérifie butin, effets et talents : dessins, chaque effet posé puis fini, chaque talent actif, un duel contre chaque bête sauvage, sauvegarde et marchands.
// Usage, serveur lancé à la racine du dépôt : node effets.cjs [niveau du héros]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 700, height: 460 } }); let erreurs = 0;
  p.on('pageerror', e => { erreurs++; console.log('ERREUR', e.stack); }); p.on('console', m => (m.type() === 'error' || m.text().startsWith('>')) && console.log(m.text()));
  const ouvrir = async () => { await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 }); await p.evaluate(() => { jeu.horloge.arret = true; jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); }); };
  await ouvrir();
  const faux = await p.evaluate(async niveau => {
    const [F, D, B, U] = await Promise.all(['effets', 'donnees', 'butin', 'interface'].map(n => import(`/grandcorne/${n}.js`))); const { J, M, betes, pilote, E } = jeu, dt = 1 / 30; let faux = 0;
    const test = (nom, v) => { if (!v) faux++; if (!v) console.log(`> FAUX ${nom}`); }, avance = s => { for (let t = 0; t < s; t += dt) jeu.maj(dt); }, attendre = ms => new Promise(r => setTimeout(r, ms));
    const vider = () => { for (const q of betes.splice(0)) q.m.oublier(); J.effets = {}; J.rech = {}; J.ecorce = J.ombre = 0; J.forme !== 'taureau' && jeu.changer(J.forme); J.repit = 0; pilote.x = pilote.z = 0; pilote.tape = false; }, pvM = () => 92 + 16 * E.niveau;
    const lieu = () => { J.x = 7200.5; J.z = 6300.5; J.y = M.sol(J.x, J.z); J.pv = pvM(); }; pilote.actif = true; E.niveau = niveau; E.points = 0; E.talents = {}; lieu(); avance(0.2);
    // dessins et textes
    for (const [id, e] of Object.entries(F.EFFETS)) { test(`dessin de ${id}`, /^data:image/.test(U.icone(e.icone))); test(`texte de ${id}`, e.texte && e.nom); }
    for (const k of ['cornes', 'sabots', 'gland', 'baton', 'cape', 'talisman']) test('dessin ' + k, /^data:image/.test(U.icone(k)));
    // chaque effet du héros : posé, visible, fini
    for (const [id, e] of Object.entries(F.EFFETS)) if (!e.bete) { vider(); lieu(); const v0 = J.pv = pvM(); jeu.poser(J, id, { mal: 2 }); J.mousse = 20; avance(0.1); jeu.afficher(0.1); test(`${id} visible`, document.querySelectorAll('#effets .effet').length === 1); if (e.duree < 100) { avance(e.duree + 0.3); test(`${id} finit`, !J.effets[id]); } if (e.mal) test(`${id} blesse`, J.pv < v0 + 1); }
    // talents
    const cible = (o = {}) => { vider(); lieu(); const q = jeu.creer('sanglier', J.x, J.z + 1.6, 1, { enfant: true, ...o }); q.pv = q.pvMax = 9999; q.etourdi = 99; J.dir = 0; return q; }, taper = (q, n) => { for (let i = 0; i < n; i++) jeu.blesser(q, 1); };
    let q = cible(); E.talents = { griffe4: 2 }; for (let i = 0; i < 60; i++) jeu.blesser(q, 1, { crit: true }); test('Entaille critique', q.effets.entaille);
    q = cible(); E.talents = { ecorce4: 2 }; J.repit = 0; jeu.subir(5); test('Vieille colère', J.effets.colere?.k === 2);
    q = cible(); E.talents = { ecorce6: 1 }; J.pv = 5; J.repit = 0; jeu.subir(80); test('Vieille souche sauve', !J.mort && J.effets.souche && J.effets.souchelasse); J.pv = 5; J.repit = 0; J.effets.souche = undefined; delete J.effets.souche; jeu.subir(900); test('Vieille souche une fois par minute', J.mort); avance(5); test('réveil', !J.mort && J.esprit); jeu.R.debout();
    q = cible(); E.talents = { ecorce5: 1 }; jeu.changer('ours'); J.jauge.ours = 100; avance(0.5); jeu.lancer(2); avance(0.6); test('Intimidation (secousse)', q.effets.intimide);
    q = cible(); E.talents = { seve5: 2 }; J.jauge.taureau = 100; jeu.poser(J, 'frayeur'); avance(0.4); jeu.lancer(1); test('Floraison lave et couvre', !J.effets.frayeur && J.effets.mousse); const pv = J.pv; J.repit = 0; jeu.subir(5); test('Mousse absorbe', J.pv >= pv);
    q = cible(); E.talents = { seve6: 1 }; J.jauge.taureau = 100; J.pv = 60; avance(0.4); jeu.lancer(2); avance(1.6); test('Pluie engourdit', q.effets.engourdi);
    q = cible(); q.z += 4; E.talents = { seve4: 2 }; const v = jeu.creer('loup', q.x + 1, q.z + 4, 1, { enfant: true }); v.etourdi = 99; J.rep = 0; jeu.attaquer(); avance(0.9); test('Spores posées', q.effets.spores); q.pv = 1; jeu.blesser(q, 5); test('Spores sautent', v.effets.spores);
    q = cible(); E.talents = { griffe6: 1 }; J.rech.ombre = 9; q.pv = 1; jeu.blesser(q, 5); test('Vent dans le dos', J.effets.vent && !J.rech.ombre);
    q = cible(); E.talents = {}; const e = jeu.creer('escargot', J.x + 2, J.z, 1, { enfant: true }); e.pv = e.pvMax = 9999; taper(e, 1); e.pv = 9999; for (let i = 0; i < 40; i++) jeu.blesser(e, 100, { crit: false }); const dur = 9999 - e.pv; e.pv = 9999; e.etourdi = 5; for (let i = 0; i < 40; i++) jeu.blesser(e, 100, { crit: false }); test('Carapace', dur < (9999 - e.pv) * 0.6);
    vider(); lieu(); jeu.poser(J, 'embourbe'); const ox = J.x; pilote.x = 1; avance(1); const lent = J.x - ox; J.effets = {}; J.x = ox; avance(1); test('Embourbé ralentit', lent < (J.x - ox) * 0.75);
    for (const t of D.TALENTS ? Object.values(D.TALENTS).flat() : []) test('talent ' + (t.id || t.nom), !t.id || t.texte);
    // duels
    E.talents = {}; console.log('>   bête          durée  vie restante  effets subis'); let morts = 0;
    for (const [t, n, t2, n2, aieul] of [['sanglier', 2], ['loup', 3], ['roncier', 2], ['crapaud', 2], ['eclat', 2], ['corneille', 3], ['follet', 2], ['tisseuse', 2], ['escargot', 1], ['epouvantail', 1, 'corneille', 2], ['loup', 1, null, 0, true], ['tisseuse', 1, null, 0, true], ['epouvantail', 1, null, 0, true], ['escargot', 1, null, 0, true]]) {
      vider(); lieu(); avance(0.1); betes.splice(0).forEach(q => q.m.oublier()); const l = []; for (let i = 0; i < n; i++) l.push(jeu.creer(t, J.x + 7 + i, J.z + i * 1.5, niveau, { aieul, enfant: true })); for (let i = 0; i < (n2 || 0); i++) l.push(jeu.creer(t2, J.x + 6, J.z - 2 - i, niveau, { enfant: true }));
      const vus = new Set(); let s = 0, bas = 1; for (; s < 90 && l.some(q => !q.mort) && !J.mort; s += dt) { const c = l.filter(q => !q.mort).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0], dx = c.x - J.x, dz = c.z - J.z, d = Math.hypot(dx, dz); pilote.x = pilote.z = 0; if (d - c.r > 1.5) { pilote.x = dx / d; pilote.z = dz / d; } pilote.tape = d < 9; if (J.pv < pvM() * 0.45) jeu.lancer(1); if (J.entrain >= 4) jeu.finir(); jeu.lancer(0); jeu.lancer(2); jeu.maj(dt); Object.keys(J.effets).forEach(k => vus.add(k)); bas = Math.min(bas, J.pv / pvM()); }
      if (J.mort) morts++; test(`${t} vaincu`, l.every(q => q.mort) || J.mort); console.log(`>   ${(aieul ? l[0].nom : n + ' ' + t + (t2 ? ' + ' + n2 + ' ' + t2 : '')).padEnd(26)} ${s.toFixed(0).padStart(3)} s  ${J.mort ? 'MORT' : Math.round(bas * 100) + ' %'}  ${[...vus].join(', ')}`); if (J.mort) { avance(5); jeu.R.debout(); } await attendre(0);
    }
    // butin : fréquence, ramassage, port, sac plein
    const c = [0, 0, 0, 0], G = { glands: 0, baie: 0, objet: 0 }; for (let i = 0; i < 4000; i++) for (const l of B.depouille({ d: D.BETES.loup, niveau: 5 }, 'masse')) { G[l.genre]++; if (l.genre === 'objet') c[jeu.OBJETS[l.id].q]++; } console.log(`> butin sur 4000 loups : glands ${G.glands}, baies ${G.baie}, objets ${G.objet} (qualités ${c})`);
    vider(); lieu(); const g0 = E.glands, s0 = E.sac.length; jeu.laisser({ x: J.x, z: J.z }, { genre: 'glands', n: 3 }); jeu.laisser({ x: J.x, z: J.z }, { genre: 'objet', id: B.auSort(2, 5, 'masse') }); avance(2); test('ramassage', E.glands === g0 + 3 && E.sac.length === s0 + 1);
    for (let i = 0; i < 30; i++) jeu.recevoir(B.auSort(i % 4, 6, 'masse')); test('sac borné', E.sac.filter(i => i[0] === '~' && !Object.values(E.porte).includes(i)).length <= 24); for (const id of [...E.sac]) if (id[0] === '~') jeu.porter(id); avance(0.2);
    E.glands = 50; const parler = async (qui, choix) => { jeu.bavarder(qui); await attendre(40); [...document.getElementById('d-choix').children].find(b => b.textContent === 'Je viens pour autre chose')?.click(); for (const k of choix) { await attendre(40); document.getElementById('d-choix').children[k]?.click(); } await attendre(60); };
    await parler('nenuphar', [1]); await parler('galet', [1, 3]); await attendre(200); test('infusion', J.effets.chardon); test('marchands payés', E.glands < 50); document.getElementById('dialogue').hidden = true;
    if (jeu.sauver) jeu.sauver(); return { faux, sac: E.sac.length, porte: JSON.stringify(E.porte), glands: E.glands, morts };
  }, +(process.argv[2] ?? 5));
  await p.waitForTimeout(300); await ouvrir(); const apres = await p.evaluate(() => ({ sac: jeu.E.sac.length, porte: JSON.stringify(jeu.E.porte), glands: jeu.E.glands }));
  if (apres.sac !== faux.sac || apres.porte !== faux.porte || apres.glands !== faux.glands) { faux.faux++; console.log('FAUX sauvegarde', faux, apres); }
  const ok = !faux.faux && !erreurs; console.log(ok ? 'ok' : 'FAUX', faux); process.exitCode = ok ? 0 : 1; await b.close();
})();

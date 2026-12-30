// Vérifie qu'on n'affronte qu'une bête à la fois : écart entre voisines, combat livré près de chaque bête, retour chez elle quand on fuit.
// Usage, serveur lancé à la racine du dépôt : node solitude.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let faux = 0;
  const partie = async (nom, ouvrir) => {
    const p = await b.newPage({ viewport: { width: 600, height: 400 } }); p.on('pageerror', e => { faux++; console.log('ERREUR', e.stack); }); p.on('console', m => m.text().startsWith('>') && console.log(m.text()));
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 }); await p.evaluate(ouvrir); await p.waitForTimeout(100);
    const n = await p.evaluate(nom => {
      const { J, M, W, betes, pilote, E } = jeu, dt = 1 / 30, d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); let faux = 0; jeu.horloge.arret = true; pilote.actif = true; const test = (n, v, t) => { if (!v) faux++; console.log(`> ${v ? 'ok  ' : 'FAUX'} ${nom}, ${n} : ${t}`); };
      const vivantes = () => betes.filter(b => !b.mort && !b.d.boss && !b.enfant), actives = () => betes.filter(b => !b.mort && !['repos', 'retour'].includes(b.etat)).length, soin = () => { J.pv = jeu.pvMax(); J.mort = 0; }; let proche = 1e9, combats = 0, seuls = 0, max = 0, chez = 0, fuites = 0, longs = [];
      const lieux = nom === 'landes' ? Array.from({ length: 26 }, (_, i) => { const r = W.REGIONS[i % 11]; return [r.x + (i * 37 % 260) - 130, r.z + (i * 91 % 260) - 130]; }) : [null];
      for (const l of lieux) {
        if (l) { [J.x, J.z] = W.pied(...l); J.y = M.sol(J.x, J.z); J.combat = 0; J.repit = 1e9; for (const b of betes) b.lasse = 9; for (let i = 0; i < 160; i++) jeu.maj(dt); }
        const liste = vivantes(); for (const b of liste) for (const c of liste) if (b !== c) proche = Math.min(proche, Math.hypot(b.x0 - c.x0, b.z0 - c.z0));
        for (const c of l ? liste.sort((a, b) => d(a, J) - d(b, J)).slice(0, 2) : liste) { // on arrive de l'extérieur du groupe et on se bat
          if (c.mort) continue; for (const b of betes) if (!b.mort) Object.assign(b, { x: b.x0, z: b.z0, etat: 'repos', lasse: 0, vain: 0 }); const g = liste.filter(b => b !== c && !b.mort).sort((a, b) => d(a, c) - d(b, c))[0], a0 = g ? Math.atan2(c.x - g.x, c.z - g.z) : 0; let pris = null;
          for (let k = 0; k < 12 && !pris; k++) for (const r of [7, 5, 3.5]) { const a = a0 + (k % 2 ? 1 : -1) * (k >> 1) * 0.5, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (!M.estEau(x, z) && !M.gene(x, z, 0.6) && Math.abs(M.sol(x, z) - c.y) <= 1.5) { pris = [x, z]; break; } } if (!pris) continue;
          [J.x, J.z] = pris; J.y = M.sol(...pris); Object.assign(J, { combat: 0, air: null, elan: null, cible: c, entrain: 0 }); soin(); let m = 0, t = 0; for (; t < 40 && !c.mort; t += dt) { const e = d(c, J); pilote.x = e > 2 ? (c.x - J.x) / e : 0; pilote.z = e > 2 ? (c.z - J.z) / e : 0; J.cible = c; pilote.tape = true; if (J.entrain > 3) jeu.finir(); jeu.maj(dt); soin(); m = Math.max(m, actives()); } combats++; if (m <= 1) seuls++; max = Math.max(max, m); longs.push(t); pilote.tape = false;
        }
        const f = vivantes()[0]; if (f && !f.mort) { [J.x, J.z] = [f.x + 3, f.z]; J.y = M.sol(J.x, J.z); f.etat = 'chasse'; f.vain = 0; const a = Math.random() * 6.28; for (let t = 0; t < 26; t += dt) { if (t < 7) { J.x += Math.sin(a) * 5.4 * dt; J.z += Math.cos(a) * 5.4 * dt; J.y = M.sol(J.x, J.z); } pilote.x = pilote.z = 0; jeu.maj(dt); soin(); } fuites++; if (Math.hypot(f.x - f.x0, f.z - f.z0) < 5 && f.etat === 'repos' && f.pv === f.pvMax) chez++; }
      }
      test('écart entre voisines', proche > 11.9, `${proche.toFixed(1)} pas au moins`); test('un seul adversaire', seuls >= combats * 0.93 && max <= 2, `${seuls} combats sur ${combats}, au plus ${max}, ${(longs.reduce((a, b) => a + b, 0) / longs.length).toFixed(0)} s en moyenne`); const n = {}; for (const b of vivantes().concat(betes.filter(b => b.mort && !b.d.boss))) n[b.type] = (n[b.type] || 0) + 1; if (nom === 'vallée') test('population', n.sanglier >= 6 && n.loup >= 8, JSON.stringify(n)); test('retour chez elle', chez >= fuites * 0.9, `${chez} sur ${fuites}`); return faux;
    }, nom); faux += n; await p.close();
  };
  await Promise.all([partie('landes', () => { jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); jeu.E.niveau = 8; }), partie('vallée', () => { jeu.commencerPartie(null); jeu.finirReve(); jeu.E.niveau = 4; return new Promise(r => setTimeout(r, 1200)).then(() => { for (let i = 0; i < 9; i++) document.querySelector('#d-choix button')?.click(); return new Promise(r => setTimeout(r, 100)); }).then(() => document.querySelector('#d-choix button')?.click()); }), partie('donjon', () => { jeu.commencerLandes(); jeu.E.niveau = 6; jeu.basculer(true); })]);
  console.log(faux ? 'FAUX' : 'ok'); process.exitCode = faux ? 1 : 0; await b.close();
})();

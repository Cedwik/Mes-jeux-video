// Joue l'histoire du début à la fin, sans affichage, pour vérifier qu'elle se termine et mesurer la difficulté.
// Usage, serveur lancé à la racine du dépôt : node partie.cjs [adresse] [étape]   adresse de 0 (ne s'écarte jamais) à 1, étape de départ de 3 à 6
const { chromium } = require('playwright');
(async () => {
  const esquive = +(process.argv[2] ?? 0.6), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 600 } }); let erreurs = 0;
  p.on('pageerror', e => { erreurs++; console.log('ERREUR', e.stack); }); p.on('console', m => m.text().startsWith('>') && console.log(m.text()));
  await p.goto('http://localhost:8123/grandcorne/'); await p.waitForSelector('#nouvelle', { timeout: 60000 }); await p.evaluate(() => { jeu.horloge.arret = true; }); 
  const etape = +(process.argv[3] ?? 0); if (etape) await p.evaluate(e => { const F = ['broyeur', 'griselune', 'goitre']; const n = e - 3; localStorage.setItem('grandcorne', JSON.stringify({ v: 1, etape: e, niveau: [2, 4, 6, 8][n], points: [1, 3, 5, 7][n], sources: [n > 0, n > 1, n > 2], vaincus: F.slice(0, n), rochers: n > 0, ponts: n > 2, tisane: 2, silex: n > 1 ? 2 : 1, ajonc: n > 1 ? 3 : 1, sac: ['baton1', 'cape1', 'talisman1', 'baton2', 'cape2', 'talisman2'], porte: { baton: n > 1 ? 'baton2' : 'baton1', cape: n > 1 ? 'cape2' : 'cape1', talisman: n > 0 ? 'talisman2' : 'talisman1' }, baies: 5 })); }, etape);
  if (etape) { await p.evaluate(() => localStorage.setItem('grandcorne-aller', 'vallee')); await p.reload(); await p.waitForFunction(() => window.jeu && !document.getElementById('hud').hidden, null, { timeout: 60000 }); await p.evaluate(() => { jeu.horloge.arret = true; }); } else { await p.evaluate(() => jeu.commencerPartie(null)); await p.click('#r-passer'); await p.waitForTimeout(900); }
  const bilan = await p.evaluate(async esquive => {
    const { J, M, betes, pilote } = jeu, N = M.N, dt = 1 / 30; let morts = 0, mort = false, chemin = [], refaire = 0, but = '', temps = 0; pilote.actif = true; const journal = [];
    const respire = () => new Promise(r => setTimeout(r)); const dit = t => { const l = `> ${(temps / 60).toFixed(1)} min  niv ${jeu.E.niveau}  ${t}`; console.log(l); journal.push(l); };
    // plus court chemin à pied 
    const trouver = (tx, tz, r) => { const s = (J.z | 0) * N + (J.x | 0), de = new Int32Array(N * N).fill(-1), f = [s]; de[s] = s; for (let q = 0; q < f.length; q++) { const k = f[q], x = k % N, z = (k / N) | 0; if (Math.hypot(x + 0.5 - tx, z + 0.5 - tz) < r) { const c = []; for (let a = k; a !== s; a = de[a]) c.push([a % N + 0.5, ((a / N) | 0) + 0.5]); return c.reverse(); } const h = M.sol(x + 0.5, z + 0.5), va = (a, b) => { const n = b * N + a; if (de[n] < 0) { de[n] = k; f.push(n); } }; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a > 0 && z + b > 0 && x + a < N && z + b < N && M.franchit(h, x + a + 0.5, z + b + 0.5) && !M.gene(x + a + 0.5, z + b + 0.5, 0.35)) va(x + a, z + b); } return null; };
    // la gorge des falaises se passe d'un bond, dans un sens comme dans l'autre
    const gorge = (x, z) => Math.hypot(x - 118, z - 24) < 11.5, bord = d => [118 - d * 0.7071, 24 + d * 0.7071];
    const vers = (tx, tz, r = 1.5) => { if (gorge(tx, tz) !== gorge(J.x, J.z)) { const [x, z] = bord(gorge(J.x, J.z) ? 8.6 : 15), sens = gorge(J.x, J.z) ? -Math.PI / 4 : Math.PI * 3 / 4; if (Math.hypot(x - J.x, z - J.z) < 0.7) { pilote.x = pilote.z = 0; if (J.forme !== 'lynx') jeu.changer('lynx'); else if (!J.saut) { J.dir = sens; jeu.lancer(0); chemin = []; } return false; } tx = x; tz = z; r = 0.6; } if (Math.hypot(J.x - tx, J.z - tz) < r) { pilote.x = pilote.z = 0; return true; } if ((refaire -= dt) < 0 || !chemin.length && refaire < 1.2) { chemin = trouver(tx, tz, r) || []; refaire = 1.5; if (!chemin.length) { pilote.x = pilote.z = 0; return false; } } while (chemin.length && Math.hypot(chemin[0][0] - J.x, chemin[0][1] - J.z) < 0.2) chemin.shift(); if (!chemin.length) return false; const [x, z] = chemin[0], d = Math.hypot(x - J.x, z - J.z); pilote.x = (x - J.x) / d; pilote.z = (z - J.z) / d; return false; };
    let decision = new Map();
    const combat = () => {
      const l = betes.filter(b => !b.mort && !['repos', 'retour'].includes(b.etat) && Math.abs(b.y - J.y) < 3.5 && Math.hypot(b.x - J.x, b.z - J.z) < 16).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z)); if (!l.length) return false; const c = l.find(b => b.type === 'tentacule') || l[0], d = Math.hypot(c.x - J.x, c.z - J.z) - c.r, dir = Math.atan2(c.x - J.x, c.z - J.z), pv = J.pv / jeu.pvMax(); pilote.x = pilote.z = 0;
      if (pv < 0.45) { jeu.manger(); if (J.forme === 'taureau') jeu.lancer(1); }
      const F = jeu.E.etape >= 3 ? (pv < 0.3 && !J.rech.floraison ? 'taureau' : 'ours') : 'taureau'; if (J.forme !== F) jeu.changer(F === 'taureau' ? J.forme : F);
      if (J.entrain > 3 && d < 5) jeu.finir(); if (J.forme === 'taureau') { if (l.length > 1 || d < 3) jeu.lancer(0); jeu.lancer(2); } else { if (d > 3) { J.dir = dir; jeu.lancer(0); } if (pv < 0.6) jeu.lancer(1); jeu.lancer(2); }
      const portee = J.forme === 'taureau' ? 8 : 1.6; if (d > portee) vers(c.x, c.z, c.r + 1); else if (J.forme === 'taureau' && d < 4) { pilote.x = -Math.sin(dir); pilote.z = -Math.cos(dir); } pilote.tape = d < 10;
      // esquive : décidée une fois par coup annoncé
      const fuit = (cle, x, z) => { if (!decision.has(cle)) decision.set(cle, Math.random() < esquive); if (decision.get(cle)) { const a = Math.atan2(J.x - x, J.z - z); pilote.x = Math.sin(a); pilote.z = Math.cos(a); } };
      for (const b of l) if (b.etat === 'prep') { const g = b.att.g; if (g === 'charge' || g === 'fouet') { const a = b.dir, e = (J.x - b.x) * Math.cos(a) - (J.z - b.z) * Math.sin(a); if (Math.abs(e) < b.att.large / 2 + 0.7) { const s = e >= 0 ? 1 : -1; fuit(b.type + b.tour + b.x0, J.x - Math.cos(a) * s, J.z + Math.sin(a) * s); } } if (g === 'onde' && d < b.att.rayon + 0.5) fuit(b.type + b.tour, b.x, b.z); if (g === 'saut' && Math.hypot(b.vers[0] - J.x, b.vers[1] - J.z) < b.att.rayon + 0.5) fuit(b.type + b.tour + b.x0, ...b.vers); }
      for (const z of jeu.zones) if (Math.hypot(z.x - J.x, z.z - J.z) < z.rayon + 0.4) fuit(z.x.toFixed(2), z.x, z.z); return true;
    };
    const plusBas = {}; const pas = () => { jeu.maj(dt); temps += dt; const g = betes.find(b => b.d.boss && !b.mort && b.etat !== 'repos'); if (g) plusBas[g.type] = Math.min(plusBas[g.type] ?? 100, Math.round(100 * J.pv / jeu.pvMax())); if (J.mort && !mort) { mort = true; morts++; const c = betes.find(b => b.d.boss && !['repos', 'mort'].includes(b.etat)); dit('mort ' + (c ? c.nom : '') + ' en ' + (J.x | 0) + ',' + (J.z | 0)); } if (!J.mort) mort = false; };
    const debut = performance.now(); let fige = '', nfige = 0, bloqueA = 0, px = 0, pz = 0, dernierBut = '', faitCotes = new Set();
    const E0 = () => jeu.E;
    for (let i = 0; temps < 3600; i++) {
      const E = E0(); if (performance.now() - debut > 70000) { dit(`TEMPS ÉCOULÉ en ${J.x.toFixed(1)},${J.z.toFixed(1)},h${J.y.toFixed(1)} ${J.forme}`); break; } if (i % 60 === 0) await respire(); if (E.points && i % 90 === 0) for (const id of ['ecorce1', 'ecorce7', 'ecorce2', 'griffe1', 'seve1', 'seve7']) if (E.points && (E.talents[id] || 0) < 2) { E.talents[id] = (E.talents[id] || 0) + 1; E.points--; }
      if (!document.getElementById('dialogue').hidden) { const nom = [...document.getElementById('d-choix').children]; (nom.find(b => /par son nom|^Narel$/.test(b.textContent)) || nom[0]).click(); await new Promise(r => setTimeout(r, 5)); temps += 5; continue; }
      const [t, x, b] = jeu.but(); if (t + x.slice(0, 22) !== dernierBut) { dernierBut = t + x.slice(0, 22); dit(x); } pilote.tape = false;
      if (E.etape >= 7) break; if (!combat()) {
        // repos avant un gardien, puis quêtes à côté quand elles sont sur le chemin
        const cote = E.etape >= 3 && (E.tisane === 0 && [72.6, 124.2, 'tisane'] || E.silex === 0 && [88.2, 122.8, 'silex'] || E.ajonc === 0 && [74, 131.5, 'ajonc'] || E.tisane === 1 && E.fleurs < 5 && E.etape === 3 && (() => { const o = jeu.objets.filter(o => o.m && o.m.visible && !(o.attente > 0) && o.verbe().includes('fleur')).sort((a, b) => Math.hypot(a.x() - J.x, a.z() - J.z) - Math.hypot(b.x() - J.x, b.z() - J.z))[0]; return o && [o.x(), o.z()]; })() || E.etape >= 4 && E.tisane === 1 && E.fleurs >= 5 && [72.6, 124.2] || E.etape >= 4 && E.ajonc === 1 && [131, 43] || E.ajonc === 2 && E.etape > 4 && [74, 131.5] || E.silex === 1 && E.crocs >= 6 && [88.2, 122.8]);
        const c = cote || b, veut = E.etape === 3 && jeu.rochers.length && !cote && Math.hypot(J.x - 37, J.z - 74) < 5 ? 'ours' : E.etape >= 4 ? 'lynx' : 'taureau'; if (J.forme !== veut && !J.elan) jeu.changer(veut === 'taureau' ? J.forme : veut);
        if (J.pv < 0.6 * (92 + 16 * E.niveau) && !E.sources.every(Boolean)) { pilote.x = pilote.z = 0; }
        else if (veut === 'ours' && J.forme === 'ours') { J.dir = Math.atan2(33 - J.x, 72 - J.z); jeu.lancer(0); pilote.x = 0; pilote.z = 0; if (!J.elan) vers(35.5, 72.5, 1); }
        else if (jeu.proche && /Parler|Libérer|Réveiller|fleur|coffre|baies|Boire/.test(jeu.proche.verbe()) && (Math.hypot(jeu.proche.x() - c[0], jeu.proche.z() - c[1]) < 4.6 || !/Parler/.test(jeu.proche.verbe()))) { pilote.x = pilote.z = 0; pilote.tape = false; jeu.agir(); await respire(); }
        else vers(c[0], c[1], /Affrontez/.test(x) && !cote ? 4 : 2);
        if (i % 600 === 0) { if (Math.hypot(J.x - px, J.z - pz) < 1 && J.pv > 100 && ++bloqueA > 4) { dit(`BLOQUÉ en ${J.x.toFixed(1)},${J.z.toFixed(1)} vers ${c} forme ${J.forme} proche ${jeu.proche?.verbe()}`); break; } else if (Math.hypot(J.x - px, J.z - pz) >= 1) bloqueA = 0; px = J.x; pz = J.z; }
      }
      if (i % 1800 === 0) { const k = jeu.E.etape + '|' + jeu.E.xp + '|' + jeu.E.niveau + '|' + jeu.E.fleurs + '|' + jeu.E.ajonc; if (k === fige && ++nfige > 3) { dit(`FIGÉ en ${J.x.toFixed(1)},${J.z.toFixed(1)},h${J.y.toFixed(1)} ${J.forme} pv ${J.pv | 0} ; ` + betes.filter(b => !b.mort && b.etat !== 'repos').map(b => `${b.type} ${b.x.toFixed(1)},${b.z.toFixed(1)},h${b.y.toFixed(1)} ${b.etat}`).join(' ')); break; } if (k !== fige) nfige = 0; fige = k; }
      pas();
    }
    return { fini: jeu.E.etape === 7, minutes: +(temps / 60).toFixed(1), morts, niveau: jeu.E.niveau, fin: jeu.E.fin, mots: jeu.E.mots.length, viePlusBasse: plusBas };
  }, esquive);
  console.log(JSON.stringify(bilan)); if (!bilan.fini || erreurs) process.exitCode = 1; await b.close();
})();

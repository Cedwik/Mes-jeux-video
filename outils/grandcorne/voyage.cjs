// Vérifie les lieux des grandes landes : découverte, repos, camp gardé, perchoir à gravir, autel, pierre à lire, niveau fixe par pays, retour à la halte.
// Usage, serveur lancé à la racine du dépôt : node voyage.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 700, height: 460 } }); let erreurs = 0;
  p.on('pageerror', e => { erreurs++; console.log('ERREUR', e.stack); }); p.on('console', m => (m.type() === 'error' || m.text().startsWith('>')) && console.log(m.text()));
  await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden, null, { timeout: 60000 }); await p.evaluate(() => { jeu.horloge.arret = true; jeu.commencerLandes(); });
  const faux = await p.evaluate(async () => {
    const { LIEUX } = await import('/grandcorne/lieux.js'), { J, M, W, betes, pilote, E, landes: L } = jeu, dt = 1 / 30; let faux = 0; const test = (n, v, d = '') => { if (!v) faux++; console.log(`> ${v ? 'ok  ' : 'FAUX'} ${n} ${d}`); }, avance = s => { for (let t = 0; t < s; t += dt) jeu.maj(dt); }, attendre = ms => new Promise(r => setTimeout(r, ms));
    pilote.actif = true; const aller = (x, z) => { [J.x, J.z] = W.pied(x, z); J.y = M.sol(J.x, J.z); J.combat = 0; avance(1.5); }, un = t => LIEUX.find(p => p.type === t), verbe = () => jeu.proche?.verbe() || '';
    let q = un('halte'); aller(q.feu[0] + 1.6, q.feu[1]); test('halte découverte', L.vus.includes(q.id), q.nom); test('repos', verbe() === 'Se reposer', verbe()); J.pv = 10; jeu.agir(); test('soigné et retenu', J.pv > 100 && L.halte === q.id);
    q = un('autel'); aller(q.x + 1.8, q.z); E.baies = 3; test('autel', verbe().startsWith('Offrir'), verbe()); jeu.agir(); test('faveur reçue', E.baies === 2 && ['chardon', 'tilleul', 'bruyere'].some(k => J.effets[k]));
    q = un('jardin'); aller(q.x, q.z); test('jardin', verbe().startsWith('Cueillir'), verbe()); jeu.agir(); avance(0.2); test('jardin vidé', !verbe()); q = un('gisement'); aller(q.x, q.z); test('affleurement', verbe().startsWith('Affûter'), verbe()); jeu.agir(); test('armes affûtées', J.effets.affute);
    q = un('stele'); aller(q.x + 1.6, q.z); test('pierre', verbe() === 'Lire la pierre', verbe()); jeu.agir(); await attendre(40); document.getElementById('d-choix').children[0]?.click(); await attendre(40); test('pierre lue', L.lus.includes(q.id));
    q = LIEUX.find(p => p.id === 'dent'); aller(q.x + 12, q.z); test('grand repère', L.vus.includes('dent')); aller(...q.stele); test('stèle du repère', verbe() === 'Lire la pierre');
    q = un('camp'); aller(q.x + 30, q.z); const g = betes.filter(b => b.enfant && Math.hypot(b.x - q.x, b.z - q.z) < 16); test('camp gardé', g.length === 3, g.map(b => `${b.type} ${b.niveau}`).join(', ')); aller(q.coffre[0], q.coffre[1] + 1.6); test('coffre fermé tant qu\'il est gardé', !verbe().includes('coffre')); for (const b of g) { b.pv = 1; jeu.blesser(b, 99); } J.combat = 0; avance(0.2); J.combat = 0; avance(0.2); test('coffre libre', verbe() === 'Ouvrir le coffre', verbe()); jeu.agir(); avance(0.3); test('butin du camp', L.coffres.includes(q.id) && jeu.auSol.length + E.sac.length > 0);
    // perchoir : gravi en sautant depuis la sente
    q = un('perchoir'); aller(q.x + 8.5, q.z); for (const b of betes) b.pv > 0 && (b.etourdi = 99); let haut = 0; for (let s = 0; s < 14 && !verbe().includes('coffre'); s += dt) { const dx = q.x - J.x, dz = q.z - J.z, d = Math.hypot(dx, dz) || 1; pilote.x = d > 0.4 ? dx / d : 0; pilote.z = d > 0.4 ? dz / d : 0; if (!J.air && M.sol(J.x + dx / d * 0.9, J.z + dz / d * 0.9) - J.y > 1) jeu.sauter(); jeu.maj(dt); haut = Math.max(haut, J.y); } pilote.x = pilote.z = 0; test('perchoir gravi', verbe() === 'Ouvrir le coffre', `hauteur ${haut.toFixed(0)}`);
    // niveaux : les bêtes d'un pays restent dans sa tranche, quel que soit le héros
    for (const niv of [4, 15]) { E.niveau = niv; let hors = 0, n = 0; for (const r of W.REGIONS) { for (let k = 0; k < 5; k++) { aller(r.x + (k - 2) * 90, r.z + 80); avance(1.2); for (const b of betes) if (!b.enfant && !b.mort && b.niveau) { const [a, c] = W.region(b.x, b.z).niv; n++; if (b.niveau < a || b.niveau > c) hors++; } } } test(`niveaux fixes, héros ${niv}`, n > 20 && hors <= n * 0.05, `${n} bêtes, ${hors} hors tranche`); }
    q = LIEUX.find(p => p.id === L.halte); aller(5000, 5600); J.sauf = J.repit = 0; J.effets = {}; jeu.subir(99999); avance(4); test('retour à la halte', Math.hypot(J.x - q.x, J.z - q.z) < 12, `à ${Math.hypot(J.x - q.x, J.z - q.z).toFixed(0)} pas`); return faux;
  });
  console.log(!faux && !erreurs ? 'ok' : 'FAUX'); process.exitCode = faux || erreurs ? 1 : 0; await b.close();
})();

// Cherche, avec la vraie physique du jeu, tous les endroits que le chevalier peut atteindre
// (sans ennemis), et liste ce qui reste hors de portée. Usage : node faisable.cjs [table|foret]
// Serveur : python3 -m http.server 8123 à la racine du dépôt.
const { chromium } = require('playwright');
(async () => {
  const niveau = process.argv[2] || 'table', nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => console.log('ERREUR', e.message));
  await p.goto((process.env.URL_JEU || 'http://localhost:8123/chevalier/') + '?niveau=' + niveau); await p.waitForSelector('#jouer:not([hidden])', { timeout: 30000 });
  const nb = await p.evaluate(() => Math.max(2, essai.M.objets.filter((o) => o.q === 'relais').length)); await nav.close();
  // une recherche par tronçon entre bougeoirs, trois à la fois
  const un = async (part) => {
    const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 640, height: 360 } }); await p.goto((process.env.URL_JEU || 'http://localhost:8123/chevalier/') + '?niveau=' + niveau); await p.waitForSelector('#jouer:not([hidden])', { timeout: 30000 });
    const r = await p.evaluate(([part, parts]) => {
      const T = essai; T.commencer(); const D = 1 / 120, e = T.e, R = T.choses.relais, a = Math.floor(part * R.length / parts), b = Math.min(R.length - 1, Math.floor((part + 1) * R.length / parts));
      const P = T.choses.porte[0], xmin = part ? R[a].x - 900 : 0, xmax = part === parts - 1 ? 1e9 : R[b].x + 80;
      globalThis.requestAnimationFrame = () => 0; T.etat.ombres = []; const copie = () => ({ ...T.j }), lacher = () => { for (const n in e) e[n] = false; };
      const vus = new Set(), file = [], touches = new Set(); let max = 0;
      const pousser = () => { const j = T.j, m = j.mobile, c = `${Math.round(j.x / 26)},${Math.round(j.y / 18)},${m ? m.i : ''}`; if (j.x < xmin || j.x > xmax || vus.has(c)) return; vus.add(c); max = Math.max(max, j.x); file.push({ j: copie(), t: T.temps }); };
      const essayer = (s, dir, saut, tenir, guide, bas) => {
        lacher(); Object.assign(T.j, s.j, { sauf: 0, mal: 0, coup: 0 }); T.temps = s.t; T.etat.vies = 3; T.etat.bruit = 0; T.etat.cle = true; T.etat.file.length = 0; for (const m of T.M.mobiles) if (m.cede) Object.assign(m, { pese: 0, parti: 0, chute: 0, y: m.y0 });
        if (saut) T.appuyer('saut', true); if (bas) e.bas = true; let t = 0;
        while (t < 4) {
          e.droite = dir > 0 && t < guide; e.gauche = dir < 0 && t < guide; if (t > tenir && !T.j.grimpe) e.saut = false; if (t > .1 && !T.j.grimpe) e.bas = false;
          T.pas(D); t += D; T.etat.bruit = 0; if (T.etat.vies < 3 || T.j.fini || T.mode !== 'jeu') { if (T.mode === 'enigme') touches.add('porte'); T.mode === 'enigme' && document.getElementById('reculer').click(); return; }
          if (t > .1 && T.j.sol && (saut || bas || t >= guide)) break;
        }
        if (T.j.sol) pousser();
      };
      Object.assign(T.j, { x: R[a].x, y: T.surface(R[a].x, R[a].y - 60, 1200).y, sol: true }); pousser(); const debut = Date.now();
      while (file.length && Date.now() - debut < 150000) {
        const s = file.shift(), mobile = !!s.j.mobile || T.M.mobiles.some((m) => !m.cede && Math.abs(m.x0 - s.j.x) < 420);
        const ts = mobile ? [0, .8, 1.6, 2.4, 3.2, 4.4, 5.6].map((d) => s.t + d) : [s.t];
        for (const t of ts) {
          const q = { t, j: { ...s.j } }; if (s.j.mobile && t !== s.t) { const m = s.j.mobile; if (m.cede) continue; const f = (u) => .5 - .5 * Math.cos(u / m.t * Math.PI * 2 + m.ph); q.j.x += m.dx * (f(t) - f(s.t)); q.j.y = m.y0 + m.dy * f(t); m.x = m.x0 + m.dx * f(t); m.y = q.j.y; }
          for (const d of [-1, 1]) { if (t === s.t) essayer(q, d, false, 0, .1); essayer(q, d, true, .5, 9); essayer(q, d, true, .5, .34); if (t === s.t) { essayer(q, d, true, .05, 9); essayer(q, d, true, .5, .6); } }
          if (t === s.t) { essayer(q, 0, true, .5, 0); if (s.j.pont) essayer(q, 0, false, 0, 0, true); }
        }
      }
      const pris = new Set([...T.etat.pris, ...T.etat.ouverts]), sorte = (o) => ['piece', 'cristal', 'cle', 'coeur', 'coffre'].includes(o.q);
      return { part, max: Math.round(max), etats: vus.size, fini: !file.length, relais: R.map((r, i) => (i >= a && i <= b ? [i, [...vus].some((c) => Math.abs(c.split(',')[0] * 26 - r.x) < 60 && Math.abs(c.split(',')[1] * 18 - r.y) < 150)] : null)).filter(Boolean), manque: T.M.objets.map((o, i) => ({ ...o, i })).filter((o) => sorte(o) && o.x > R[a].x && o.x < (part === parts - 1 ? 1e9 : R[b].x) && !pris.has(o.i)).map((o) => `${o.q} ${o.x},${o.y}`), porte: touches.has('porte') || T.j.x > P?.approche };
    }, [part, Math.min(nb - 1, 4)]);
    await nav.close(); return r;
  };
  const parts = Math.min(nb - 1, 4), rs = await Promise.all(Array.from({ length: parts }, (_, i) => un(i))); let echec = false;
  for (const r of rs) { console.log(`tronçon ${r.part} : ${r.etats} positions, jusqu'à x=${r.max}${r.fini ? '' : ' (arrêté par le temps)'} ; bougeoirs ${r.relais.filter((x) => x[1]).length}/${r.relais.length}${r.manque.length ? ' ; hors de portée : ' + r.manque.join(' | ') : ''}`); if (r.manque.length || r.relais.some((x) => !x[1])) echec = true; }
  process.exit(echec ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

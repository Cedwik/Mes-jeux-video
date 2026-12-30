// Cherche les faces confondues (deux surfaces au même plan, qui scintillent) sur tous les êtres et dans les lieux bâtis. Dans les landes, deux feuillages qui se croisent par hasard sur moins de 0,1 case carrée passent. Usage : node plans.cjs [etres|vallee|landes|donjons]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), vus = process.argv[2] ? [process.argv[2]] : ['etres', 'vallee', 'landes', 'donjons']; let total = 0;
  await Promise.all(vus.map(async quoi => {
    const p = await b.newPage({ viewport: { width: 300, height: 200 } }); p.on('pageerror', e => { total++; console.log('ERREUR', e.stack); }); p.setDefaultTimeout(60000);
    await p.goto('http://localhost:8123/grandcorne/'); await p.waitForFunction(() => window.jeu && !document.getElementById('depart').hidden);
    const r = await p.evaluate(async quoi => {
      const T = await import('/grandcorne/three/three.module.js'), MO = await import('/grandcorne/modeles.js'), VS = await import('/grandcorne/sites-vue.js'), { V, M } = jeu, res = []; jeu.horloge.arret = true;
      /** Aire où deux maillages différents ont une face au même plan, tournée du même côté et d'une autre couleur. */
      const chercher = (racine, nom, c, R, pas = 0.05) => {
        racine.updateMatrixWorld(true); const plans = new Map(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], n = new T.Vector3(), e = new T.Vector3(), mat = new T.Matrix4(); let id = 0;
        racine.traverse(o => {
          if (!o.isMesh || o.name === 'lointain' || !o.geometry.attributes.color || !o.geometry.index) return; for (let q = o; q; q = q.parent) if (!q.visible) return;
          const P = o.geometry.attributes.position, C = o.geometry.attributes.color, I = o.geometry.index, k = o.isInstancedMesh ? o.count : 1; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere;
          for (let j = 0; j < k; j++) { id++; if (o.isInstancedMesh) { o.getMatrixAt(j, mat); mat.premultiply(o.matrixWorld); } else mat.copy(o.matrixWorld); if (c) { e.copy(s.center).applyMatrix4(mat); if (Math.hypot(e.x - c[0], e.z - c[1]) > R + (s.radius > 12 ? s.radius : 0)) continue; }
            for (let t = 0; t < I.count; t += 3) { for (let a = 0; a < 3; a++) v[a].fromBufferAttribute(P, I.getX(t + a)).applyMatrix4(mat); if (c && Math.hypot(v[0].x - c[0], v[0].z - c[1]) > R) continue; n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize(); if (n.y < -0.5) continue; const d = n.dot(v[0]), cle = [n.x, n.y, n.z].map(a => Math.round(a * 200)).join() + '|' + Math.round(d * 1000), i = I.getX(t); if (!plans.has(cle)) plans.set(cle, []); plans.get(cle).push({ id, o, n: n.clone(), v: v.map(a => a.clone()), c: [C.getX(i), C.getY(i), C.getZ(i)] }); } }
        });
        let aire = 0; const qui = {};
        for (const l of plans.values()) { if (l.every(t => t.id === l[0].id)) continue; const N = l[0].n, A = Math.abs(N.y) > 0.7 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), U = A.clone().cross(N).normalize(), W = N.clone().cross(U), g = new Map();
          for (const t of l) { const q = t.v.map(a => [a.dot(U), a.dot(W)]), x0 = Math.min(...q.map(a => a[0])), x1 = Math.max(...q.map(a => a[0])), y0 = Math.min(...q.map(a => a[1])), y1 = Math.max(...q.map(a => a[1])), S = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
            for (let i = Math.floor(x0 / pas); i <= x1 / pas; i++) for (let j = Math.floor(y0 / pas); j <= y1 / pas; j++) { const x = (i + 0.47) * pas, y = (j + 0.53) * pas, a = S(q[0], q[1], x, y), b = S(q[1], q[2], x, y), d = S(q[2], q[0], x, y); if (!(a >= 0 && b >= 0 && d >= 0 || a <= 0 && b <= 0 && d <= 0)) continue; const z = g.get(i * 1e5 + j); if (!z) g.set(i * 1e5 + j, t); else if (z.id !== t.id && Math.hypot(...z.c.map((w, k) => w - t.c[k])) > 0.03) { aire += pas * pas; const m = [z.o.geometry.name || z.o.name || z.o.geometry.index.count, t.o.geometry.name || t.o.name || t.o.geometry.index.count].join('+') + ` vers ${t.v[0].x.toFixed(1)},${t.v[0].y.toFixed(2)},${t.v[0].z.toFixed(1)}`; qui[m] = (qui[m] || 0) + pas * pas; } } } }
        if (aire > (quoi === 'landes' ? 0.1 : 0.004)) res.push([nom, +aire.toFixed(3), Object.entries(qui).sort((a, b) => b[1] - a[1]).slice(0, 3).map(a => a[0]).join(' ; ')]); return aire;
      };
      const d = t => new Promise(r => setTimeout(r, t)); let n = 0;
      if (quoi === 'etres') { const un = (nom, e) => { n++; for (const [k, v, t] of [['repos', 0, 0], ['marche', 3, 0.35], ['court', 6, 1.1]]) { try { if (k !== 'repos') MO.animer(e, 0.1, { vitesse: v, temps: t }); } catch { /* genre sans marche */ } chercher(e.racine, `${nom} ${k}`, null, 0, 0.02); } }; const { BETES } = await import('/grandcorne/donnees.js');
        for (const t in BETES) un(t, MO.bete(BETES[t].modele || t)); for (const f in MO.FORMES) un('forme ' + f, MO.FORMES[f]()); for (const arme of ['baton', 'masse', 'deuxmains']) for (let r = 1; r <= 4; r++) un(`héros ${arme} ${r}`, MO.FORMES.taureau({ arme, baton: r, id: 'h' + arme + r })); un('sans feuilles', MO.grandcorne({ feuilles: false, id: 'sf' })); }
      if (quoi === 'vallee') { jeu.commencerPartie(null); jeu.finirReve(); await d(900); for (const [x, z] of [[80, 124], [80, 78], [87, 141], [40, 80], [110, 30], [135, 108]]) { n++; chercher(V.scene, `vallée ${x},${z}`, [x, z], 20); } }
      if (quoi === 'landes') { jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); const { LIEUX } = jeu, lieux = [...Object.values(jeu.W.SITES).map(s => [s.nom, s.x, s.z, 34]), ['arche', jeu.PORTE_VALLEE.x, jeu.PORTE_VALLEE.z, 16], ...LIEUX.filter((p, i) => p.type === 'amer' || p.accueil || i % 9 === 0).map(p => [p.nom, p.x, p.z, 18]), ...jeu.W.EMBUSCADES.map(e => [e.id, e.x, e.z, 14])]; for (const [nom, x, z, R] of lieux) { n++; [jeu.J.x, jeu.J.z] = [x, z]; jeu.J.y = M.sol(x, z); jeu.VL.suivre(x, z, true); await d(5); VS.veiller?.(jeu.J); jeu.J.pv = 999; jeu.maj(1 / 30); chercher(V.scene, nom, [x, z], R); } }
      if (quoi === 'donjons') { jeu.commencerLandes(); Object.assign(jeu.E, { niveau: 4, points: 3, formes: 3 }); for (const D of [jeu.D, jeu.OUMHAL]) { n++; jeu.passer(true, D); await d(900); for (let x = 15; x < 100; x += 24) for (let z = 15; z < 100; z += 24) chercher(V.scene, `${D.NOM} ${x},${z}`, [x, z], 17); jeu.basculer(false); } }
      return { n, res };
    }, quoi);
    total += r.res.length; console.log(quoi, r.n, 'examinés,', r.res.length, 'à revoir'); r.res.sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(l => console.log('  ', ...l)); await p.close();
  }));
  console.log(total ? 'FAUX' : 'ok'); process.exitCode = total ? 1 : 0; await b.close();
})();

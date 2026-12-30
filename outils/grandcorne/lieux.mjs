// Mesure le rythme des routes : temps le plus long sans rien voir, part des routes avec un lieu en vue, activités qui se suivent. Vérifie aussi que chaque lieu se rejoint à pied.
import './lancement.mjs';
const W = await import('../../grandcorne/landes.js'); await import('../../grandcorne/sites.js'); const { LIEUX } = await import('../../grandcorne/lieux.js'), M = await import('../../grandcorne/monde.js');
const v = 5.35, P = [...Object.values(W.SITES).map(s => ({ ...s, vue: 200 })), ...W.EMBUSCADES.map(e => ({ ...e, vue: 100 })), ...LIEUX.map(l => ({ ...l, vue: l.type === 'amer' ? 420 : 110 }))]; let tot = 0, vu = 0, pire = 0;
for (const r of W.routes) { let s = 0, trou = 0, p = 0; for (let i = 1; i < r.l.length; i++) { const [x, z] = r.l[i], d = Math.hypot(x - r.l[i - 1][0], z - r.l[i - 1][1]); s += d; if (P.some(q => Math.hypot(q.x - x, q.z - z) < q.vue)) { trou = 0; vu += d; } else trou += d; p = Math.max(p, trou); } tot += s; pire = Math.max(pire, p); console.log(`${r.nom.padEnd(30)} ${(s / v / 60).toFixed(1).padStart(5)} min, plus long vide ${(p / v).toFixed(0)} s`); }
const n = {}, pays = {}; for (const l of LIEUX) { n[l.type] = (n[l.type] || 0) + 1; pays[l.region] = (pays[l.region] || 0) + 1; } console.log(LIEUX.length, 'lieux', n, pays, `en vue ${(vu / tot * 100).toFixed(0)} % du temps`);
for (const l of LIEUX) if (l.type === 'amer') console.log(' ', l.nom, l.x | 0, l.z | 0, l.region, 'route à', W.auxRoutes(l.x, l.z) | 0);
// à pied depuis la route la plus proche, sans sauter
M.changerDePays(W.terrain); let faux = 0;
for (const l of LIEUX) {
  const cible = l.type === 'perchoir' ? 8 : l.type === 'amer' ? 9 : 3, R = 130, ax = Math.floor(l.x) - R, az = Math.floor(l.z) - R, T = 2 * R + 1, vus = new Uint8Array(T * T), f = [[Math.floor(l.x + (l.type === 'amer' ? (l.id === 'arche' ? 0 : 8) : l.type === 'perchoir' ? 8 : 0)), Math.floor(l.z + (l.type === 'amer' ? 0 : l.type === 'perchoir' ? 0 : l.type === 'peche' ? 0 : 2.6))]]; let ok = false; vus[(f[0][1] - az) * T + f[0][0] - ax] = 1;
  for (let q = 0; q < f.length && !ok; q++) { const [x, z] = f[q], h = W.terrain.sol(x + 0.5, z + 0.5); if (W.versRoute(x + 0.5, z + 0.5) < 2 || Math.hypot(x - l.x, z - l.z) > 122) ok = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b, k = (Z - az) * T + X - ax; if (X < ax || Z < az || X >= ax + T || Z >= az + T || vus[k]) continue; const g = W.terrain.sol(X + 0.5, Z + 0.5); if (g < 2 || Math.abs(g - h) > 1 || W.terrain.autour(X + 0.5, Z + 0.5).some(t => Math.hypot(t.x - X - 0.5, t.z - Z - 0.5) < t.r + 0.35)) continue; vus[k] = 1; f.push([X, Z]); } }
  if (!ok) { faux++; console.log('FAUX, sans accès :', l.id, l.x | 0, l.z | 0, l.region); }
}
const ok = !faux && pire / v < 150; console.log(ok ? 'ok' : 'FAUX', faux, 'lieu(x) sans accès, pire vide', (pire / v).toFixed(0), 's'); process.exitCode = ok ? 0 : 1;

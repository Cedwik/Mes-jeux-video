// Vérifie que les routes et les villages restent sûrs : aucune bête sauvage assez près pour y arriver. Compte aussi les rencontres dans la nature.
import './lancement.mjs';
const W = await import('../../grandcorne/landes.js'); await import('../../grandcorne/sites.js'); const { harde, CARRE } = await import('../../grandcorne/faune.js'), { auxRoutes } = W;
const n = Math.ceil(W.L / CARRE), especes = {}; let betes = 0, hardes = 0, route = 1e9, site = 1e9;
for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const l = harde(i, j); if (l.length) hardes++; for (const [t, x, z] of l) { betes++; especes[t] = (especes[t] || 0) + 1; route = Math.min(route, auxRoutes(x, z)); for (const s of Object.values(W.SITES)) site = Math.min(site, Math.hypot(s.x - x, s.z - z) - s.r); } }
const ok = route > 24 + 11 + 5 && site > 24 + 11 + 5; console.log(ok ? 'ok  ' : 'FAUX', `${hardes} hardes, ${betes} bêtes, la plus proche d'une route à ${route.toFixed(0)} pas, d'un village à ${site.toFixed(0)} pas`, especes); process.exitCode = ok ? 0 : 1;
console.log('embuscades :', W.EMBUSCADES.map(e => `${e.id} ${e.x | 0},${e.z | 0} (${W.lieu(e.x + 40, e.z)})`).join(' ; '));

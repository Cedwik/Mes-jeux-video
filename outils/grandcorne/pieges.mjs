// Parcourt les 92 millions de cases des grandes landes : ce qu'on atteint à pied, et d'où l'on ne pourrait plus revenir.
// Environ une minute, 700 Mo de mémoire. Les arbres sont ignorés, le bond du lynx aussi.
import './lancement.mjs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const { L, cellule, DEPART, routes } = await import('../../grandcorne/landes.js');
if (!isMainThread) {
  const H = new Uint8Array(workerData.m), o = {}; for (let z = workerData.a; z < workerData.b; z++) for (let x = 0; x < L; x++) { cellule(x, z, o); H[z * L + x] = o.p || (o.h < 2 ? 255 : o.h); } parentPort.postMessage('fait');
} else {
  const m = new SharedArrayBuffer(L * L), H = new Uint8Array(m), n = 4;
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, non) => { const w = new Worker(new URL(import.meta.url), { workerData: { m, a: L * i / n, b: L * (i + 1) / n } }); w.on('message', ok); w.on('error', non); })));
  const V = new Uint8Array(L * L), pile = new Int32Array(L * L);
  const remplir = (d, bit, passe) => { let t = 0, vus = 0; pile[t++] = d; V[d] |= bit; while (t) { const i = pile[--t], x = i % L, h = H[i]; vus++; for (const j of [x ? i - 1 : -1, x < L - 1 ? i + 1 : -1, i - L, i + L]) if (j >= 0 && j < L * L && !(V[j] & bit) && H[j] !== 255 && passe(h, H[j])) { V[j] |= bit; pile[t++] = j; } } return vus; };
  const depart = (DEPART[1] | 0) * L + (DEPART[0] | 0), a = remplir(depart, 1, (h, j) => j - h <= 1 && j - h >= -2); remplir(depart, 2, (h, j) => h - j <= 1 && h - j >= -2);
  let eau = 0, sec = 0, pris = 0; const ex = []; for (let i = 0; i < L * L; i++) { if (H[i] === 255) eau++; else sec++; if (V[i] === 1) { pris++; if (ex.length < 8 && pris % 997 === 1) ex.push([i % L, i / L | 0]); } }
  console.log(`eau ${(eau / L / L * 100).toFixed(1)} %, terres atteintes à pied ${(a / sec * 100).toFixed(1)} %, cases sans retour à pied ${pris} (${(pris / sec * 100).toFixed(3)} %)`, JSON.stringify(ex));
  for (const r of routes) { const [x, z] = r.l[r.l.length >> 1]; if (!(V[(z | 0) * L + (x | 0)] & 2)) { console.log('FAUX, route coupée :', r.nom); process.exitCode = 1; } }
}

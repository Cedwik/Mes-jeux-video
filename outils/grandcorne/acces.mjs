// Vérifie que chaque lieu s'ouvre au bon moment : à pied, puis avec le bond du lynx, puis avec les ponts de racines.
// Usage : node acces.mjs [--carte]
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return n(s === 'three' ? new URL('../../grandcorne/three/three.module.js', '${import.meta.url}').href : s, c); }`));
const M = await import('../../grandcorne/monde.js');
const { N, LIEUX, sol, franchit, arriveeBond, poserPont, PONTS_RACINES, H, SOL } = M;
export function remplir(depart, bond = false) {
  const vu = new Uint8Array(N * N), file = [depart]; vu[depart[1] * N + depart[0]] = 1;
  while (file.length) {
    const [x, z] = file.pop(), h = sol(x, z), va = (a, b) => { const k = b * N + a; if (a >= 0 && b >= 0 && a < N && b < N && !vu[k]) { vu[k] = 1; file.push([a, b]); } };
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (franchit(h, x + a + 0.5, z + b + 0.5) && x + a >= 0 && x + a < N && z + b >= 0 && z + b < N) va(x + a, z + b);
    if (bond) for (let k = 0; k < 12; k++) { const [a, b] = arriveeBond(x + 0.5, z + 0.5, k * Math.PI / 6, 7); va(a | 0, b | 0); }
  }
  return vu;
}
const pied = remplir(LIEUX.village), sait = (v, [x, z]) => !!v[z * N + x];
const L = (v) => Object.fromEntries(Object.entries(LIEUX).map(([k, p]) => [k, sait(v, k === 'arbre' ? [80, 84] : p)]));
const attendu = [], verif = (nom, v, a) => { const r = L(v), ok = JSON.stringify(r) === JSON.stringify(a); console.log(ok ? 'ok   ' : 'FAUX ', nom, JSON.stringify(r)); if (!ok) process.exitCode = 1; };
verif('à pied', pied, { village: true, arbre: true, bois: true, falaises: false, marais: false });
console.log(sait(pied, [106, 37]) ? 'ok    plateau à pied' : (process.exitCode = 1, 'FAUX  plateau à pied'));
const b = remplir(LIEUX.village, true); verif('avec le bond', b, { village: true, arbre: true, bois: true, falaises: true, marais: false });
// aucun piège : de partout où l'on arrive à pied, on revient au village
let pieges = 0; const rep = new Set();
for (let i = 0; i < N * N; i++) if (pied[i] && !rep.has(i)) { const r = remplir([i % N, (i / N) | 0]); if (!sait(r, LIEUX.village)) { pieges++; if (pieges < 6) console.log('piège', i % N, (i / N) | 0); } else for (let j = 0; j < N * N; j++) if (r[j]) { /* atteint depuis i */ } if (i % 7) i += 6; }
console.log(pieges ? 'FAUX ' : 'ok   ', pieges, 'piège(s) à pied'); if (pieges) process.exitCode = 1;
for (const [p, q] of PONTS_RACINES) poserPont(p, q, 1.6, 3);
verif('avec les ponts', remplir(LIEUX.village), { village: true, arbre: true, bois: true, falaises: false, marais: true });
if (process.argv.includes('--carte')) for (let z = 0; z < N; z += 3) { let l = ''; for (let x = 0; x < N; x += 2) { const i = z * N + x; l += H[i] < 2 ? '~' : SOL[i] === 1 ? '#' : pied[i] ? '.' : H[i].toString(36).slice(-1); } console.log(l); }

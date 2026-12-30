// Le saut ordinaire (pas le bond du lynx) ne doit ouvrir aucun lieu de la vallée avant son heure.
// Large exprès : tout vol droit de 4 pas au plus, montée de 2, chute libre.
import './lancement.mjs';
const { N, LIEUX, sol, estEau, franchit, creuxDuBois } = await import('../../grandcorne/monde.js');
const ROCHERS = [[34.4, 71.2], [32.8, 73.3], [31.6, 70.2]], fendu = (x, z) => ROCHERS.some(([a, b]) => Math.hypot(x - a, z - b) < 1.9);
const enBas = (x, z) => Math.hypot(x - 22, z - 64) < 11; // creux de la source du bois, fermé par les rochers fendus
function parcourir(saut) {
const vu = new Uint8Array(N * N), file = [LIEUX.village], va = (x, z) => { const k = z * N + x; if (!vu[k]) { vu[k] = 1; file.push([x, z]); } }, bon = (x, z) => x >= 0 && z >= 0 && x < N && z < N; va(...LIEUX.village);
while (file.length) {
  const [x, z] = file.pop(), h = sol(x + .5, z + .5);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (bon(x + a, z + b) && franchit(h, x + a + .5, z + b + .5) && !fendu(x + a + .5, z + b + .5)) va(x + a, z + b);
  if (saut) for (let k = 0; k < 24; k++) for (let d = 0.5; d <= 4; d += 0.5) { const X = x + .5 + Math.cos(k * Math.PI / 12) * d, Z = z + .5 + Math.sin(k * Math.PI / 12) * d; if (!bon(X, Z) || sol(X, Z) > h + 2 || fendu(X, Z) || creuxDuBois(X, Z)) break; if (!estEau(X, Z)) va(X | 0, Z | 0); }
}
return vu;
}
for (const saut of [false, true]) { const vu = parcourir(saut); let creux = 0; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (vu[z * N + x] && enBas(x, z) && sol(x, z) < 6) creux++;
for (const [nom, v] of [['source du bois', creux > 0], ['source des falaises', vu[24 * N + 118]], ['marais', vu[108 * N + 139]], ['première île', vu[108 * N + 118]]]) { console.log(v ? 'FAUX ' : 'ok   ', nom, v ? 'ouvert trop tôt' : 'fermé', saut ? 'en sautant' : 'à pied'); if (v) process.exitCode = 1; }
}

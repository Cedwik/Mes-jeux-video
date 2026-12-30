// Peint la carte vue du ciel des grandes landes : node carte-landes.mjs sortie.ppm [côté en points]
// Puis : convertir en .webp dans grandcorne/ (voir README).
import './lancement.mjs';
import { writeFileSync } from 'node:fs';
const { L, LAC, cellule } = await import('../../grandcorne/landes.js'), { S } = await import('../../grandcorne/monde.js');
await import('../../grandcorne/lieux.js'); const { SENTES } = await import('../../grandcorne/landes.js'); // clairières, sentes : la carte peint le monde tel qu'on y marche
const T = +process.argv[3] || 1600, k = L / T, o = {}, im = Buffer.alloc(T * T * 3), H = new Float32Array(T * T), F = [];
const teinte = { [S.HERBE]: [146, 156, 78], [S.CHEMIN]: [226, 196, 138], [S.ROCHE]: [150, 150, 144], [S.SOUSBOIS]: [142, 112, 58], [S.VASE]: [112, 118, 76], [S.SABLE]: [206, 184, 132], [S.NEIGE]: [236, 238, 236], [S.LANDE]: [158, 120, 118], [S.PRE]: [160, 164, 80], [S.CENDRE]: [122, 98, 88] };
const arbre = [[206, 112, 48], [218, 150, 56], [178, 72, 46], [146, 146, 62], [66, 98, 80], [122, 132, 74], [122, 124, 120], [64, 56, 50]];
for (let z = 0; z < T; z++) for (let x = 0; x < T; x++) {
  cellule(Math.floor(x * k), Math.floor(z * k), o); const i = z * T + x; H[i] = o.h; let c = teinte[o.s]; const b = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, r = b - Math.floor(b);
  if (o.h < 2 && !o.p) { c = [52, 128, 130]; H[i] = 1; } else if (r < o.a * 1.7 && !o.m) { c = arbre[o.e]; H[i] += 3; }
  F.push(c);
}
for (let z = 0; z < T; z++) for (let x = 0; x < T; x++) { const i = z * T + x, d = x && z ? H[i] - H[i - T - 1] : 0, e = H[i] <= 1 ? 1 : Math.min(1.3, Math.max(0.6, 0.9 + d * 0.05 + H[i] * 0.0025)); for (let j = 0; j < 3; j++) im[i * 3 + j] = Math.min(255, F[i][j] * e); }
const { routes, ruisseau } = await import('../../grandcorne/landes.js'); // les routes, un peu élargies pour rester lisibles
for (const r of [...ruisseau.map((l, i) => ({ l, large: i ? 3 : 2, eau: true })), ...routes]) for (let i = 1; i < r.l.length; i++) for (let q = 0; q < 12; q++) { const X = (r.l[i - 1][0] + (r.l[i][0] - r.l[i - 1][0]) * q / 12) / k, Z = (r.l[i - 1][1] + (r.l[i][1] - r.l[i - 1][1]) * q / 12) / k, e = r.large > 2.2 ? 1.5 : 0.9; if (r.eau && Math.hypot((X * k - LAC.x) / LAC.rx, (Z * k - LAC.z) / LAC.rz) < 0.8) continue; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = Math.round(X + a), z = Math.round(Z + b); if (Math.hypot(x - X, z - Z) < e && x >= 0 && z >= 0 && x < T && z < T) { const j = (z * T + x) * 3; im.set(r.eau ? [52, 128, 130] : [240, 212, 150], j); } } }
// les sentes des lieux
const point = (X, Z, r, c) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = Math.round(X / k + a), z = Math.round(Z / k + b); if (Math.hypot(x - X / k, z - Z / k) < r && x >= 0 && z >= 0 && x < T && z < T) im.set(c, (z * T + x) * 3); } };
for (const l of SENTES) for (let i = 1; i < l.length; i++) for (let q = 0; q < 1; q += 0.1) point(l[i - 1][0] + (l[i][0] - l[i - 1][0]) * q, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * q, 0.62, [214, 186, 128]);
writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${T} ${T} 255\n`), im]));

// Match à distance : l'hôte calcule tout et envoie des photos du match ; l'invité fait tourner sa propre copie
// pour que son disque réponde tout de suite, et la recale sur chaque photo reçue. Aucun affichage ici.
import { L, W, BONUS } from './regles.js';

const a2 = v => Math.round(v * 100) / 100, PHASES = ['engagement', 'jeu', 'but', 'fin'];
export const n = (v, a, b, d = 0) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; // rien de ce qui vient du réseau n'est cru sur parole

export function photographier(m) {
  return {
    ph: PHASES.indexOf(m.phase), at: a2(m.attente), sc: m.score, ec: m.echange, st: [...m.stats.tirs, a2(m.stats.vitesse), m.stats.echange],
    p: m.palets.map(p => [p.id, a2(p.x), a2(p.z), a2(p.vx), a2(p.vz)]), j: m.joueurs.map(j => [a2(j.x), a2(j.z), a2(j.vx), a2(j.vz), a2(j.elan), a2(j.recharge)]),
    b: m.bonus ? [m.bonus.type, a2(m.bonus.z)] : 0, r: m.rideau, g: m.geant.map(a2), be: m.bemol.map(a2),
  };
}
// moi : rang de mon musicien ; avance : durée du trajet réseau, en secondes.
export function recaler(m, s, moi, avance) {
  const avant = m.phase; m.phase = PHASES[n(s.ph, 0, 3)]; m.attente = n(s.at, 0, 9); m.score = [0, 1].map(i => n(s.sc?.[i], 0, 99)); m.echange = n(s.ec, 0, 9999);
  m.stats = { tirs: [n(s.st?.[0], 0, 9999), n(s.st?.[1], 0, 9999)], vitesse: n(s.st?.[2], 0, 40), echange: n(s.st?.[3], 0, 9999) };
  for (const [k, c] of [['rideau', 'r'], ['geant', 'g'], ['bemol', 'be']]) m[k] = [0, 1].map(i => n(s[c]?.[i], 0, 20));
  m.bonus = s.b && Object.hasOwn(BONUS, s.b[0]) ? { type: s.b[0], x: 0, z: n(s.b[1], -W, W) } : null;
  const replace = m.phase === 'engagement' && avant !== 'engagement';
  m.joueurs.forEach((j, i) => {
    const q = s.j?.[i]; if (!q) return; const x = n(q[0], -L, L), z = n(q[1], -W, W), vx = n(q[2], -20, 20), vz = n(q[3], -20, 20), loin = Math.hypot(x - j.x, z - j.z);
    if (i === moi) { const k = replace || loin > 3 ? 1 : loin > 1.6 ? 0.2 : Math.hypot(j.vx, j.vz) < 1 ? 0.25 : 0.04; j.x += (x - j.x) * k; j.z += (z - j.z) * k; return; }
    const cx = x + vx * avance, cz = z + vz * avance, k = replace || loin > 3 ? 1 : 0.45; j.x += (cx - j.x) * k; j.z += (cz - j.z) * k; j.vx = vx; j.vz = vz; j.elan = n(q[4], 0, 0.2); j.recharge = n(q[5], 0, 3);
    if (j.elan) { const v = Math.hypot(vx, vz) || 1; j.dx = vx / v; j.dz = vz / v; } const v = Math.max(j.vitesse, 1); j.ordre.mx = n(vx / v, -1, 1); j.ordre.mz = n(vz / v, -1, 1);
  });
  const vus = (Array.isArray(s.p) ? s.p : []).slice(0, 4).map(q => ({ id: n(q[0], 0, 1e6), x: n(q[1], -L - 1, L + 1), z: n(q[2], -W, W), vx: n(q[3], -30, 30), vz: n(q[4], -30, 30) }));
  m.palets = vus.map(v => {
    let p = m.palets.find(q => q.id === v.id); if (!p) return Object.assign(m.palet(v.x, v.z), v);
    if (p.dernier === m.joueurs[moi] && m.temps - (p.touche ?? -9) < avance * 2 + 0.08) return p; // je viens de le frapper : l'hôte ne le sait pas encore
    let x = v.x + v.vx * avance, z = v.z + v.vz * avance, vz = v.vz; const lz = W - 0.5; if (Math.abs(z) > lz) { z = Math.sign(z) * (2 * lz - Math.abs(z)); vz = -vz; }
    const k = Math.hypot(x - p.x, z - p.z) > 2.6 || m.phase !== 'jeu' ? 1 : 0.4; p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.vx = v.vx; p.vz = vz; return p;
  });
}
// Chez l'hôte : le disque d'un invité est amené là où l'invité le voit. pos = [x, z, vx, vz], avance = trajet réseau.
export function guider(j, pos, avance) {
  const x = n(pos[0], -L, L, j.x) + n(pos[2], -20, 20) * avance, z = n(pos[1], -W, W, j.z) + n(pos[3], -20, 20) * avance, dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz);
  if (d < 0.02 || d > 6) return; const k = Math.min(0.5, 0.6 / d); j.x += dx * k; j.z += dz * k;
}

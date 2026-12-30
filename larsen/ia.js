// Les musiciens joués par l'ordinateur. Chaque équipe se partage le travail :
// celui qui peut atteindre le palet le premier l'attaque, l'autre garde le but.
import { L, W, BUT, BANDE, R_PALET } from './regles.js';

export const NIVEAUX = {
  garage: { nom: 'Garage', reflexe: 0.34, erreur: 1.0, allure: 0.7, elan: 0.3 },
  club: { nom: 'Club', reflexe: 0.2, erreur: 0.5, allure: 0.87, elan: 0.65 },
  stade: { nom: 'Stade', reflexe: 0.09, erreur: 0.15, allure: 1, elan: 0.95 },
};
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const lz = W - R_PALET;
function replier(z) { // rebonds sur les bandes
  const t = 4 * lz; let u = ((z + lz) % t + t) % t; return u > 2 * lz ? 3 * lz - u : u - lz;
}

export class Cerveau {
  constructor(j, niveau) { this.j = j; this.n = NIVEAUX[niveau]; this.attente = 0; this.cible = { x: j.x, z: j.z }; this.frappe = null; }
  // s : sens de l'attaque (+1 pour l'équipe de gauche). u = x * s, donc notre camp est toujours u < 0.
  delai(p, j, s) {
    for (let t = 0; t < 1.7; t += 0.06) {
      const u = (p.x + p.vx * t) * s, z = replier(p.z + p.vz * t);
      if (u > -BANDE || u < -L) continue;
      if (Math.hypot(u - j.x * s, z - j.z) - j.r < j.vitesse * t) return { t, u, z };
    }
    return null;
  }
  avancer(match, dt) {
    const j = this.j, s = j.eq ? -1 : 1, n = this.n;
    if ((this.attente -= dt) <= 0) { this.attente = n.reflexe * (0.7 + match.hasard() * 0.6); this.decider(match, s); }
    let dx = this.cible.x - j.x, dz = this.cible.z - j.z; const d = Math.hypot(dx, dz), o = j.ordre;
    const k = d < 0.12 ? 0 : Math.min(1, d / 0.7) * n.allure; o.mx = d ? dx / d * k : 0; o.mz = d ? dz / d * k : 0;
    // Le coup part quand on est bien placé derrière le palet.
    const p = this.frappe;
    if (p && match.palets.includes(p) && match.phase === 'jeu') {
      const px = p.x - j.x, pz = p.z - j.z, e = Math.hypot(px, pz);
      if (e < j.r + R_PALET + 1.1 && px * s > 0.35) {
        o.mx = px / e; o.mz = pz / e;
        if (e < j.r + R_PALET + 0.75 && !j.recharge) { if (match.hasard() < n.elan) o.elan = true; this.frappe = null; }
      }
    }
  }
  decider(match, s) {
    const j = this.j, ami = match.joueurs.find(a => a.eq === j.eq && a !== j), flou = () => (match.hasard() * 2 - 1) * this.n.erreur;
    this.frappe = null;
    let p = null, urgence = 1e9;
    for (const q of match.palets) { const v = q.vx * s, c = q.x * s + (v < 0 ? v * 0.8 : 0); if (c < urgence) { urgence = c; p = q; } }
    const viser = (u, z) => { this.cible = { x: s * u, z: borne(z, -W + j.r, W - j.r) }; };
    if (!p || match.phase !== 'jeu') { viser(j.rang ? -7.6 : -4.6, (j.rang ? -1 : 1) * 1.3); return; }
    const u = p.x * s, vu = p.vx * s, moi = this.delai(p, j, s), lui = this.delai(p, ami, s);
    const devant = moi && (!lui || moi.t < lui.t - 0.02 || (Math.abs(moi.t - lui.t) <= 0.02 && !j.rang));
    // Où le palet franchirait notre ligne de but.
    const fuite = vu < -0.5 ? replier(p.z + p.vz * ((L - 1.6 + u) / -vu)) : p.z * 0.6;
    if (devant) {
      if (u < j.x * s - 0.2 && vu > -6) { // le palet est dans notre dos : le contourner, sinon c'est un but contre son camp
        const cote = j.z >= p.z ? 1 : -1; viser(Math.max(u - 1.6, -L + j.r), p.z + (Math.abs(p.z) > W - 2.6 ? -Math.sign(p.z) : cote) * 1.5);
        if (u < -L + 1.7) viser(-L + j.r, p.z - Math.sign(p.z || 1) * 1.6);
        return;
      }
      const adv = match.joueurs.filter(a => a.eq !== j.eq); // viser le coin le moins gardé
      const but = [-0.8, 0, 0.8].map(k => k * BUT).sort((a, b) => Math.min(...adv.map(q => Math.abs(q.z - b))) - Math.min(...adv.map(q => Math.abs(q.z - a))))[0];
      const ax = L - moi.u, az = but + flou() * 2 - moi.z, a = Math.hypot(ax, az), recul = j.r + R_PALET + 0.35;
      viser(moi.u - ax / a * recul, moi.z - az / a * recul + flou()); this.frappe = p;
    } else {
      const seul = ami.x * s < -6.4; // l'ami garde déjà le but : monter
      if (seul) viser(-4, borne(p.z * 0.7 + flou(), -3.6, 3.6));
      else viser(-L + 1.9, borne(fuite + flou(), -BUT + 0.4, BUT - 0.4));
    }
  }
}

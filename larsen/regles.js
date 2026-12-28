// Les règles du match, sans aucun affichage : on peut les faire tourner dans Node.
// Terrain : x va d'un but à l'autre (équipe 0 à gauche), z d'une bande à l'autre.
export const L = 10, W = 5.6, BUT = 3.8, BANDE = 1.75, R_PALET = 0.5, COIN = 1.8; // COIN : pan coupé des quatre angles

// Réglages des musiciens. frappe : force ajoutée au palet pendant un élan.
export const PERSOS = {
  gaspard: { nom: 'Gaspard', role: 'chant', trait: 'Équilibré', vitesse: 8.6, frappe: 6, rayon: 0.95, repos: 0.95 },
  berthe: { nom: 'Berthe', role: 'batterie', trait: 'Large, mais lente', vitesse: 7.3, frappe: 7, rayon: 1.14, repos: 1.1 },
  lupin: { nom: 'Lupin', role: 'guitare', trait: 'Rapide, mais petit', vitesse: 10, frappe: 5, rayon: 0.84, repos: 0.7 },
  igor: { nom: 'Igor', role: 'basse', trait: 'Frappe très fort', vitesse: 8, frappe: 10, rayon: 0.92, repos: 1.25 },
};

export const BONUS = {
  ampli: { nom: 'Ampli', effet: 'disques géants' },
  rappel: { nom: 'Rappel', effet: 'un palet de plus' },
  rideau: { nom: 'Rideau', effet: 'but protégé une fois' },
  bemol: { nom: 'Bémol', effet: 'adversaires ralentis' },
};

const lzMax = W - R_PALET, PAS = 1 / 240, DUREE_ELAN = 0.2, VITESSE_ELAN = 19;
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

export class Match {
  constructor({ equipes, bonus = true, objectif = 5, hasard = Math.random }) {
    Object.assign(this, { avecBonus: bonus, objectif, hasard });
    this.score = [0, 0]; this.temps = 0; this.evenements = [];
    this.rideau = [0, 0]; this.geant = [0, 0]; this.bemol = [0, 0];
    this.bonus = null; this.prochainBonus = 7;
    this.invite = false; // vrai chez un joueur à distance : copie d'un match calculé par l'hôte, elle ne décide rien
    this.palets = []; this.echange = 0; this.reste = 0; this.noPalet = 0;
    this.stats = { tirs: [0, 0], vitesse: 0, echange: 0 };
    this.joueurs = equipes.flatMap((e, eq) => e.map((perso, rang) => ({
      perso, eq, rang, ...PERSOS[perso], x: 0, z: 0, vx: 0, vz: 0, r: PERSOS[perso].rayon,
      elan: 0, recharge: 0, dx: 0, dz: 0, choc: 0, ordre: { mx: 0, mz: 0, elan: false },
    })));
    this.placer(); this.engager(hasard() < 0.5 ? 0 : 1, 1.8);
  }
  dire(type, d = {}) { this.evenements.push({ type, ...d }); }
  placer() {
    for (const j of this.joueurs) {
      const s = j.eq ? 1 : -1;
      j.x = s * (j.rang ? 7.8 : 4.4); j.z = j.rang ? -1.4 : 1.4; j.vx = j.vz = j.elan = 0;
    }
  }
  engager(vers, attente = 1.2) { this.phase = 'engagement'; this.vers = vers; this.attente = attente; this.palets = [this.palet(0, 0)]; }
  palet(x, z) { return { id: this.noPalet++, x, z, vx: 0, vz: 0, dernier: null, tir: null, cote: 0, sejour: 0, bruit: 0 }; }
  lancer(p, vers, v = 6.5) {
    const a = (this.hasard() - 0.5) * 1.3; p.vx = (vers ? 1 : -1) * v * Math.cos(a); p.vz = v * Math.sin(a); p.sejour = 0;
  }
  avancer(dt) {
    this.reste += Math.min(dt, 0.1);
    while (this.reste >= PAS) { this.reste -= PAS; this.pas(PAS); }
    const e = this.evenements; this.evenements = []; return e;
  }
  pas(dt) {
    if (this.phase === 'fin') return;
    this.temps += dt;
    for (const j of this.joueurs) this.bougerJoueur(j, dt);
    const [a, b, c, d] = this.joueurs; this.ecarter(a, b); this.ecarter(c, d);
    if (this.phase === 'engagement') {
      this.attente -= dt;
      if (this.attente <= 0 && !this.invite) { this.phase = 'jeu'; this.lancer(this.palets[0], this.vers); this.dire('engagement', { vers: this.vers }); }
      return;
    }
    if (this.phase === 'but') {
      this.attente -= dt; if (this.attente <= 0 && !this.invite) { this.placer(); this.engager(this.vers); } return;
    }
    for (const t of ['geant', 'bemol']) for (const e of [0, 1]) this[t][e] = Math.max(0, this[t][e] - dt);
    this.gererBonus(dt);
    for (const p of [...this.palets]) { this.bougerPalet(p, dt); if (this.phase !== 'jeu') return; }
  }
  bougerJoueur(j, dt) {
    const o = j.ordre; j.recharge = Math.max(0, j.recharge - dt); j.choc = Math.max(0, j.choc - dt);
    const vise = j.rayon * (this.geant[j.eq] > 0 ? 1.45 : 1); j.r += (vise - j.r) * Math.min(1, dt * 9);
    let n = Math.hypot(o.mx, o.mz), mx = o.mx, mz = o.mz;
    if (n > 1) { mx /= n; mz /= n; n = 1; }
    if (o.elan && !j.recharge && !j.elan && this.phase !== 'but') {
      // Sans direction donnée, l'élan part vers l'adversaire.
      const q = n > 0.15 ? n : 1; j.dx = n > 0.15 ? mx / q : (j.eq ? -1 : 1); j.dz = n > 0.15 ? mz / q : 0;
      j.elan = DUREE_ELAN; j.recharge = j.repos; this.dire('elan', { j });
    }
    o.elan = false;
    if (j.elan > 0) { j.elan = Math.max(0, j.elan - dt); j.vx = j.dx * VITESSE_ELAN; j.vz = j.dz * VITESSE_ELAN; }
    else {
      const v = j.vitesse * (this.bemol[j.eq] > 0 ? 0.55 : 1), k = 1 - Math.exp(-dt * 14);
      j.vx += (mx * v - j.vx) * k; j.vz += (mz * v - j.vz) * k;
    }
    j.x += j.vx * dt; j.z += j.vz * dt; this.garder(j);
  }
  garder(j) {
    const s = j.eq ? 1 : -1, x = borne(j.x * s, BANDE + 0.2, L - j.r), z = borne(j.z, -W + j.r, W - j.r);
    if (x !== j.x * s) { j.x = x * s; j.vx = 0; } if (z !== j.z) { j.z = z; j.vz = 0; }
    const a = Math.abs(j.x) + Math.abs(j.z) - (L + W - COIN - j.r * Math.SQRT2);
    if (a > 0) { j.x -= s * a / 2; j.z -= Math.sign(j.z) * a / 2; }
  }
  ecarter(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, m = a.r + b.r - d;
    if (m <= 0) return;
    const nx = dx / d * m / 2, nz = dz / d * m / 2; a.x -= nx; a.z -= nz; b.x += nx; b.z += nz; this.garder(a); this.garder(b);
  }
  bougerPalet(p, dt) {
    p.bruit = Math.max(0, p.bruit - dt); if (p.tir && (p.tir.t -= dt) < 0) p.tir = null;
    const v0 = Math.hypot(p.vx, p.vz), max = Math.min(26, 19 + this.echange * 0.35), f = v0 > max ? max / v0 : v0 > 4 ? Math.exp(-0.16 * dt) : 1;
    p.vx *= f; p.vz *= f;
    // Au milieu, personne ne peut toucher le palet : un tapis l'entraîne toujours vers un camp.
    if (Math.abs(p.x) < BANDE + 0.3 && Math.abs(p.vx) < 3) p.vx += (p.vx || (p.dernier?.eq ? -1 : 1)) > 0 ? 9 * dt : -9 * dt;
    if (v0 < 1 && this.phase === 'jeu') p.vx -= Math.sign(p.x) * 3 * dt; // l'air de la table ne laisse rien s'endormir
    p.x += p.vx * dt; p.z += p.vz * dt;
    // Règle des sept secondes : un palet gardé trop longtemps repart chez l'adversaire.
    const cote = Math.abs(p.x) < BANDE ? 0 : Math.sign(p.x);
    if (cote !== p.cote) { p.cote = cote; p.sejour = 0; } else if (cote) p.sejour += dt;
    if (p.sejour > 7 && !this.invite) { p.z *= 0.8; this.lancer(p, cote < 0 ? 1 : 0, 9); p.dernier = null; this.dire('larsen', { p }); }
    this.murs(p);
    if (this.phase !== 'jeu') return;
    for (const j of this.joueurs) this.toucher(j, p);
    if (this.bonus && !this.invite && Math.hypot(p.x - this.bonus.x, p.z - this.bonus.z) < R_PALET + 0.62 && p.dernier) this.prendre(p);
  }
  murs(p) {
    const lz = W - R_PALET;
    if (Math.abs(p.z) > lz && p.z * p.vz >= 0) {
      const v = Math.abs(p.vz); p.z = Math.sign(p.z) * lz; p.vz *= -0.94; this.cogner(p, v);
    }
    const angle = Math.abs(p.x) + Math.abs(p.z) - (L + W - COIN - R_PALET * Math.SQRT2);
    if (angle > 0 && Math.abs(p.z) > BUT) {
      const nx = -Math.sign(p.x) * Math.SQRT1_2, nz = -Math.sign(p.z) * Math.SQRT1_2, vn = p.vx * nx + p.vz * nz;
      p.x += nx * angle * Math.SQRT1_2; p.z += nz * angle * Math.SQRT1_2;
      if (vn < 0) { p.vx -= 1.94 * vn * nx; p.vz -= 1.94 * vn * nz; this.cogner(p, -vn); }
    }
    const s = Math.sign(p.x), eq = s < 0 ? 0 : 1, ax = Math.abs(p.x), lx = L - R_PALET;
    if (ax <= lx) return;
    if (Math.abs(p.z) > BUT - R_PALET * 0.4 && ax < L + 0.2) {
      p.x = s * lx; if (p.vx * s > 0) { this.cogner(p, Math.abs(p.vx)); p.vx *= -0.94; }
    } else if (this.rideau[eq] && p.vx * s > 0) {
      if (!this.invite) this.rideau[eq] = 0; p.x = s * lx; p.vx *= -1; this.dire('parade', { eq, p });
    } else {
      p.z = borne(p.z, -BUT + R_PALET, BUT - R_PALET); if (ax > L + 0.7) if (this.invite) { p.x = s * (L + 0.7); p.vx = 0; } else this.marquer(eq ? 0 : 1, p);
    }
  }
  cogner(p, v) { if (v > 1.5 && !p.bruit) { p.bruit = 0.09; this.dire('mur', { p, v }); } }
  toucher(j, p) {
    const dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, dz) || 0.001, s = j.r + R_PALET;
    if (d >= s) return;
    const nx = dx / d, nz = dz / d, vn = (p.vx - j.vx) * nx + (p.vz - j.vz) * nz;
    if (vn < 0) {
      // Un tir seulement dévié par le défenseur reste le but du tireur.
      if (p.dernier && p.dernier.eq !== j.eq && p.vx * (j.eq ? 1 : -1) > 4) p.tir = { j: p.dernier, t: 1.3 };
      p.vx -= 1.9 * vn * nx; p.vz -= 1.9 * vn * nz;
      if (j.elan > 0) { p.vx += nx * j.frappe; p.vz += nz * j.frappe; }
      p.touche = this.temps;
      if (p.dernier !== j) { if (p.dernier && p.dernier.eq !== j.eq) this.echange++; p.dernier = j; }
      this.stats.echange = Math.max(this.stats.echange, this.echange);
      const v = Math.hypot(p.vx, p.vz), neuf = !p.bruit;
      this.stats.vitesse = Math.max(this.stats.vitesse, Math.min(v, 26));
      if (p.vx * (j.eq ? -1 : 1) > 5) this.stats.tirs[j.eq]++;
      if (vn < -1.5 && neuf) { p.bruit = 0.09; j.choc = 0.18; this.dire('frappe', { j, p, v, elan: j.elan > 0 }); }
    }
    p.x = j.x + nx * s; p.z = j.z + nz * s;
    // Palet coincé contre la bande : c'est le disque qui recule.
    const z = borne(p.z, -W + R_PALET, W - R_PALET), ex = Math.abs(p.z) > BUT ? L - R_PALET : L + 2, x = borne(p.x, -ex, ex);
    if (z !== p.z || x !== p.x) { j.x += x - p.x; j.z += z - p.z; p.x = x; p.z = z; this.garder(j); this.glisser(j, p); }
  }
  glisser(j, p) { // il s'échappe le long de la bande, du côté libre
    const lat = Math.abs(p.z) > lzMax - 0.02, k = lat ? 'x' : 'z', v = lat ? 'vx' : 'vz', f = lat ? 'vz' : 'vx';
    const sens = Math.sign(p[k] - j[k]) || 1; p[f] = -Math.sign(p[lat ? 'z' : 'x']) * 2.5; if (p[v] * sens < 6) p[v] = sens * 6;
  }
  marquer(eq, p) {
    this.score[eq]++; let j = p.dernier; if (j && j.eq !== eq && p.tir) j = p.tir.j; this.vers = 1 - eq;
    this.dire('but', { eq, j, contre: !!j && j.eq !== eq, p, echange: this.echange, v: Math.hypot(p.vx, p.vz) });
    this.echange = 0; this.bonus = null; this.prochainBonus = 6; this.geant = [0, 0]; this.bemol = [0, 0];
    if (this.score[eq] >= this.objectif) { this.phase = 'fin'; this.dire('fin', { eq }); } else { this.phase = 'but'; this.attente = 2.1; }
    this.palets = [];
  }
  gererBonus(dt) {
    if (!this.avecBonus || this.bonus || this.invite) return;
    if ((this.prochainBonus -= dt) > 0) return;
    const types = Object.keys(BONUS).filter(t => t !== 'rappel' || this.palets.length < 2);
    this.bonus = { type: types[Math.floor(this.hasard() * types.length)], x: 0, z: (this.hasard() * 2 - 1) * (W - 1.4) };
    this.dire('apparait', { bonus: this.bonus });
  }
  prendre(p) {
    const { type } = this.bonus, eq = p.dernier.eq; this.bonus = null; this.prochainBonus = 9;
    if (type === 'ampli') this.geant[eq] = 9;
    if (type === 'rideau') this.rideau[eq] = 1;
    if (type === 'bemol') this.bemol[1 - eq] = 5;
    if (type === 'rappel') { const q = this.palet(0, 0); q.dernier = p.dernier; this.lancer(q, eq ? 0 : 1, 9); this.palets.push(q); }
    this.dire('bonus', { genre: type, eq, p });
  }
}

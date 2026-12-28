// La salle en ligne : qui est là, qui joue où, et l'échange des états entre l'hôte et ses invités.
import { PERSOS } from './regles.js';
import { NIVEAUX } from './ia.js';
import { photographier, recaler, guider, n } from './synchro.js';
import { relier } from './reseau.js';

const CADENCE = 1 / 25, nomPropre = t => String(t ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 12) || 'Joueur', persoSur = p => Object.hasOwn(PERSOS, p) ? p : 'gaspard';

export class Salon {
  // avis(type, donnees) : 'places', 'match', 'evenement', 'pause', 'ferme'
  constructor(avis) { this.avis = avis; this.ouvert = false; }
  async ouvrir(code, hote, profil) {
    this.essai = (this.essai || 0) + 1; const e = this.essai;
    Object.assign(this, { code, hote, profil: { ...profil, eq: null }, places: [], manche: 0, sac: null, equipes: null, retard: 0, elans: 0, attente: 0, invites: new Map(), sceau: Math.random().toString(36).slice(2, 10), evs: [], evNo: 0, evVu: 0, suspendu: false, hotePair: null, vuLe: performance.now(), match: null });
    if (hote) this.places = [{ p: null, nom: nomPropre(profil.nom), perso: profil.perso, eq: 0 }];
    const canal = await relier(code, hote, (p, d) => { if (e === this.essai) this.recevoir(p, d); }, p => { if (e === this.essai) this.partir(p); });
    if (e !== this.essai) { canal.fermer(); return false; }
    this.canal = canal; this.ouvert = true; this.publier();
    if (!hote) { const fin = performance.now() + 8000; while (!this.hotePair && performance.now() < fin && this.ouvert) await new Promise(r => setTimeout(r, 100)); if (!this.hotePair) { this.fermer(); throw Error('Aucune salle ne porte ce code. L’hôte doit garder le jeu ouvert.'); } }
    return true;
  }
  fermer() { this.essai = (this.essai || 0) + 1; this.canal?.fermer(); this.canal = null; this.ouvert = false; this.match = null; }
  partir(p) {
    if (!this.ouvert) return;
    if (!this.hote) { if (p === this.hotePair || p === null) { this.fermer(); this.avis('ferme'); } return; }
    if (p === null) { this.fermer(); this.avis('ferme'); return; }
    const i = this.places.findIndex(q => q.p === p); this.invites.delete(p); if (i > 0) { const [q] = this.places.splice(i, 1); this.avis('places', { parti: q.nom, rang: q.rang }); }
  }
  recevoir(p, d) {
    if (!d || typeof d !== 'object') return;
    if (this.hote) {
      if (d.h) return; let v = this.invites.get(p);
      if (!v) { if (this.places.length >= 4) return; const c = [0, 1].map(e => this.places.filter(q => q.eq === e).length); v = { e: n(d.e, 0, 1e9), du: 0, s: String(d.s ?? '').slice(0, 12) }; this.invites.set(p, v); this.places.push(v.q = { p, nom: nomPropre(d.nom), perso: persoSur(d.perso), eq: c[0] > c[1] ? 1 : 0, rang: null }); this.avis('places', { arrive: v.q.nom }); }
      const q = v.q, nom = nomPropre(d.nom), perso = persoSur(d.perso), change = q.nom !== nom || q.perso !== perso; q.nom = nom; q.perso = perso;
      if ((d.eq === 0 || d.eq === 1) && d.eq !== v.voeu) { v.voeu = d.eq; if (d.eq !== q.eq) this.changer(q, d.eq); } if (change) this.avis('places', {});
      v.o = [n(d.o?.[0], -1, 1), n(d.o?.[1], -1, 1)]; const e = n(d.e, 0, 1e9); if (e > v.e) v.du = 0.15; v.e = e; v.t = n(d.t, 0, 1e12); v.vu = performance.now();
      const j = this.match?.joueurs[q.rang]; if (j && q.rang !== null && d.m === this.manche && Array.isArray(d.q) && this.match.phase === 'jeu') guider(j, d.q, n(d.l, 0, 0.14)); return;
    }
    if (!d.h || (this.hotePair && p !== this.hotePair)) return; this.hotePair = p; this.vuLe = performance.now();
    const moi = (Array.isArray(d.pl) ? d.pl : []).slice(0, 4).find(q => q?.s === this.sceau); if (!moi && d.pl?.length >= 4) { this.fermer(); this.avis('ferme', { plein: true }); return; }
    if (typeof d.ec?.[this.sceau] === 'number') { const a = (performance.now() - d.ec[this.sceau]) / 1000; if (a > 0 && a < 2) this.retard += (a - this.retard) * 0.1; }
    const cle = JSON.stringify(d.pl) + JSON.stringify(d.rg); if (cle !== this.cle) { this.cle = cle; this.places = d.pl.slice(0, 4).map(q => ({ nom: nomPropre(q.nom), perso: persoSur(q.perso), eq: q.eq ? 1 : 0, moi: q.s === this.sceau, rang: q.r })); this.reglages = { salle: Object.hasOwn(NIVEAUX, d.rg?.salle) ? d.rg.salle : 'club', buts: n(d.rg?.buts, 1, 9, 5) }; this.avis('places', {}); }
    if (d.m && d.m !== this.manche && Array.isArray(d.eq) && moi && Number.isInteger(moi.r)) { this.manche = d.m; this.evVu = 0; const eq = [0, 1].map(e => [0, 1].map(r => persoSur(d.eq[e]?.[r]))); this.avis('match', { equipes: eq, rang: n(moi.r, 0, 3), objectif: this.reglages.buts }); }
    if (!!d.pa !== this.suspendu) { this.suspendu = !!d.pa; this.avis('pause', { oui: this.suspendu }); }
    if (this.match && d.m === this.manche && !d.s) { this.match = null; this.avis('retour'); return; }
    if (d.m === this.manche && this.match && d.s) {
      recaler(this.match, d.s, this.rang, Math.min(this.retard / 2, 0.14));
      for (const [no, ev] of Array.isArray(d.ev) ? d.ev : []) if (no > this.evVu) { this.evVu = no; this.avis('evenement', ev); }
    }
  }
  changer(q, eq) { // déplace quelqu'un ; si l'équipe est pleine, il échange avec le dernier arrivé
    const la = this.places.filter(x => x.eq === eq && x !== q); if (la.length >= 2) la.at(-1).eq = q.eq; q.eq = eq; this.avis('places', {});
  }
  changerMoi() { if (this.hote) { this.changer(this.places[0], 1 - this.places[0].eq); this.publier(); } else { const m = this.places.find(q => q.moi); this.profil.eq = m?.eq ? 0 : 1; this.publier(); } }
  // L'hôte compose les équipes : les personnes d'abord, l'ordinateur complète.
  composer() {
    const pris = this.places.map(q => q.perso), libres = Object.keys(PERSOS).filter(k => !pris.includes(k)).sort(() => Math.random() - 0.5), eq = [[], []];
    for (const q of this.places) { q.rang = q.eq * 2 + eq[q.eq].length; eq[q.eq].push(q.perso); } for (const e of eq) while (e.length < 2) e.push(libres.pop() || 'igor'); this.equipes = eq; return eq;
  }
  demarrer(match, rang) { this.match = match; this.rang = rang; if (this.hote) { this.manche++; this.evs = []; this.evNo = 0; } else match.invite = true; }
  noter(e) { // événements que l'invité ne peut pas deviner seul
    if (!['but', 'fin', 'bonus', 'parade', 'larsen'].includes(e.type)) return; const j = this.match.joueurs.indexOf(e.j);
    this.evs.push([++this.evNo, { type: e.type, eq: e.eq, genre: e.genre, contre: e.contre, v: e.v && Math.round(e.v), j, x: e.p && Math.round(e.p.x), z: e.p && Math.round(e.p.z) }]); if (this.evs.length > 6) this.evs.shift();
  }
  // À chaque image, avant d'avancer le match.
  avancer(dt) {
    if (!this.ouvert) return;
    if (this.hote) for (const [p, v] of this.invites) { if (performance.now() - v.vu > 7000) { this.partir(p); continue; } const j = this.match?.joueurs[v.q.rang]; if (!j || v.q.rang === null || !v.o) continue; [j.ordre.mx, j.ordre.mz] = v.o; v.du -= dt; if (v.du > 0) { j.ordre.elan = true; if (j.elan > 0) v.du = 0; } }
    else { const j = this.match?.joueurs[this.rang]; if (j?.ordre.elan && !j.recharge) this.elans++; if (performance.now() - this.vuLe > 9000) { this.fermer(); this.avis('ferme'); return; } }
    if ((this.attente -= dt) <= 0) this.publier();
  }
  publier() {
    if (!this.canal) return; this.attente = this.match ? CADENCE : 0.3;
    if (this.hote) this.canal.envoyer({ h: 1, pl: this.places.map(q => ({ nom: q.nom, perso: q.perso, eq: q.eq, r: q.rang ?? null, s: q.p ? this.invites.get(q.p)?.s : 'hote' })), rg: this.reglages, m: this.manche, eq: this.equipes, pa: this.suspendu ? 1 : 0, ec: Object.fromEntries([...this.invites.values()].map(v => [v.s, v.t])), s: this.match ? photographier(this.match) : null, ev: this.evs });
    else { const j = this.match?.joueurs[this.rang]; this.canal.envoyer({ s: this.sceau, nom: this.profil.nom, perso: this.profil.perso, eq: this.profil.eq, o: j ? [Math.round(j.ordre.mx * 100) / 100, Math.round(j.ordre.mz * 100) / 100] : [0, 0], e: this.elans, m: this.manche, l: Math.min(0.14, Math.round(this.retard * 500) / 1000), q: j ? [j.x, j.z, j.vx, j.vz].map(v => Math.round(v * 100) / 100) : null, t: Math.round(performance.now()) }); }
  }
}

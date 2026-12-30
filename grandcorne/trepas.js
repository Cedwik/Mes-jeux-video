// Tomber dans les landes : l'esprit se lève au feu le plus proche, retourne à son corps ou renaît sur place. Et l'usure de ce que l'on porte.
import * as W from './landes.js';
export const RENAITRE = 0.25, TOMBER = 0.1, TOUS = 'usure';
/** c : { E(), J, U, V, M, son, objets, relais, landes(), sauver, pvMax, revenir([x, z]), gisant(x, z), OBJETS } */
export function brancherTrepas(c) {
  const { J, U, V, OBJETS } = c, L = () => c.landes(), u = () => (c.E().usure ??= {}); let gisant = null;
  const corps = () => L()?.corps || null;
  const montrer = () => { gisant?.oublier(); gisant = null; const p = corps(); if (p) gisant = c.gisant(p.x, p.z); };
  const reprendre = (part, dit) => { L().corps = null; J.esprit = false; montrer(); J.pv = Math.max(1, Math.round(c.pvMax() * part)); J.combat = 0; J.cache = 4; J.repit = 1.5; c.son('source'); V.eclats(J.x, J.y + 1, J.z, ['#7ff0d0', '#d2f4ec', '#f0ad3a'], 44, { force: 3, haut: 6, vie: 1.3, grav: 3 }); U.annoncer(...dit, 2600); c.sauver(); };
  const T = {
    usure: id => Math.min(1, u()[id] || 0), brise: id => (u()[id] || 0) >= 1,
    /** Use un objet porté, ou tous. Prévient aux trois quarts, puis quand il ne sert plus. */
    user(n, qui = TOUS) {
      const E = c.E(), l = Object.values(E.porte).filter(id => id && OBJETS[id]); for (const id of qui === TOUS ? l : [qui].filter(q => l.includes(q))) { const a = u()[id] || 0, b = u()[id] = Math.min(1, +(a + n).toFixed(4)); if (a < 1 && b >= 1) { U.avis(`${OBJETS[id].nom} : hors d'usage, à faire réparer`); J.pv = Math.min(J.pv, c.pvMax()); } else if (a < 0.75 && b >= 0.75) U.avis(`${OBJETS[id].nom} : bien usé, un marchand peut le réparer`); }
    },
    /** Un coup reçu use au hasard ce qui couvre ; un coup donné use l'arme. */
    coupRecu() { if (!L()) return; const E = c.E(), l = Object.keys(E.porte).filter(p => p !== 'baton' && E.porte[p]); if (l.length) T.user(0.004, E.porte[l[Math.random() * l.length | 0]]); },
    coupDonne() { if (L()) T.user(0.0006, c.E().porte.baton); },
    prix: id => { const o = OBJETS[id], n = u()[id] || 0; return o && n > 0.005 ? n * (4 + (o.niveau || 1) * 0.6) * (1 + (o.q || 0) * 0.5) : 0; },
    prixTout() { return Math.ceil([...new Set([...Object.values(c.E().porte), ...c.E().sac])].reduce((s, id) => s + T.prix(id), 0)); },
    reparer(id) { const E = c.E(), p = id ? Math.ceil(T.prix(id)) : T.prixTout(); if (!p || E.glands < p) return false; E.glands -= p; if (id) delete u()[id]; else E.usure = {}; return true; },
    /** Après la chute : le corps reste, l'esprit part du feu le plus proche. */
    lever() { const p = { x: +J.x.toFixed(1), z: +J.z.toFixed(1) }, r = [...c.relais()].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; L().corps = p; c.revenir(W.pied(r.x + 2, r.z + 2)); J.esprit = true; montrer(); c.sauver(); U.annoncer('Vous marchez en esprit', `${r.nom}. Rejoignez votre corps, ou renaissez ici.`, 4200); },
    installer() {
      c.objets.push({ esprit: true, x: () => corps()?.x ?? -1e6, z: () => corps()?.z ?? 0, r: 5, verbe: () => 'Reprendre corps', quand: () => !!J.esprit, agir: () => reprendre(0.6, ['Vous reprenez corps', 'Les bêtes ne vous voient pas pendant quatre secondes.']) });
      for (const r of c.relais()) c.objets.push({ esprit: true, x: () => r.x, z: () => r.z, r: 5, verbe: () => 'Renaître ici', quand: () => !!J.esprit, agir: async () => { const i = await U.dire(r.nom, `Le feu peut te refaire un corps ici même. Il prendra sa part : tout ce que tu portes s'usera d'un quart.`, ['Renaître ici', 'Aller chercher mon corps']); if (i === 0 && J.esprit) { T.user(RENAITRE); reprendre(1, ['Vous renaissez', r.nom]); } } });
      if (corps()) { J.esprit = true; montrer(); }
    },
    /** Pour les essais : debout tout de suite. */
    debout() { if (J.esprit) reprendre(1, ['', '']); },
    but: () => J.esprit ? ['Votre corps', 'Rejoignez-le, ou renaissez à un feu contre un peu d\'usure.', [corps().x, corps().z]] : null,
    maj() { if (gisant && Math.random() < 0.12) V.eclats(corps().x, gisant.racine.position.y + 0.4, corps().z, ['#7ff0d0', '#d2f4ec'], 1, { force: 0.5, haut: 3, grav: -1, vie: 2, taille: 0.14 }); },
  };
  return T;
}

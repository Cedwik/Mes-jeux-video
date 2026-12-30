// Renom auprès des villages, et trois tâches par jour affichées sur leurs panneaux.
import { h, icone } from './interface.js';
import * as W from './landes.js';
import { GENS } from './sites.js';
import { LIEUX } from './lieux.js';
import { PAYS } from './faune.js';
import { BETES } from './donnees.js';
import { hasard } from './voxels.js';
export const RANGS = [['Étranger', 0], ['Connu', 150], ['Bienvenu', 450], ['Ami', 1000], ['Chez vous', 2000]];
export const CLANS = { drudar: { nom: 'Drudar', lieux: ['drudar'] }, halrouh: { nom: 'Halrouh', lieux: ['halrouh'] }, haltes: { nom: 'Les gens des haltes', lieux: ['chez_fougere', 'chez_merisier', 'chez_suie'], aussi: ['chez_meule', 'chez_sphaigne', 'chez_genevrier', 'chez_quartz', 'chez_airelle', 'chez_lichen'] } }; // aussi : le même panneau, dans les haltes plus lointaines
export const clanDe = qui => CLANS[GENS[qui]?.site] ? GENS[qui].site : 'haltes';
const PAR_JOUR = 3, N_BETES = 6;
/** c : { E(), J, U, V, objets, relais, connu(r), landes(), sousTerre(), sauver, son, gagnerXp, xpNiveau(), offrir(qualité), jour() } */
export function brancherRenom(c) {
  const L = () => c.landes(), E = () => c.E(), noms = Object.fromEntries(W.REGIONS.map(r => [r.id, r.nom])), points = k => L().renom?.[k] || 0, rang = k => RANGS.findLastIndex(r => points(k) >= r[1]);
  const convient = n => { const l = W.REGIONS.filter(r => r.niv[0] <= n + 1 && r.niv[1] >= n - 3); return l.length ? l : [W.REGIONS.at(-1)]; };
  /** Le tirage du jour dépend du jour et du niveau du matin : il ne change plus avant le lendemain. */
  function tirer() {
    const j = c.jour(), l = {}, n = E().niveau, pays = convient(n), relais = c.relais().filter(c.connu); let g = 0; const de = t => t[Math.floor(hasard(j, ++g, 17) * t.length)];
    for (const clan in CLANS) for (let i = 0; i < PAR_JOUR; i++) {
      const r = de(pays), cibles = relais.filter(q => !CLANS[clan].lieux.includes(q.id)), vues = LIEUX.filter(p => p.type === 'amer' && pays.some(q => q.id === W.region(p.x, p.z).id)); let t;
      if (i === 1 && cibles.length) { const q = de(cibles); t = { g: 'livrer', a: q.id }; } else if (i === 2 && vues.length) t = { g: 'voir', a: de(vues).id }; else { const b = PAYS[r.id].filter(q => q !== 'garde' && !Object.values(l).some(o => o.b === q && o.r === r.id)); t = { g: 'tuer', b: de(b.length ? b : PAYS[r.id].filter(q => q !== 'garde')), r: r.id }; }
      l[clan + i] = { ...t, clan, n: 0, e: 0 };
    }
    return { j, niv: n, l };
  }
  const taches = () => { const s = L(); if (s.taches?.j !== c.jour()) { const garde = Object.entries(s.taches?.l || {}).filter(([, t]) => t.e === 1 || t.e === 2); s.taches = tirer(); for (const [k, t] of garde) s.taches.l[k] = t; } return s.taches.l; };
  const lieu = t => t.g === 'livrer' ? c.relais().find(r => r.id === t.a) : t.g === 'voir' ? LIEUX.find(p => p.id === t.a) : null, prix = () => ({ glands: 8 + E().niveau, renom: 75 });
  const titre = t => t.g === 'tuer' ? `${BETES[t.b].nom} : ${N_BETES} à abattre` : t.g === 'livrer' ? `Paquet à livrer : ${lieu(t).nom}` : `Aller voir : ${lieu(t).nom}`;
  const texte = t => t.e === 2 ? 'C\'est fait. N\'importe quel panneau vous paiera.' : t.g === 'tuer' ? `${noms[t.r]}${t.e ? `, ${t.n} sur ${N_BETES}` : ''}.` : t.g === 'livrer' ? `Portez-le au relais. ${W.lieu(lieu(t).x, lieu(t).z)}.` : `Allez voir sur place. ${W.lieu(lieu(t).x, lieu(t).z)}.`;
  const fini = t => { t.e = 2; c.son('quete'); c.U.avis(`Tâche du jour faite : ${titre(t)}`, true); c.sauver(); };
  const R = {
    taches, titre, texte, points, rang, clanDe, lieu, remise: qui => [0, 0.05, 0.1, 0.15, 0.2][rang(clanDe(qui))],
    gagner(k, n) { const a = rang(k); (L().renom ??= {})[k] = points(k) + n; c.U.avis(`Renom, ${CLANS[k].nom} : +${n}`, true); const b = rang(k); if (b > a) { c.son('niveau'); c.U.annoncer(CLANS[k].nom, `${RANGS[b][0]}. ${b * 5} % de moins chez leurs marchands.`, 4000); if (b >= 2 && a < 2) c.offrir(2); if (b === 4 && a < 4) c.offrir(3); } },
    accepter(k) { const t = taches()[k]; if (!t || t.e) return false; t.e = 1; c.sauver(); return true; },
    payer(k) { const t = taches()[k]; if (!t || t.e !== 2) return false; const p = prix(); t.e = 3; E().glands += p.glands; c.gagnerXp(Math.round(c.xpNiveau() * 0.12)); R.gagner(t.clan, p.renom); c.sauver(); return true; },
    tuee(b) { for (const t of Object.values(taches())) if (t.e === 1 && t.g === 'tuer' && t.b === b.type && W.region(b.x, b.z).id === t.r && ++t.n >= N_BETES) fini(t); },
    maj() { for (const t of Object.values(taches())) if (t.e === 1 && t.g !== 'tuer') { const p = lieu(t); if (p && Math.hypot(p.x - c.J.x, p.z - c.J.z) < (t.g === 'voir' ? 26 : 9)) fini(t); } },
    installer() {
      for (const r of c.relais()) { const clan = Object.keys(CLANS).find(k => [...CLANS[k].lieux, ...(CLANS[k].aussi || [])].includes(r.id)); if (!clan) continue; const [x, z] = W.pied(r.x - 3.2, r.z + 3.4); c.V.objet('panneau', x, z, { rot: 0.5, vif: true }); c.objets.push({ x: () => x, z: () => z, r: 2.6, verbe: () => 'Lire le panneau', quand: () => !c.sousTerre(), agir: () => R.ouvrir(clan) }); }
    },
    /** Panneau d'un village : ses tâches, puis celles à se faire payer, d'où qu'elles viennent. */
    ouvrir(clan) {
      const b = (t, f) => h('button', { type: 'button', className: 'petit', onclick: () => { f(); c.son('objet'); c.U.rafraichir(); } }, t), p = () => prix();
      const ligne = ([k, t]) => h('div', { className: 'ligne' + (t.e === 3 ? ' fait' : '') }, h('div', {}, h('b', {}, titre(t)), h('span', {}, t.e === 3 ? 'Payée. Une autre demain.' : `${texte(t)} ${p().glands} glands, ${p().renom} de renom.`)), t.e === 0 && b('Accepter', () => R.accepter(k)), t.e === 2 && b('Être payé', () => R.payer(k)));
      c.U.ouvrirEtal([['Panneau', () => { const l = Object.entries(taches()), autres = l.filter(([, t]) => t.clan !== clan && t.e === 2); return [h('h2', {}, `Le panneau, ${CLANS[clan].nom}`), h('p', {}, 'Trois tâches par jour. Elles changent à minuit ; celles que vous avez acceptées restent.'), ...l.filter(([, t]) => t.clan === clan).map(ligne), ...(autres.length ? [h('h3', {}, 'Faites pour d\'autres'), ...autres.map(ligne)] : []), h('h3', {}, 'Votre renom'), ...R.barres()]; }]]);
    },
    barres: () => Object.keys(CLANS).map(k => { const r = rang(k), s = RANGS[r + 1], a = RANGS[r][1], d = h('div', { className: 'ligne renom' }, h('div', {}, h('b', {}, `${CLANS[k].nom} : ${RANGS[r][0]}`), h('i', {}, h('u', {})), h('span', {}, s ? `${points(k)} sur ${s[1]} avant « ${s[0]} ».${r ? ` ${r * 5} % de moins chez leurs marchands.` : ''}${r < 2 ? ' Un cadeau vous attend à « Bienvenu ».' : r < 4 ? ' Un cadeau vous attend à « Chez vous ».' : ''}` : '20 % de moins chez leurs marchands.'))); d.querySelector('u').style.width = `${s ? Math.round((points(k) - a) / (s[1] - a) * 100) : 100}%`; return d; }),
  };
  return R;
}

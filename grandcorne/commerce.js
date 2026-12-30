// Commerce : l'étal de chaque marchand change chaque jour. Acheter, vendre, racheter, réparer, agrandir le sac, ranger au coffre.
import { h, icone, avis } from './interface.js';
import { QUALITES, PLACES, comparer } from './butin.js';
import { hasard } from './voxels.js';
export const SACS = [{ nom: 'Besace d\'apprenti', n: 24 }, { nom: 'Besace de toile', n: 32, prix: 40 }, { nom: 'Besace de cuir', n: 40, prix: 120 }, { nom: 'Grande besace de Morven', n: 56, prix: 320 }], COFFRE = 48;
/** Ce que chacun expose, par place, et s'il garde le coffre du village. */
export const ETALS = {
  galet: { dit: 'L\'étal de Galet', l: ['baton', 'cape', 'talisman', 'cornes', 'sabots', 'cape'], sacs: true, coffre: true },
  nenuphar: { dit: 'La réserve de Nénuphar', l: ['talisman', 'talisman', 'cape'], coffre: true },
  fougere: { dit: 'Les affaires oubliées', l: ['sabots', 'cape', 'baton'], sacs: true },
  suie: { dit: 'La forge de Suie', l: ['baton', 'baton', 'baton', 'cornes'] },
};
const GENRES = ['baton', 'masse', 'deuxmains'];
/** c : { E(), landes(), son, sauver, OBJETS, ARMES, valeur(o), libres(), T (usure), porter(id), U } */
export function brancherCommerce(c) {
  const E = () => c.E(), L = () => c.landes(), O = c.OBJETS, jour = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate(); };
  const pris = qui => { const l = L(); if (l.achats?.jour !== jour()) l.achats = { jour: jour() }; return l.achats[qui] ??= []; };
  const etal = qui => ETALS[qui].l.map((place, i) => { const j = jour() + qui.length * 97 + qui.charCodeAt(0), r = hasard(j, i, 3), q = r < 0.12 ? 2 : r < 0.6 ? 1 : 0, n = E().niveau; return { i, id: `~${q}.${place}.${place === 'baton' ? GENRES[(i + j) % 3] : '-'}.${n}.${Math.floor(hasard(i, j, 8) * 1e5)}`, prix: Math.ceil(([5, 16, 48][q] + Math.round(n * [0.5, 1, 2.5][q])) * (1 - c.remise(qui))) }; });
  const C = {
    etal, jour, places: () => SACS[E().besace || 0].n, revente: id => 2 * c.valeur(O[id]),
    acheter(qui, i) { const o = etal(qui)[i], e = E(); if (!o || pris(qui).includes(i) || e.glands < o.prix || e.sac.includes(o.id)) return false; if (c.libres().length >= C.places()) { avis('Votre sac est plein'); return false; } e.glands -= o.prix; pris(qui).push(i); e.sac.push(o.id); return true; },
    vendre(id) { const e = E(), l = L(); if (!c.libres().includes(id)) return false; const p = C.revente(id); e.sac = e.sac.filter(s => s !== id); e.glands += p; (l.vendus ??= []).unshift({ id, p, u: e.usure?.[id] || 0 }); delete e.usure?.[id]; l.vendus.length = Math.min(l.vendus.length, 8); return true; },
    racheter(k) { const e = E(), v = L().vendus?.[k]; if (!v || e.glands < v.p || c.libres().length >= C.places()) return false; e.glands -= v.p; e.sac.push(v.id); if (v.u) (e.usure ??= {})[v.id] = v.u; L().vendus.splice(k, 1); return true; },
    agrandir() { const e = E(), s = SACS[(e.besace || 0) + 1]; if (!s || e.glands < s.prix) return false; e.glands -= s.prix; e.besace = (e.besace || 0) + 1; return true; },
    ranger(id) { const e = E(), b = L().coffre ??= []; if (!c.libres().includes(id) || b.length >= COFFRE) return false; e.sac = e.sac.filter(s => s !== id); b.push(id); return true; },
    reprendre(id) { const b = L().coffre ??= []; if (!b.includes(id) || c.libres().length >= C.places()) return false; L().coffre = b.filter(s => s !== id); E().sac.push(id); return true; },
    ouvrir(qui) {
      const m = ETALS[qui], T = c.T, bourse = () => h('p', {}, `${c.remise(qui) ? `Votre renom vous vaut ${Math.round(c.remise(qui) * 100)} % de moins. ` : ''}Vous avez ${E().glands} gland${E().glands > 1 ? 's' : ''}. Sac : ${c.libres().length} sur ${C.places()}.`), rien = t => h('p', {}, t);
      const b = (t, f, o = {}) => h('button', { type: 'button', className: 'petit' + (o.calme ? ' calme' : ''), disabled: !!o.non, onclick: () => { if (f() === false) c.son('refus'); else { c.son('objet'); c.sauver(); } c.U.rafraichir(); } }, t);
      const ligne = (id, texte, ...bs) => { const o = O[id], d = h('div', { className: 'ligne objet' }, h('img', { src: icone(o.arme ? c.ARMES[o.arme].icone : o.place), alt: '' }), h('div', {}, h('b', {}, o.nom), h('span', {}, texte ?? o.texte)), h('div', { className: 'deux' }, ...bs)); d.style.setProperty('--q', o.q != null ? QUALITES[o.q].c : '#f1e7cd'); return d; };
      const mieux = o => { const t = comparer(o, O[E().porte[o.place]]); return `${PLACES[o.place]}. ${o.texte}${t ? ` Si vous le portez : ${t}.` : ''}`; }, mien = () => c.libres().sort((a, z) => O[a].q - O[z].q);
      const acheter = () => { const s = SACS[(E().besace || 0) + 1]; return [h('h2', {}, m.dit), bourse(), ...etal(qui).filter(o => !pris(qui).includes(o.i)).map(o => ligne(o.id, mieux(O[o.id]), b(`${o.prix} glands`, () => C.acheter(qui, o.i), { non: E().glands < o.prix }))),
        h('div', { className: 'ligne' }, h('img', { src: icone('baie'), alt: '' }), h('div', {}, h('b', {}, 'Trois poignées de baies'), h('span', {}, `Rendent 35 % de votre vie chacune. Vous en avez ${E().baies}.`)), b('4 glands', () => { if (E().glands < 4) return false; E().glands -= 4; E().baies += 3; }, { non: E().glands < 4 })),
        m.sacs && s && h('div', { className: 'ligne' }, h('img', { src: icone('besace'), alt: '' }), h('div', {}, h('b', {}, s.nom), h('span', {}, `${s.n} places au lieu de ${C.places()}.`)), b(`${s.prix} glands`, C.agrandir, { non: E().glands < s.prix })), rien('Les objets de l\'étal changent chaque jour.')].filter(Boolean); };
      const vendre = () => { const l = mien(), simples = l.filter(id => O[id].q === 0), v = L().vendus || []; return [h('h2', {}, 'Vendre'), bourse(), !l.length && rien('Rien à vendre : ce que vous portez reste sur vous.'),
        simples.length > 1 && h('div', { className: 'ligne' }, h('div', {}, h('b', {}, `${simples.length} objets simples`)), b(`Tout, ${simples.reduce((t, id) => t + C.revente(id), 0)} glands`, () => simples.forEach(C.vendre))), ...l.map(id => ligne(id, mieux(O[id]), b(`${C.revente(id)} glands`, () => C.vendre(id)))),
        E().crocs > 0 && h('div', { className: 'ligne' }, h('img', { src: icone('griffe'), alt: '' }), h('div', {}, h('b', {}, `Crocs de loup : ${E().crocs}`), h('span', {}, 'Trois glands le croc.')), b('En vendre un', () => { E().crocs--; E().glands += 3; })), v.length > 0 && h('h3', {}, 'Racheter, au même prix'), ...v.map((x, k) => ligne(x.id, undefined, b(`${x.p} glands`, () => C.racheter(k), { calme: true, non: E().glands < x.p })))].filter(Boolean); };
      const reparer = () => { const l = [...new Set([...Object.values(E().porte), ...E().sac])].filter(id => T.prix(id) > 0), p = T.prixTout(); return [h('h2', {}, 'Réparer'), bourse(), h('p', {}, 'Les coups usent ce que vous portez, tomber l\'use davantage. Hors d\'usage, un objet ne donne plus rien.'), ...(l.length ? [h('div', { className: 'ligne' }, h('div', {}, h('b', {}, 'Tout remettre en état')), b(`${p} glands`, () => T.reparer(), { non: E().glands < p })), ...l.map(id => ligne(id, `Usé à ${Math.round(T.usure(id) * 100)} %.`, b(`${Math.ceil(T.prix(id))} glands`, () => T.reparer(id), { calme: true, non: E().glands < Math.ceil(T.prix(id)) })))] : [rien('Tout est en bon état.')])]; };
      const coffre = () => { const l = L().coffre || [], s = mien(); return [h('h2', {}, 'Coffre du village'), h('p', {}, `Le même dans tous les villages : ${l.length} place${l.length > 1 ? 's' : ''} prise${l.length > 1 ? 's' : ''} sur ${COFFRE}. Sac : ${c.libres().length} sur ${C.places()}.`), ...l.map(id => ligne(id, mieux(O[id]), b('Reprendre', () => C.reprendre(id), { calme: true }))), !l.length && rien('Le coffre est vide.'), h('h3', {}, 'Dans votre sac'), ...s.map(id => ligne(id, mieux(O[id]), b('Ranger', () => C.ranger(id)))), !s.length && rien('Rien à ranger.')].filter(Boolean); };
      c.U.ouvrirEtal([['Acheter', acheter], ['Vendre', vendre], ['Réparer', reparer], ...(m.coffre ? [['Coffre', coffre]] : [])]);
    },
  };
  return C;
}

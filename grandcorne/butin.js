// Butin : qualités, objets fabriqués d'après leur seul nom de code (rien d'autre à garder dans la sauvegarde), tirages.
import { hasard } from './voxels.js';

export const QUALITES = [{ nom: 'simple', c: '#c9c3a8', glands: 1 }, { nom: 'fleuri', c: '#e58fc4', glands: 3 }, { nom: 'ancestral', c: '#f0ad3a', glands: 8 }, { nom: 'de la première eau', c: '#7ff0d0', glands: 20 }];
export const PLACES = { baton: 'Arme', cape: 'Cape', talisman: 'Talisman', cornes: 'Cornes', sabots: 'Sabots' };
const NOMS = {
  baton: ['Crosse', 'Branche', 'Houlette', 'Racine'], masse: ['Masse', 'Mailloche', 'Galet emmanché', 'Casse-noix'], deuxmains: ['Masse-menhir', 'Tronc ferré', 'Borne', 'Grand maillet'],
  cape: ['Cape', 'Pèlerine', 'Manteau', 'Plaid'], talisman: ['Talisman', 'Osselet', 'Pendentif', 'Gland percé'], cornes: ['Anneaux de cornes', 'Ruban de cornes', 'Coiffe', 'Viroles'], sabots: ['Fers', 'Guêtres', 'Sangles', 'Bandes'],
};
const SUITES = [['', ' de berger', ' des haies', ' du fossé'], [' des bruyères', ' du vent d\'est', ' des tourbières', ' du bois de Morven', ' de rosée'], [' des neuf hivers', ' du col de Tholdar', ' des anciens cairns', ' du lac qui écoute'], [' d\'Ohrdar', ' du dernier automne', ' de l\'eau-mère', ' du premier pas']];
/** Pouvoirs des objets de la première eau. */
export const DONS = { sang: 'Vos coups ouvrent parfois une entaille.', givre: 'Vos coups engourdissent parfois la bête.', gorgee: 'Une bête vaincue vous rend 6 % de votre vie.', brise: 'Une bête vaincue vous met le vent dans le dos.', mousse: 'Un coup reçu vous couvre parfois d\'un manteau de mousse.' };
const PLUS = { vie: n => 6 + Math.round(n * 1.8), force: n => 1 + Math.round(n * 0.3), crit: n => 0.02 + Math.min(12, n) * 0.0025, soin: n => 0.06 + Math.min(12, n) * 0.008, regen: n => 0.08 + Math.min(12, n) * 0.01, vitesse: () => 0.03 };
const MOTS = { force: v => `force +${v}`, vie: v => `vie +${v}`, crit: v => `critiques +${pc(v)}`, soin: v => `soins +${pc(v)}`, regen: v => `jauges +${pc(v)}`, vitesse: v => `vitesse +${pc(v)}` }, pc = v => `${Math.round(v * 100)} %`;
export const decrire = o => Object.keys(MOTS).filter(k => o[k]).map(k => MOTS[k](o[k])).join(', ');
/** Ce que l'on gagne et perd en passant de b à a. */
export const comparer = (a, b = {}) => Object.keys(MOTS).map(k => { const d = +((a[k] || 0) - (b[k] || 0)).toFixed(3); return d ? MOTS[k](Math.abs(d)).replace('+', d > 0 ? '+' : '−') : ''; }).filter(Boolean).join(', ');
const memo = new Map();
/** code : ~qualité.place.genre.niveau.graine */
export function fabriquer(code) {
  if (memo.has(code)) return memo.get(code); const [q, place, genre, n, g] = code.slice(1).split('.').map((v, i) => i === 1 || i === 2 ? v : +v), t = (l, k) => l[Math.floor(hasard(g, k, n) * l.length)], f = 0.75 + q * 0.22, o = { code, q, place, niveau: n };
  if (!NOMS[place] || !QUALITES[q]) return undefined;
  if (place === 'baton') { o.arme = genre; o.force = Math.max(1, Math.round((1 + n * 0.95) * f)); o.modele = q + 1; } if (place === 'cape') { o.vie = Math.round((8 + n * 3.6) * f); o.teinte = Math.floor(hasard(g, 9, n) * 6); }
  if (place === 'talisman') { const k = t(['force', 'soin', 'regen', 'crit'], 4); o[k] = PLUS[k](n) * (1 + q * 0.2); } if (place === 'cornes') { const k = t(['force', 'crit', 'vie'], 4); o[k] = PLUS[k](n) * (1 + q * 0.2); } if (place === 'sabots') { o.vitesse = 0.02 + q * 0.01; o.vie = Math.round((3 + n) * f); }
  const reste = Object.keys(PLUS); for (let i = 0; i < q; i++) { const k = reste.splice(Math.floor(hasard(g, 20 + i, n) * reste.length), 1)[0]; o[k] = (o[k] || 0) + PLUS[k](n) * 0.7; }
  for (const k in PLUS) if (o[k]) o[k] = k === 'vie' || k === 'force' ? Math.max(1, Math.round(o[k])) : +o[k].toFixed(2); if (o.vitesse) o.vitesse = Math.min(0.08, o.vitesse);
  if (q === 3) o.don = t(Object.keys(DONS), 6); o.nom = t(NOMS[place === 'baton' ? genre : place], 7) + t(SUITES[q], 8); const d = decrire(o); o.texte = d[0].toUpperCase() + d.slice(1) + '.' + (o.don ? ' ' + DONS[o.don] : ''); memo.set(code, o); return o;
}
export const auSort = (q, n, genre) => { const p = ['baton', 'baton', 'cape', 'cape', 'talisman', 'cornes', 'sabots'][Math.floor(Math.random() * 7)]; return `~${q}.${p}.${p === 'baton' ? Math.random() < 0.6 ? genre : ['baton', 'masse', 'deuxmains'][Math.floor(Math.random() * 3)] : '-'}.${n}.${Math.floor(Math.random() * 1e5)}`; };
export const qualiteAuSort = (min = 0) => { const r = Math.random(); return Math.max(min, r < 0.02 ? 3 : r < 0.12 ? 2 : r < 0.42 ? 1 : 0); };
/** Ce que laisse une bête. genre : arme portée, plus souvent servie. */
export function depouille(b, genre) {
  const l = [], n = b.niveau, tirage = min => l.push({ genre: 'objet', id: auSort(qualiteAuSort(min), n, genre) });
  if (b.d.boss) { l.push({ genre: 'glands', n: 15 + n * 2 }); tirage(2); tirage(1); return l; }
  if (b.aieul) { l.push({ genre: 'glands', n: 6 + n }); tirage(1); if (Math.random() < 0.35) tirage(1); return l; }
  if (Math.random() < 0.7) l.push({ genre: 'glands', n: 1 + Math.floor(Math.random() * (2 + n / 4)) }); if (Math.random() < 0.16) l.push({ genre: 'baie', n: 1 }); if (Math.random() < 0.17) tirage(0); return l;
}

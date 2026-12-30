// Le jeu : héros et ses trois formes, bêtes, sorts, quêtes, commandes et boucle.
import * as THREE from 'three';
import { commun } from './voxels.js';
import * as M from './monde.js';
import * as V from './scene.js';
import * as U from './interface.js';
import * as W from './landes.js';
import * as VL from './landes-vue.js';
import { GENS, DITS, PORTE, BATIS, BUTINS } from './sites.js';
import { harde, place, CARRE, PAYS, niveauxEn } from './faune.js';
import { LIEUX, PAROLES } from './lieux.js';
import { QUETES, TRAPPE, brancherQuetes } from './quetes.js';
import { METIERS, MATIERES, RECETTES, brancherMetiers, suite, compte } from './metiers.js';
import * as THOLNAR from './donjon.js';
import * as OUMHAL from './oumhal.js';
import * as VS from './sites-vue.js';
import { FORMES, grandcorne, bete, animer, frapper } from './modeles.js';
import { FICHES, ARMES, FINALES, INCANTATIONS, BETES, OBJETS, rangSort, forceSort, ENIGMES, LEXIQUE, PROLOGUE, NIVEAU_MAX, NIVEAU_CERF, xpPour } from './donnees.js';
import { brancherRenom } from './renom.js';
import * as CIEL from './ciel.js';
import { brancherTrepas, TOMBER } from './trepas.js';
import { brancherCommerce, ETALS } from './commerce.js';
import { brancherVoyages } from './voyages.js';
import { pageTalents, rendre } from './talents.js';
import { EFFETS, poser, passer as ecouler, laver, somme, a as porteEffet } from './effets.js';
import { QUALITES, PLACES, comparer, depouille, auSort, qualiteAuSort } from './butin.js';
import { son, musique, reglerMuet, reglerTension, reglerPluie, glas } from './sons.js';

const { $ } = U, VERSION = '2.2', CLE = 'grandcorne';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), alea = (a, b) => a + Math.random() * (b - a);
const ecart = (a, b) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };
const FEUILLES = ['#e0702a', '#f0ad3a', '#b93a26', '#93ad4c'], SEVE = ['#7ff0d0', '#bff7e6', '#2f9c84'], RONCE = ['#3b2f38', '#574553', '#d63a2f'], TERRE = ['#b08a58', '#77543a', '#8f918b'];

// ---------- Partie ----------
const neuve = () => ({ v: 1, etape: 0, niveau: 1, xp: 0, points: 0, talents: {}, arbres: 2, usure: {}, besace: 0, sac: ['baton1', 'masse1', 'grande1', 'cape1', 'talisman1'], porte: { baton: 'baton1', cape: 'cape1', talisman: 'talisman1' }, baies: 3, glands: 0, fleurs: 0, crocs: 0, tues: 0, tisane: 0, silex: 0, ajonc: 0, sources: [false, false, false], formes: 1, vaincus: [], enigmes: [false, false, false], coffres: [], rochers: false, ponts: false, mots: [], aveu: false, fin: '', x: 80, z: 128.5, temps: 0 });
export let E = neuve();
const options = { muet: false, qualite: matchMedia('(pointer: coarse)').matches ? 1 : 2 };
try { Object.assign(options, JSON.parse(localStorage.getItem(CLE + '-options') || '{}')); } catch { /* réglages indisponibles */ }
const lire = () => { try { const p = JSON.parse(localStorage.getItem(CLE) || 'null'); return p?.v === 1 ? { ...neuve(), ...rendre(p), sac: [...new Set([...p.sac, 'masse1', 'grande1'])] } : null; } catch { return null; } };
let enJeu = false;
let D = THOLNAR; const fond = () => landes[D.ID]; // le donjon où l'on est, et ce qu'on y a fait
let landes = null, sousTerre = false; // landes : { x, z, reperes, vers, quete, donjon, heros } quand on est dans les grandes landes
const HEROS = ['niveau', 'xp', 'points', 'talents', 'arbres', 'sac', 'porte', 'baies', 'crocs', 'glands', 'usure', 'besace', 'formes', 'mots']; // ce que le druide emporte d'un pays à l'autre
const extraire = e => ({ ...Object.fromEntries(HEROS.map(k => [k, e[k]])), formes: Math.max(e.formes || 1, e.etape >= 4 ? 3 : e.etape >= 3 ? 2 : 1) });
/** Passe d'un monde à l'autre : on garde la partie, on rouvre le jeu de l'autre côté. */
let capLandes = false; const PORTE_VALLEE = (([x, z]) => ({ x, z }))(W.routes[0].l[2]);
function traverser(ou) {
  sauver(); try { const v = lire() || neuve(); if (ou === 'vallee' && landes) { const g = extraire(E); localStorage.setItem(CLE, JSON.stringify({ ...v, ...g, x: M.PASSAGE.x, z: M.PASSAGE.z - 8 })); } else { const g = JSON.parse(localStorage.getItem(CLE + '-landes') || 'null'); if (g) localStorage.setItem(CLE + '-landes', JSON.stringify({ ...g, x: W.DEPART[0], z: W.DEPART[1] })); } localStorage.setItem(CLE + '-aller', ou); if (localStorage.getItem(CLE + '-aller') !== ou) throw 0; } catch { son('refus'); return U.avis('Ce navigateur ne garde pas la partie : passez par l\'accueil', true); }
  enJeu = false; son('rocher'); $('voile').classList.add('la'); setTimeout(() => location.reload(), 650);
}
function sauver() { if (!enJeu) return; if (landes) { if (!sousTerre) Object.assign(landes, { x: +J.x.toFixed(1), z: +J.z.toFixed(1) }); landes.heros = extraire(E); try { localStorage.setItem(CLE + '-landes', JSON.stringify(landes)); const v = lire(); if (v) localStorage.setItem(CLE, JSON.stringify({ ...v, ...landes.heros })); } catch { /* stockage indisponible */ } return; } E.x = +J.x.toFixed(1); E.z = +J.z.toFixed(1); try { localStorage.setItem(CLE, JSON.stringify(E)); } catch { /* stockage indisponible */ } }
const garderOptions = () => { try { localStorage.setItem(CLE + '-options', JSON.stringify(options)); } catch { /* stockage indisponible */ } };

/** Ajoute des mots d'ohram au carnet, et les annonce une seule fois. */
function apprendre(...mots) { const n = mots.filter(m => !E.mots.includes(m)); if (!n.length) return; E.mots.push(...n); U.avis(`${n.length > 1 ? 'Mots appris' : 'Mot appris'} : ${n.join(', ')}`, true); }

const SORT = Object.fromEntries(Object.values(FICHES).flatMap(f => f.sorts.map(s => [s.id, s]))), pui = id => forceSort(SORT[id], E.niveau);
const tal = id => E.talents[id] || 0, bonus = k => Object.values(E.porte).reduce((s, id) => s + (E.usure?.[id] >= 1 ? 0 : OBJETS[id]?.[k] || 0), 0);
const genreArme = () => OBJETS[E.porte.baton].arme;
const formes = () => ['taureau', ...(E.etape >= 3 || E.formes >= 2 ? ['ours'] : []), ...(E.etape >= 4 || E.formes >= 3 ? ['lynx'] : [])];
const pvMax = () => Math.round((92 + 16 * E.niveau + bonus('vie')) * (1 + tal('ecorce2') * 0.12) * (1 + somme(J, 'vie'))), force = () => (8 + 2 * E.niveau + bonus('force')) * (1 + somme(J, 'force')), critique = () => 0.06 + tal('griffe1') * 0.08 + bonus('crit') + somme(J, 'crit');
const don = d => Object.values(E.porte).some(id => !(E.usure?.[id] >= 1) && OBJETS[id]?.don === d);

// ---------- Héros ----------
export const J = { x: 80, z: 128.5, y: 4, dir: Math.PI, forme: 'taureau', pv: 108, jauge: { taureau: 100, ours: 0, lynx: 100, get cerf() { return this.taureau; } }, rech: {}, rep: 0, r: 0.42, vitesse: 0, elan: null, saut: null, lancer: 0, soin: 0, temps: 0, frappe: 0, ecorce: 0, ombre: 0, mort: 0, combat: 0, haut: 2.7, repit: 0, effets: {}, mousse: 0, entrain: 0, esquives: 2, retour: 0, roule: null, pousse: null, cible: null, jeton: 0 };
const corps = {};
let modele;
const TISSUS = [['#7a3b5e', '#a65582'], ['#5f7a2f', '#86a344'], ['#2f5a7a', '#4a7fa3'], ['#8a4a22', '#c07038'], ['#3a4a52', '#5f7681'], ['#a8842e', '#d6b050']];
/** Ce que porte le druide : clé des sculptures, étoffe, liseré. */
const habit = () => { const c = E.porte.cape, i = OBJETS[c].teinte; return ['heros' + (i != null ? '~' + i : c), ...(i != null ? TISSUS[i] : { cape1: ['#1f6a6b', '#2f8a86'], cape2: ['#6b4a7c', '#9a76ad'], cape3: ['#6d7484', '#8f95a3'] }[c])]; };
function habiller() {
  corps.taureau?.oublier(); const b = OBJETS[E.porte.baton].modele || 1, [c, ...h] = habit();
  corps.taureau = FORMES.taureau({ baton: b, arme: genreArme(), habit: h[0], habitC: h[1], id: c }); V.scene.add(corps.taureau.racine); montrerForme();
}
function montrerForme() { for (const f in corps) corps[f].racine.visible = f === J.forme; modele = corps[J.forme]; J.haut = modele.haut; modele.racine.position.set(J.x, J.y, J.z); modele.racine.rotation.y = J.dir; }
export function changer(f) {
  if (f === 'cerf' && J.forme !== 'cerf') { const non = !formes().includes('lynx') ? 'Le lynx doit d\'abord vous avoir prêté ses pattes' : E.niveau < NIVEAU_CERF ? `Le cerf vous répondra au niveau ${NIVEAU_CERF}` : J.combat > 0 ? 'Pas en plein combat' : sousTerre ? 'Trop à l\'étroit pour courir' : ''; if (non) { son('refus'); U.avis(non); return; } }
  if (f !== 'cerf' && !formes().includes(f) || J.mort || J.esprit || J.elan || J.saut) return; if (J.forme === f) f = 'taureau'; if (J.forme === f) return;
  J.forme = f; J.ombre = 0; J.jauge.ours = f === 'ours' ? Math.max(20, J.jauge.ours) : J.jauge.ours; J.rep = 0.25; montrerForme(); son('forme'); if (E.mots.includes('vel')) U.chiffre(J.x, J.y + J.haut + 0.4, J.z, { ours: 'Vel ma bram', lynx: 'Vel ma lir', cerf: 'Vel ma dru', taureau: 'Vel ma' }[f], 'info'); V.eclats(J.x, J.y + 1.2, J.z, FEUILLES, 34, { force: 4, haut: 4, large: 1.4, grav: 5, vie: 1 });
}
const invisible = () => J.ombre > 0 || J.cache > 0 || !!J.esprit;

// ---------- Bêtes ----------
export const betes = []; const tirs = [], zones = [], apres = [];
const CAMPS = [
  ['sanglier', 92, 104, 2, 1], ['sanglier', 68, 105, 2, 1], ['sanglier', 100, 124, 2, 1], ['sanglier', 64, 140, 1, 1],
  ['roncier', 42, 96, 2, 2], ['loup', 34, 108, 3, 2], ['sanglier', 44, 74, 2, 2], ['roncier', 26, 92, 2, 3], ['loup', 38, 126, 2, 3], ['roncier', 43, 80, 1, 3],
  ['loup', 101, 82, 2, 3], ['loup', 100, 48, 2, 4], ['roncier', 108, 46, 2, 4], ['loup', 126, 46, 3, 4], ['loup', 97, 32, 2, 4], ['roncier', 134, 40, 2, 5], ['loup', 104, 31, 2, 4],
  ['crapaud', 101, 104, 2, 5], ['roncier', 101, 127, 2, 5], ['crapaud', 118, 106, 1, 6], ['crapaud', 136, 102, 1, 6], ['crapaud', 137, 114, 1, 6], ['crapaud', 104, 118, 2, 5],
];
const BOSS = [['broyeur', 24, 61, 0], ['griselune', 118, 21, 1], ['goitre', 142, 107, 2], ['mere', 80, 82, 3]];
export function creerBete(type, x, z, niveau = 1, o = {}) {
  const d = BETES[type], m = bete(d.modele || type), k = d.boss ? 1 : niveau - 1, t = (d.taille || 1) * (d.boss ? 1 : 0.95 + Math.random() * 0.15) * (o.aieul ? 1.4 : 1), pv = Math.round(d.pv * (1 + 0.26 * k) * (d.boss ? 1.9 : 1.3 + Math.min(0.8, 0.14 * k)) * (o.aieul ? 1.8 : 1));
  m.racine.scale.setScalar(t); V.scene.add(m.racine); if (!d.boss) m.racine.visible = false;
  const b = { type, d, m, x, z, x0: x, z0: z, y: M.sol(x, z), dir: Math.random() * 6, niveau, pv, pvMax: pv, force: d.force * (d.boss ? 1.25 : 1 + 0.18 * k) * (o.aieul ? 1.25 : 1), nom: o.aieul ? d.aieul : d.nom, r: d.r * (o.aieul ? 1.25 : 1), effets: {}, haut: m.haut * t, etat: 'repos', t: 0, rep: 1, etourdi: 0, cloue: 0, eclair: 0, mort: 0, vitesse: 0, prep: 0, tour: 0, vain: 0, ...o };
  betes.push(b); return b;
}
/** Une place près de (x, z), à l'écart de toute autre bête : on n'en affronte qu'une à la fois. */
function seule(x, z) {
  const y = M.sol(x, z), a0 = Math.random() * 6.28, seche = (X, Z) => { for (let k = 1, n = Math.ceil(Math.hypot(X - x, Z - z)), h = y; k <= n; k++) { const q = M.sol(x + (X - x) * k / n, z + (Z - z) * k / n); if (Math.abs(q - h) > 1 || M.estEau(x + (X - x) * k / n, z + (Z - z) * k / n)) return false; h = q; } return true; };
  for (const loin of [20, 16]) for (let r = 0; r < 25; r += 1.5) for (let k = 0; k < 12; k++) { const X = x + Math.cos(a0 + k * 0.524) * r, Z = z + Math.sin(a0 + k * 0.524) * r; if (betes.every(b => Math.hypot(b.x0 - X, b.z0 - Z) > loin) && Math.hypot(X - M.LIEUX.village[0], Z - M.LIEUX.village[1]) > 24 && (landes || Math.hypot(X - M.PASSAGE.x, Z - M.PASSAGE.z) > 24) && !M.estEau(X, Z) && !M.gene(X, Z, 0.6) && seche(X, Z)) return [X, Z]; }
}
function peupler() {
  for (const b of betes.splice(0)) { b.m.oublier(); b.marque?.fin(); }
  CAMPS.forEach(([t, x, z, n, niv]) => { for (let i = 0; i < n; i++) { const p = seule(x, z); if (p) creerBete(t, ...p, niv + (i === 2 ? 1 : 0)); } });
  BOSS.forEach(([t, x, z, i]) => { if (i < 3 ? !E.vaincus.includes(t) : E.etape === 6) creerBete(t, x, z, [4, 6, 8, 9][i], { source: i }); });
}
const visables = p => betes.filter(b => !b.mort && Math.abs(b.y - J.y) < 6 && dist(b, J) - b.r < p);
function viser(p, arc = 9) {
  let m = null, s = 1e9; for (const b of visables(p)) { const a = Math.abs(ecart(J.dir, Math.atan2(b.x - J.x, b.z - J.z))); if (a > arc) continue; const v = dist(b, J) + a * 1.8 + (b.etat === 'repos' ? 3 : 0) - (b === J.cible ? 2.5 : 0); if (v < s) { s = v; m = b; } } return m;
}
export function blesser(b, n, { crit = Math.random() < critique(), son: bruit = true, reveil = true, direct = true, recul = 0.22 } = {}) {
  if (b.mort) return; if (b.etat === 'retour') { U.chiffre(b.x, b.y + b.haut, b.z, 'Il vous échappe', 'info'); return; }
  const blinde = b.d.dur && !(b.etourdi > 0), saigne = porteEffet(b, 'entaille'); if (blinde && direct && !(b.dit > E.temps)) { b.dit = E.temps + 5; U.chiffre(b.x, b.y + b.haut + 0.5, b.z, 'Carapace : assommez-le', 'info'); }
  const dos = direct && b.etat !== 'repos' && Math.abs(ecart(b.dir, Math.atan2(J.x - b.x, J.z - b.z))) > 2.1; if (dos) n *= 1.25;
  if (direct && J.effets.contretemps) { crit = true; n *= 1.3; delete J.effets.contretemps; }
  n = Math.max(1, Math.round(n * alea(0.9, 1.1) * (crit ? 1.9 * (1 + 0.1 * tal('griffe11')) : 1) * (1 + somme(b, 'subit')) * (blinde ? b.d.dur : 1) * (saigne ? 1 + tal('griffe5') * 0.1 : 1))); b.pv -= n; b.eclair = 0.12; if (direct) { b.heurt = 1; J.cible = b; if (recul) repousser(b, recul); if (crit) { figer(0.05); if (tal('griffe12')) entrainer(); } } b.vu = 6; if (bruit) son('touche');
  U.chiffre(b.x, b.y + b.haut * 0.9, b.z, dos ? `${n} dans le dos` : n, crit ? 'crit' : dos ? 'dos' : ''); V.eclats(b.x, b.y + b.haut * 0.5, b.z, RONCE, crit ? 14 : 7, { force: 3.5 });
  if (direct && b.pv > 0) {
    if (crit && tal('griffe4') || don('sang') && Math.random() < 0.2) poser(b, 'entaille', { mal: force() * (0.12 + 0.1 * tal('griffe4')) });
    if (don('givre') && Math.random() < 0.2) poser(b, 'engourdi');
  }
  if (reveil && b.etat === 'repos') alerter(b); if (b.pv <= 0) tuer(b);
}
function alerter(b) { b.etat = 'chasse'; b.vain = 0; b.rep = Math.max(b.rep, 0.35); if (b.d.boss) { U.annoncer(b.nom, '', 2200); } }
function tuer(b) {
  b.mort = 0.001; b.etat = 'mort'; b.marque?.fin(); b.marque = null; b.m.mat.emissiveIntensity = 0; son('mort'); V.eclats(b.x, b.y + b.haut * 0.4, b.z, [...RONCE, ...FEUILLES], b.d.boss ? 80 : 22, { force: b.d.boss ? 8 : 4, haut: b.d.boss ? 8 : 5, vie: 1.1 });
  gagnerXp(Math.round(b.d.xp * (b.d.boss ? 1 : 1 + 0.14 * (b.niveau - 1)) * (b.aieul ? 3 : 1) * ecartXp(b)), true);
  if (b.effets.spores) { const v = betes.filter(q => !q.mort && q !== b && dist(q, b) < 6.5).sort((p, q) => dist(p, b) - dist(q, b))[0]; if (v) { poser(v, 'spores', { mal: b.effets.spores.mal }); V.eclats(v.x, v.y + 1, v.z, ['#a3c25a', '#d7e8a0'], 16); if (v.etat === 'repos') alerter(v); } }
  if (tal('griffe6')) { J.rech.ombre = 0; sentir('vent'); } else if (don('brise')) sentir('vent'); if (don('gorgee')) soigner(pvMax() * 0.06);
  if (!b.enfant) for (const l of depouille(b, genreArme())) laisser(b, l);
  if (b.d.boss) { E.vaincus.push(b.type); V.vue.secousse = 1; for (const a of betes) if (a.enfant && !a.mort) { a.pv = 0; tuer(a); } finBoss(b); }
  if (landes && !sousTerre) { Q.tuee(b); N.tuee(b); }
  if (b.type === 'sanglier' && E.etape === 1) { E.tues++; if (E.tues >= 4) { E.etape = 2; son('quete'); U.avis('Le pré respire. Retournez voir Bruyère.', true); } }
  if (b.type === 'loup' && Math.random() < 0.75) { E.crocs++; if (E.silex === 1) U.avis(`Croc de loup (${Math.min(6, E.crocs)} sur 6)`); }
}
/** Une bête bien plus faible que vous n'apprend plus rien ; une plus forte rapporte un peu plus. */
const ecartXp = b => { if (!landes || b.d.boss) return 1; const e = b.niveau - E.niveau; return e >= 0 ? 1 + Math.min(5, e) * 0.06 : e > -3 ? 1 : Math.max(0.05, 1.5 + e * 0.25); };
/** Les trois premiers niveaux passent vite ; ensuite, on progresse deux fois moins vite. */
const rythme = () => E.niveau < 4 ? 1 : 0.5;
function gagnerXp(n, bete) {
  if (E.niveau >= NIVEAU_MAX) return; if (landes) { n = Math.max(1, Math.round(n * rythme())); if (bete) { const b = Y.repose(n); n += b; if (b) U.chiffre(J.x, J.y + J.haut + 0.9, J.z, `dont ${b} de repos`, 'info'); } } E.xp += n; U.chiffre(J.x, J.y + J.haut + 0.3, J.z, `+${n} exp.`, 'info');
  while (E.niveau < NIVEAU_MAX && E.xp >= xpPour(E.niveau)) { E.xp -= xpPour(E.niveau); E.niveau++; E.points++; J.pv = pvMax(); son('niveau'); U.annoncer(`Niveau ${E.niveau}`, ['Un point de talent', nouveautes()].filter(Boolean).join('. '), 4200); V.eclats(J.x, J.y + 1, J.z, SEVE, 50, { force: 3, haut: 7, vie: 1.3, grav: 4 }); sauver(); }
}
/** Ce que le niveau atteint apporte aux sorts des formes connues. */
function nouveautes() { const l = formes().flatMap(f => FICHES[f].sorts).filter(s => s.rangs.includes(E.niveau)), neufs = [...l.filter(s => s.rangs[0] === E.niveau).map(s => s.nom), ...(E.niveau === NIVEAU_CERF && formes().includes('lynx') ? ['Forme de cerf'] : [])], mieux = l.filter(s => s.rangs[0] !== E.niveau).map(s => s.nom); return [neufs.length && `Appris : ${neufs.join(', ')}`, mieux.length && `Améliorés : ${mieux.join(', ')}`].filter(Boolean).join('. '); }
/** Pose un effet sur le héros et l'annonce au-dessus de lui. */
function sentir(id, o) { const pose = poser(J, id, o); if (tal('ecorce11') && J.effets[id] && !EFFETS[id].bon && !EFFETS[id].neutre) J.effets[id].t *= 1 - 0.2 * tal('ecorce11'); if (pose) U.chiffre(J.x, J.y + J.haut + 0.5, J.z, EFFETS[id].nom, EFFETS[id].bon ? 'soin' : 'recu'); }
function vieilleSouche() { if (!tal('ecorce6') || porteEffet(J, 'souchelasse') || J.pv > pvMax() * 0.2) return false; J.pv = Math.max(1, J.pv); sentir('souche'); poser(J, 'souchelasse'); soigner(pvMax() * 0.2); son('ecorce'); V.eclats(J.x, J.y + 1.2, J.z, ['#8a5c38', '#5a3a24', '#93ad4c'], 40, { large: 2 }); return true; }
/** Dégâts d'un effet qui dure : ni recul ni secousse. */
function ronger(n) { if (J.mort || J.esprit) return; n = Math.max(1, Math.round(n * (1 + somme(J, 'subit')))); J.pv -= n; J.combat = Math.max(J.combat, 1.5); U.chiffre(J.x, J.y + J.haut, J.z, n, 'recu'); if (J.pv <= 0 && !vieilleSouche()) mourir(); }
// ---------- Rythme du combat : esquive, entrain, chocs ----------
let gel = 0, ralenti = 0; // secondes réelles : arrêt bref sur un gros coup, ralenti d'une esquive au dernier moment
const figer = t => { gel = Math.max(gel, t); };
function entrainer(n = 1) { const a = J.entrain; J.entrain = Math.min(5, a + n); J.oubli = 9; if (a < 3 && J.entrain >= 3) { son('pret'); conseil('finale', tac => `Entrain prêt : ${tac ? 'touchez les cornes' : U.lettres.KeyF} pour le coup final.`); } }
/** Une règle du combat, dite une seule fois, au moment où elle sert. */
function conseil(id, dire) { options.lus ??= {}; if (options.lus[id] || pilote.actif) return; options.lus[id] = 1; garderOptions(); U.avis(dire(document.body.classList.contains('tactile'))); }
/** Un coup d'arme, de patte ou de griffes a touché. */
function touche() {
  R.coupDonne(); entrainer(); J.combat = Math.max(J.combat, 3); if (Math.random() < 0.13) { sentir('montee'); son('pret'); } }
/** Une roulade, sans dégâts pendant qu'elle dure. Deux d'avance, une rendue toutes les trois secondes et demie. */
export function rouler() {
  if (J.mort || J.esprit || J.roule || J.elan || J.saut || J.air || J.esquives < 1) { if (J.esquives < 1 && !J.roule) son('refus'); return; } J.esquives--; J.jeton++; J.rep = J.frappe = 0; modele.geste = null; J.pousse = null;
  const [x, z] = vouloir(), v = J.forme === 'lynx' ? 17 : 14.5; J.roule = { t: 0, d: 0.34, v, dir: Math.hypot(x, z) > 0.15 ? Math.atan2(x, z) : J.cible && !J.cible.mort ? Math.atan2(J.x - J.cible.x, J.z - J.cible.z) : J.dir + Math.PI }; son('roule'); V.eclats(J.x, J.y + 0.1, J.z, TERRE, 8, { force: 2.4, haut: 1.4 });
}
const delaiEsquive = () => 3.5 * (1 - 0.15 * tal('griffe9'));
/** Vrai si le coup passe à côté. Au dernier moment, l'esquive donne l'avantage. */
function esquive() {
  if (!J.roule && !(J.sauf > 0)) return false; U.chiffre(J.x, J.y + J.haut, J.z, 'Esquivé', 'info');
  if (J.roule && !J.effets.contretemps && !(J.repos9 > 0)) { J.repos9 = 1; sentir('contretemps'); entrainer(); ralenti = 0.4; son('parfait'); V.eclats(J.x, J.y + 1.2, J.z, SEVE, 20, { force: 4, haut: 3 }); } return true;
}
/** Un choc interrompt une incantation, même celle d'un gardien. */
function couper(b, t = 0) {
  if (b.mort) return; if (b.incante) { interrompre(b); b.rep = 1.8; if (!b.d.boss) b.etourdi = Math.max(b.etourdi, 0.9); entrainer(); son('coupe'); U.chiffre(b.x, b.y + b.haut + 0.6, b.z, 'Interrompu !', 'soin'); V.eclats(b.x, b.y + b.haut, b.z, ['#8fd0f0', '#fff'], 16, { force: 4 }); }
  if (t && !b.d.boss) { b.etourdi = Math.max(b.etourdi, t); interrompre(b); }
}
export function finir() {
  if (J.forme === 'cerf') changer('taureau');
  const n = J.entrain, f = J.forme; if (J.mort || J.esprit || J.elan || J.saut || J.air || J.roule || J.finale > 0) return; if (n < 3) { son('refus'); U.avis('Il faut trois points d\'entrain. Chaque coup porté en donne un.'); return; }
  const c = viser(f === 'taureau' ? 8 : f === 'ours' ? 6 : 6.5); if (!c && f === 'lynx') { son('refus'); U.avis('Aucune bête à portée'); return; } if (c) J.dir = Math.atan2(c.x - J.x, c.z - J.z);
  J.entrain = f === 'ours' && tal('ecorce12') ? 2 : 0; J.finale = 0.8; J.jeton++; const jeton = J.jeton, base = force() * n; son(FINALES[f].son); U.chiffre(J.x, J.y + J.haut + 0.5, J.z, FINALES[f].nom, 'info');
  if (f === 'lynx') { // tourne autour de la proie, une griffe à chaque passage
    J.rep = 0.62; J.sauf = 0.62; for (let i = 0; i < 5; i++) apres.push([i * 0.11, () => { if (c.mort || J.mort || J.jeton !== jeton) return; const a = Math.atan2(J.x - c.x, J.z - c.z) + 2.2, x = c.x + Math.sin(a) * (c.r + 1), z = c.z + Math.cos(a) * (c.r + 1); if (!M.estEau(x, z) && Math.abs(M.sol(x, z) - J.y) < 1.6 && !M.gene(x, z, 0.4)) { J.x = x; J.z = z; } J.dir = Math.atan2(c.x - J.x, c.z - J.z); modele.coup = 1; son('griffe'); V.trainee(J.x, J.y + 0.9, J.z, J.dir, 2.4, 1, i % 2 ? 1 : -1, '#7ff0d0'); blesser(c, base * 0.2 * (c.pv < c.pvMax * 0.35 ? 1.5 : 1), { son: false, recul: 0 }); }]); return;
  }
  const d = c ? Math.max(0, dist(c, J) - c.r - 1) : 2.5; J.rep = 0.5; J.sauf = 0.4; J.pousse = { t: 0.2, v: Math.min(7, d) / 0.2, dir: J.dir }; if (f === 'ours') modele.coup = 1; else modele.coup = 1;
  apres.push([0.2, () => { if (J.mort || J.jeton !== jeton) return; const ours = f === 'ours', x = J.x + Math.sin(J.dir) * (ours ? 0 : 1), z = J.z + Math.cos(J.dir) * (ours ? 0 : 1); V.vue.secousse = 1; figer(0.09); son('lourd');
    for (let k = 0; k < 14; k++) V.eclats(x + Math.sin(k * 0.449) * (ours ? 3 : 1), J.y + 0.2, z + Math.cos(k * 0.449) * (ours ? 3 : 1), ours ? TERRE : ['#f1e7cd', '#f0ad3a'], 3, { haut: 6, force: 3, taille: 0.2 }); if (!ours) V.trainee(J.x, J.y + 1.2, J.z, J.dir, 3.6, 1.1, 1, '#f0ad3a');
    for (const b of visables(ours ? 4.6 : 3.8)) if (ours || Math.abs(ecart(J.dir, Math.atan2(b.x - J.x, b.z - J.z))) < 1.2) { couper(b, 1); blesser(b, base * (ours ? 0.62 : 0.72), { son: false, recul: ours ? 1 : 3.2 }); } if (ours) { soigner(pvMax() * 0.03 * n); briser(4.6); } }]);
}
export function subir(n, de, effet) {
  if (!J.mort && !J.esprit && esquive()) return;
  if (de && J.air && J.y - M.sol(J.x, J.z) > 0.9) { U.chiffre(J.x, J.y + J.haut, J.z, 'Esquivé', 'info'); return; } // un saut passe au-dessus des coups au sol
  if (J.mort || J.esprit || J.repit > 0 || J.saut) return; arreter(); R.coupRecu(); if (J.forme === 'cerf') changer('taureau'); n *= (1 - tal('ecorce1') * 0.08) * (J.forme === 'ours' ? 0.72 : 1) * (J.ecorce > 0 ? 0.4 : 1) * Math.max(0.2, 1 + somme(J, 'subit')); n = Math.max(1, Math.round(n * alea(0.9, 1.1)));
  if (J.effets.mousse) { const p = Math.min(n, J.mousse); J.mousse -= p; n -= p; U.chiffre(J.x, J.y + J.haut, J.z, `Mousse ${Math.round(p)}`, 'soin'); if (J.mousse <= 0) delete J.effets.mousse; if (n <= 0) { J.combat = 6; J.repit = 0.25; return; } }
  if (effet && Math.random() < effet[1]) sentir(effet[0], { mal: Math.max(1, n * 0.14) }); if (tal('ecorce4')) sentir('colere', { k: tal('ecorce4') }); if (don('mousse') && Math.random() < 0.15) manteau(0.12);
  J.pv -= n; J.combat = 6; J.ombre = 0; J.eclair = 0.14; J.heurt = 1; J.repit = 0.25; if (J.forme === 'ours') J.jauge.ours = Math.min(100, J.jauge.ours + 9 * (1 + 0.2 * tal('ecorce8'))); son('mal'); V.vue.secousse = Math.min(1, V.vue.secousse + 0.4); U.chiffre(J.x, J.y + J.haut, J.z, n, 'recu'); if (!vieilleSouche() && J.pv <= 0) mourir();
}
function manteau(part) { J.mousse = Math.round(pvMax() * part); sentir('mousse'); }
function soigner(n) { const p = Math.min(pvMax() - J.pv, n * Math.max(0.2, 1 + bonus('soin') + somme(J, 'soin'))); J.pv += Math.max(0, p); return p; }
function mourir() {
  for (const id in J.effets) if (!EFFETS[id].infusion && !EFFETS[id].neutre) delete J.effets[id];
  if (landes) { J.pv = 0; J.mort = 0.001; J.elan = null; son('defaite'); R.user(TOMBER); U.annoncer(...(sousTerre ? ['La pierre vous avale', 'Vous vous réveillez à l\'entrée.'] : ['La lande vous couche', 'Votre esprit se relève déjà.']), 2600); apres.push([2.2, () => $('voile').classList.add('la')], [3, () => { if (sousTerre) revenir(D.ENTREE); else R.lever(); }]); return; }
  J.pv = 0; J.mort = 0.001; J.elan = null; son('defaite'); U.annoncer('La Ronce vous étouffe', 'Le vieil arbre vous ramène à lui.', 2600);
  apres.push([2.2, () => $('voile').classList.add('la')], [3, () => { const l = [...E.sources.map((s, i) => s && [M.LIEUX.bois, M.LIEUX.falaises, M.LIEUX.marais][i]).filter(Boolean).map(([x, z]) => [x, z + 4.5]), [80, 128.5]].sort((a, b) => Math.hypot(a[0] - J.x, a[1] - J.z) - Math.hypot(b[0] - J.x, b[1] - J.z))[0]; revenir(l); }]);
}
function revenir([x, z]) { Object.assign(J, { x, z, air: null, mort: 0, pv: pvMax(), combat: 0, elan: null, saut: null, repit: 1.5, ombre: 0, roule: null, pousse: null, cible: null, entrain: 0, esquives: 2 }); J.jauge.taureau = J.jauge.lynx = 100; J.forme = 'taureau'; montrerForme(); for (const b of betes) if (!b.mort) apaiser(b, true); tirs.splice(0).forEach(t => t.m.removeFromParent()); zones.splice(0).forEach(z => z.marque.fin()); V.recaler(); $('voile').classList.remove('la'); sauver(); }
function apaiser(b, tout) { b.marque?.fin(); b.marque = null; b.elan = null; b.prep = 0; b.etat = tout ? 'repos' : 'retour'; if (tout) { b.x = b.x0; b.z = b.z0; b.pv = b.pvMax; } if (b.d.boss) for (const a of betes) if (a.enfant && !a.mort) a.mort = 3; }

// ---------- Butin ----------
const auSol = [], ONDE = new THREE.CylinderGeometry(0.14, 0.2, 5, 6, 1, true);
const lumieres = QUALITES.map(q => new THREE.MeshBasicMaterial({ color: q.c, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }));
const enlever = o => { o.m.removeFromParent(); };
/** Pose une dépouille au sol. Elle saute du corps, puis attend qu'on passe dessus. */
function laisser(b, l) {
  const an = Math.random() * 6.28, m = new THREE.Group(); let x = b.x + Math.cos(an) * 1.1, z = b.z + Math.sin(an) * 1.1; if (M.estEau(x, z) || Math.abs(M.sol(x, z) - M.sol(b.x, b.z)) > 1.2) { x = b.x; z = b.z; }
  const c = new THREE.Mesh(V.geoDecor(l.genre === 'objet' ? 'ballot' : l.genre === 'baie' ? 'baie' : 'bourse'), V.matVif); if (l.genre === 'baie') c.scale.setScalar(0.5); c.castShadow = true; m.add(c);
  if (l.genre === 'objet') { const r = new THREE.Mesh(ONDE, lumieres[OBJETS[l.id].q]); r.position.y = 2.5; m.add(r); } V.scene.add(m); auSol.push({ ...l, m, x, z, x0: b.x, z0: b.z, t: 0 }); if (auSol.length > 40) enlever(auSol.shift());
}
function ramasser(dt) {
  for (let i = auSol.length - 1; i >= 0; i--) {
    const o = auSol[i], k = Math.min(1, (o.t += dt) / 0.45), d = dist(o, J), pris = !J.mort && o.t > 0.55 && d < 1.5; if (!J.mort && o.t > 0.55 && d < 3.4) { o.x += (J.x - o.x) * Math.min(1, dt * 7); o.z += (J.z - o.z) * Math.min(1, dt * 7); }
    o.m.position.set(o.x0 + (o.x - o.x0) * k, M.sol(o.x, o.z) + Math.sin(k * Math.PI) * 1.6 + (k === 1 ? 0.12 + Math.sin(E.temps * 3 + i) * 0.08 : 0), o.z0 + (o.z - o.z0) * k); o.m.rotation.y += dt * 1.3;
    if (!pris) { if (o.t > 150 || d > 130) { enlever(o); auSol.splice(i, 1); } continue; }
    enlever(o); auSol.splice(i, 1); son(o.genre === 'objet' ? 'coffre' : 'objet'); if (o.genre === 'glands') { E.glands += o.n; U.chiffre(J.x, J.y + J.haut + 0.2, J.z, `+${o.n} gland${o.n > 1 ? 's' : ''}`, 'info'); } if (o.genre === 'baie') { E.baies += o.n; U.avis('Une poignée de baies'); } if (o.genre === 'objet') recevoir(o.id);
  }
}
const libres = () => E.sac.filter(id => id[0] === '~' && !Object.values(E.porte).includes(id));
/** Range un objet trouvé. Sac plein : le plus humble devient des glands. */
function recevoir(id) {
  const o = OBJETS[id], q = QUALITES[o.q]; if (E.sac.includes(id)) return; E.sac.push(id); U.avis(`${o.nom} (${PLACES[o.place].toLowerCase()})`, true, q.c);
  if (!E.porte[o.place]) { porter(id); U.avis('Porté aussitôt', true); } const l = libres(); if (l.length > K.places()) { const p = l.sort((a, b) => OBJETS[a].q - OBJETS[b].q || OBJETS[a].niveau - OBJETS[b].niveau)[0]; defaire(p); U.avis(`Sac plein : ${OBJETS[p].nom}, défait`); } sauver();
}
const valeur = o => QUALITES[o.q].glands + Math.floor(o.niveau / 4) * (o.q ? 1 : 0);
function defaire(id) { const v = valeur(OBJETS[id]); E.sac = E.sac.filter(s => s !== id); delete E.usure?.[id]; E.glands += v; return v; }
function porter(id) { const o = OBJETS[id]; E.porte[o.place] = id; J.pv = Math.min(J.pv, pvMax()); if (o.place === 'baton' || o.place === 'cape') { habiller(); refaireVisage(); } }

// ---------- Attaque et sorts ----------
/** Recule une bête, sauf un gardien, sans la jeter à l'eau ni dans le vide. */
function repousser(b, n) { if (b.d.boss || b.elan || b.vol) return; const a = Math.atan2(b.x - J.x, b.z - J.z); for (let k = 0; k < n * 4; k++) M.bouger(b, Math.sin(a) * 0.25, Math.cos(a) * 0.25, Math.min(0.45, b.r)); }
/** Un coup de bâton ou de masse. Les coups s'enchaînent si l'on ne s'arrête pas. */
function melee(cible, k) {
  const arme = ARMES[genreArme()], i = J.temps - (J.dernierCoup ?? -9) < 0.75 ? (J.suite + 1) % arme.coups.length : 0, c = arme.coups[i]; J.suite = i; J.dernierCoup = J.temps + c.duree;
  if (cible) J.dir = Math.atan2(cible.x - J.x, cible.z - J.z); J.rep = c.duree; J.frappe = c.duree; frapper(modele, i, c.duree); son(arme.son); avancer(cible, c.portee, c.duree * c.touche); const jeton = J.jeton, dernier = i === arme.coups.length - 1;
  apres.push([c.duree * c.touche, () => {
    if (J.mort || J.forme !== 'taureau' || J.jeton !== jeton) return; const lourd = arme === ARMES.deuxmains, vertical = c.arc < 1.05; V.trainee(J.x, J.y + (vertical ? 1.1 : 1.35), J.z, J.dir, c.portee, c.arc, vertical ? 0 : i % 2 ? -1 : 1);
    let n = 0; for (const b of visables(c.portee)) if (Math.abs(ecart(J.dir, Math.atan2(b.x - J.x, b.z - J.z))) < c.arc || dist(b, J) < b.r + 0.4) { if (dernier) couper(b, c.choc); blesser(b, force() * c.force * k, { son: false, recul: Math.max(0.22, c.recul) }); n++; }
    if (c.sol) { const x = J.x + Math.sin(J.dir) * 2.3, z = J.z + Math.cos(J.dir) * 2.3; if (tal('ecorce5')) for (const b of visables(5)) poser(b, 'intimide'); for (let q = 0; q < 8; q++) V.eclats(x + Math.cos(q * 0.785) * 0.9, M.sol(x, z) + 0.15, z + Math.sin(q * 0.785) * 0.9, TERRE, 2, { haut: 4.5, force: 2, taille: 0.17 }); briser(4); }
    if (n) { son(arme === ARMES.baton ? 'bois' : 'lourd'); touche(); if (dernier) figer(lourd ? 0.08 : 0.055); } if (n || c.sol) V.vue.secousse = Math.max(V.vue.secousse, lourd ? 0.55 : arme === ARMES.masse ? 0.28 : 0.14);
  }]);
}
/** Un pas vers la bête pendant le coup, pour ne pas frapper le vide. */
function avancer(b, portee, t) { if (!b || J.air) return; const d = dist(b, J) - b.r - Math.min(1.3, portee * 0.45); if (d > 0.15) J.pousse = { t, v: Math.min(2, d) / t, dir: Math.atan2(b.x - J.x, b.z - J.z) }; }
export function attaquer() {
  if (J.forme === 'cerf') changer('taureau');
  if (J.rep > 0 || J.mort || J.esprit || J.elan || J.saut || J.roule) return; J.cache = 0; const a = FICHES[J.forme].attaque, cible = viser(a.portee + (J.forme === 'taureau' ? 0 : 1.8), J.forme === 'taureau' ? 9 : 2.4);
  const k = (J.ombre > 0 ? 3 : 1), kf = 1 + 0.06 * tal({ taureau: 'seve7', ours: 'ecorce7', lynx: 'griffe7' }[J.forme]);
  if (J.forme === 'taureau') { const pres = viser(ARMES[genreArme()].coups[0].portee + 1.2); if (pres || !cible) { J.ombre = 0; return melee(pres, k); } } // de près ou sans cible, l'arme ; de loin, la fronde
  J.rep = a.recharge; modele.coup = 1; son(a.son); if (cible) J.dir = Math.atan2(cible.x - J.x, cible.z - J.z); J.ombre = 0; const jeton = J.jeton, i3 = J.temps - (J.dernierCoup ?? -9) < a.recharge + 0.4 ? ((J.suite || 0) + 1) % 3 : 0; J.suite = i3; J.dernierCoup = J.temps; if (J.forme !== 'taureau') avancer(cible, a.portee, 0.09);
  if (J.forme === 'taureau') { const n = 1 + tal('seve3'); for (let i = 0; i < n; i++) apres.push([0.12 + i * 0.12, () => tirer({ x: J.x + Math.sin(J.dir), y: J.y + 1.7, z: J.z + Math.cos(J.dir), dir: J.dir, v: 17, cible, ami: true, n: force() * a.force * k * kf * (i ? 0.4 : 1) })]); return; }
  apres.push([0.09, () => {
    if (J.jeton !== jeton) return; let touches = 0; const gros = i3 === 2 && J.forme === 'ours'; if (i3 === 2) V.trainee(J.x, J.y + 1, J.z, J.dir, a.portee + 0.4, a.arc, 1); for (const b of visables(a.portee)) if (Math.abs(ecart(J.dir, Math.atan2(b.x - J.x, b.z - J.z))) < a.arc || dist(b, J) < b.r + 0.4) { if (gros) couper(b); blesser(b, force() * a.force * k * kf * (i3 === 2 ? 1.45 : 1), { ...(k > 1 ? { crit: false } : {}), recul: gros ? 1 : 0.18 }); touches++; }
    V.eclats(J.x + Math.sin(J.dir) * 1.6, J.y + 1, J.z + Math.cos(J.dir) * 1.6, ['#f1e7cd', '#fff'], 5, { taille: 0.09, vie: 0.3 });
    if (touches) { touche(); if (gros) figer(0.05); } if (touches && J.forme === 'ours') { J.jauge.ours = Math.min(100, J.jauge.ours + (13 + touches * 3) * (1 + 0.2 * tal('ecorce8'))); J.combat = 6; if (tal('ecorce3')) soigner(pvMax() * 0.03); V.vue.secousse = Math.max(V.vue.secousse, 0.25); }
  }]);
}
// ---------- Saut : deux cubes de haut, trois à quatre pas de long ----------
const PESANTEUR = 38, ELAN_SAUT = 12.7;
export function sauter() { J.veutSauter = 0.14; }
function decoller() { J.veutSauter = 0; J.air = { v: ELAN_SAUT }; J.sec = [J.x, J.z]; son('saut'); V.eclats(J.x, J.y + 0.1, J.z, TERRE, 7, { force: 2, haut: 1.6 }); }
function atterrir(h) {
  J.air = null; J.reposSaut = 0.1;
  if (M.estEau(J.x, J.z)) { V.eclats(J.x, 1.7, J.z, ['#6fc0bd', '#f1f1ea', '#2f8583'], 30, { force: 3, haut: 7 }); son('plouf'); [J.x, J.z] = J.sec; J.y = M.sol(J.x, J.z); J.repit = 0.6; if (laver(J)) U.avis('L\'eau emporte vos maux', true); V.eclats(J.x, J.y + 0.8, J.z, ['#6fc0bd'], 12); return; } // trempé, on ressort d'où l'on vient
  J.y = h; son('pas'); V.eclats(J.x, J.y + 0.1, J.z, TERRE, 8, { force: 2.4, haut: 1.4 });
}
const SORTS = {
  racines() { const c = viser(12) || { x: J.x + Math.sin(J.dir) * 4, z: J.z + Math.cos(J.dir) * 4 }, p = { x: c.x, z: c.z }, t = 3 + tal('seve2'); J.lancer = 0.5; for (const b of betes) if (!b.mort && dist(b, p) < 4 + b.r) { b.cloue = b.d.boss ? t * 0.5 : t; if (b.elan) b.elan = null; couper(b); blesser(b, force() * (0.7 + tal('seve2') * 0.5) * pui('racines') * (1 + 0.12 * tal('seve10'))); } for (let k = 0; k < 12; k++) { const a = k * 0.52, x = p.x + Math.cos(a) * 3, z = p.z + Math.sin(a) * 3; V.eclats(x, M.sol(x, z) + 0.2, z, ['#6d4a30', '#93ad4c', '#4c3323'], 5, { haut: 5, force: 1, vie: 0.9 }); } fugaces('racines', p, t); },
  floraison() { J.lancer = 0.5; J.soin = 4; J.fleur = pui('floraison') * (1 + 0.15 * tal('seve8')); if (tal('seve5')) { laver(J, 1); manteau(0.12 * tal('seve5')); } },
  pluie() { const c = viser(12) || { x: J.x + Math.sin(J.dir) * 4, z: J.z + Math.cos(J.dir) * 4 }; J.lancer = 0.6; for (let k = 0; k < 7; k++) apres.push([0.2 + k * 0.42, () => { for (let i = 0; i < 9; i++) V.eclats(c.x + alea(-3.5, 3.5), M.sol(c.x, c.z) + 6, c.z + alea(-3.5, 3.5), FEUILLES, 1, { force: 0.6, haut: -5, taille: 0.26, vie: 0.8 }); for (const b of betes) if (!b.mort && dist(b, c) < 4.2 + b.r) { if (tal('seve6')) { poser(b, 'engourdi'); soigner(pvMax() * 0.008); } blesser(b, force() * 0.62 * pui('pluie') * (1 + 0.12 * tal('seve10'))); } }]); },
  charge() { const c = viser(9, 1.1); if (c) J.dir = Math.atan2(c.x - J.x, c.z - J.z); J.elan = { t: 0.48, dir: J.dir, v: 19, touches: new Set() }; J.jauge.ours = Math.min(100, J.jauge.ours + 25); },
  ecorce() { J.ecorce = 4.5 + rangSort(SORT.ecorce, E.niveau) * 0.5 + tal('ecorce9'); V.eclats(J.x, J.y + 1.2, J.z, ['#8a5c38', '#5a3a24', '#93ad4c'], 26, { large: 2, force: 1.5 }); },
  secousse() { modele.coup = 1; V.vue.secousse = 0.9; for (let k = 0; k < 16; k++) { const a = k * 0.393; V.eclats(J.x + Math.cos(a) * 3, J.y + 0.2, J.z + Math.sin(a) * 3, TERRE, 3, { haut: 5, force: 2, taille: 0.2 }); } for (const b of visables(5)) { if (tal('ecorce5')) poser(b, 'intimide'); couper(b, 2); blesser(b, force() * 1.9 * pui('secousse') * (1 + 0.15 * tal('ecorce10')), { recul: 1.2 }); } briser(5); },
  bond() { const [x, z] = M.arriveeBond(J.x, J.z, J.dir, 7, (a, b) => E.etape < 6 && Math.hypot(a - 80, b - 78) < 18.5); J.saut = { t: 0, x0: J.x, z0: J.z, y0: M.sol(J.x, J.z), x, z, d: 0.26 + Math.hypot(x - J.x, z - J.z) * 0.035 }; },
  ombre() { J.ombre = 5 + rangSort(SORT.ombre, E.niveau); for (const b of betes) if (b.etat === 'chasse' && !b.d.boss) b.etat = 'retour'; V.eclats(J.x, J.y + 1, J.z, ['#22302f', '#3d5552', '#574553'], 34, { large: 1.6, force: 2, grav: 1, vie: 1 }); },
  lacerer() { const b = viser(3.4); if (!b) return 'Aucune bête à portée'; J.dir = Math.atan2(b.x - J.x, b.z - J.z); modele.coup = 1; const k = J.ombre > 0 ? 3 : 1; J.ombre = 0; const q = pui('lacerer') * (1 + 0.15 * tal('griffe10')); poser(b, 'entaille', { mal: force() * 0.45 * q }); blesser(b, force() * 2 * k * q); },
  menthe() { const c = { x: J.x, z: J.z }, q = pui('menthe'); J.lancer = 0.5; fugaces('fougere', c, 6); for (let i = 0; i < 12; i++) apres.push([0.4 + i * 0.5, () => { for (let k = 0; k < 6; k++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 3.4; V.eclats(c.x + Math.cos(a) * d, M.sol(c.x, c.z) + 0.3, c.z + Math.sin(a) * d, ['#7ff0d0', '#a3c25a', '#d2f4ec'], 1, { force: 0.3, haut: 2, grav: 0.5, vie: 0.9 }); } if (!J.mort && dist(J, c) < 3.8) soulager(0.03 * q, i % 2); for (const b of betes) if (!b.mort && dist(b, c) < 3.8 + b.r) poser(b, 'engourdi'); }]); },
  miel() { const q = pui('miel'); for (let i = 0; i < 6; i++) apres.push([0.3 + i, () => !J.mort && soulager(0.05 * q)]); V.eclats(J.x, J.y + 1.4, J.z, ['#a8641a', '#f0ad3a', '#5a3a24'], 24, { large: 1.6, force: 1.5 }); },
  perchoir() {
    const b = viser(10); if (!b) return 'Aucune bête à portée'; J.dir = Math.atan2(b.x - J.x, b.z - J.z); const [x, z] = M.arriveeBond(J.x, J.z, J.dir, Math.max(0.5, dist(b, J) - b.r - 1), (a, c) => E.etape < 6 && !landes && Math.hypot(a - 80, c - 78) < 18.5);
    J.saut = { t: 0, x0: J.x, z0: J.z, y0: M.sol(J.x, J.z), x, z, d: 0.3 + Math.hypot(x - J.x, z - J.z) * 0.03, proie: b };
  },
};
export function lancer(i) {
  if (J.forme === 'cerf') changer('taureau');
  const f = FICHES[J.forme], s = f.sorts[i]; if (!s || J.mort || J.esprit || J.elan || J.saut || J.air) return;
  const non = m => { son('refus'); U.avis(m); };
  const offert = !!J.effets.montee; if (J.roule) return;
  if (s.niveau > E.niveau) return non(`${s.nom} s'apprend au niveau ${s.niveau}`); if (J.rech[s.id] > 0 && !offert) return; if (!offert && J.jauge[J.forme] < s.cout) return non(`Pas assez de ${f.jauge.toLowerCase()}`);
  const refus = SORTS[s.id](); if (refus) return non(refus);
  if (offert) delete J.effets.montee; else J.jauge[J.forme] -= s.cout; J.rech[s.id] = s.recharge * (s.id === 'ombre' ? 1 - tal('griffe2') * 0.2 : J.forme === 'taureau' ? 1 - tal('seve11') * 0.08 : 1); if (tal('seve12') && J.forme === 'taureau' && !offert && Math.random() < 0.25) { sentir('montee'); son('pret'); } son({ floraison: 'soin', lacerer: 'griffe', menthe: 'soin', miel: 'soin', perchoir: 'bond' }[s.id] || s.id);
}
/** Une bouffée de soin, avec son chiffre de temps en temps. */
function soulager(part, muet) { const n = soigner(pvMax() * part); if (n > 0.5 && !muet) U.chiffre(J.x, J.y + J.haut, J.z, `+${Math.round(n)}`, 'soin'); }
function manger() { if (J.mort || J.esprit || J.rech.baie > 0) return; if (!E.baies) { son('refus'); U.avis('Plus de baies. Les buissons rouges en donnent.'); return; } if (J.pv >= pvMax()) return; E.baies--; J.rech.baie = 9; const n = soigner(pvMax() * 0.35); son('soin'); U.chiffre(J.x, J.y + J.haut, J.z, `+${Math.round(n)}`, 'soin'); }
const passagers = [];
function fugaces(nom, p, t) { for (let k = 0; k < 6; k++) { const a = k * 1.047, x = p.x + Math.cos(a) * 1.9, z = p.z + Math.sin(a) * 1.9; const m = V.objet('fougere', x, z, { taille: 1.7, rot: a }); passagers.push({ m, t }); } }
const formeTir = new THREE.BoxGeometry(0.28, 0.28, 0.28), matGraine = new THREE.MeshBasicMaterial({ color: '#a3f0c0' }), matEpine = new THREE.MeshBasicMaterial({ color: '#e2402c' }), matToile = new THREE.MeshBasicMaterial({ color: '#f1e7cd' }), matFroid = new THREE.MeshBasicMaterial({ color: '#8fe4ff' });
function tirer(o) { const m = new THREE.Mesh(formeTir, o.ami ? matGraine : o.teinte || matEpine); if (!o.ami) m.scale.set(0.8, 0.8, 1.7); m.position.set(o.x, o.y, o.z); V.scene.add(m); tirs.push({ ...o, m, t: 0 }); }

// ---------- Vie des bêtes ----------
const interrompre = b => { b.marque?.fin(); b.marque = null; b.prep = 0; b.incante = ''; b.elan = null; if (b.etat === 'prep' || b.etat === 'agit') { b.etat = 'chasse'; b.rep = 0.6; } };
function commencer(b, a) {
  const d = dist(b, J); b.etat = 'prep'; b.t = 0; b.att = a; b.incante = INCANTATIONS[a.g]; if (b.incante) conseil('choc', () => 'La bête prépare un sort : un troisième coup, une charge ou un coup final l\'interrompt.'); else conseil('esquive', tac => `Sol rouge : ${tac ? 'touchez la roulade' : 'V, ou deux fois la même direction,'} pour esquiver.`); b.dir = Math.atan2(J.x - b.x, J.z - b.z); const dir = b.dir;
  if (a.g === 'charge' || a.g === 'fouet') b.marque = V.marque({ x: b.x, z: b.z, long: a.long, large: a.large, dir });
  if (a.g === 'onde') b.marque = V.marque({ x: b.x, z: b.z, rayon: a.rayon });
  if (a.g === 'saut') { const k = Math.min(1, a.portee / d); b.vers = [b.x + (J.x - b.x) * k, b.z + (J.z - b.z) * k]; if (M.estEau(...b.vers) || Math.abs(M.sol(...b.vers) - b.y) > 4) b.vers = [b.x, b.z]; b.marque = V.marque({ x: b.vers[0], z: b.vers[1], rayon: a.rayon }); }
  if (a.g === 'grele') { for (let k = 0; k < a.n; k++) { const l = k ? alea(2, 7) : 0, an = k * 1.05 + Math.random(); pluieEpines(J.x + Math.cos(an) * l, J.z + Math.sin(an) * l, a.rayon, a.prep + k * 0.16, b.force * a.f); } }
}
function pluieEpines(x, z, rayon, t, n) { zones.push({ x, z, rayon, t, d: t, n, marque: V.marque({ x, z, rayon }) }); }
function conclure(b) {
  const a = b.att, d = dist(b, J), n = b.force * a.f * (1 + somme(b, 'force')); b.marque?.fin(); b.marque = null; b.prep = 0; b.incante = ''; b.m.coup = 1; b.rep = a.repos * alea(0.8, 1.15); b.etat = 'chasse'; b.pause = 0.45; b.fuite = MOBILES[b.type] && Math.random() < 0.6 ? 0.45 : 0;
  if (a.g === 'morsure') { if (d < a.portee + J.r + 0.35 && Math.abs(M.sol(J.x, J.z) - b.y) < 2.5) subir(n, b, a.e); }
  if (a.g === 'charge') { b.etat = 'agit'; b.elan = { t: a.long / 15, dir: b.dir, v: 15, n, ef: a.e, large: a.large / 2 + 0.3 }; }
  if (a.g === 'fouet') { const l = Math.cos(ecart(b.dir, Math.atan2(J.x - b.x, J.z - b.z))) * d, c = Math.abs(Math.sin(ecart(b.dir, Math.atan2(J.x - b.x, J.z - b.z))) * d); if (l > 0 && l < a.long + 0.3 && c < a.large / 2 + 0.3) subir(n, b); }
  if (a.g === 'onde') { V.vue.secousse = Math.max(V.vue.secousse, 0.6); son('secousse'); for (let k = 0; k < 14; k++) V.eclats(b.x + Math.cos(k * 0.449) * a.rayon * 0.8, b.y + 0.2, b.z + Math.sin(k * 0.449) * a.rayon * 0.8, [...TERRE, ...RONCE], 3, { haut: 5 }); if (d < a.rayon + 0.2) subir(n, b, a.e); }
  if (a.g === 'saut') { b.etat = 'agit'; b.vol = { t: 0, d: 0.42, x0: b.x, z0: b.z, n, rayon: a.rayon, ef: a.e }; }
  if (a.g === 'galvanise') { son('racines'); for (const q of betes) if (!q.mort && q.etat !== 'repos' && dist(q, b) < 10) { poser(q, 'fureur'); q.pv = Math.min(q.pvMax, q.pv + q.pvMax * 0.15); V.eclats(q.x, q.y + 1.2, q.z, ['#f0ad3a', '#e0702a'], 16, { haut: 5 }); } U.chiffre(b.x, b.y + b.haut + 0.5, b.z, 'Fureur des haies', 'recu'); }
  if (a.g === 'crachat') { const y = b.y + Math.min(3.4, b.haut * 0.6); son('fronde'); for (let k = 0; k < a.n; k++) tirer({ x: b.x, y, z: b.z, dir: b.dir + (k - (a.n - 1) / 2) * 0.24, v: 9.5, n, ef: a.e, teinte: a.toile ? matToile : a.e?.[0] === 'feufroid' ? matFroid : null, vy: (J.y + 1.2 - y) / (Math.max(d, 2) / 9.5) }); }
  if (a.g === 'appel') { son('racines'); for (let k = 0; k < a.n; k++) for (let e = 0; e < 14; e++) { const an = Math.random() * 6.28, l = a.qui === 'tentacule' ? alea(1.5, 4) : alea(3, 5), o = a.qui === 'tentacule' ? J : b, x = o.x + Math.cos(an) * l, z = o.z + Math.sin(an) * l; if (M.estEau(x, z) || Math.abs(M.sol(x, z) - b.y) > 1 || M.gene(x, z, 0.8)) continue; const p = creerBete(a.qui, x, z, Math.max(1, b.niveau - 3), { enfant: true, etat: 'chasse', rep: alea(0.8, 1.6) }); V.eclats(p.x, p.y + 0.5, p.z, RONCE, 16, { haut: 5 }); break; } }
}
const MOBILES = { loup: 1, corneille: 1, follet: 1, tisseuse: 1, sanglier: 1 }, ATTENTE = { roncier: 6.5, crapaud: 3.5, follet: 6, corneille: 3.8, loup: 2.6, sanglier: 3.2, tisseuse: 3.4 }; // celles qui reculent après avoir frappé ; distance où chacune tourne en attendant
function majBete(b, dt) {
  const d = dist(b, J), m = b.m;
  m.racine.visible = d < 60; if (b.mort) { b.mort += dt; if (b.mort > 1.6) m.racine.visible = false; if (b.enfant && b.mort > 2) { m.oublier(); betes.splice(betes.indexOf(b), 1); } else if (!b.d.boss && b.mort > 100 && d > 34) { Object.assign(b, { mort: 0, pv: b.pvMax, etat: 'repos', x: b.x0, z: b.z0, rep: 1, cloue: 0, etourdi: 0, effets: {} }); } if (b.mort && m.racine.visible) animer(m, dt, { mort: Math.min(1.6, b.mort) }); return; }
  if (d > 62 && b.etat === 'repos') return;
  b.eclair -= dt; b.vu -= dt; b.heurt = Math.max(0, (b.heurt || 0) - dt * 6); b.pause = (b.pause || 0) - dt; b.lasse = (b.lasse || 0) - dt; b.vitesse = 0;
  ecouler(b, dt, n => blesser(b, n, { crit: false, son: false, direct: false })); if (b.mort) return;
  if (b.etourdi > 0) b.etourdi -= dt; else {
    if (b.cloue > 0) b.cloue -= dt; b.rep -= dt * (1 + somme(b, 'cadence')); const v = b.cloue > 0 ? 0 : b.d.vitesse * Math.max(0.2, 1 + somme(b, 'vitesse'));
    const avance = (dir, vit) => { if (vit <= 0) return false; let ox = b.x, oz = b.z; b.dir += ecart(b.dir, dir) * Math.min(1, dt * 9); M.bouger(b, Math.sin(b.dir) * vit * dt, Math.cos(b.dir) * vit * dt, Math.min(0.45, b.r)); const p = Math.hypot(b.x - ox, b.z - oz); b.vitesse = p / dt; return p > vit * dt * 0.3; };
    // se déplacer sans quitter le héros des yeux
    const glisse = (dir, vit) => { if (vit <= 0) return false; const ox = b.x, oz = b.z; M.bouger(b, Math.sin(dir) * vit * dt, Math.cos(dir) * vit * dt, Math.min(0.45, b.r)); const p = Math.hypot(b.x - ox, b.z - oz); b.vitesse = p / dt; return p > vit * dt * 0.3; };
    if (b.etat === 'repos') {
      if (!J.mort && !invisible() && d < (b.lasse > 0 ? 2.5 : J.combat > 0 && !b.d.boss ? b.d.vue * 0.55 : b.d.vue * (nuit && landes && !sousTerre && !b.d.boss ? 0.8 : 1)) && Math.abs(J.y - b.y) < 3.5 && enJeu) alerter(b);
      else if (b.d.vitesse && !b.d.boss) { b.t -= dt; if (b.t < 0) { b.t = alea(2, 6); b.va = Math.random() < 0.6 ? [b.x0 + alea(-3, 3), b.z0 + alea(-3, 3)] : null; } if (b.va && Math.hypot(b.va[0] - b.x, b.va[1] - b.z) > 0.6) avance(Math.atan2(b.va[0] - b.x, b.va[1] - b.z), b.d.vitesse * 0.35); }
    } else if (b.etat === 'retour') { b.pv = Math.min(b.pvMax, b.pv + b.pvMax * dt * 0.6); const r = Math.hypot(b.x0 - b.x, b.z0 - b.z); b.t += dt; if (r < 1.2 || b.t > 9) { if (r > 1.2) { b.x = b.x0; b.z = b.z0; } b.etat = 'repos'; b.pv = b.pvMax; b.t = 0; } else avance(Math.atan2(b.x0 - b.x, b.z0 - b.z), Math.max(v, 4)); }
    else if (b.etat === 'chasse') {
      if (b.vain < 3) J.combat = Math.max(J.combat, 2.5); const loin = Math.hypot(b.x - b.x0, b.z - b.z0);
      if (J.mort || (b.d.boss ? d > 24 : loin > (b.quete ? 60 : 24) || d > (b.quete ? 34 : 22) || (b.vain += dt) > 7)) { if (b.d.boss) apaiser(b, true); else { if (b.vain > 7) b.lasse = 9; b.etat = 'retour'; b.t = 0; } return; }
      const liste = b.d.attaques.filter(a => d - b.r < a.portee && d - b.r >= (a.pmin || 0) && !(a.g === 'galvanise' && b.effets.fureur) && !(a.max && betes.filter(x => x.enfant && !x.mort).length + a.n > a.max)), dir = Math.atan2(J.x - b.x, J.z - b.z);
      const occupees = b.d.boss || b.enfant && b.d.vitesse === 0 ? 0 : betes.filter(q => !q.mort && !q.d.boss && (q.etat === 'prep' || q.etat === 'agit')).length;
      if (b.rep <= 0 && liste.length && occupees < 2 && Math.abs(J.y - b.y) < 5) { b.tour++; b.vain = 0; commencer(b, b.d.boss || b.d.varie ? liste[b.tour % liste.length] : liste[Math.floor(Math.random() * liste.length)]); if (b.d.boss && b.pv < b.pvMax * 0.4) b.colere = true; }
      else { const voulu = b.rep <= 0.25 && occupees < 2 && b.d.attaques.some(a => !a.pmin && a.portee < 3) && !{ roncier: 1, follet: 1 }[b.type] ? b.r + 1.1 : ATTENTE[b.type] ?? b.r + (b.d.boss ? 2 : 1.6);
        if (b.pause > 0) b.dir += ecart(b.dir, dir) * Math.min(1, dt * 1.2); // le temps de se reprendre, son dos est à prendre
        else if (b.fuite > 0) { b.fuite -= dt; b.dir += ecart(b.dir, dir) * Math.min(1, dt * 4); glisse(dir + Math.PI + 0.5 * (b.cote || 1), Math.min(v, 4.5) * 1.15); }
        else if (d <= voulu + 0.6 && v > 0 && voulu > b.r + 1.2) { if (!((b.tourne = (b.tourne || 0) - dt) > 0)) { b.tourne = alea(1.2, 3); const q = betes.find(q => q !== b && !q.mort && q.etat === 'chasse' && dist(q, b) < 3.5); b.cote = q ? (ecart(dir, Math.atan2(q.x - b.x, q.z - b.z)) > 0 ? -1 : 1) : Math.random() < 0.5 ? -1 : 1; } b.dir += ecart(b.dir, dir) * Math.min(1, dt * 4); if (!glisse(dir + b.cote * (d < voulu - 0.7 ? 2.2 : 1.57), Math.min(v, b.d.boss ? 2 : 3.4) * 0.8)) { b.cote *= -1; b.tourne = 1; } }
        else if (d > voulu) { if (!avance(dir + (b.biais || 0), v)) b.biais = b.biais ? -b.biais : 1.1; else if (Math.random() < dt) b.biais = 0; } else b.dir += ecart(b.dir, dir) * Math.min(1, dt * 4); }
    } else if (b.etat === 'prep') { b.t += dt * (b.colere ? 1.25 : 1); b.prep = Math.min(1, b.t / b.att.prep); b.marque?.avance(b.prep); if (b.att.g === 'morsure') b.dir += ecart(b.dir, Math.atan2(J.x - b.x, J.z - b.z)) * Math.min(1, dt * 5); if (b.prep >= 1) conclure(b); }
    else if (b.etat === 'agit') {
      if (b.elan) { const e = b.elan; e.t -= dt; const bouge = M.bouger(b, Math.sin(e.dir) * e.v * dt, Math.cos(e.dir) * e.v * dt, 0.45); b.vitesse = e.v; V.eclats(b.x, b.y + 0.2, b.z, TERRE, 1, { force: 1, haut: 2 }); if (!e.fait && dist(b, J) < e.large + J.r) { e.fait = true; subir(e.n, b, e.ef); } if (e.t <= 0 || !bouge) { if (!bouge && e.t > 0.05) { b.etourdi = b.d.boss ? 1.6 : 1; V.vue.secousse = Math.max(V.vue.secousse, 0.5); son('rocher'); } b.elan = null; b.etat = 'chasse'; } }
      else if (b.vol) { const o = b.vol; o.t += dt; const k = Math.min(1, o.t / o.d); b.x = o.x0 + (b.vers[0] - o.x0) * k; b.z = o.z0 + (b.vers[1] - o.z0) * k; o.y = Math.sin(k * Math.PI) * 3.2; b.vitesse = 8; if (k >= 1) { b.vol = null; b.etat = 'chasse'; son('secousse'); V.vue.secousse = Math.max(V.vue.secousse, 0.35); V.eclats(b.x, b.y + 0.2, b.z, TERRE, 18, { force: 5 }); if (dist(b, J) < o.rayon + 0.2) subir(o.n, b, o.ef); } }
      else b.etat = 'chasse';
    }
  }
  if (!b.d.boss && b.d.vitesse) for (const a of betes) if (a !== b && !a.mort && !b.vol) { const e = dist(a, b), t = a.r + b.r; if (e < t && e > 0.01) M.bouger(b, (b.x - a.x) / e * (t - e) * 0.4, (b.z - a.z) / e * (t - e) * 0.4, 0.4); }
  b.y += (M.sol(b.x, b.z) - b.y) * Math.min(1, dt * 14); m.racine.position.set(b.x, b.y + (b.vol?.y || 0), b.z); m.racine.rotation.y = b.dir;
  m.mat.emissive.set(b.eclair > 0 ? '#ffffff' : b.etourdi > 0 ? '#8a7a20' : b.colere ? '#5a1008' : '#000'); m.mat.emissiveIntensity = b.eclair > 0 ? 0.7 : 0.5;
  animer(m, dt, { vitesse: b.vitesse, prep: b.prep, temps: E.temps + b.x0, garde: b.etourdi > 0 ? 0.4 : 0, heurt: b.heurt });
}

// ---------- Lieux et rencontres ----------
const HAB = {
  bruyere: { nom: 'Bruyère, l\'ancienne', x: 80, z: 120.5, dir: 0, o: { poil: '#d9d0ba', poilS: '#b9ae94', frange: '#f4eedd', habit: '#7a3b5e', habitC: '#a65582', cornes: 14, baton: 2 } },
  tisane: { nom: 'Tisane, guérisseuse', x: 72.6, z: 124.2, dir: 1.2, o: { poil: '#4a3a34', poilS: '#372b28', frange: '#6b5448', habit: '#b9a04a', habitC: '#dcc46a', cornes: 10 } },
  silex: { nom: 'Silex, forgeron', x: 88.2, z: 122.8, dir: -1.4, o: { poil: '#2b2626', poilS: '#1f1b1c', frange: '#443a38', habit: '#5b3a28', habitC: '#8a5c38', cornes: 13, cape: false, feuilles: false, taille: 0.092 } },
  ajonc: { nom: 'Ajonc, tisserand', x: 74, z: 131.5, dir: 1, o: { poil: '#c98a4a', poilS: '#a86f37', frange: '#e6b878', habit: '#6b4a7c', habitC: '#9a76ad', cornes: 9 } },
  brindille: { nom: 'Brindille', x: 85.5, z: 129.5, dir: -2.2, o: { poil: '#a4532a', poilS: '#854121', frange: '#c97a42', habit: '#c25a2a', habitC: '#e08a4a', cornes: 6, cape: false, taille: 0.056 } },
  genet: { nom: 'Genêt', x: 131, z: 43, dir: 3, o: { poil: '#d8a860', poilS: '#b88a48', frange: '#f0cf90', habit: '#6b4a7c', habitC: '#9a76ad', cornes: 6, cape: false, taille: 0.056 } },
};
const gens = []; const images = {};
const objets = []; // tout ce avec quoi on peut agir
const pierres = [[93, 90], [100, 38], [58, 126]], COFFRES = [[14, 100], [128, 34], [60, 108], [104, 134], [118, 111]], FLEURS = [[46, 101], [30, 100], [40, 114], [48, 80], [22, 86], [18, 108], [44, 132], [35, 78]], BUISSONS = [[87, 108], [72, 100], [94, 122], [42, 90], [96, 78], [110, 42], [104, 112], [24, 98], [120, 48]];
const souches = [[104.4, 107.2], [120.2, 110.4]];
function installer() {
  V.objet('passage', M.PASSAGE.x, M.PASSAGE.z, { vif: true }); for (const c of [-2, 2]) M.obstacle(M.PASSAGE.x + c, M.PASSAGE.z, 0.7); objets.push({ x: () => M.PASSAGE.x, z: () => M.PASSAGE.z, r: 3, verbe: () => 'Partir pour les grandes landes', agir: () => traverser('landes'), quand: () => true });
  for (const [id, g] of Object.entries(HAB)) {
    if (id === 'genet' && E.ajonc >= 2) { g.x = 75.5; g.z = 133; g.dir = 1; }
    const m = grandcorne({ id, ...g.o }); m.racine.position.set(g.x, M.sol(g.x, g.z), g.z); m.racine.rotation.y = g.dir; V.scene.add(m.racine); const p = { id, ...g, m, ob: M.obstacle(g.x, g.z, 0.45) }; gens.push(p);
    objets.push(p.acte = { x: () => p.x, z: () => p.z, r: 2.4, verbe: () => `Parler à ${g.nom.split(',')[0]}`, agir: () => parler(id), quand: () => id !== 'genet' || E.ajonc < 3 });
  }
  pierres.forEach(([x, z], i) => { V.objet('menhir', x, z, { rot: 0.5 * i, vif: true }); M.obstacle(x, z, 0.7); objets.push({ x: () => x, z: () => z, r: 2.2, verbe: () => 'Écouter la pierre', agir: () => enigme(i), quand: () => !E.enigmes[i] }); });
  COFFRES.forEach(([x, z], i) => { let m = V.objet(E.coffres.includes(i) ? 'coffreOuvert' : 'coffre', x, z, { rot: i, vif: true }); M.obstacle(x, z, 0.5); objets.push({ x: () => x, z: () => z, r: 2.3, verbe: () => 'Ouvrir le coffre', quand: () => !E.coffres.includes(i), agir: () => { E.coffres.push(i); m.geometry = V.geoDecor('coffreOuvert'); E.baies += 2; son('coffre'); U.avis('Deux poignées de baies', true); V.eclats(x, M.sol(x, z) + 1, z, ['#f0ad3a', '#f1e7cd'], 20, { haut: 5 }); gagnerXp(30 + E.niveau * 10); sauver(); } }); });
  const cueillette = (liste, nom, verbe, effet) => liste.forEach(([x, z]) => { const m = V.objet(nom, x, z, { vif: true }), o = { x: () => x, z: () => z, r: 2.3, verbe: () => verbe, attente: 0, m, quand: () => o.attente <= 0, agir: () => { o.attente = 120; if (nom === 'fleur') m.visible = false; else m.scale.setScalar(0.6); son('objet'); V.eclats(x, M.sol(x, z) + 0.6, z, nom === 'fleur' ? SEVE : ['#cf3f35', '#93ad4c'], 12); effet(); } }; objets.push(o); });
  cueillette(FLEURS, 'fleur', 'Cueillir la fleur de sève', () => { E.fleurs++; U.avis(E.tisane === 1 ? `Fleur de sève (${Math.min(5, E.fleurs)} sur 5)` : 'Fleur de sève'); });
  cueillette(BUISSONS, 'baie', 'Cueillir des baies', () => { E.baies++; U.avis(`Baies (${E.baies})`); });
  [M.LIEUX.bois, M.LIEUX.falaises, M.LIEUX.marais].forEach(([x, z], i) => {
    V.objet('source', x, z); M.obstacle(x, z, 2.5); const r = [0, 1, 2, 3].map(k => V.objet('ronces', x + Math.cos(k * 1.57 + 0.5) * 1.1, z + Math.sin(k * 1.57 + 0.5) * 1.1, { v: k, dy: 0.2 + k * 0.013, rot: k * 0.02 })), eau = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 8), new THREE.MeshBasicMaterial({ color: '#7ff0d0' })); eau.position.set(x, M.sol(x, z) + 0.55, z); eau.visible = E.sources[i]; r.forEach(m => { m.visible = !E.sources[i]; }); V.scene.add(eau); sources.push({ x, z, r, eau });
    objets.push({ x: () => x, z: () => z, r: 6, verbe: () => 'Libérer la source', quand: () => !E.sources[i] && E.vaincus.includes(BOSS[i][0]), agir: () => liberer(i) }, { x: () => x, z: () => z, r: 4.4, verbe: () => 'Boire à la source', quand: () => E.sources[i] && (J.pv < pvMax() || J.jauge.taureau < 100), agir: () => { soigner(9999); J.jauge.taureau = J.jauge.lynx = 100; son('soin'); V.eclats(J.x, J.y + 1, J.z, SEVE, 24); } });
  });
  souches.forEach(([x, z], i) => { V.objet('souche', x, z, { vif: true }); M.obstacle(x, z, 0.8); objets.push({ x: () => x, z: () => z, r: 2.4, verbe: () => E.etape < 5 ? 'Toucher la vieille souche' : 'Réveiller les racines', quand: () => !pontsFaits[i], agir: async () => { if (E.etape < 5) { await U.dire('Vieille souche', 'Ses racines plongent dans l\'eau vers l\'autre rive. Elles dorment. Il vous manque la voix qu\'il faut pour les réveiller.'); return; } pont(i, true); } }); });
  if (!E.rochers) [[34.4, 71.2], [32.8, 73.3], [31.6, 70.2]].forEach(([x, z], i) => { const m = V.objet('rocher', x, z, { rot: i * 2, taille: 0.95 }); rochers.push({ x, z, m, o: M.obstacle(x, z, 1.5) }); });
  if (E.etape < 6) for (let k = 0; k < 44; k++) { const a = k / 44 * 6.283, x = 80 + Math.cos(a) * 15.4, z = 78 + Math.sin(a) * 15.4, m = V.objet('ronces', x, z, { v: k % 5, rot: a, taille: 1.05 + (k % 3) * 0.12 }); mur.push({ m, o: M.obstacle(x, z, 1.25) }); }
  if (E.ponts) { pont(0); pont(1); }
}
const sources = [], rochers = [], mur = [], pontsFaits = [false, false], pousses = [];
function pont(i, neuf) {
  if (pontsFaits[i]) return; pontsFaits[i] = true; const [a, b] = M.PONTS_RACINES[i], cases = M.poserPont(a, b, 1.6, 3).sort((p, q) => p[0] - q[0]), t = V.tablier(cases, 3.02, ['#6d4a30', '#5a3c28', '#7d5738', '#6f8f3a'], true); U.dessinerFond();
  if (neuf) { t.maillage.count = 0; pousses.push({ ...t, k: 0, cases }); son('racines'); J.lancer = 0.6; if (pontsFaits.every(Boolean)) { E.ponts = true; sauver(); } }
}
function briser(rayon) { let n = 0; for (let i = rochers.length - 1; i >= 0; i--) { const r = rochers[i]; if (dist(r, J) < rayon) { V.eclats(r.x, M.sol(r.x, r.z) + 1.4, r.z, ['#8b8f8a', '#6a6f70', '#9a9d96', '#6f8f3a'], 44, { taille: 0.36, force: 6, haut: 7, large: 2, vie: 1.1 }); r.m.removeFromParent(); M.retirer(r.o); rochers.splice(i, 1); n++; } } if (n) { son('rocher'); V.vue.secousse = 0.9; if (!rochers.length) { E.rochers = true; sauver(); } } }
const ondes = [null, null, null, null];
function guerir(i, vite) { const z = commun.uZones.value[i]; if (vite) z.w = z.z + 12; else ondes[i] = 0; }

// ---------- Récit ----------
const but = () => sousTerre ? butDonjon() : landes && Q.suivie() && !landes.vers ? [Q.suivie().nom, Q.texte(Q.suivie()), Q.visee(Q.suivie())] : landes ? [W.lieu(J.x, J.z), landes.quete === 1 ? 'Trouvez Tholnar, dans les monts, à l\'ouest de la route du nord.' : landes.quete === 2 ? 'Racontez Tholnar à Sorbier, au bourg de Drudar.' : `${pays ? `Bêtes de niveau ${pays.niv[0]} à ${pays.niv[1]}. ` : ''}${voisin() ? `${voisin().nom.split(',')[0]} a quelque chose à vous demander.` : `Case ${Math.round(J.x)}, ${Math.round(J.z)}`}`, landes.vers || (voisin() ? [voisin().x, voisin().z] : landes.quete === 1 ? [PORTE.x, PORTE.z] : landes.quete === 2 ? [GENS.sorbier.x, GENS.sorbier.z] : null)] : capLandes ? ['Les grandes landes', 'Passez l\'arche des quatre vents, au sud du village.', [M.PASSAGE.x, M.PASSAGE.z]] : [
  ['Le conseil de l\'ancienne', 'Parlez à Bruyère, près du feu du village.', [80, 120.5]],
  ['Le pré malade', `Chassez les sangliers ronceux du pré (${E.tues} sur 4).`, sanglierProche()],
  ['Le pré malade', 'Retournez voir Bruyère au village.', [80, 120.5]],
  E.vaincus.includes('broyeur') ? ['La source du bois', 'Libérez la source du bois.', [22, 68]] : ['La source du bois', rochers.length ? 'À l\'ouest, passez le pont. En ours, brisez les rochers fendus avec Charge.' : 'Affrontez Broyeur, le gardien pris par la Ronce.', rochers.length ? [36, 73] : [24, 62]],
  E.vaincus.includes('griselune') ? ['La source des falaises', 'Libérez la source des falaises.', [118, 28]] : ['La source des falaises', Math.hypot(J.x - 118, J.z - 24) < 10 ? 'Affrontez Griselune, la louve des falaises.' : 'Au nord-est, montez au plateau. En lynx, franchissez la gorge avec Bond.', M.sol(J.x, J.z) >= 10 ? [118, 24] : J.z > 82 ? [101, 76] : [103, 40]],
  E.vaincus.includes('goitre') ? ['La source du marais', 'Libérez la source du marais.', [139, 112]] : ['La source du marais', pontsFaits[1] ? 'Affrontez Vieux-Goître, le roi des vases.' : 'À l\'est du village, réveillez les vieilles souches au bord de l\'eau.', !pontsFaits[0] ? souches[0] : !pontsFaits[1] ? souches[1] : [139, 108]],
  E.vaincus.includes('mere') ? ['Le cœur de l\'arbre', 'Approchez-vous de l\'Arbre-cœur.', [80, 80]] : ['Le cœur de l\'arbre', 'Le mur de ronces est tombé. Affrontez la Mère des ronces sous l\'Arbre-cœur.', [80, 84]],
  ['La vallée respire', 'La vallée est sauvée. Au sud du village, l\'arche des quatre vents mène aux grandes landes.', [M.PASSAGE.x, M.PASSAGE.z]],
][E.etape];
function sanglierProche() { let m = null, s = 1e9; for (const b of betes) if (b.type === 'sanglier' && !b.mort && b.niveau === 1) { const d = dist(b, J); if (d < s) { s = d; m = b; } } return m ? [m.x, m.z] : [92, 104]; }
const dire = (id, t, c) => U.dire((HAB[id] || GENS[id]).nom, t, c, images[id]);
async function gagnerObjet(id) { if (!E.sac.includes(id)) E.sac.push(id); const o = OBJETS[id]; E.porte[o.place] = id; J.pv = Math.min(J.pv + (o.vie || 0), pvMax()); if (o.place !== 'talisman') { habiller(); images.taureau = null; refaireVisage(); } son('coffre'); U.annoncer(o.nom, o.texte, 4200); }
async function parler(id) {
  const g = gens.find(p => p.id === id); g.vise = 4;
  if (id === 'bruyere') {
    if (E.etape === 0) {
      const c = await dire(id, 'Oum ma tou, petit cœur. Je t\'entends. C\'est ainsi que nos aînés se saluaient, en ohram. Tu es bien pâle : tu as mal dormi ?', ['Que veut dire « nar ma » ?', 'L\'arbre a perdu ses couleurs']); apprendre('oum', 'ma', 'tou');
      if (c === 0) await dire(id, 'Où as-tu entendu ça ?\nC\'est un très vieux mot. Il ne sert plus. Oublie-le.', ['Mais vous le connaissez']);
      await dire(id, 'Regarde plutôt Mordar, l\'Arbre-cœur : ses feuilles étaient rousses, elles sont cendre. La Ronce a bu les trois sources qui le nourrissent.', ['Que puis-je faire ?']);
      await dire(id, 'Commence petit. Des sangliers pris par les épines ravagent notre pré. Chasses-en quatre avec ta fronde. Quand une bande rouge s\'allume au sol, écarte-toi.', ['J\'y vais']); E.etape = 1;
    } else if (E.etape === 1) await dire(id, `Encore ${4 - E.tues} sangliers, et le pré pourra respirer.`);
    else if (E.etape === 2) {
      await dire(id, 'Bien. Tu as la patte sûre, alors il est temps que tu en aies quatre. Ferme les yeux. L\'ours marche en toi depuis ta naissance. Appelle-le : vel ma bram, je me change en ours.', ['« Vel ma bram. »']); apprendre('vel', 'bram');
      E.etape = 3; changer('ours'); U.annoncer('Forme d\'ours', 'Lent et solide. Charge assomme les bêtes et brise les rochers fendus.', 5000); son('quete');
      setTimeout(async () => { await dire(id, 'La première source est à l\'ouest, au fond du bois, derrière des rochers fendus. Son gardien s\'appelait Broyeur. Il était doux.', ['Je le délivrerai']); sauver(); }, 1700);
    } else if (E.etape < 6) await dire(id, ['', '', '', 'Le bois est à l\'ouest, après le pont. L\'ours brise ce que la fronde ne peut pas ouvrir.', 'Les falaises sont au nord-est. Une gorge entoure la source : seul le lynx saute assez loin.', 'Le marais est à l\'est. Les vieilles souches te reconnaîtront.'][E.etape]);
    else if (E.etape === 6) {
      if (!E.aveu) {
        await dire(id, 'Vieux-Goître t\'a parlé, je le vois à ton visage. Alors écoute. Il y a cent automnes, l\'eau manquait. Une pousse venait de naître au pied de Mordar. Il fallait choisir.', ['Et vous avez choisi l\'arbre']);
        await dire(id, 'Nous lui avons fermé l\'eau. J\'étais la plus jeune, c\'est moi qui ai posé la pierre. Ensuite nous avons gratté son nom partout, et dit aux enfants que la Ronce venait d\'ailleurs.', ['Quel était son nom ?']);
        await dire(id, 'Je n\'ai plus le droit de le dire. Mais tu as entendu ce qu\'elle demandait, et tu as vu ce qu\'il reste du nom sur la pierre. Mets les deux ensemble.', ['Je vais l\'écouter']); E.aveu = true; son('quete');
      } else await dire(id, 'Ce qu\'elle demandait, puis ce qui reste sur la pierre. Le nom entier est là.');
    }
    else if (E.fin === 'nommer') await dire(id, 'Narel. Cent automnes que je n\'avais pas dit ce nom. Hier soir, elle a bu la première, et tout le village a attendu son tour.');
    else await dire(id, E.fin === 'apaiser' ? 'Une ronce fleurit au pied de l\'arbre. Les enfants y cueillent des mûres. Je n\'aurais pas osé, à ta place.' : 'La Ronce est coupée jusqu\'à la dernière racine. L\'arbre est sauf. Il est un peu seul, je crois.');
  }
  if (id === 'tisane') {
    if (E.tisane === 0) { const c = await dire(id, 'Mon chaudron est vide et la moitié du village tousse. Il me faut cinq fleurs de sève. Elles poussent dans le bois, de l\'autre côté du pont, et brillent un peu.', ['Je m\'en charge', 'Plus tard']); if (c === 0) { E.tisane = 1; son('quete'); if (E.fleurs >= 5) return parler(id); } }
    else if (E.tisane === 1 && E.fleurs >= 5) { await dire(id, 'Cinq, et encore humides ! Tiens, prends ceci. La goutte est plus vieille que le village.', ['Merci']); E.fleurs -= 5; E.tisane = 2; E.baies += 3; gagnerXp(90); gagnerObjet('talisman3'); }
    else if (E.tisane === 1) await dire(id, `Il me manque encore ${5 - E.fleurs} fleurs de sève. Cherche leur lueur au pied des arbres.`);
    else if (E.fleurs >= 2) { const c = await dire(id, 'Deux fleurs contre trois poignées de baies ?', ['D\'accord', 'Une autre fois']); if (c === 0) { E.fleurs -= 2; E.baies += 3; son('objet'); } }
    else await dire(id, 'Le village respire mieux. Rapporte-moi des fleurs par deux, je te donnerai des baies.');
  }
  if (id === 'silex') {
    if (E.silex === 0) { const c = await dire(id, 'Ta branche va casser au premier loup sérieux. Apporte-moi six crocs de loup et je te ferre une vraie arme.', ['Marché conclu', 'Plus tard']); if (c === 0) { E.silex = 1; son('quete'); if (E.crocs >= 6) return parler(id); } }
    else if (E.silex === 1 && E.crocs >= 6) { const c = await dire(id, 'Beaux crocs. Je les mets sur quoi ? Choisis bien, je ne démonte pas mon travail.', ['Un bâton', 'Une masse', 'Une masse à deux mains']); E.crocs -= 6; E.silex = 2; gagnerXp(90); gagnerObjet(['baton2', 'masse2', 'grande2'][c]); }
    else if (E.silex === 1) await dire(id, `${E.crocs} sur 6. Les loups chassent dans le bois et sur les falaises.`);
    else await dire(id, 'Elle tient bien en main ? Évite de frapper les menhirs avec.');
  }
  if (id === 'ajonc') {
    if (E.ajonc === 0) { const c = await dire(id, 'Genêt, mon petit, est parti voir la neige sur les falaises. Il n\'y a pas de neige là-haut. Il y a des loups.', ['Je vais le chercher', 'Je ne peux pas maintenant']); if (c === 0) { E.ajonc = 1; son('quete'); } }
    else if (E.ajonc === 1) await dire(id, 'Il est quelque part à l\'est du plateau, au nord-est de la vallée. Fais vite.');
    else if (E.ajonc === 2) { await dire(id, 'Il m\'a tout raconté, avec deux fois plus de loups. Je t\'ai cousu ceci dans la brume du matin.', ['Merci, Ajonc']); E.ajonc = 3; gagnerXp(120); gagnerObjet('cape2'); }
    else await dire(id, 'Il veut une cape comme la tienne, maintenant.');
  }
  if (id === 'genet') {
    if (E.ajonc >= 2) await dire(id, 'Et là, j\'ai failli mordre le plus gros !');
    else if (betes.some(b => !b.mort && b.type === 'loup' && Math.hypot(b.x - g.x, b.z - g.z) < 11)) await dire(id, 'Chut ! Les loups sont encore là. Chasse-les et je sors.');
    else { await dire(id, 'Je n\'ai pas eu peur. Enfin, un peu. Il n\'y a même pas de neige !', ['Rentre au village, on t\'attend']); E.ajonc = 2; V.eclats(g.x, M.sol(g.x, g.z) + 1, g.z, FEUILLES, 30); M.retirer(g.ob); g.x = 75.5; g.z = 133; g.dir = 1; g.m.racine.position.set(g.x, M.sol(g.x, g.z), g.z); g.ob = M.obstacle(g.x, g.z, 0.4); son('quete'); U.avis('Genêt rentre au village', true); }
  }
  if (id === 'brindille' && !E.mots.includes('-dar')) { await dire(id, 'Je connais plein d\'ohram ! Mor, c\'est un arbre. Mordar, un très grand arbre. Et morel, un arbre petit comme moi.', ['Petit, grand, compris']); apprendre('mor', '-dar', '-el'); }
  else if (id === 'brindille') await dire(id, ['Quand je serai grande, je me changerai en loutre. Il n\'y a pas de loutre druide ? Il y en aura une.', 'Ça gratte, une forme d\'ours ?', 'Moi je sais écouter les pierres levées. Elles posent des questions, et elles boudent si tu réponds mal.'][Math.floor(Math.random() * 3)]);
  sauver();
}
async function enigme(i) {
  const q = ENIGMES[i], c = await U.dire('Pierre levée', q.q, q.r); if (c === (q.bonne || 0)) { E.enigmes[i] = true; E.points++; apprendre(...[['ven', 'mor'], ['dru', 'dou'], ['rouh', 'nou']][i]); son('source'); V.eclats(pierres[i][0], M.sol(...pierres[i]) + 1.5, pierres[i][1], SEVE, 40, { haut: 6 }); U.annoncer('La pierre chante', 'Un point de talent.'); sauver(); }
  else { son('refus'); await U.dire('Pierre levée', `La pierre se tait, vexée.\n${q.indice}`); }
}
function finBoss(b) {
  if (b.type === 'narthol') { son('source'); U.annoncer('Il met un genou à terre', '', 4200); soigner(9999); sauver(); return; }
  if (b.type === 'bourdon') { landes.oumhal.vaincu = true; son('source'); U.annoncer('Le Bourdon se tait', 'Au fond du chœur, l\'eau redevient claire.', 4200); soigner(9999); Q.donjon('oumhal'); sauver(); return; }
  if (b.type === 'veilleur') { landes.donjon.vaincu = true; if (landes.quete === 1) landes.quete = 2; reglerDonjon(); son('rocher'); U.annoncer('Le Veilleur s\'endort', 'Au nord, la dernière grille descend.', 4200); soigner(9999); sauver(); return; }
  if (b.source < 3) { E.points += 0; const o = ['talisman2', 'cape3', { baton: 'baton3', masse: 'masse3', deuxmains: 'grande3' }[genreArme()]][b.source]; apres.push([1.4, () => gagnerObjet(o)]); U.avis('La source est à portée. Libérez-la.', true); }
  else apres.push([2, fin]); sauver();
}
async function liberer(i) {
  E.sources[i] = true; E.etape = Math.max(E.etape, 4 + i); const s = sources[i]; son('source'); s.eau.visible = true; s.r.forEach((m, k) => { m.visible = false; V.eclats(m.position.x, m.position.y + 1, m.position.z, RONCE, 14, { haut: 6 }); }); V.eclats(s.x, M.sol(s.x, s.z) + 1, s.z, SEVE, 90, { haut: 10, force: 4, vie: 1.6, large: 2 }); V.vue.secousse = 0.5; guerir(i); soigner(9999);
  U.annoncer(['La source du bois coule', 'La source des falaises coule', 'La source du marais coule'][i], 'Les couleurs reviennent.', 3600);
  apres.push([4, async () => {
    if (i === 0) { await U.dire('Broyeur', 'Le vieux sanglier boit longuement. Les épines tombent de son dos, une à une.\n« Hal. Halom. » L\'eau. La source.\nIl n\'attaquait personne. Il avait soif.', ['Le laisser boire']); apprendre('hal', 'halom'); await U.dire('L\'esprit du lynx', 'Tu as brisé la pierre. Apprends maintenant à passer au-dessus. Je te prête mes pattes. Les falaises, au nord-est, m\'appartenaient. Dis : vel ma lir.', ['« Vel ma lir. »']); apprendre('vel', 'lir'); changer('lynx'); U.annoncer('Forme de lynx', 'Rapide et fragile. Bond franchit l\'eau et le vide.', 5000); }
    if (i === 1) { await U.dire('Une pierre grattée', 'Griselune se couche contre une vieille pierre, comme pour la garder. Sous la mousse, trois noms gravés : Bram, Lir, Ohr.\nUn quatrième a été gratté à la griffe. Il n\'en reste que la fin : « -el ».', ['Retenir ces deux lettres']); apprendre('thol', 'ohr', '-el'); await U.dire('La voix des racines', 'Sous la vallée, tout se tient par la main. Au marais, à l\'est du village, de vieilles souches attendent qu\'on leur parle.', ['Retenir le chant des racines']); U.annoncer('Chant des racines', 'Les vieilles souches vous répondent désormais.', 4200); }
    if (i === 2) { mur.forEach(({ m, o }) => { V.eclats(m.position.x, m.position.y + 1, m.position.z, RONCE, 6, { haut: 5 }); m.removeFromParent(); M.retirer(o); }); mur.length = 0; await U.dire('Vieux-Goître', '« Je chantais la pluie, moi. Et la petite, au pied de l\'arbre, répétait toujours pareil : nar ma, nar ma. J\'ai soif. »\nIl regarde l\'eau. « Personne ne chante plus ce morceau-là. »', ['Nar ma. J\'ai soif.']); apprendre('nar', 'sou'); await U.dire('L\'Arbre-cœur', 'Trois sources coulent. Le mur de ronces cède. Mais celle qui l\'a planté dort encore contre mon tronc.', ['J\'arrive']); creerBete('mere', 80, 82, 9, { source: 3 }); }
    son('quete'); sauver();
  }]); sauver();
}
async function fin() {
  const t = 'La grande fleur est à terre. Sous les épines, il reste une petite pousse verte, tremblante. Elle n\'a jamais voulu que de l\'eau.', deux = ['La replanter au pied de l\'arbre', 'La trancher pour de bon'];
  let c = await U.dire('La Mère des ronces', t, [...deux, 'L\'appeler par son nom']);
  if (c === 2) {
    const n = await U.dire('La petite pousse', 'Vous vous penchez sur elle. Le nom effacé tient en deux morceaux : ce qu\'elle demandait, et ce qu\'il reste sur la pierre.', ['Morel', 'Halel', 'Narel', 'Nardar']);
    if (n === 2) await U.dire('Narel', '« Oum… tou ma ? »\nTu m\'entends ? Les épines s\'ouvrent, une à une. Vous puisez l\'eau de la source dans vos mains, et elle boit la première.', ['Oum ma tou, Narel.']);
    else c = await U.dire('La petite pousse', 'Elle ne bouge pas. Ce n\'est pas son nom.', deux);
  }
  E.fin = ['apaiser', 'trancher', 'nommer'][c]; E.etape = 7; son('source'); guerir(3); V.eclats(80, 14, 78, FEUILLES, 160, { large: 16, force: 4, haut: 1, grav: 1.6, vie: 5, taille: 0.3 }); if (c !== 1) V.objet(c === 2 ? 'fleur' : 'bruyere', 82, 80.5, { taille: 3, vif: true });
  U.annoncer(['La Ronce a fait la paix', 'La Ronce n\'est plus', 'Narel a bu'][c], `La vallée reprend ses couleurs. Fin de l'histoire, en ${Math.max(1, Math.round(E.temps / 60))} minutes.`, 9000); sauver();
}

// ---------- Les grandes landes ----------
const { h } = U, REPERES = { Village: '#f0ad3a', Donjon: '#cf3f35', Autre: '#7ff0d0' }, imageLandes = new Image(), CARTE = 'carte-landes-2.webp'; // changer le numéro oblige le navigateur à reprendre l'image à chaque nouvelle carte
/** Villageois des grandes landes, et la porte de Tholnar. */
/** Sans quête en cours : la personne la plus proche qui en propose une, à moins de quatre cents pas. */
let proposeur = null, enquete = 0; const voisin = () => { if (performance.now() > enquete) { enquete = performance.now() + 900; proposeur = Object.keys(GENS).filter(id => Math.hypot(GENS[id].x - J.x, GENS[id].z - J.z) < 400 && Q.signe(id) === '!').map(id => GENS[id]).sort((a, b) => dist(a, J) - dist(b, J))[0]; } return proposeur; };
function peuplerLandes() {
  V.objet('passage', PORTE_VALLEE.x, PORTE_VALLEE.z, { rot: Math.PI / 2, vif: true, taille: 1.3 }); for (const c of [-2.6, 2.6]) W.fixes.push({ x: PORTE_VALLEE.x, z: PORTE_VALLEE.z + c, r: 0.8 }); objets.push({ x: () => PORTE_VALLEE.x, z: () => PORTE_VALLEE.z, r: 3, verbe: () => 'Entrer dans la vallée de Rouhsou', agir: () => traverser('vallee'), quand: () => !sousTerre });
  for (const [id, g] of Object.entries(GENS)) {
    const k = g.o.taille ? g.o.taille / 0.085 : 1; images[id] = V.portrait(grandcorne({ id, ...g.o }), { y: 2.15 * k, d: 5.2 * k });
    const m = grandcorne({ id, ...g.o }); m.racine.position.set(g.x, g.y, g.z); m.racine.rotation.y = g.dir; V.scene.add(m.racine); const p = { id, ...g, m }; gens.push(p); W.fixes.push({ x: g.x, z: g.z, r: 0.45 });
    objets.push(p.acte = { x: () => g.x, z: () => g.z, r: 2.4, verbe: () => `Parler à ${g.nom.split(',')[0]}`, agir: () => bavarder(id), quand: () => !sousTerre });
  }
  for (const e of W.EMBUSCADES) if (BUTINS[e.id]) { const [verbe, dit, n] = BUTINS[e.id], c = BATIS.find(b => b.site === e.id && b.n === 'caisse'); objets.push({ x: () => c.x, z: () => c.z, r: 2.6, verbe: () => verbe, quand: () => !sousTerre && landes.libres.includes(e.id) && !landes.butins.includes(e.id), agir: () => { landes.butins.push(e.id); E.baies += n; son('objet'); U.avis(`${dit} : ${n} poignées de baies`, true); sauver(); } }); }
  for (const p of LIEUX) actionsDuLieu(p); Q.installer(); T.installer(); Y.installer(); R.installer(); N.installer(); CIEL.installer(); T.elaguer();
  objets.push({ x: () => PORTE.x, z: () => PORTE.z, r: 3, verbe: () => 'Descendre à Tholnar', agir: () => passer(true, THOLNAR), quand: () => !sousTerre });
  V.objet('trappe', TRAPPE.x, TRAPPE.z, { vif: true }); objets.push({ x: () => TRAPPE.x, z: () => TRAPPE.z, r: 3.4, verbe: () => 'Descendre à Oumhal', quand: () => !sousTerre, agir: async () => { if (E.niveau < OUMHAL.NIVEAU && await U.dire('La trappe', `Un souffle froid. Les bêtes d'en bas sont de niveau ${OUMHAL.NIVEAU} au moins, vous êtes au niveau ${E.niveau}.`, ['Descendre quand même', 'Revenir plus tard'])) return; passer(true, OUMHAL); } });
  objets.push({ x: () => D.SORTIE[0], z: () => D.SORTIE[1], r: 2.4, verbe: () => 'Remonter au jour', agir: () => passer(false), quand: () => sousTerre });
  THOLNAR.PIERRES.forEach((p, i) => objets.push({ x: () => p.x, z: () => p.z, r: 2.4, verbe: () => 'Donner à boire à la pierre', quand: () => sousTerre && D === THOLNAR && !landes.donjon.pierres[i], agir: () => {
    landes.donjon.pierres[i] = true; son('source'); V.eclats(p.x, J.y + 2, p.z, ['#c39bff', '#e6d8ff', '#7ff0d0'], 40, { haut: 6 }); const n = landes.donjon.pierres.filter(Boolean).length; reglerDonjon();
    if (n === 3) { son('rocher'); V.vue.secousse = 0.8; U.annoncer('La grille descend', 'Dans la grande salle, le passage du nord est ouvert.', 4200); } else U.avis(`La pierre ${p.nom} s'éveille (${n} sur 3)`, true); sauver();
  } }));
  OUMHAL.PIERRES.forEach((p, i) => objets.push({ x: () => p.x, z: () => p.z, r: 2.6, verbe: () => `Sonner : ${p.nom.toLowerCase()}`, quand: () => sousTerre && D === OUMHAL && !landes.oumhal.pierres[i], agir: () => sonner(i) }));
  objets.push({ x: () => OUMHAL.INDICE.x, z: () => OUMHAL.INDICE.z, r: 2.4, verbe: () => 'Lire la dalle', quand: () => sousTerre && D === OUMHAL, agir: () => U.dire('Dalle gravée', OUMHAL.INDICE.lire, ['Je m\'en souviendrai']) });
  objets.push({ x: () => D.COFFRE.x, z: () => D.COFFRE.z, r: 2.6, verbe: () => 'Ouvrir le coffre', quand: () => sousTerre && fond().vaincu && !fond().coffre, agir: async () => { fond().coffre = true; E.baies += 5; V.eclats(D.COFFRE.x, 5, D.COFFRE.z, ['#f0ad3a', '#c39bff'], 40, { haut: 6 }); gagnerObjet(D.ARME[genreArme()]); sauver();
    if (D === OUMHAL) { await U.dire('L\'eau d\'Oumhal', 'Sous le coffre, l\'eau est si calme qu\'elle vous entend respirer. Elle répond, d\'une voix de fond de puits :\n« Dent. Roi. Fourche. Phare. Et celui qui les boit : Narthol. »', ['Narthol ?']); Q.donjon('oumhal-eau'); sauver(); } } });
}
/** Une cloche juste vide un bassin ; une fausse note les remplit tous et réveille un follet. */
function sonner(i) {
  const l = landes.oumhal, n = l.pierres.filter(Boolean).length, p = OUMHAL.PIERRES[i]; glas([0.9, 0.35, 0.6][i], i === 2); V.vue.secousse = i === 1 ? 0.7 : 0.35; V.eclats(p.x, J.y + 2, p.z, ['#f0c04a', '#fff3b8', '#7ff0d0'], 36, { haut: 5 });
  if (OUMHAL.ORDRE[n] === i) { l.pierres[i] = true; reglerDonjon(); son('source'); if (n === 2) U.annoncer('L\'eau s\'en va', 'Au nord de la nef, l\'allée du chœur est à sec.', 4200); else U.avis(`${p.dit} Un bassin se vide (${n + 1} sur 3)`, true); }
  else { const b = place3(p); l.pierres.fill(false); reglerDonjon(); son('plouf'); U.annoncer('Fausse note', n ? 'L\'eau remonte partout. Relisez la dalle, à l\'entrée.' : 'L\'eau ne bouge pas. Lisez la dalle, à l\'entrée.', 3400); if (b) { const f = creerBete('follet', ...b, Math.max(OUMHAL.NIVEAU, E.niveau - 2), { enfant: true, etat: 'chasse', rep: 1 }); V.eclats(f.x, f.y + 1, f.z, SEVE, 24, { haut: 4 }); } }
  sauver();
}
const place3 = p => { for (let k = 0; k < 16; k++) { const x = p.x + Math.cos(k * 1.3) * 5, z = p.z + Math.sin(k * 1.3) * 5; if (!M.estEau(x, z) && Math.abs(M.sol(x, z) - J.y) < 1.2 && !M.gene(x, z, 0.6)) return [x, z]; } return null; };
// ---------- Bêtes sauvages et embuscades ----------
// ---------- Lieux de passage : repos, camps gardés, perchoirs, pierres à lire ----------
let pays = null, paysVu = null, camp = null;
const T = brancherMetiers({ E: () => E, J, U, V, M, son, objets, landes: () => landes, sousTerre: () => sousTerre, sauver, sentir, soigner, laver, pvMax, recevoir: id => recevoir(id), quetes: () => Q });
/** Le corps laissé dans la lande : couché, sans arme. */
function gisant(x, z) { const [id, a, b] = habit(), m = FORMES.taureau({ baton: 0, id, habit: a, habitC: b }); for (let i = 0; i < 4; i++) animer(m, 0.1, { mort: 0.6 }); m.racine.position.set(x, M.sol(x, z), z); V.scene.add(m.racine); return m; }
const R = brancherTrepas({ E: () => E, J, U, V, son, objets, relais: () => Y.RELAIS, landes: () => landes, sauver, pvMax, revenir, gisant, OBJETS });
const K = brancherCommerce({ E: () => E, landes: () => landes, son, sauver, OBJETS, ARMES, valeur, libres, T: R, U, remise: qui => N.remise(qui) });
const N = brancherRenom({ E: () => E, J, U, V, objets, relais: () => Y.RELAIS, connu: r => Y.connu(r), landes: () => landes, sousTerre: () => sousTerre, sauver, son, gagnerXp, xpNiveau: () => xpPour(E.niveau), offrir: q => recevoir(auSort(q, E.niveau, genreArme())), jour: () => K.jour() });
const Y = brancherVoyages({ E: () => E, J, U, son, objets, landes: () => landes, sousTerre: () => sousTerre, sauver, pvMax, xpNiveau: () => xpPour(E.niveau), geste: (p, d) => gester(p, d), aller: (x, z, t) => voyager(x, z, t) });
const Q = brancherQuetes({ rendue: q => N.gagner(N.clanDe(q.de), 60), metiers: () => T, E: () => E, J, U, V, M, son, objets, betes, landes: () => landes, sousTerre: () => sousTerre, creer: creerBete, retirer: b => retirer(b), gagnerXp, prendreForme, recevoir, sauver, apprendre, dire, genre: genreArme, objetDe: id => OBJETS[id], butin: b => { for (const l of depouille(b, genreArme())) laisser(b, l); } });
/** Une bête vous prête sa forme. */
function prendreForme(f) {
  E.formes = Math.max(E.formes || 1, f === 'lynx' ? 3 : 2); apprendre('vel', { ours: 'bram', lynx: 'lir' }[f]); apres.push([0.3, () => { if (J.forme !== f) changer(f); U.annoncer(...{ ours: ['Forme d\'ours', 'Lent et solide. Charge assomme les bêtes, et la rage vient en frappant.'], lynx: ['Forme de lynx', 'Rapide et discret. Il court plus vite et saute plus loin.'] }[f], 5000); }]);
}
const autour = (p, x, z, r, verbe, agir, quand = () => true) => objets.push({ x: () => x, z: () => z, r, verbe: () => verbe, quand: () => !sousTerre && quand(), agir });
const niveauDu = p => { const [a, b] = niveauxEn(p.x, p.z); return a + (Math.abs(Math.round(p.x * 7 + p.z)) % (b - a + 1)); };
function actionsDuLieu(p) {
  const vide = () => landes.coffres.includes(p.id), prendre = f => () => { if (vide()) return; landes.coffres.push(p.id); VS.ouvrirCoffre(p.id); son('coffre'); V.eclats(p.coffre[0], M.sol(...p.coffre) + 1, p.coffre[1], ['#f0ad3a', '#f1e7cd'], 24, { haut: 5 }); f(niveauDu(p)); sauver(); };
  if (p.type === 'halte') autour(p, ...p.feu, 3, 'Se reposer', () => { landes.halte = p.id; laver(J); J.pv = pvMax(); J.jauge.taureau = J.jauge.lynx = 100; son('soin'); V.eclats(J.x, J.y + 1, J.z, SEVE, 24); U.avis(`${p.nom} : vous reviendrez ici si la lande vous couche.`, true); sauver(); }, () => J.pv < pvMax() || landes.halte !== p.id);
  if (p.type === 'camp') autour(p, ...p.coffre, 2.6, 'Ouvrir le coffre', prendre(n => { const b = { x: p.coffre[0], z: p.coffre[1] + 1.2 }; laisser(b, { genre: 'objet', id: auSort(qualiteAuSort(1), n, genreArme()) }); laisser(b, { genre: 'glands', n: 3 + Math.round(n / 2) }); }), () => !vide() && !(camp?.p === p && camp.l.some(b => !b.mort)));
  if (p.type === 'perchoir') autour(p, ...p.coffre, 2, 'Ouvrir le coffre', prendre(n => { E.glands += 4 + n; E.baies += 2; U.avis(`${4 + n} glands et deux poignées de baies`, true); if (Math.random() < 0.3) recevoir(auSort(qualiteAuSort(1), n, genreArme())); }), () => !vide() && J.y > p.sol0 + 3);
  if (p.type === 'jardin') autour(p, p.x, p.z, 3.4, 'Cueillir les baies', () => { landes.cueilli[p.id] = E.temps; E.baies += 2; son('objet'); U.avis('Deux poignées de baies', true); sauver(); }, () => !(E.temps - landes.cueilli[p.id] < 600));
  if (p.type === 'gisement') autour(p, p.x, p.z, 3.6, 'Affûter ses armes', () => { sentir('affute'); son('lourd'); V.eclats(J.x, J.y + 1, J.z, ['#d2f4ec', '#7fd0c4'], 18); }, () => !(J.effets.affute?.t > 240));
  if (p.type === 'autel') autour(p, p.x, p.z, 2.8, 'Offrir une poignée de baies', () => { if (!E.baies) { son('refus'); U.avis('Il vous faut des baies'); return; } E.baies--; sentir(['chardon', 'tilleul', 'bruyere'][Math.random() * 3 | 0]); son('source'); V.eclats(p.x, M.sol(p.x, p.z) + 1.6, p.z, SEVE, 30); }, () => !['chardon', 'tilleul', 'bruyere'].some(k => J.effets[k]?.t > 60));
  if (p.type === 'stele' || p.type === 'amer') { const [x, z] = p.stele || [p.x, p.z]; autour(p, x, z, 2.6, 'Lire la pierre', async () => { await U.dire(p.type === 'amer' ? p.nom : 'Pierre dressée', p.texte || PAROLES[LIEUX.filter(q => q.type === 'stele').indexOf(p) % PAROLES.length], ['Reprendre la route']); if (!landes.lus.includes(p.id)) { landes.lus.push(p.id); gagnerXp(Math.round(xpPour(E.niveau) * 0.03)); sauver(); } }); }
  p.sol0 = p.type === 'perchoir' ? Math.round(W.cellule(p.x | 0, p.z | 0).h) - 6 : 0;
}
/** Pays traversé, lieux découverts, gardiens des camps. */
function explorer() {
  const r = W.region(J.x, J.z); if (r !== pays && r === paysVu) { pays = r; if (!J.combat) { const n = E.niveau, [a, b] = r.niv; U.annoncer(r.nom, `Bêtes de niveau ${a} à ${b}${a > n + 2 ? '. Trop fortes pour vous : restez sur la route.' : ''}`, 3400); } } paysVu = r;
  for (const p of LIEUX) {
    const d = Math.hypot(p.x - J.x, p.z - J.z); if (d > 60) continue;
    if (d < (p.type === 'amer' ? 46 : 13) && !J.combat && !landes.vus.includes(p.id)) { landes.vus.push(p.id); gagnerXp(Math.round(xpPour(E.niveau) * (p.type === 'amer' ? 0.06 : 0.015))); if (p.type === 'amer') { son('quete'); U.annoncer(p.nom, 'Grand repère découvert', 3600); } else U.avis(`${p.nom} : découvert`); sauver(); }
    if (p.type === 'camp' && d < 46 && !camp && !landes.coffres.includes(p.id)) { const l = PAYS[p.region].filter(t => t !== 'garde' && t !== 'corneille'), n = niveauDu(p); camp = { p, l: [] }; for (let q = 0; q < 3; q++) { const c = place(p.x + Math.cos(q * 2.094) * 13, p.z + Math.sin(q * 2.094) * 13, q + 11, 3), t = l[(q ? 0 : 1) % l.length]; if (c) camp.l.push(creerBete(t === 'escargot' && q ? 'loup' : t, ...c, n, { enfant: true })); } }
  }
  if (camp && Math.hypot(camp.p.x - J.x, camp.p.z - J.z) > 90) { camp.l.filter(b => betes.includes(b)).forEach(retirer); camp = null; }
}
// une bête marquée « enfant » ne revient pas
const hardes = new Map(), abattues = new Map(); let guet = 0, piege = null; // hardes présentes par carré ; moment où une harde a été abattue ; embuscade en cours
const retirer = b => { b.m.oublier(); b.marque?.fin(); const i = betes.indexOf(b); if (i >= 0) betes.splice(i, 1); };
/** Embuscade : une bête après l'autre sort du bord de la route. */
function surgir() {
  const n = piege.l.length; while (piege.reste.length && piege.l.length === n) { const t = piege.reste.shift(), q = piege.betes.length - piege.reste.length - 1, a = piege.cap + (q % 2 ? -1 : 1) * Math.PI / 2 + (q - 1) * 0.35, p = place(piege.x + Math.sin(a) * 11, piege.z + Math.cos(a) * 11, q + 5, 8); if (!p) continue; const b = creerBete(t, ...p, E.niveau, { etat: 'chasse', rep: 0.9 }); piege.l.push(b); son('racines'); V.eclats(b.x, b.y + 1, b.z, FEUILLES, 24, { haut: 5, force: 4 }); }
  return piege.l.length > n;
}
function veillerLandes(dt) {
  if ((guet -= dt) > 0) return; guet = 0.4;
  if (!J.esprit) explorer(); const I = Math.floor(J.x / CARRE), K = Math.floor(J.z / CARRE);
  for (const [k, h] of hardes) { if (!h.fini && h.l.every(b => b.mort)) { h.fini = true; for (const b of h.l) b.enfant = true; abattues.set(k, E.temps); } if (Math.hypot(h.x - J.x, h.z - J.z) > 125) { h.l.forEach(retirer); hardes.delete(k); } }
  for (let i = I - 2; i <= I + 2; i++) for (let j = K - 2; j <= K + 2; j++) { const k = i * 1000 + j; if (i < 0 || j < 0 || hardes.has(k) || E.temps - (abattues.get(k) ?? -1e9) < 300) continue; const l = harde(i, j); if (!l.length) continue; const [, x, z] = l[0], d = Math.hypot(x - J.x, z - J.z); if (d > 85) continue; const [bas, haut] = niveauxEn(x, z), niv = bas + (i * 31 + j * 17) % (haut - bas + 1);
    hardes.set(k, { x, z, l: l.map(([t, a, c, aieul], q) => creerBete(t, a, c, Math.min(haut, niv + (q ? 0 : 1)), { aieul })) }); return; } // une harde à la fois, pour ne pas saccader
  if (piege) {
    if (Math.hypot(piege.x - J.x, piege.z - J.z) > 70) { piege.l.forEach(retirer); piege = null; }
    else if (piege.l.every(b => b.mort) && !surgir()) { landes.libres.push(piege.id); laisser(piege.l.at(-1), { genre: 'objet', id: auSort(qualiteAuSort(1), E.niveau, genreArme()) }); for (const b of piege.l) b.enfant = true; piege = null; J.combat = Math.min(J.combat, 1); gagnerXp(40 * E.niveau); son('quete'); U.annoncer('La route est libre', '', 2600); sauver(); }
  } else if (!J.mort && !J.esprit) for (const e of W.EMBUSCADES) if (!landes.libres.includes(e.id) && Math.hypot(e.x - J.x, e.z - J.z) < 7.5) {
    piege = { ...e, l: [], reste: [...e.betes] }; surgir(); if (piege.l.length) { V.vue.secousse = 0.4; U.annoncer('Embuscade !', '', 1800); } else piege = null; break;
  }
}
function oublierBetes() { Q.oublier(); T.oublier(); hardes.clear(); piege = camp = null; }
async function bavarder(id) {
  gens.find(g => g.id === id).vise = 4; const l = landes; if (await Q.parler(id, !!ETALS[id] || id === 'sorbier' && l.quete !== 3 || id === 'chardon')) { sauver(); return; }
  if (id === 'sorbier') {
    if (!l.quete) { await dire(id, 'Oum ma tou, voyageur. Bienvenue à Drudar. Pose ton bâton, prends l\'eau du puits. Tant qu\'il en reste.', ['Le puits baisse ?']); const c = await dire(id, 'Depuis que la porte de Tholnar s\'est rouverte, là-haut, dans les monts. Thol, la pierre. Nar, la soif. Quelque chose boit notre ruisseau sous la montagne. Irais-tu voir ?', ['J\'irai', 'Pas maintenant']); apprendre('thol', 'nar'); if (c === 0) { l.quete = 1; son('quete'); if (l.donjon.vaincu) { l.quete = 2; return bavarder(id); } await dire(id, 'Prends la route du nord. Avant le col, un sentier part vers l\'ouest. C\'est à plus de dix minutes, garde ta sève pour la fin.'); } }
    else if (l.quete === 1) await dire(id, 'La route du nord, puis le sentier vers l\'ouest. La porte est entre deux pierres levées.');
    else if (l.quete === 2) { await dire(id, 'Un veilleur de pierre… Il ne gardait pas un trésor, alors. Il gardait la soif des autres. Ce matin, le puits est remonté de deux mains. Prends ceci, au nom de Drudar.', ['Merci, Sorbier']); l.quete = 3; E.baies += 6; E.points++; gagnerXp(220); son('quete'); U.avis('Un point de talent et six poignées de baies', true); }
    else await dire(id, 'Écoute le puits. On l\'entend chanter depuis la place, maintenant.');
  } else if (id === 'galet') {
    const prix = 12 + E.niveau, offres = [[`Un ballot surprise (${prix} glands)`, prix, () => recevoir(auSort(qualiteAuSort(1), E.niveau, genreArme()))], ['Trois poignées de baies (4 glands)', 4, () => { E.baies += 3; U.avis('Trois poignées de baies', true); }], ...(E.crocs >= 2 ? [['Vendre deux crocs (6 glands)', -6, () => { E.crocs -= 2; }]] : [])];
    for (let t = `Tout se paie en glands, ici. Un objet dont tu ne veux plus ? Défais-le dans ton sac, j'en reprends le prix.`; ;) { const c = await dire(id, `${t} Tu as ${E.glands} gland${E.glands > 1 ? 's' : ''}.`, [...offres.map(o => o[0]), 'Voir l\'étal', 'Au revoir']), o = offres[c]; if (c === offres.length) return K.ouvrir(id); if (!o) break; if (o[1] > E.glands) { son('refus'); t = 'Il t\'en manque. Les bêtes de la lande en ont plein les poils.'; continue; } E.glands -= o[1]; o[2](); son('objet'); t = 'Affaire faite.'; if (o[1] < 0) break; }
  } else if (id === 'chardon') {
    if (!l.butins.includes('chariot')) { await dire(id, 'Ils sont partis ? Tous ? J\'ai perdu une roue, puis mon calme. Les loups savent reconnaître un chariot qui ne roule plus.', ['C\'est fini']); await dire(id, 'Prends ce panier, tu l\'as gagné. Et si tu vois une charrette arrêtée au bord d\'une route, méfie-toi : c\'est là qu\'ils attendent. Ailleurs, la route est sûre.'); l.butins.push('chariot'); E.baies += 6; son('objet'); U.avis('Six poignées de baies', true); }
    else await dire(id, 'La roue tient avec de la ficelle et de l\'espoir. Je repars dès que l\'un des deux sèche.');
  } else if (id === 'nenuphar') {
    const I = ['chardon', 'tilleul', 'bruyere'], c = await dire(id, `Assieds-toi. L'eau du Haldar remet les os en place. Mes infusions, elles, durent cinq minutes et coûtent 5 glands. Tu en as ${E.glands}.`, ['Boire l\'eau du lac', 'Chardon : force +15 %', 'Mousse : vie +20 %', 'Bruyère : vitesse +10 %', 'Voir la réserve', 'Au revoir']); if (c === 4) return K.ouvrir(id); if (c === 5) return;
    if (c > 0 && E.glands < 5) { son('refus'); await dire(id, 'Reviens avec des glands. En attendant, bois un peu d\'eau.'); } else if (c > 0) { E.glands -= 5; sentir(I[c - 1]); }
    laver(J); J.pv = pvMax(); J.jauge.taureau = J.jauge.lynx = 100; son('soin'); V.eclats(J.x, J.y + 1, J.z, SEVE, 24); }
  else { const d = DITS[id]; l.dits = (l.dits || 0) + 1; if (await dire(id, d[l.dits % d.length], ETALS[id] ? ['Voir l\'étal', 'Au revoir'] : undefined) === 0 && ETALS[id]) return K.ouvrir(id); }
  sauver();
}
const butDonjon = () => D === OUMHAL ? butOumhal() : (() => { const d = landes.donjon, n = d.pierres.filter(Boolean).length; return n < 3 ? ['Tholnar', `Donnez à boire aux trois pierres (${n} sur 3).`, null] : !d.vaincu ? ['Tholnar', 'La grille du nord est ouverte. Affrontez le Veilleur.', D.VEILLEUR] : !d.coffre ? ['Tholnar', 'Le Veilleur dort. Voyez ce qu\'il gardait.', [D.COFFRE.x, D.COFFRE.z]] : ['Tholnar', 'Remontez au jour, au sud.', D.SORTIE]; })();
const butOumhal = () => { const d = landes.oumhal, n = d.pierres.filter(Boolean).length; return n < 3 ? ['Oumhal', `Sonnez les trois cloches dans le bon ordre (${n} sur 3). La dalle de l'entrée le donne.`, null] : !d.vaincu ? ['Oumhal', 'L\'allée est à sec. Faites taire le sonneur.', D.VEILLEUR] : !d.coffre ? ['Oumhal', 'Le Bourdon s\'est tu. Voyez ce qu\'il gardait.', [D.COFFRE.x, D.COFFRE.z]] : ['Oumhal', 'Remontez au jour, au sud.', D.SORTIE]; };
const reglerDonjon = () => D.regler(fond());
function viderBetes() { for (const b of betes.splice(0)) { b.m.oublier(); b.marque?.fin(); } tirs.splice(0).forEach(t => t.m.removeFromParent()); zones.splice(0).forEach(z => z.marque.fin()); auSol.splice(0).forEach(enlever); }
/** Change de monde tout de suite, derrière le voile. */
function basculer(v) {
  if (v && J.forme === 'cerf') changer('taureau');
  sousTerre = v; V.vue.sousTerre = v; viderBetes(); oublierBetes(); Object.assign(J, { elan: null, saut: null, air: null, vitesse: 0, combat: 0 }); VL.montrer(!v); for (const g of gens) g.m.racine.visible = !v;
  if (v) {
    VS.creuser(D); reglerDonjon(); M.changerDePays(D.terrain); V.horizon(16, 52); [J.x, J.z] = D.ENTREE; J.dir = Math.PI; Object.assign(V.vue, { angle: 0, pente: 0.98, dist: innerWidth < innerHeight ? 19 : 16 });
    const n = Math.max(D.NIVEAU, E.niveau - 2), g = Math.max(E.niveau, D.NIVEAU + 2 - (D === THOLNAR ? 4 : 0)); for (const [t, x, z] of D.BETES_ICI) creerBete(t, x, z, n); if (!fond().vaincu) { const b = creerBete(D.GARDIEN, ...D.VEILLEUR, g); b.pv = b.pvMax = 720 + 200 * g; b.force = 16 + 4 * g; b.niveau = g; }
  } else { M.changerDePays(W.terrain); VL.ouvrir(); [J.x, J.z] = D === OUMHAL ? W.pied(TRAPPE.x, TRAPPE.z + 3) : [PORTE.x, PORTE.z + 2.4]; J.dir = 0; Object.assign(V.vue, { angle: 0.5, pente: 0.34, dist: innerWidth < innerHeight ? 20 : 17 }); VL.suivre(J.x, J.z, true); }
  VS.montrerDonjon(v); J.y = M.sol(J.x, J.z); V.recaler();
}
function passer(v, d = D) { D = d; sauver(); son('rocher'); $('voile').classList.add('la'); setTimeout(() => { basculer(v); $('voile').classList.remove('la'); U.annoncer(v ? D.NOM : D.DEHORS, v ? D.SOUS : '', 3200); sauver(); }, 620); }
let choisi = null, loupe = { x: W.L / 2, z: W.L / 2, k: 1 };
function voyager(x, z, texte = '') {
  $('voile').classList.add('la'); setTimeout(() => { if (sousTerre) basculer(false); [J.x, J.z] = W.pied(x, z); J.y = M.sol(J.x, J.z); Object.assign(J, { elan: null, saut: null, air: null, vitesse: 0 }); VL.suivre(J.x, J.z, true); V.recaler(); sauver(); $('voile').classList.remove('la'); U.annoncer(W.lieu(J.x, J.z), texte, 2600); }, 620);
}
function pageMetiers() {
  const b = (t, onclick, o = {}) => h('button', { type: 'button', className: 'petit', onclick: () => { onclick(); U.rafraichir(); }, ...o }, t), feu = T.feu(), prets = RECETTES.filter(r => landes.produits[r.id] > 0), reste = Object.keys(MATIERES).filter(T.avoir);
  return [h('h2', {}, 'Métiers'), h('p', {}, feu ? 'Vous êtes près d\'un feu : vous pouvez préparer vos recettes.' : 'Récoltez en chemin, puis préparez vos recettes près du feu d\'une halte ou chez le maître du métier.'),
    ...(prets.length ? [h('h3', {}, 'Prêt à servir'), ...prets.map(r => h('div', { className: 'ligne' }, h('img', { src: U.icone(METIERS[r.m].icone), alt: '' }), h('div', {}, h('b', {}, `${r.nom} : ${landes.produits[r.id]}`), h('span', {}, r.texte)), b('Utiliser', () => T.utiliser(r))))] : []),
    h('h3', {}, 'Réserve'), h('p', {}, reste.length ? reste.map(id => compte(id, T.avoir(id))).join(', ') + '.' : 'Vide pour l\'instant.'),
    ...Object.entries(METIERS).flatMap(([m, d]) => { const n = landes.metiers[m], k = T.rang(m), s = suite(n); return [h('h3', {}, n == null ? d.nom : `${d.nom}, rang ${k}`), h('p', {}, n == null ? `À apprendre auprès de ${d.ou}.` : s ? `Encore ${s - n} récolte${s - n > 1 ? 's' : ''} ou recette${s - n > 1 ? 's' : ''} avant le rang ${k + 1}.` : 'Vous n\'avez plus rien à apprendre.'),
      ...(n == null ? [] : RECETTES.filter(r => r.m === m && r.rang <= k + 1).map(r => h('div', { className: 'ligne' }, h('div', {}, h('b', {}, r.nom + (r.rang > k ? `, au rang ${r.rang}` : '')), h('span', {}, `${r.texte} Il faut ${Object.entries(r.besoin).map(([id, q]) => `${compte(id, q)} (vous : ${T.avoir(id)})`).join(', ')}.`)), r.rang <= k && b(d.geste, () => T.fabriquer(r), { disabled: !feu || !T.peut(r) }))))]; }),
    ...(Object.keys(landes.metiers).length ? [h('h3', {}, 'Où trouver'), h('div', {}, ...Object.values(MATIERES).filter(x => T.appris(x.m)).map(x => h('div', { className: 'ligne' }, h('div', {}, h('b', {}, x.nom[0].toUpperCase() + x.nom.slice(1)), h('span', {}, x.ou[0].toUpperCase() + x.ou.slice(1) + '.')))))] : [])];
}
function quetesLandes() {
  const b = (t, onclick, calme) => h('button', { type: 'button', className: 'petit' + (calme ? ' calme' : ''), onclick: () => { onclick(); sauver(); U.rafraichir(); } }, t), l = Q.actives(), nom = id => W.REGIONS.find(r => r.id === id).nom, suivie = !landes.vers && Q.suivie();
  const offres = [...new Set(QUETES.filter(Q.offerte).map(q => q.de))].map(id => ({ id, g: GENS[id], n: QUETES.filter(q => q.de === id && Q.offerte(q)).length })).sort((a, c) => dist(a.g, J) - dist(c.g, J)), pas = QUETES.filter(q => q.fil), chap = [...new Set(pas.map(q => q.fil))].filter(k => pas.filter(q => q.fil === k).every(q => landes.faites.includes(q.id))).length;
  return [h('h2', {}, 'Les pas d\'Ohrdar'), h('p', {}, chap >= 5 ? { 5: 'Les quatre pas sont pleins, et l\'eau d\'Oumhal a dit un nom : Narthol. Sorbier, à Drudar, cherche ce qu\'on a effacé.', 6: 'Ohrdar n\'a pas marché seul, et il a fait une promesse. Cade, dans la lande de Ventsou, l\'entend dans le vent.', 7: 'Narthol avait un nom : Ohrdou, le compagnon. Gneiss, au champ des pierres, sait où il manque quelqu\'un.', 8: 'La dixième pierre s\'est levée et a marché vers le nord. Lichen tient la dernière halte avant les cimes.', 9: 'Il est descendu, il a vu les gourdes, et il a reculé. Lichen vous attend.', 10: 'C\'est fini, là-haut. Fougère voudra l\'entendre de votre bouche.' }[chap] || (landes.choix?.n2 ? 'Ohrdou dort au pied de l\'Escalier. On dit de nouveau son nom, dans les haltes.' : 'Ohrdou a bu. Les ruisseaux ont baissé d\'un doigt, et personne ne s\'en plaint.') : chap === 4 ? 'Les quatre pas sont pleins. La flamme du phare montre le sud, vers la cloche noyée. Roseau, à Halrouh, en saura plus au niveau 9.' : `Le premier bœuf a laissé quatre empreintes pleines d'eau. Quelque chose les vide. ${chap} sur 4 retrouvée${chap > 1 ? 's' : ''}.`),
    h('h3', {}, 'En cours'), ...(l.length ? l.map(q => h('div', { className: 'ligne' }, h('div', {}, h('b', {}, q.nom), h('span', {}, `${Q.texte(q)} ${nom(q.pays)}, niveau ${q.niv}.`)), b(suivie === q ? 'Suivie' : 'Suivre', () => { landes.suivie = q.id; landes.vers = null; }, suivie !== q), b('Laisser', () => Q.abandonner(q), true))) : [h('p', {}, 'Rien pour l\'instant.')]),
    ...(offres.length ? [h('h3', {}, 'On vous attend'), ...offres.map(({ id, g, n }) => h('div', { className: 'ligne' }, h('div', {}, h('b', {}, g.nom), h('span', {}, `${n} quête${n > 1 ? 's' : ''}. ${W.SITES[g.site]?.nom || nom(W.region(g.x, g.z).id)}, à ${Math.max(1, Math.round(dist(g, J) / FICHES.taureau.vitesse / 60))} min de marche.`)), b(landes.vers?.[2] === id ? 'Suivi' : 'Y aller', () => { landes.vers = landes.vers?.[2] === id ? null : [g.x, g.z, id]; }, landes.vers?.[2] !== id)))] : []),
    h('h3', {}, 'Tâches du jour'), ...(jour => jour.length ? jour.map(([k, t]) => { const p = N.lieu(t); return h('div', { className: 'ligne' }, h('div', {}, h('b', {}, N.titre(t)), h('span', {}, N.texte(t))), p && t.e === 1 && b(landes.vers?.[2] === N.titre(t) ? 'Suivi' : 'Y aller', () => { landes.vers = landes.vers?.[2] === N.titre(t) ? null : [p.x, p.z, N.titre(t)]; }, landes.vers?.[2] !== N.titre(t))); }) : [h('p', {}, 'Lisez les panneaux de Drudar, de Halrouh, et des haltes habitées : trois tâches chacun, renouvelées chaque jour.')])(Object.entries(N.taches()).filter(([, t]) => t.e === 1 || t.e === 2)),
    h('h3', {}, 'Renom'), ...N.barres(),
    h('h3', {}, 'Terminées'), ...['couchant', 'morven', 'carrefour', 'lac', 'brulis', 'marches', 'pres', 'tourbieres', 'ventsou', 'pierres', 'cimes'].map(p => { const t = QUETES.filter(q => q.pays === p), f = t.filter(q => landes.faites.includes(q.id)); return h('div', { className: 'ligne' + (f.length === t.length ? ' fait' : '') }, h('div', {}, h('b', {}, nom(p)), h('span', {}, `${f.length} sur ${t.length}${f.length ? ' : ' + f.map(q => q.nom).join(', ') : ''}`))); })];
}
/** Ce que la carte montre : bourgs, donjons, relais de caravane, marchands, grands repères et trouvailles. */
function lieuxDeCarte(pres) {
  const l = [{ nom: 'La vallée', ...PORTE_VALLEE, icone: 'porte', p: 38, t: 34 }], vu = id => landes.vus.includes(id);
  for (const s of Object.values(W.SITES)) l.push({ nom: s.nom, x: s.x, z: s.z, icone: s.nom === 'Tholnar' ? 'antre' : 'bourg' });
  if (vu('cloche') || landes.quetes.b1 || landes.faites.includes('b1')) l.push({ nom: 'Oumhal', ...TRAPPE, icone: 'antre' });
  for (const p of LIEUX) { const accueil = p.accueil && GENS[p.accueil]; if (p.type === 'amer') { if (vu(p.id) && !(p.id === 'cloche')) l.push({ nom: pres ? p.nom : '', petit: !pres, x: p.x, z: p.z, icone: 'repere', p: pres ? 34 : 26, t: 32 }); } else if (p.type === 'halte') { if (vu(p.id) || accueil || pres) l.push({ nom: p.nom, petit: !pres || !vu(p.id) && !accueil, x: p.x, z: p.z, icone: 'caravane', p: pres ? 38 : 22, t: 30, pale: !Y.connu({ id: p.id }) }); } else if (vu(p.id)) l.push({ nom: p.nom, x: p.x, z: p.z, c: '#d8c9a2', petit: true, r: pres ? 7 : 4 }); }
  if (pres) for (const id in ETALS) { const g = GENS[id]; if (g) l.push({ nom: g.nom.split(',')[0], x: g.x + (id === 'galet' ? 95 : id === 'nenuphar' ? 95 : 80), z: g.z + 60, icone: 'bourse', p: 34, t: 28 }); }
  return l;
}
const LEGENDE = [['bourg', 'Bourg et caravane'], ['antre', 'Donjon'], ['caravane', 'Halte, relais'], ['bourse', 'Marchand (en grand)'], ['repere', 'Grand repère trouvé'], ['porte', 'Vers la vallée']];
function carteLandes() {
  const ici = sousTerre ? { ...(D === OUMHAL ? TRAPPE : PORTE), dir: Math.PI } : J;
  const liste = landes.reperes, texte = liste.map(r => `${r.nom} : case ${r.x}, ${r.z} (${W.lieu(r.x, r.z)})`).join('\n'), b = (t, onclick, calme) => h('button', { type: 'button', className: 'petit' + (calme ? ' calme' : ''), onclick }, t);
  const poser = type => b(type + ' ici', () => { const n = Math.max(0, ...liste.filter(r => r.type === type).map(r => +r.nom.split(' ')[1])) + 1; liste.push({ type, nom: `${type} ${n}`, c: REPERES[type], x: choisi.x, z: choisi.z }); choisi = null; son('objet'); sauver(); U.rafraichir(); });
  return [U.carteDuPays(imageLandes, W.L, loupe, ici, loupe.k > 1 ? [] : W.REGIONS, lieuxDeCarte(loupe.k > 1).concat(Object.entries(GENS).filter(([id]) => Q.signe(id)).map(([id, g]) => ({ nom: '', x: g.x, z: g.z, c: Q.signe(id) === '?' ? '#7ff0d0' : '#f0ad3a', signe: Q.signe(id) })), Q.suivie() && !landes.vers && Q.visee(Q.suivie()) ? [(([x, z]) => ({ nom: '', x, z, c: '#cf3f35' }))(Q.visee(Q.suivie()))] : []), liste.filter(r => !Object.values(W.SITES).some(s => Math.hypot(s.x - r.x, s.z - r.z) < 60)), choisi, (x, z) => { choisi = { x: Math.round(x), z: Math.round(z) }; U.rafraichir(); }), h('ul', { className: 'legende' }, ...LEGENDE.map(([i, t]) => h('li', {}, h('img', { src: U.icone(i), alt: '' }), t))),
    h('div', { className: 'rang' }, h('p', {}, choisi ? `${W.lieu(choisi.x, choisi.z)}, case ${choisi.x}, ${choisi.z}. À ${Math.max(1, Math.round(dist(choisi, ici) / FICHES.taureau.vitesse / 60))} min de marche à vol d'oiseau.` : `Touchez la carte pour choisir un endroit. Grands repères : ${LIEUX.filter(p => p.type === 'amer' && landes.vus.includes(p.id)).length} sur 11. Lieux : ${landes.vus.length} sur ${LIEUX.length}.`),
 ...(choisi ? Object.keys(REPERES).map(poser) : []), b(loupe.k > 1 ? 'Voir tout' : 'Agrandir', () => { loupe = loupe.k > 1 ? { x: W.L / 2, z: W.L / 2, k: 1 } : { x: (choisi || ici).x, z: (choisi || ici).z, k: 4 }; U.rafraichir(); }, true)),
    h('p', {}, `Il est ${Math.floor(heure())} heures dans les landes. ${{ pluie: 'Il pleut.', neige: 'Il neige.', brume: 'La brume est basse.', clair: 'Le ciel est dégagé.' }[meteo()]}`),
    h('h3', {}, 'Caravane'), h('p', {}, Y.ici ? `Départ : ${Y.ici.nom}. Vous avez ${E.glands} gland${E.glands > 1 ? 's' : ''}.` : 'La caravane part des haltes et des villages. Allez-y pour prendre la route.'),
    ...Y.RELAIS.filter(r => Y.connu(r) && r.id !== Y.ici?.id).sort((a, c) => dist(a, ici) - dist(c, ici)).map(r => h('div', { className: 'ligne' }, h('img', { src: U.icone('caravane'), alt: '' }), h('div', {}, h('b', {}, r.nom), h('span', {}, `${W.lieu(r.x, r.z) === r.nom ? 'À' : W.lieu(r.x, r.z) + ', à'} ${Math.max(1, Math.round(dist(r, ici) / FICHES.taureau.vitesse / 60))} min de marche`)), Y.ici && h('button', { type: 'button', className: 'petit', disabled: E.glands < Y.prix(r) || J.combat > 0, onclick: () => { if (Y.partir(r)) U.fermerCarnet(); } }, `${Y.prix(r)} glands`))),
    ...(liste.length ? [h('h3', {}, 'Vos repères'), ...liste.map((r, i) => h('div', { className: 'ligne' }, h('div', {}, h('b', {}, r.nom), h('span', {}, `${W.lieu(r.x, r.z)}, case ${r.x}, ${r.z}`)), b(landes.vers?.[2] === r.nom ? 'Suivi' : 'Suivre', () => { landes.vers = landes.vers?.[2] === r.nom ? null : [r.x, r.z, r.nom]; sauver(); U.rafraichir(); }, landes.vers?.[2] !== r.nom), b('Ôter', () => { if (landes.vers?.[2] === r.nom) landes.vers = null; liste.splice(i, 1); sauver(); U.rafraichir(); }, true))),
      h('p', { style: 'margin-top:14px' }, 'À copier dans la conversation pour y placer villages et donjons :'), h('textarea', { className: 'liste', readOnly: true, value: texte, onclick: e => e.target.select() })] : [])];
}
/** Nouvelle partie : la vallée n'est qu'un rêve, on se réveille dans les grandes landes, chez Fougère. */
export function commencerNeuve() {
  try { for (const k of ['', '-landes']) { const g = localStorage.getItem(CLE + k); if (g) { localStorage.setItem(CLE + k + '-ancienne', g); localStorage.removeItem(CLE + k); } } } catch { /* stockage indisponible */ }
  E = neuve(); ouvrirReve(true);
}
async function reveil() {
  await dire('fougere', 'Ah, tu ouvres un œil. Je t\'ai trouvé au bord de la route, roulé en boule, le nez dans la bruyère. Tu parlais en dormant.', ['Qu\'est-ce que je disais ?']);
  await dire('fougere', '« Nar ma. » Trois fois. C\'est de l\'ohram, la langue des aînés. Ma, c\'est moi. L\'autre mot, je ne le connais pas, et je n\'aime pas ça.', ['Je rêvais d\'un arbre']); apprendre('ma');
  await dire('fougere', 'Un arbre, bon. Le mien est mort, j\'en ai fait un banc. Tu as des cornes, un bâton et l\'air de savoir t\'en servir : c\'est tout ce qu\'il faut pour être druide, par ici. Réchauffe-toi, puis viens me voir, j\'ai du travail.', ['Merci, Fougère']);
  const tac = document.body.classList.contains('tactile'); U.annoncer('Les landes du couchant', 'Rouhdar, les grandes landes', 3600);
  apres.push([4, () => U.avis(tac ? 'Glissez à gauche pour marcher, à droite pour regarder' : `Marchez avec ${['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(k => U.lettres[k]).join(', ')}. Glissez la souris pour regarder autour`)], [11, () => U.avis('Un point d\'exclamation sur une tête : on a quelque chose à vous demander. Cliquez dessus pour parler', true)]);
}
export function commencerLandes(neuf = false) {
  let g = null; try { g = JSON.parse(localStorage.getItem(CLE + '-landes') || 'null'); if (g?.heros) g.heros = rendre(g.heros); } catch { /* stockage indisponible */ }
  const vallee = lire(), rang = q => q ? q.niveau * 1e5 + q.xp : -1, h0 = rang(g?.heros) > rang(vallee) ? g.heros : vallee || {}, ancienne = !g && !!vallee, savoir = q => q ? extraire({ ...neuve(), ...q }).formes : 1; if (g?.heros) g.heros.formes ??= 3; // le druide le plus avancé
  E = { ...neuve(), ...extraire({ ...neuve(), ...h0 }), mots: [...new Set([...(vallee?.mots || []), ...(g?.heros?.mots || [])])], formes: Math.max(savoir(vallee), savoir(g?.heros)) };
  E.sac = [...new Set([...E.sac, ...[...(vallee?.sac || []), ...(g?.heros?.sac || [])].filter(id => id[0] !== '~')])]; landes = { reperes: [], vers: null, quete: 0, libres: [], butins: [], vus: [], lus: [], coffres: [], cueilli: {}, halte: null, quetes: {}, faites: [], suivie: null, metiers: {}, reserve: {}, produits: {}, recolte: {}, relais: [], repos: 0, ...g, donjon: { pierres: [false, false, false], vaincu: false, coffre: false, ...g?.donjon }, oumhal: { pierres: [false, false, false], vaincu: false, coffre: false, ...g?.oumhal } };
  if (E.formes > 1 && !landes.faites.includes('u1') && !landes.quetes.u1) landes.faites.push('u1'); if (ancienne) { landes.quetes.v1 = { e: 0, n: 0, pris: [] }; landes.suivie ||= 'v1'; } gens.length = objets.length = rochers.length = 0; // ceux de la vallée ont leurs propres cases
  imageLandes.src = CARTE; M.changerDePays(W.terrain); V.vallee.visible = false; const hote = GENS.fougere; if (neuf) landes.halte = 'chez_fougere'; const feu = LIEUX.find(p => p.accueil === 'fougere').feu, cote = [-0.9, 0.9].map(a => [hote.x + Math.sin(hote.dir + a) * 2, hote.z + Math.cos(hote.dir + a) * 2]).sort((a, b) => Math.hypot(b[0] - feu[0], b[1] - feu[1]) - Math.hypot(a[0] - feu[0], a[1] - feu[1]))[0]; if (neuf) for (landes.heure = 9 / 24 * CIEL.JOUR; CIEL.tempsQuIlFait('couchant', landes.heure) !== 'clair' && landes.heure < CIEL.JOUR / 2; landes.heure += 20); // on se réveille par beau temps
  [J.x, J.z] = neuf ? cote : g?.x ? W.pied(g.x, g.z) : W.DEPART; J.y = M.sol(J.x, J.z); J.dir = neuf ? Math.atan2(hote.x - J.x, hote.z - J.z) : Math.PI / 2; J.pv = pvMax(); VL.ouvrir(); VL.suivre(J.x, J.z, true); VS.batir(id => landes.coffres.includes(id)); peuplerLandes(); habiller(); refaireVisage(); definirPages();
  Object.assign(V.vue, { angle: -Math.PI / 2, pente: 0.3, dist: innerWidth < innerHeight ? 20 : 17 }); V.recaler(); $('accueil').hidden = true; $('hud').hidden = false; enJeu = true; son('quete'); sauver(); if (neuf) { V.vue.angle = J.dir - Math.PI + 1.25; V.vue.dist = 11; V.recaler(); return reveil(); }
  U.annoncer('Rouhdar, les grandes landes', 'La grand-route mène à l\'autre bout en 30 minutes de marche.', 5200); prevenir(h0.rendus); if (ancienne) apres.push([7, () => U.avis('L\'histoire continue dans les grandes landes. La vallée reste ouverte, sous l\'arche derrière vous', true)]);
}

// ---------- Carnet ----------
/** Les arbres ont changé : on rend les points, et on le dit. */
function prevenir(n) { if (n && E.points) apres.push([6, () => U.avis(`Nouveaux arbres de talents : vos ${E.points} points sont à replacer dans le carnet`, true)]); delete E.rendus; }
function definirPages() {
  const talents = () => pageTalents({ E, combat: J.combat > 0, refaire: () => { son('page'); U.rafraichir(); }, apprendre: id => { E.talents[id] = tal(id) + 1; E.points--; son('objet'); sauver(); U.rafraichir(); }, reprendre: () => { E.points += Object.values(E.talents).reduce((s, n) => s + n, 0); E.talents = {}; J.pv = Math.min(J.pv, pvMax()); son('page'); sauver(); U.rafraichir(); } });
  if (landes) return U.definirPages([['Quêtes', quetesLandes], ['Talents', talents], ['Druide', () => druide()], ['Sac', () => sac()], ['Carte', carteLandes], ['Métiers', pageMetiers], ['Aide', () => aide()]]);
  const quetes = () => {
    const [t, x] = but(), l = [];
    if (E.tisane) l.push(['Cinq fleurs de sève', E.tisane === 2 ? 'Tisane a de quoi soigner tout le monde.' : `Pour Tisane, dans le bois à l'ouest : ${Math.min(5, E.fleurs)} sur 5.`, E.tisane === 2]);
    if (E.silex) l.push(['Six crocs de loup', E.silex === 2 ? 'Votre arme est ferrée.' : `Pour Silex, au bois ou sur les falaises : ${Math.min(6, E.crocs)} sur 6.`, E.silex === 2]);
    if (E.ajonc) l.push(['L\'enfant perdu', ['', 'Genêt est quelque part à l\'est du plateau, au nord-est.', 'Genêt est rentré. Parlez à Ajonc.', 'La famille est réunie.'][E.ajonc], E.ajonc === 3]);
    l.push(['Les pierres levées', `${E.enigmes.filter(Boolean).length} énigme(s) résolue(s) sur 3. Chacune donne un point de talent.`, E.enigmes.every(Boolean)]);
    return [h('h2', {}, t), h('p', {}, x), h('h3', {}, 'À côté'), ...l.map(([a, b, f]) => h('div', { className: 'ligne' + (f ? ' fait' : '') }, h('div', {}, h('b', {}, a), h('span', {}, b)))), l.length < 4 && h('p', { style: 'margin-top:14px' }, 'Des habitants du village ont encore quelque chose à vous demander.')].filter(Boolean);
  };
  function druide() { return [h('h2', {}, `Druide de niveau ${E.niveau}`), h('div', { className: 'fiches' }, ...[['Vie', pvMax()], ['Force', Math.round(force())], ['Coups critiques', Math.round(critique() * 100) + ' %'], ['Expérience', E.niveau >= NIVEAU_MAX ? 'au plus haut' : `${E.xp} sur ${xpPour(E.niveau)}`]].map(([a, b]) => h('span', {}, a + ' ', h('b', {}, String(b))))),
    landes && h('p', {}, landes.repos > 0.005 ? `Reposé : l'expérience des bêtes est doublée pour ${Math.round(landes.repos * 100)} % d'un niveau.` : 'Restez dans une halte ou un village pour vous reposer : l\'expérience des bêtes y gagne.'),
    h('h3', {}, 'Sorts'), h('div', { className: 'ligne' }, h('img', { src: visages.cerf, alt: '' }), h('div', {}, h('b', {}, 'Forme de cerf'), h('span', {}, `${E.niveau < NIVEAU_CERF ? `S'apprend au niveau ${NIVEAU_CERF}. ` : ''}Court deux fois plus vite que le druide, hors combat. Un coup reçu vous rend votre forme.`))), ...formes().flatMap(f => FICHES[f].sorts.map(s => h('div', { className: 'ligne' }, h('img', { src: U.icone(s.icone), alt: '' }), h('div', {}, h('b', {}, `${s.nom} (${FICHES[f].nom.toLowerCase()}), ${rangSort(s, E.niveau) ? 'rang ' + rangSort(s, E.niveau) + ' sur ' + s.rangs.length : 'à apprendre'}`), h('span', {}, s.texte, ' ', s.rangs.find(r => r > E.niveau) ? `${rangSort(s, E.niveau) ? 'Rang suivant' : 'S\'apprend'} au niveau ${s.rangs.find(r => r > E.niveau)}.` : 'Au plus haut.'))))),
    ...[['Bons effets', e => e.bon && !e.bete], ['Mauvais effets', e => !e.bon && !e.bete && !e.neutre], ['Effets sur les bêtes', e => e.bete]].flatMap(([t, f]) => [h('h3', {}, t), ...(t === 'Mauvais effets' ? [h('p', {}, 'Sauter dans l\'eau les emporte tous.')] : []), ...Object.values(EFFETS).filter(f).map(e => h('div', { className: 'ligne' }, h('img', { src: U.icone(e.icone), alt: '' }), h('div', {}, h('b', {}, e.nom), h('span', {}, e.texte))))])].filter(Boolean); }
  function sac() {
    const agir = f => () => { f(); son('objet'); sauver(); U.rafraichir(); }, image = o => h('img', { src: U.icone(o.arme ? ARMES[o.arme].icone : o.place), alt: '' }), ligne = (id, o, texte, ...boutons) => { const d = h('div', { className: 'ligne objet' }, image(o), h('div', {}, h('b', {}, o.nom), h('span', {}, texte), ...boutons.splice(0, 1).filter(Boolean)), ...boutons); d.style.setProperty('--q', o.q != null ? QUALITES[o.q].c : '#f1e7cd'); return d; };
    const bouton = (t, f, calme) => h('button', { type: 'button', className: 'petit' + (calme ? ' calme' : ''), onclick: agir(f) }, t), l = E.sac.filter(id => !Object.values(E.porte).includes(id) && OBJETS[id]).sort((a, b) => (OBJETS[b].q ?? -1) - (OBJETS[a].q ?? -1) || Object.keys(PLACES).indexOf(OBJETS[a].place) - Object.keys(PLACES).indexOf(OBJETS[b].place)), simples = libres().filter(id => OBJETS[id].q === 0);
    return [h('h2', {}, 'Équipement porté'), ...Object.keys(PLACES).map(p => { const id = E.porte[p], o = OBJETS[id]; return o ? ligne(id, o, `${PLACES[p]}. ${o.texte}${R.brise(id) ? ' Hors d\'usage : ne donne plus rien.' : R.usure(id) > 0.05 ? ` Usé à ${Math.round(R.usure(id) * 100)} %.` : ''}`) : h('div', { className: 'ligne' }, h('img', { src: U.icone(p), alt: '', style: 'opacity:.35' }), h('div', {}, h('b', {}, PLACES[p]), h('span', {}, 'Rien pour l\'instant. Les bêtes en laissent parfois.'))); }),
      h('h3', {}, `Dans le sac : ${libres().length} trouvaille${libres().length > 1 ? 's' : ''} sur ${K.places()}`), simples.length > 1 && h('div', { className: 'ligne' }, h('div', {}, h('b', {}, `${simples.length} objets simples`), h('span', {}, 'Défaits, ils deviennent des glands, la monnaie des landes.')), bouton('Tout défaire', () => simples.forEach(defaire), true)),
      ...l.map(id => { const o = OBJETS[id], c = comparer(o, OBJETS[E.porte[o.place]]); return ligne(id, o, `${PLACES[o.place]}${o.niveau ? ' de niveau ' + o.niveau : ''}. ${o.texte}`, c && h('em', {}, `Si vous le portez : ${c}`), h('div', { className: 'deux' }, bouton('Porter', () => porter(id)), id[0] === '~' && bouton(`Défaire, ${valeur(o)}`, () => defaire(id), true))); }),
      ...(landes ? [h('h3', {}, 'Voyage'), h('div', { className: 'ligne' }, h('img', { src: U.icone('galet'), alt: '' }), h('div', {}, h('b', {}, 'Galet du retour'), h('span', {}, `Ramène au dernier feu où vous vous êtes reposé, en six secondes sans bouger. ${Y.attente() ? `Prêt dans ${Math.ceil(Y.attente() / 60e3)} min.` : 'Prêt.'}`)), h('button', { type: 'button', className: 'petit', disabled: !!Y.attente() || J.combat > 0, onclick: () => { U.fermerCarnet(); Y.rentrer(); } }, 'Rentrer'))] : []),
      h('h3', {}, 'Besace'), ...[['gland', `Glands : ${E.glands}`, 'La monnaie des landes. Galet, Nénuphar, Fougère et Suie achètent, vendent et réparent.'], ['baie', `Baies : ${E.baies}`, 'Rendent 35 % de votre vie.'], ['fleur', `Fleurs de sève : ${E.fleurs}`, 'Tisane sait quoi en faire.'], ['griffe', `Crocs de loup : ${E.crocs}`, 'Silex les fond avec le fer, Galet les achète.']].map(([i, a, b]) => h('div', { className: 'ligne' }, h('img', { src: U.icone(i), alt: '' }), h('div', {}, h('b', {}, a), h('span', {}, b))))].filter(Boolean);
  }
  const carte = () => [U.grandeCarte(J, but()[2], [['Village', 80, 119], ['Arbre-cœur', 80, 74], ['Bois roux', 30, 94], ['Falaises', 118, 26], ['Marais', 136, 100], ['Grandes landes', M.PASSAGE.x, M.PASSAGE.z - 7]], [M.PASSAGE.x, M.PASSAGE.z]), h('div', { className: 'rang' }, h('p', {}, 'Voici la petite vallée du départ. Le reste du monde commence derrière l\'arche, au sud du village : onze pays, 30 minutes de marche d\'un bout à l\'autre. Vous pouvez y aller quand vous voulez.'), h('button', { type: 'button', className: 'petit', onclick: () => { capLandes = !capLandes; son('page'); U.rafraichir(); } }, capLandes ? 'Ne plus suivre l\'arche' : 'Me montrer le chemin')),
    (imageLandes.src || (imageLandes.src = CARTE), U.carteDuPays(imageLandes, W.L, { x: W.L / 2, z: W.L / 2, k: 1 }, { ...PORTE_VALLEE, dir: Math.PI / 2 }, W.REGIONS, Object.values(W.SITES).map(s => ({ nom: s.nom, x: s.x, z: s.z, icone: s.nom === 'Tholnar' ? 'antre' : 'bourg' })), [], null, () => {}))];
  const langue = () => [h('h2', {}, 'L\'ohram, la langue des aînés'), h('p', {}, `${E.mots.length} mots appris sur ${Object.keys(LEXIQUE).length}. L'action vient d'abord : « oum ma tou », entends moi toi, je t'entends.`), !E.mots.includes('nar') && h('div', { className: 'ligne' }, h('span', { className: 'mot' }, 'Nar ma'), h('div', {}, h('b', {}, 'Entendu en rêve'), h('span', {}, 'Personne ne veut dire ce que cela signifie.'))), ...Object.keys(LEXIQUE).filter(m => E.mots.includes(m)).map(m => h('div', { className: 'ligne' }, h('span', { className: 'mot' }, m), h('div', {}, LEXIQUE[m]))), E.mots.length < 20 && h('p', { style: 'margin-top:14px' }, 'Les habitants, les pierres levées et les gardiens délivrés connaissent d\'autres mots.')].filter(Boolean);
  function aide() { const L = U.lettres, tac = document.body.classList.contains('tactile'); return [h('h2', {}, 'Commandes'), ...(tac ? [['Se déplacer', 'Posez le pouce gauche sur l\'écran et glissez.'], ['Tourner la vue', 'Glissez un doigt sur la moitié droite, dans tous les sens. Deux doigts pour s\'approcher. Le héros garde son cap.'], ['Sauter', 'Le bouton à la flèche. Deux cubes de haut, et par-dessus les coups au sol.'], ['Voyager', 'Le bouton du cerf, dès le niveau 6. Le galet du retour est dans le Sac. Les caravanes partent des haltes et des villages.'], ['S\'asseoir', 'Le bouton du héros assis, hors combat. Vie et sève remontent presque trois fois plus vite.'], ['Parler', 'Touchez la personne : le héros s\'en approche.'], ['Attaquer', 'Gardez le grand bouton appuyé. De près, l\'arme frappe ; de loin, la fronde. L\'arme se choisit dans le Sac.'], ['Esquiver', 'Le bouton de la roulade. Aucun dégât pendant qu\'elle dure, deux d\'avance. Au dernier moment, votre prochain coup est critique.'], ['Coup final', 'Chaque coup porté donne un point d\'entrain. À trois, les cornes s\'allument ; à cinq, elles frappent le plus fort.'], ['Interrompre', 'Quand une barre bleue se remplit sous le nom d\'une bête : troisième coup d\'arme, charge, bond ou coup final.'], ['Changer de forme', 'Touchez un portrait. Touchez-le encore pour redevenir druide.']] : [['Se déplacer', `${L.KeyW} ${L.KeyA} ${L.KeyS} ${L.KeyD} ou les flèches.`], ['Sauter', 'Espace. Deux cubes de haut, et par-dessus les coups au sol.'], ['Attaquer', 'Clic gauche sans bouger la souris, ou R. Gardez appuyé pour enchaîner. De près, l\'arme frappe ; de loin, la fronde. L\'arme se choisit dans le Sac.'], ['Esquiver', `V, un clic droit bref, ou deux appuis sur une direction. Aucun dégât pendant la roulade, deux d'avance. Au dernier moment, votre prochain coup est critique.`], ['Coup final', `${L.KeyF}, dès trois points d'entrain. Chaque coup porté en donne un ; à cinq, il frappe le plus fort.`], ['Interrompre', 'Quand une barre bleue se remplit sous le nom d\'une bête : troisième coup d\'arme, charge, bond ou coup final.'], ['Changer de cible', 'Tabulation.'], ['Sorts et baies', '1, 2, 3 et 4.'], ['Formes', `${L.KeyQ} pour l'ours, ${L.KeyE} pour le lynx. Encore une fois pour redevenir druide.`], ['Voyager', 'G : forme de cerf, dès le niveau 6. H : galet du retour. Les caravanes partent des haltes et des villages.'], ['S\'asseoir', 'X, hors combat. Vie et sève remontent presque trois fois plus vite. Bougez pour vous relever.'], ['Parler', `Cliquez sur la personne : le héros s'en approche. Ou ${L.KeyF} une fois devant elle.`], ['Agir', `${L.KeyF} ou Entrée.`], ['Tourner la vue', 'Clic gauche ou droit, et glissez dans tous les sens. Le héros garde son cap. Molette pour s\'approcher.'], ['Carnet', `${L.KeyC} ou Échap.`]]).map(([a, b]) => h('div', { className: 'ligne' }, h('div', {}, h('b', {}, a), h('span', {}, b)))),
    h('h3', {}, 'Réglages'), h('div', { className: 'ligne' }, h('div', {}, h('b', {}, 'Son et musique')), h('button', { type: 'button', className: 'petit', onclick: () => { options.muet = !options.muet; reglerMuet(options.muet); garderOptions(); U.rafraichir(); } }, options.muet ? 'Coupés' : 'Activés')),
    h('div', { className: 'ligne' }, h('div', {}, h('b', {}, 'Finesse de l\'image'), h('span', {}, 'Baissez-la si le jeu saccade.')), h('button', { type: 'button', className: 'petit', onclick: () => { options.qualite = (options.qualite + 2) % 3; V.reglerQualite(options.qualite); if (landes) VL.ouvrir(); garderOptions(); U.rafraichir(); } }, ['Légère', 'Moyenne', 'Haute'][options.qualite])),
    h('div', { className: 'ligne' }, h('div', {}, h('b', {}, landes ? 'Revenir au départ' : 'Revenir au village'), h('span', {}, landes ? 'Au bout ouest de la grand-route, près de l\'arche de la vallée.' : 'Si vous êtes bloqué. Rien n\'est perdu.')), h('button', { type: 'button', className: 'petit calme', disabled: J.combat > 0 || !!J.mort, onclick: () => { U.fermerCarnet(); if (landes) voyager(...W.DEPART); else revenir([80, 128.5]); } }, 'Rentrer')),
    h('div', { className: 'ligne' }, h('div', {}, h('b', {}, 'Retour à l\'accueil'), h('span', {}, 'La partie est gardée.')), h('button', { type: 'button', className: 'petit calme', onclick: () => { sauver(); enJeu = false; location.reload(); } }, 'Quitter')),
    h('p', { style: 'margin-top:16px' }, `Grandcorne ${VERSION}, 30 décembre 2026. La partie se garde toute seule dans ce navigateur.`)]; }
  U.definirPages([['Quêtes', quetes], ['Talents', talents], ['Druide', druide], ['Sac', sac], ['Carte', carte], ['Langue', langue], ['Aide', aide]]);
}

// ---------- Commandes ----------
const touches = new Set(), manche = { x: 0, y: 0, id: null }, regard = { id: null }, pince = { id: null }; let tape = false, coup = 0, marche = null, proche = null, derniere = 0;
const bloque = () => !enJeu || U.enDialogue() || U.carnetOuvert();
/** Ouvrir, cueillir, fouiller : le geste prend un moment. Bouger, frapper, sauter ou recevoir un coup l'arrête. Parler, lire et pêcher restent immédiats. */
const duree = v => /^(Parler|Écouter|Descendre|Remonter|Lire|Toucher|Pêcher|Attendre|Ferrer|Se reposer|Prendre la caravane|Renaître)/.test(v) ? 0 : /^(Ouvrir|Libérer)/.test(v) ? 2.4 : /^(Fouiller|Extraire|Dégager|Détacher)/.test(v) ? 2 : 1.5;
function agir() {
  if (!proche || bloque() || J.mort || J.geste) return; const p = proche, nom = p.verbe(), d = duree(nom); son('page'); if (!d) return p.agir();
  gester(p, d);
}
function gester(p, d) {
  if (J.air || J.elan || J.roule || J.saut || J.geste || J.mort) return; J.geste = { p, nom: p.verbe(), d, t: 0, forme: J.forme, x: J.x, z: J.z }; J.dir = Math.atan2(p.x() - J.x, p.z() - J.z);
}
function arreter(dit = 'Interrompu') { if (J.geste) { J.geste = null; son('refus'); U.avis(dit); } }
/** S'asseoir : vie et sève remontent bien plus vite. Bouger, agir, ou un ennemi, et l'on est debout. */
export function asseoir() {
  if (J.assis) { J.assis = 0; return; } if (J.mort || J.esprit || J.air || J.elan || J.saut || J.roule || J.geste) return; if (J.combat > 0) { son('refus'); U.avis('Pas en plein combat'); return; }
  J.assis = 1; J.vitesse = 0; visite = null; son('page'); V.eclats(J.x, J.y + 0.2, J.z, TERRE, 8, { force: 1.4, haut: 1 });
}
function suivreGeste(dt) {
  const g = J.geste; if (!g) return; if (J.mort || bloque()) { J.geste = null; return; }
  if (J.air || J.veutSauter || J.elan || J.roule || J.saut || J.lancer > 0 || J.frappe > 0 || J.forme !== g.forme || tape || coup > 0 || pilote.tape || touches.has('KeyR') || Math.hypot(J.x - g.x, J.z - g.z) > 0.15) return arreter();
  if (!g.p.quand()) { J.geste = null; return; } const a = g.t; g.t += dt; if (Math.floor(g.t / 0.5) !== Math.floor(a / 0.5)) V.eclats(g.p.x(), J.y + 0.5, g.p.z(), TERRE, 3, { force: 0.8, haut: 1.4, taille: 0.1 }); if (g.t >= g.d) { J.geste = null; g.p.agir(); }
}
/** La personne sous le doigt ou la souris (le corps et le signe au-dessus), si elle est à portée de voix et qu'aucun relief ne la cache. */
function sousPointeur(x, y, large = 12) {
  if (bloque() || J.mort || J.esprit || J.combat) return null; let v = null, s = 1e9; const o = V.camera.position;
  for (const g of gens) {
    const d = dist(g, J); if (d > 24 || !g.acte.quand()) continue; const p = g.m.racine.position, [x0, y0, a] = V.ecran(p.x, p.y, p.z), [x1, y1, b] = V.ecran(p.x, p.y + g.m.haut, p.z); if (!a || !b) continue;
    const h = Math.abs(y0 - y1), l = Math.max(large, h * 0.36); if (Math.abs(x - (x0 + x1) / 2) > l || y > y0 + large / 2 || y < y1 - Math.max(large, h * 0.45)) continue;
    let cache = false; for (let t = 0.1; t < 0.95 && !cache; t += 0.1) cache = M.sol(o.x + (p.x - o.x) * t, o.z + (p.z - o.z) * t) > o.y + (p.y + g.m.haut - o.y) * t; if (!cache && d < s) { s = d; v = g; }
  }
  return v;
}
/** On clique sur quelqu'un : on lui parle, en s'approchant d'abord s'il le faut. */
let visite = null; const aborder = g => { visite = { g, t: 0, pres: 1e9, cale: 0, cote: 1 }; };
function approcher(dt) {
  const v = visite, g = v.g, d = dist(g, J); if (J.combat || J.mort || !g.acte.quand()) { visite = null; return [0, 0]; }
  if (d < 2.3 && !J.air) { visite = null; J.dir = Math.atan2(g.x - J.x, g.z - J.z); son('page'); g.acte.agir(); return [0, 0]; }
  v.t += dt; if (v.t > 12) { visite = null; U.avis(`Approchez-vous de ${g.nom.split(',')[0]} pour lui parler`); return [0, 0]; }
  if (d < v.pres - 0.05) { v.pres = d; v.cale = 0; } else if ((v.cale += dt) > 0.35) { v.cale = 0; v.pres = d + 1; v.ecart = 0.9; v.cote *= -1; } v.ecart = Math.max(0, (v.ecart || 0) - dt); // un muret, un étal : on le contourne
  const a = Math.atan2(g.x - J.x, g.z - J.z) + (v.ecart > 0 ? 1.35 * v.cote : 0); return [Math.sin(a), Math.cos(a)];
}
const tactile = v => { if (document.body.classList.toggle('tactile', v)) $('manche').hidden = manche.id == null; else $('manche').hidden = true; };
function brancher() {
  U.creerActions([
    ...['taureau', 'ours', 'lynx', 'cerf'].map(f => ({ id: f, classe: 'forme' + (f === 'cerf' ? ' cerf' : ''), touche: f === 'ours' ? U.lettres.KeyQ : f === 'lynx' ? U.lettres.KeyE : f === 'cerf' ? 'G' : '', debut: () => !bloque() && (f === 'taureau' && J.forme === f || changer(f)) })),
    { id: 'attaque', classe: 'attaque sep', touche: 'Clic', debut: () => { tape = true; }, fin: () => { tape = false; } },
    { id: 'finale', classe: 'finale', touche: U.lettres.KeyF, debut: () => !bloque() && finir() },
    { id: 'esquive', classe: 'esquive', touche: 'V', debut: () => !bloque() && rouler() },
    { id: 'saut', classe: 'saut', touche: 'Espace', debut: () => !bloque() && sauter() },
    ...[0, 1, 2].map(i => ({ id: 's' + i, touche: String(i + 1), debut: () => !bloque() && lancer(i) })), { id: 'baie', classe: 'baie', touche: '4', debut: () => !bloque() && manger() }, { id: 's3', classe: 's3', touche: '5', debut: () => !bloque() && lancer(3) }, { id: 'assis', classe: 'assis', touche: 'X', debut: () => !bloque() && asseoir() },
  ]);
  $('agir').onclick = agir; $('ouvrir').onclick = () => enJeu && U.ouvrirCarnet(E.points ? 1 : 0); $('quete').onclick = () => enJeu && U.ouvrirCarnet(0); $('mini').style.pointerEvents = 'auto'; $('mini').onclick = () => enJeu && U.ouvrirCarnet(4);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (U.enDialogue()) { const n = +c.replace('Digit', '') - 1, b = $('d-choix').children[n]; if (b && !e.repeat) b.click(); return; }
    if (c === 'Escape' || c === 'KeyC') { if (e.repeat || !enJeu) return; if (U.carnetOuvert()) U.fermerCarnet(); else U.ouvrirCarnet(E.points ? 1 : 0); return; }
    if (bloque()) return; if (e.pointerType !== 'touch') tactile(false); touches.add(c); if (/^Arrow|Space/.test(c)) e.preventDefault(); if (e.repeat) return; if (c === 'Space') sauter(); if (c === 'KeyV') rouler(); if (c === 'Tab') { e.preventDefault(); viserSuivante(); } if (DIR[c]) { const t = performance.now(); if (pasde?.c === c && t - pasde.t < 260) { rouler(); pasde = null; } else pasde = { c, t }; }
    if (/^Digit[123]$/.test(c)) lancer(+c[5] - 1); if (c === 'Digit5') lancer(3); if (c === 'KeyX') asseoir(); if (c === 'KeyG') changer('cerf'); if (c === 'KeyH' && landes) Y.rentrer(); if (c === 'Digit4') manger(); if (c === 'KeyQ') changer('ours'); if (c === 'KeyE') changer('lynx'); if (c === 'KeyF' || c === 'Enter') { e.preventDefault(); if (proche) agir(); else finir(); }
  });
  addEventListener('keyup', e => touches.delete(e.code)); addEventListener('blur', () => { touches.clear(); tape = false; coup = 0; regard.id = pince.id = null; lacherManche(); });
  const s = $('scene');
  let doigt = null; s.addEventListener('touchend', e => e.preventDefault(), { passive: false }); // sans quoi le toucher cliquerait aussi sur le dialogue qui s'ouvre
  s.addEventListener('pointerdown', e => {
    visite = null; const personne = e.pointerType === 'touch' || e.button === 0 ? sousPointeur(e.clientX, e.clientY, e.pointerType === 'touch' ? 24 : 12) : null; doigt = !doigt && personne && { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), g: personne };
    if (e.pointerType === 'touch') { tactile(true); if (e.clientX < innerWidth / 2 && manche.id == null) { Object.assign(manche, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); $('manche').hidden = false; $('manche').style.left = e.clientX + 'px'; $('manche').style.top = e.clientY + 'px'; } else if (regard.id == null) Object.assign(regard, { id: e.pointerId, x: e.clientX, y: e.clientY, etat: 'vue' }); else if (pince.id == null) Object.assign(pince, { id: e.pointerId, x: e.clientX, y: e.clientY }); }
    else { // clic gauche bref ou immobile : on frappe ; clic qui glisse, à gauche comme à droite : on regarde
      tactile(false); const r = Object.assign(regard, { id: e.pointerId, x: e.clientX, y: e.clientY, etat: e.button === 0 ? 'attend' : 'vue', n: 0, debut: {}, t0: performance.now(), glisse: false }), moi = r.debut;
      if (e.button === 0 && !doigt) setTimeout(() => { if (regard.debut === moi && regard.id != null && regard.etat === 'attend') { regard.etat = 'frappe'; tape = true; } }, 130);
    }
    try { s.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ }
  });
  s.addEventListener('pointermove', e => {
    if (doigt?.id === e.pointerId && Math.hypot(e.clientX - doigt.x, e.clientY - doigt.y) > (e.pointerType === 'touch' ? 12 : 6)) doigt = null; if (e.pointerType !== 'touch' && !e.buttons) s.style.cursor = sousPointeur(e.clientX, e.clientY) ? 'pointer' : '';
    if (e.pointerId === manche.id) { let x = (e.clientX - manche.ox) / 48, y = (e.clientY - manche.oy) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } manche.x = x; manche.y = y; $('manche').firstElementChild.style.transform = `translate(${x * 42}px,${y * 42}px)`; }
    if (e.pointerType !== 'touch' && e.button === 0 && regard.etat === 'vue') tape = !!(e.buttons & 1); // frapper en gardant le clic droit pour regarder
    if (pince.id != null && (e.pointerId === pince.id || e.pointerId === regard.id)) { const o = e.pointerId === pince.id ? pince : regard, l = () => Math.hypot(pince.x - regard.x, pince.y - regard.y), a = l(); o.x = e.clientX; o.y = e.clientY; zoomer(V.vue.dist * a / Math.max(20, l())); return; }
    if (e.pointerId === regard.id) {
      const dx = e.clientX - regard.x, dy = e.clientY - regard.y; if (Math.hypot(dx, dy) > 3) regard.glisse = true; if (regard.etat === 'attend') { if (Math.hypot(dx, dy) < 6) return; regard.etat = 'vue'; }
      V.vue.angle -= dx * 0.006; V.vue.pente = Math.min(1.5, Math.max(sousTerre ? 0.3 : -0.4, V.vue.pente + dy * 0.005)); regard.x = e.clientX; regard.y = e.clientY;
    }
  });
  const fin = e => { const d = doigt?.id === e.pointerId ? doigt : null; if (d) { doigt = null; if (e.type === 'pointerup' && performance.now() - d.t < 600) { if (regard.id === e.pointerId) regard.etat = 'vue'; aborder(d.g); } } if (e.pointerId === manche.id) lacherManche(); if (e.pointerId === pince.id) pince.id = null; if (e.pointerId === regard.id) { if (regard.etat === 'attend' && !d && e.type === 'pointerup') coup = 0.25; if (e.pointerType !== 'touch' && e.button === 2 && e.type === 'pointerup' && performance.now() - regard.t0 < 220 && !regard.glisse && !bloque()) rouler(); regard.id = null; if (pince.id != null) { Object.assign(regard, pince, { etat: 'vue' }); pince.id = null; } } if (e.pointerType !== 'touch') tape = false; }; s.addEventListener('pointerup', fin); s.addEventListener('pointercancel', fin); s.addEventListener('contextmenu', e => e.preventDefault());
  s.addEventListener('wheel', e => { zoomer(V.vue.dist + Math.sign(e.deltaY) * 1.2); }, { passive: true });
  addEventListener('pagehide', sauver); document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });
}
const DIR = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 }; let pasde = null; // deux appuis brefs sur une direction : roulade
/** Passe à la bête suivante, de la plus proche à la plus lointaine. */
function viserSuivante() { const l = visables(16).sort((a, b) => dist(a, J) - dist(b, J)); if (l.length) { J.cible = l[(l.indexOf(J.cible) + 1) % l.length]; J.cible.vu = 6; } }
const zoomer = d => { V.vue.dist = Math.min(sousTerre ? 22 : 30, Math.max(6, d)); };
function lacherManche() { Object.assign(manche, { id: null, x: 0, y: 0 }); $('manche').hidden = true; $('manche').firstElementChild.style.transform = ''; }

// ---------- Un pas de temps ----------
/** La direction demandée, en repère du monde. */
function vouloir() {
  if (pilote.actif) return [pilote.x, pilote.z]; const t = (...c) => c.some(k => touches.has(k)) ? 1 : 0, x = manche.x || t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft'), y = manche.y || t('KeyS', 'ArrowDown') - t('KeyW', 'ArrowUp'), l = Math.hypot(x, y);
  // le cap se prend sur la vue au moment où l'on part ou change de direction ; ensuite la vue tourne sans dévier le héros
  if (l < 0.15) marche = null; else if (!marche || (x * marche.x + y * marche.y) / l < 0.94) marche = { a: V.vue.angle, x: x / l, y: y / l };
  const a = marche ? marche.a : V.vue.angle; return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
}
/** Heure des landes, de 0 à 24. La partie commence à neuf heures. */
const heure = () => ((landes?.heure ?? 9 / 24 * CIEL.JOUR) / CIEL.JOUR * 24) % 24, meteo = () => landes?.meteo || CIEL.tempsQuIlFait((pays || W.region(J.x, J.z)).id, landes?.heure || 0);
let nuit = null, fait = '';
function veillerCiel(dt) {
  if (sousTerre) { CIEL.avancer(dt, 12, 'clair', J, null, false); reglerPluie(0); return; } const h = heure(), n = CIEL.nuitA(h) > 0.5, m = meteo(), r = Y.RELAIS.reduce((a, b) => dist(a, J) < dist(b, J) ? a : b), loin = dist(r, J) < 60;
  if (nuit !== null && n !== nuit && !J.combat) U.avis(n ? 'La nuit tombe. Les bêtes voient moins loin.' : 'Le jour se lève.', true); nuit = n; if (fait && m !== fait && m !== 'clair') U.avis({ pluie: 'Il se met à pleuvoir', neige: 'Il se met à neiger', brume: 'La brume se lève' }[m]); fait = m;
  const e = V.vue.ciel = CIEL.avancer(dt, h, m, J, loin ? { x: r.x, y: M.sol(r.x, r.z), z: r.z } : null, true); reglerPluie(e.eau);
}
export const pilote = { x: 0, z: 0, tape: false, actif: false }; // commandes des essais automatiques, en repère du monde
export function maj(dt) {
  E.temps += dt; J.temps += dt; for (let i = apres.length - 1; i >= 0; i--) { apres[i][0] -= dt; if (apres[i][0] <= 0) apres.splice(i, 1)[0][1](); }
  const f = FICHES[J.forme]; for (const k in J.rech) J.rech[k] = Math.max(0, J.rech[k] - dt); for (const k of ['rep', 'frappe', 'lancer', 'ecorce', 'ombre', 'cache', 'combat', 'repit', 'eclair', 'veutSauter', 'reposSaut']) J[k] = Math.max(0, (J[k] || 0) - dt);
  // Vie et sève remontent toujours : un filet en combat, puis de plus en plus vite pendant les huit premières secondes de calme
  ecouler(J, dt, ronger); J.calme = J.combat > 0 || J.mort ? 0 : Math.min(8, (J.calme || 0) + dt); const v = Math.max(0.1, 1 + bonus('regen') + somme(J, 'regen')), assis = J.assis && !J.mort, repos = J.calme / 8, rosee = 1 + 0.3 * tal('seve9');
  J.jauge.taureau = Math.min(100, J.jauge.taureau + dt * (J.combat > 0 ? 4 : assis ? 20 : 4 + repos * 5) * v * rosee * (1 + tal('seve1') * 0.25)); J.jauge.lynx = Math.min(100, J.jauge.lynx + dt * 13 * v * (1 + 0.2 * tal('griffe8'))); if (!J.combat) J.jauge.ours = Math.max(J.forme === 'ours' ? 20 : 0, J.jauge.ours - dt * 4);
  if (J.soin > 0 && !J.mort) { const a = Math.ceil(J.soin); J.soin -= dt; soigner(pvMax() * 0.1 * (J.fleur || 1) * dt); if (Math.ceil(J.soin) < a) { U.chiffre(J.x, J.y + J.haut, J.z, `+${Math.round(pvMax() * 0.1 * (J.fleur || 1) * (1 + bonus('soin')))}`, 'soin'); V.eclats(J.x, J.y + 1, J.z, ['#a6f0a0', '#dd92bd', '#7ff0d0'], 8, { grav: -1, haut: 2, force: 1, large: 1.4 }); } }
  if (J.mort) J.mort += dt; else J.pv = Math.min(Math.max(J.pv, pvMax()), J.pv + pvMax() * (J.combat > 0 ? 0.004 : assis ? 0.085 : 0.012 + repos * 0.023) * rosee * dt);
  // déplacement
  let mx = 0, mz = 0; J.sauf = Math.max(0, (J.sauf || 0) - dt); J.repos9 = Math.max(0, (J.repos9 || 0) - dt); J.finale = Math.max(0, (J.finale || 0) - dt); J.heurt = Math.max(0, (J.heurt || 0) - dt * 6); if (J.esquives < 2 && (J.retour += dt) >= delaiEsquive()) { J.esquives++; J.retour = 0; } if (J.entrain && !J.combat && (J.oubli = (J.oubli || 9) - dt) < 0) { J.entrain--; J.oubli = 1.5; }
  if (J.cible && (J.cible.mort || J.cible.etat === 'retour' || dist(J.cible, J) > 20)) J.cible = null;
  if (!J.mort && !bloque()) {
    [mx, mz] = vouloir(); if (visite) { if (Math.hypot(mx, mz) > 0.15) visite = null; else [mx, mz] = approcher(dt); }
    if (tape || touches.has('KeyR') || pilote.tape) attaquer(); else if (coup > 0) { const r = J.rep; coup -= dt; attaquer(); if (J.rep > r) coup = 0; }
  }
  suivreGeste(dt); if (J.veutSauter > 0 && !J.air && !J.reposSaut && !J.mort && !J.elan && !J.saut && !bloque()) decoller();
  if (J.pousse && !J.roule) { const p = J.pousse; p.t -= dt; const x = Math.sin(p.dir) * p.v * dt, z = Math.cos(p.dir) * p.v * dt; M.bouger(J, x, z, J.r); if (p.t <= 0) J.pousse = null; }
  let l = Math.hypot(mx, mz); if (l < 0.15) l = 0; else { mx /= l; mz /= l; l = Math.min(1, l); }
  if (J.assis && (l || J.mort || J.combat > 0 || J.veutSauter > 0 || J.air || J.roule || J.elan || J.saut || J.geste || J.lancer > 0 || J.frappe > 0 || J.finale > 0 || J.rep > 0 || tape)) J.assis = 0; J.pose = Math.max(0, Math.min(1, (J.pose || 0) + (J.assis ? 4 : -5) * dt));
  if (J.elan) {
    const e = J.elan; e.t -= dt; const bouge = M.bouger(J, Math.sin(e.dir) * e.v * dt, Math.cos(e.dir) * e.v * dt, J.r); J.vitesse = 14; V.eclats(J.x, J.y + 0.3, J.z, TERRE, 2, { force: 1.5, haut: 2.5 });
    for (const b of visables(1.6)) if (!e.touches.has(b)) { e.touches.add(b); couper(b, 1.8); blesser(b, force() * 1.5 * pui('charge') * (1 + 0.15 * tal('ecorce10')), { recul: 0.8 }); entrainer(); if (!b.mort) { V.vue.secousse = Math.max(V.vue.secousse, 0.5); } }
    briser(3); if (e.t <= 0 || !bouge) J.elan = null;
  } else if (J.roule) {
    const r = J.roule; r.t += dt; M.bouger(J, Math.sin(r.dir) * r.v * dt * (1.25 - r.t / r.d * 0.5), Math.cos(r.dir) * r.v * dt * (1.25 - r.t / r.d * 0.5), J.r); J.dir += ecart(J.dir, r.dir) * Math.min(1, dt * 30); J.vitesse = 9; if (r.t >= r.d) { J.roule = null; J.sauf = 0.05; V.eclats(J.x, J.y + 0.1, J.z, TERRE, 5, { force: 1.6, haut: 1.2 }); }
  } else if (J.saut) {
    const s = J.saut; s.t += dt; const k = Math.min(1, s.t / s.d); J.x = s.x0 + (s.x - s.x0) * k; J.z = s.z0 + (s.z - s.z0) * k; J.vitesse = 3; const y1 = M.sol(s.x, s.z); J.y = s.y0 + (y1 - s.y0) * k + Math.sin(k * Math.PI) * 2.2;
    if (k >= 1) { J.saut = null; J.y = y1; J.repit = 0.15; const m = (J.ombre > 0 ? 3 : 1) * (1 + tal('griffe3')); let t = 0; for (const b of visables(2.2)) { blesser(b, force() * 1.2 * m * pui(s.proie ? 'perchoir' : 'bond')); t = 1; } if (s.proie && !s.proie.mort && dist(s.proie, J) < s.proie.r + 3) { couper(s.proie, 1.5); entrainer(2); } if (t) J.ombre = 0; V.eclats(J.x, J.y + 0.1, J.z, FEUILLES, 10, { force: 4, haut: 2 }); }
  } else {
    const vit = f.vitesse * (J.esprit ? 1.9 : 1) * (1 + bonus('vitesse') + (J.forme === 'lynx' ? tal('griffe2') * 0.08 : 0)) * Math.max(0.25, 1 + somme(J, 'vitesse')) * (J.lancer > 0 ? 0.35 : 1) * (J.frappe > 0 && genreArme() === 'deuxmains' ? 0.55 : 1) * (J.rep > 0 && J.forme !== 'lynx' ? 0.8 : 1) * l, ox = J.x, oz = J.z;
    if (l) { if (J.frappe <= 0 && J.rep <= f.attaque.recharge * 0.5) J.dir += ecart(J.dir, Math.atan2(mx, mz)) * Math.min(1, dt * 13); if (J.air) M.voler(J, mx * vit * dt, mz * vit * dt, J.r, J.y, rochers.length ? M.creuxDuBois : undefined); else M.bouger(J, mx * vit * dt, mz * vit * dt, J.r); }
    J.vitesse = Math.hypot(J.x - ox, J.z - oz) / dt; for (const b of betes) if (!b.mort && !b.vol) { const d = dist(b, J), t = b.r * 0.85 + J.r; if (!J.air && d < t && d > 0.01 && Math.abs(b.y - J.y) < 2) M.bouger(J, (J.x - b.x) / d * (t - d) * 0.5, (J.z - b.z) / d * (t - d) * 0.5, J.r); }
  }
  if (J.air) { J.air.v -= PESANTEUR * dt; J.y += J.air.v * dt; const h = M.sol(J.x, J.z); if (J.air.v <= 0 && J.y <= h) atterrir(h); }
  else if (!J.saut) J.y += (M.sol(J.x, J.z) - J.y) * Math.min(1, dt * 16);
  for (const b of [...betes]) majBete(b, dt);
  // projectiles
  for (let i = tirs.length - 1; i >= 0; i--) {
    const t = tirs[i]; t.t += dt; if (t.cible && !t.cible.mort) { t.dir += ecart(t.dir, Math.atan2(t.cible.x - t.x, t.cible.z - t.z)) * Math.min(1, dt * 14); t.y += (t.cible.y + t.cible.haut * 0.5 - t.y) * Math.min(1, dt * 7); } else t.y += (t.vy || 0) * dt;
    t.x += Math.sin(t.dir) * t.v * dt; t.z += Math.cos(t.dir) * t.v * dt; t.m.position.set(t.x, t.y, t.z); t.m.rotation.set(t.t * (t.ami ? 9 : 0), t.dir, 0); let fini = t.t > 1.6 || M.sol(t.x, t.z) > t.y + 0.4;
    if (t.ami) { V.eclats(t.x, t.y, t.z, ['#a3f0c0', '#93ad4c'], 1, { force: 0.3, haut: 0.3, taille: 0.09, vie: 0.35, grav: 1 }); const b = betes.find(b => !b.mort && Math.hypot(b.x - t.x, b.z - t.z) < b.r + 0.35 && t.y > b.y - 0.5 && t.y < b.y + b.haut + 0.8); if (b) { if (tal('seve4')) poser(b, 'spores', { mal: force() * 0.13 * tal('seve4') }); blesser(b, t.n); fini = true; } }
    else if (!J.mort && Math.hypot(J.x - t.x, J.z - t.z) < J.r + 0.3 && Math.abs(t.y - J.y - 1) < 1.7) { subir(t.n, null, t.ef); fini = true; }
    if (fini) { V.eclats(t.x, t.y, t.z, t.ami ? SEVE : RONCE, 4, { taille: 0.1 }); t.m.removeFromParent(); tirs.splice(i, 1); }
  }
  for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; z.t -= dt; z.marque.avance(1 - z.t / z.d); if (z.t <= 0) { z.marque.fin(); zones.splice(i, 1); V.eclats(z.x, M.sol(z.x, z.z) + 0.3, z.z, RONCE, 14, { haut: 7, force: 2.5, taille: 0.2 }); son('touche'); if (dist(z, J) < z.rayon + 0.2) subir(z.n); } }
  for (let i = passagers.length - 1; i >= 0; i--) if ((passagers[i].t -= dt) <= 0) { passagers[i].m.removeFromParent(); passagers.splice(i, 1); }
  for (let i = pousses.length - 1; i >= 0; i--) { const p = pousses[i], a = p.maillage.count; p.k += dt / 1.8; p.maillage.count = Math.min(p.total, Math.floor(p.k * p.total)); const c = p.cases[Math.min(p.cases.length - 1, Math.floor(p.maillage.count / 3))]; if (a !== p.maillage.count) V.eclats(c[0] + 0.5, 3, c[1] + 0.5, ['#6d4a30', '#93ad4c'], 2); if (p.k >= 1) pousses.splice(i, 1); }
  ondes.forEach((o, i) => { if (o == null) return; const z = commun.uZones.value[i]; z.w += dt * 11; if (z.w > z.z + 12) ondes[i] = null; });
  if (landes && !sousTerre) { veillerLandes(dt); if (!J.esprit) { Q.maj(dt); T.maj(dt); N.maj(); } Y.maj(dt); R.maj(); landes.heure = (landes.heure ?? 9 / 24 * CIEL.JOUR) + dt; } if (!J.esprit) ramasser(dt);
  proche = null; let s = 1e9; if (!J.mort && !J.combat) for (const o of objets) { if (o.attente > 0) { o.attente -= dt; if (o.attente <= 0) { o.m.visible = true; o.m.scale.setScalar(1); } } const d = Math.hypot(o.x() - J.x, o.z() - J.z); if (d < o.r && d < s && !!o.esprit === !!J.esprit && o.quand()) { s = d; proche = o; } }
  for (const g of gens) { g.vise = Math.max(0, (g.vise || 0) - dt); const c = Math.hypot(g.x - J.x, g.z - J.z) < 5 ? Math.atan2(J.x - g.x, J.z - g.z) : g.dir; g.m.racine.rotation.y += ecart(g.m.racine.rotation.y, c) * Math.min(1, dt * 4); if (Math.hypot(g.x - J.x, g.z - J.z) < 40) animer(g.m, dt, { temps: E.temps + g.x }); }
  if (V.flamme) V.flamme.scale.set(1 + Math.sin(E.temps * 11) * 0.06, 1 + Math.sin(E.temps * 8.3) * 0.16, 1);
  const bout = 'taureau' === J.forme; modele.racine.position.set(J.x, J.y, J.z); modele.racine.rotation.y = J.dir; modele.mat.emissive.set(J.esprit ? '#1f6a60' : J.eclair > 0 ? '#ff5030' : J.ecorce > 0 ? '#4a3a10' : '#000'); modele.mat.transparent = invisible(); modele.mat.opacity = invisible() ? 0.42 : 1;
  animer(modele, dt, { assis: J.pose || 0, vitesse: J.vitesse, temps: E.temps, lancer: bout ? J.geste ? 0.45 + Math.sin(J.geste.t * 9) * 0.2 : Math.min(1, J.lancer * 3) : 0, mort: J.mort, roule: J.roule ? Math.min(0.999, J.roule.t / J.roule.d) || 0.001 : 0, heurt: J.heurt, air: J.air ? Math.max(-1, Math.min(1, J.air.v / ELAN_SAUT)) || 0.01 : 0 });
  if (!sousTerre && Math.random() < dt * 5) { const x = J.x + alea(-14, 14), z = J.z + alea(-14, 14); V.eclats(x, M.sol(x, z) + 7, z, FEUILLES, 1, { force: 1.4, haut: -0.4, grav: 0.5, vie: 5, taille: 0.17 }); }
  derniere += dt; if (derniere > 8) { derniere = 0; sauver(); }
}

// ---------- Affichage à chaque image ----------
const visages = {};
function refaireVisage() { visages.taureau = V.portrait((([id, a, b]) => FORMES.taureau({ baton: 0, id, habit: a, habitC: b }))(habit()), { y: 2.15, d: 5.2 }); }
let mini = 0;
function afficher(dt) {
  const f = FICHES[J.forme]; U.montrerEtat({ repos: landes?.repos > 0.005, nom: `${f.nom}, niveau ${E.niveau}`, visage: visages[J.forme], forme: J.forme, pv: J.pv, pvMax: pvMax(), jauge: J.jauge[J.forme], nomJauge: f.jauge, xp: E.niveau >= NIVEAU_MAX ? 1 : E.xp / xpPour(E.niveau), points: E.points });
  document.body.classList.toggle('esprit', !!J.esprit); const [t, x, b] = J.esprit ? R.but() : but(); U.montrerQuete(t, x); const ouvertes = formes(); for (const k of ['taureau', 'ours', 'lynx']) U.montrerAction(k, { image: visages[k], nom: FICHES[k].nom, actif: J.forme === k, cache: !ouvertes.includes(k) || ouvertes.length === 1 }); U.montrerAction('cerf', { image: visages.cerf, nom: 'Cerf', actif: J.forme === 'cerf', manque: J.combat > 0 || sousTerre, cache: E.niveau < NIVEAU_CERF || !ouvertes.includes('lynx') });
  const arme = J.forme === 'taureau' && (viser(3.4) || !viser(f.attaque.portee)) ? ARMES[genreArme()] : f.attaque; U.montrerAction('saut', { image: U.icone('saut'), nom: 'Sauter' }); U.montrerAction('attaque', { image: U.icone(arme.icone), nom: arme.nom }); f.sorts.forEach((s, i) => U.montrerAction('s' + i, { image: U.icone(s.icone), nom: s.nom, reste: J.rech[s.id] || 0, total: s.recharge, manque: J.jauge[J.forme] < s.cout && !J.effets.montee, verrou: s.niveau > E.niveau, cache: i === 3 && s.niveau > E.niveau, brille: !!J.effets.montee && !(s.niveau > E.niveau) })); U.montrerAction('baie', { image: U.icone('baie'), nom: 'Manger des baies', reste: J.rech.baie || 0, total: 9, manque: !E.baies, nombre: String(E.baies) });
  U.montrerAgir(proche && !bloque() && !J.geste ? proche.verbe() : ''); U.montrerGeste(J.geste && !bloque() ? J.geste : null); const boss = betes.find(a => a.d.boss && !a.mort && !['repos', 'retour'].includes(a.etat)); for (const q of betes) { const e = q.niveau - E.niveau; q.danger = !landes || sousTerre ? 1 : e > 2 ? 3 : e > 0 ? 2 : e < -4 ? 0 : 1; } for (const q of betes) q.visee = q === J.cible; const vise = boss || J.cible; U.montrerCible(vise, vise?.incante); U.montrerEntrain(J.entrain); V.cercler(J.cible && !J.cible.mort ? J.cible : null, E.temps);
  U.montrerAction('finale', { image: U.icone(FINALES[J.forme].icone), nom: FINALES[J.forme].nom, manque: J.entrain < 3, brille: J.entrain >= 3, nombre: J.entrain ? String(J.entrain) : '' }); U.montrerAction('assis', { image: U.icone('assis'), nom: J.assis ? 'Se relever' : 'S\'asseoir', actif: !!J.assis, manque: J.combat > 0 }); U.montrerAction('esquive', { image: U.icone('esquive'), nom: 'Esquiver', reste: J.esquives ? 0 : delaiEsquive() - J.retour, total: delaiEsquive(), nombre: String(J.esquives) }); reglerTension(J.combat > 0 ? 1 : 0);
  U.montrerEffets(Object.keys(J.effets).map(id => ({ id, ...EFFETS[id], reste: J.effets[id].t, n: id === 'mousse' ? Math.round(J.mousse) : J.effets[id].n })));
  for (const q of betes) if (!q.mort) q.icones = [...Object.keys(q.effets).map(id => EFFETS[id].icone), q.etourdi > 0 && 'secousse', q.cloue > 0 && 'racines'].filter(Boolean).join(' ');
  const signes = gens.filter(g => (g.id === 'bruyere' && (E.etape === 0 || E.etape === 2 || E.etape === 6 && !E.aveu)) || (g.id === 'tisane' && (E.tisane === 0 || E.tisane === 1 && E.fleurs >= 5)) || (g.id === 'silex' && (E.silex === 0 || E.silex === 1 && E.crocs >= 6)) || (g.id === 'ajonc' && (E.ajonc === 0 || E.ajonc === 2)) || (g.id === 'genet' && E.ajonc < 2) || (g.id === 'sorbier' && landes && (!landes.quete || landes.quete === 2)) || landes && Q.signe(g.id)).filter(() => !sousTerre).filter(g => Math.hypot(g.x - J.x, g.z - J.z) < 34).map(g => ({ x: g.x, y: M.sol(g.x, g.z) + g.m.haut + 0.7, z: g.z, t: landes && Q.signe(g.id) === '?' ? '?' : '!' }));
  U.flotter(dt, betes.filter(a => !a.mort && !a.d.boss && (a.vu > 0 || a.etat !== 'repos') && dist(a, J) < 22), bloque() || J.esprit ? [] : signes);
  U.montrerCap(b && !boss && !bloque() ? [b[0], M.sol(...b) + 2.5, b[1]] : null, b ? Math.hypot(b[0] - J.x, b[1] - J.z) : 0);
  if ((mini -= dt) < 0) { mini = 0.08; if (sousTerre) U.dessinerMini(J, b, betes.filter(a => !a.mort && a.etat !== 'repos').map(a => ({ x: a.x, z: a.z, c: '#cf3f35' })).concat(D.PIERRES.map((p, i) => ({ ...p, c: fond().pierres[i] ? '#c39bff' : '#f0ad3a' }))), (g, k) => g.drawImage(VS.plan, -J.x * k, -J.z * k, D.N * k, D.N * k)); else if (landes) U.dessinerMini(J, b, [...landes.reperes, { ...PORTE_VALLEE, c: '#f1e7cd', r: 6 }, ...LIEUX.filter(p => Math.abs(p.x - J.x) < 50 && Math.abs(p.z - J.z) < 50).map(p => ({ x: p.x, z: p.z, c: landes.vus.includes(p.id) ? '#d8c9a2' : '#fff' })), ...gens.map(q => ({ x: q.x, z: q.z, c: '#7ff0d0' })), ...betes.filter(a => !a.mort && a.etat !== 'repos').map(a => ({ x: a.x, z: a.z, c: '#cf3f35' }))], (g, k) => { for (const o of VL.images()) g.drawImage(o.image, (o.cx * W.P - J.x) * k, (o.cz * W.P - J.z) * k, W.P * k + 0.4, W.P * k + 0.4); }); else U.dessinerMini(J, b, [...betes.filter(a => !a.mort && a.etat !== 'repos' || a.d?.boss && !a.mort).map(a => ({ x: a.x, z: a.z, c: '#cf3f35' })), ...gens.map(g => ({ x: g.x, z: g.z, c: '#7ff0d0' })), ...pierres.filter((_, i) => !E.enigmes[i]).map(([x, z]) => ({ x, z, c: '#f1e7cd', r: 3 }))]); }
}
export const malade = () => commun.uZones.value.some(z => { const d = Math.hypot(J.x - z.x, J.z - z.y); return d < z.z - 4 && d > z.w; });
// ---------- Prologue : la vallée rêvée, en couleurs, qui s'éteint ----------
let reve = null;
const teindre = k => commun.uZones.value.forEach(z => { z.w = (z.z + 12) * k; });
function ouvrirReve(landes) {
  reve = { landes, i: 0, t: 0, k: 1 }; teindre(1); mur.forEach(({ m }) => { m.visible = false; }); $('accueil').hidden = true; $('hud').hidden = true; $('recit').hidden = false; montrerReve();
}
function montrerReve() { const [t, o] = PROLOGUE[reve.i]; $('r-ohram').textContent = o ? `« ${o} »` : ''; $('r-texte').textContent = t; $('r-suite').textContent = o ? 'Se réveiller' : 'Suite'; $('r-suite').focus({ focusVisible: false }); if (o) { son('ombre'); mur.forEach(({ m }) => { m.visible = true; }); } else son('page'); }
function suiteReve() { if (!reve || reve.fini) return; if (reve.i < PROLOGUE.length - 1) { reve.i++; montrerReve(); } else finirReve(); }
export function finirReve() {
  if (!reve || reve.fini) return; reve.fini = true; $('recit').hidden = true; mur.forEach(({ m }) => { m.visible = true; }); $('voile').classList.add('la');
  setTimeout(async () => { const ici = reve.landes; reve = null; teindre(0); if (ici) { commencerLandes(true); $('voile').classList.remove('la'); return; } entrer(false); $('voile').classList.remove('la'); await dire('brindille', 'Debout, debout ! L\'arbre est devenu tout gris cette nuit ! Et toi, tu parlais en dormant. Tu disais « nar ma ». C\'est quoi, nar ma ?', ['Je ne sais pas']); await dire('brindille', 'Demande à Bruyère, elle sait tout. Elle est près du feu.', ['J\'y vais']); }, 650);
}
$('r-suite').onclick = suiteReve; $('r-passer').onclick = finirReve;

let avant = 0; export const horloge = { arret: false };
function boucle(t) {
  if (!horloge.arret) requestAnimationFrame(boucle); const dt = Math.min(0.05, (t - avant) / 1000 || 0.016); avant = t; image(dt);
}
export function image(dt) {
  if (reve) { E.temps += dt; reve.t += dt; if (PROLOGUE[reve.i][1] && reve.k > 0) { reve.k = Math.max(0, reve.k - dt / 3.5); teindre(reve.k); } V.vue.angle = 0.35 - reve.t * 0.012; V.vue.pente = 0.16; V.vue.dist = innerWidth < innerHeight ? 50 : 42; V.placerCamera({ x: 80, y: innerWidth < innerHeight ? 9 : 8, z: 80 }, dt, reve.k < 0.6); if (Math.random() < dt * 9) V.eclats(80 + alea(-9, 9), 25, 80 + alea(-4, 12), reve.k > 0.5 ? FEUILLES : ['#8d8a92', '#6f6d78'], 1, { force: 1, haut: -0.4, grav: 0.5, vie: 6, taille: 0.3 }); }
  else if (enJeu) { let pas = dt; if (gel > 0) { gel -= dt; pas = dt * 0.06; } else if (ralenti > 0) { ralenti -= dt; pas = dt * 0.35; } if (!U.enDialogue() && !U.carnetOuvert()) maj(pas); afficher(dt); musique(); if (landes) { if (sousTerre) VS.animerDonjon(J, dt, E.temps, fond()); else VL.suivre(J.x, J.z); veillerCiel(dt); VS.animerSites(J.x, J.z, E.temps, !sousTerre); } V.placerCamera(J, dt, malade()); }
  else { E.temps += dt; const a = E.temps * 0.05 + 0.5; V.vue.angle = Math.sin(a) * 0.5; V.vue.pente = 0.12; V.vue.dist = innerWidth < innerHeight ? 46 : 38; V.placerCamera({ x: 80, y: 15, z: 80 }, 1, false); }
  V.dessiner(dt, E.temps);
}

// ---------- Départ ----------
export function commencerPartie(p) {
  if (!p) try { const g = localStorage.getItem(CLE + '-landes'); if (g) { localStorage.setItem(CLE + '-ancienne', g); localStorage.removeItem(CLE + '-landes'); } } catch { /* stockage indisponible */ }
  E = p || neuve(); peupler(); installer(); J.x = E.x; J.z = E.z; J.y = M.sol(J.x, J.z); if (M.estEau(J.x, J.z) || J.y > 14) { J.x = 80; J.z = 128.5; } J.dir = Math.PI; J.pv = pvMax(); E.sources.forEach((s, i) => s && guerir(i, true)); if (E.etape >= 7) guerir(3, true);
  if (E.etape === 6 && E.vaincus.includes('mere')) { E.vaincus = E.vaincus.filter(v => v !== 'mere'); creerBete('mere', 80, 82, 9, { source: 3 }); }
  habiller(); refaireVisage(); definirPages(); V.recaler(); if (p) { entrer(true); prevenir(p.rendus); if (!p.etape && !p.temps) apres.push([1.2, async () => { await dire('brindille', 'Tu viens de l\'arche ? Personne ne vient jamais de l\'arche ! Tu tombes mal, notre arbre est devenu tout gris cette nuit.', ['Je peux aider ?']); await dire('brindille', 'Demande à Bruyère, elle sait tout. Elle est près du feu.', ['J\'y vais']); }]); } else ouvrirReve();
}
function entrer(p) {
  V.vue.angle = 0; V.vue.pente = 0.54; V.vue.dist = innerWidth < innerHeight ? 19 : 17; V.recaler(); $('accueil').hidden = true; $('hud').hidden = false; enJeu = true; son('quete');
  U.annoncer(p ? 'La vallée des Grandcornes' : 'Grandcorne', p ? '' : 'Vallée de Rouhsou, au village. Ce matin, l\'Arbre-cœur a perdu ses couleurs.', p ? 2200 : 5200); if (E.etape > 0) apres.push([7, () => U.avis('L\'arche au sud du village mène aux grandes landes, quand vous voulez', true)]); sauver();
}
function demarrer() {
  V.vue.qualite = options.qualite; reglerMuet(options.muet); V.demarrerRendu($('scene')); V.construireTerrain();
  const res = [[...M.LIEUX.village, 17], [80, 78, 18], [...M.LIEUX.bois, 8], [...M.LIEUX.falaises, 9], [139, 108, 6], [118, 108, 4], [M.PASSAGE.x, M.PASSAGE.z, 4], ...pierres.map(p => [...p, 2]), ...COFFRES.map(p => [...p, 1.5]), ...FLEURS.map(p => [...p, 1]), ...BUISSONS.map(p => [...p, 1]), ...CAMPS.map(c => [c[1], c[2], 2.5]), [131, 43, 3], [34, 72, 3]];
  V.semerDecor(res); U.dessinerFond(); for (const f of ['ours', 'lynx', 'cerf']) { corps[f] = FORMES[f](); corps[f].racine.visible = false; V.scene.add(corps[f].racine); visages[f] = V.portrait(FORMES[f](), f === 'ours' ? { y: 1.45, d: 5.4, x: 0.35 } : f === 'cerf' ? { y: 2.3, d: 6.2, x: 0.3 } : { y: 1.05, d: 4.2, x: 0.3 }); }
  for (const [id, g] of Object.entries(HAB)) { const k = g.o.taille ? g.o.taille / 0.085 : 1; images[id] = V.portrait(grandcorne({ id, ...g.o }), { y: 2.15 * k, d: 5.2 * k }); }
  brancher(); tactile(matchMedia('(pointer: coarse)').matches); const p = lire(); $('attente').hidden = true; $('depart').hidden = false;
const garde = k => { try { return localStorage.getItem(CLE + k); } catch { return null; } }, g = !!garde('-landes'); $('depart').classList.toggle('neuf', !p && !g);
  const libelle = (b, t, d) => b.replaceChildren(t, Object.assign(document.createElement('small'), { textContent: d }));
  if (p || g) { // une seule partie, et elle continue toujours dans les grandes landes
    const nL = (() => { try { return JSON.parse(garde('-landes')).heros?.niveau || 1; } catch { return 1; } })(), b = $('continuer'); b.hidden = false; libelle(b, 'Continuer', `Les grandes landes, niveau ${Math.max(p?.niveau || 1, nL)}`); b.onclick = () => commencerLandes(); }
  let sur = !p && !g; $('nouvelle').onclick = () => { if (!sur) { sur = true; libelle($('nouvelle'), 'Effacer et recommencer', 'Toute la partie repart de zéro'); return; } commencerNeuve(); };
  const aller = garde('-aller'); if (aller) { try { localStorage.removeItem(CLE + '-aller'); } catch { /* stockage indisponible */ } if (aller === 'landes') commencerLandes(); else commencerPartie(lire()); }
  requestAnimationFrame(boucle);
}
window.jeu = { traverser, commencerNeuve, LIEUX, PORTE_VALLEE, passer, OUMHAL, TRAPPE, sonner,  Y, R, K, N, CIEL, veillerCiel, asseoir, sentir, gagnerXp, sousPointeur, gens, Q, T, QUETES, pvMax, puissance: () => force(), rouler, finir, couper, get ralenti() { return ralenti; }, poser, laisser, recevoir, porter, auSol, OBJETS, bavarder, subir, blesser, get piege() { return piege; }, hardes, basculer, get landes() { return landes; }, get D() { return D; }, habiller, creer: creerBete, afficher, sauver, modele: () => modele, get E() { return E; }, J, M, V, U, W, VL, commencerLandes, voyager, betes, pilote, horloge, maj, image, changer, finirReve, lancer, attaquer, sauter, manger, agir() { agir(); while (J.geste) maj(1 / 30); }, geste: agir, commencerPartie, but, objets, rochers, pontsFaits, zones, tirs, get proche() { return proche; }, FICHES };
setTimeout(() => { try { demarrer(); } catch (e) { console.error(e); $('attente').textContent = 'La 3D ne démarre pas sur ce navigateur. Essayez avec une version récente de Chrome, Firefox ou Safari.'; } }, 30);

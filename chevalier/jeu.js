import { DENSITE, CHEVALIER as C, OBJETS } from './sprites.js';
import { NIVEAUX } from './niveaux.js';
import { H, M, images, charger, preparer, pret, visibles, plein, surface, solSous } from './monde.js';
import * as sons from './sons.js';

const $ = (i) => document.getElementById(i);
const toile = $('vue'), c = toile.getContext('2d', { alpha: false });
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOMS = { b: 'bleu', v: 'vert', r: 'rouge' }, TEINTES = { bleu: '#6fa8dc', rouge: '#d8605a', vert: '#7fc45a' };
const VIDE = 1044;                                   // plus bas que ça, on est tombé
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- mémoire du navigateur
const cle = (n) => `chevalier-${M.id}-${n}`;
function garder(n, v) { try { v == null ? localStorage.removeItem(cle(n)) : localStorage.setItem(cle(n), JSON.stringify(v)); } catch { /* stockage refusé */ } }
function retrouver(n) { try { return JSON.parse(localStorage.getItem(cle(n))); } catch { return null; } }

// ---------- partie
let j, etat, choses, cam = 0, temps = 0, mode = 'accueil', particules = [], feuilles = [], touffes = [], voile = 0, nuit = 0;
const e = { gauche: false, droite: false, saut: false, bas: false };
let veutSaut = 0, veutEpee = 0, passe = 0;

/** Range les choses posées par le peintre, par sorte ; sans y, elles sont au sol. */
function installer() {
  choses = {}; for (const n of ['relais', 'echelle', 'liquide', 'sombre', 'calme', 'souffle', 'lumiere', 'flamme', 'goutte', 'dit', 'coffre', 'rebond', 'stele', 'mobile', 'visage', 'porte']) choses[n] = [];
  M.objets.forEach((o, i) => { (choses[o.q] ||= []).push({ ...o, i }); });
  for (const o of [...choses.relais, ...choses.coffre, ...choses.rebond]) o.y = solSous(o.x, o.y ?? -50, true) + 6;
  choses.relais.sort((a, b) => a.x - b.x);
  for (const o of choses.echelle) if (!o.pose) { o.pose = true; if (!M.ponts.some((p) => p.ech === o.i)) M.ponts.push({ ech: o.i, x: o.x - 44, y: Array(12).fill(o.haut) }); }
  for (const o of choses.goutte) o.sol = solSous(o.x, o.y + 30, true);
  M.mobiles = choses.mobile.map((o) => ({ dx: 0, dy: 0, t: 4, ph: 0, ...o, x0: o.x, y0: o.y, vx: 0, vy: 0, pese: 0 }));
  choses.piece ||= []; choses.casse ||= [];
}

function nouvelle(suite) {
  installer(); etat = {
    vies: 3, pieces: 0, cle: false, cristaux: [], relais: 0, temps: 0, chutes: 0, pris: [], ouverts: [], dits: [], file: [],
    pose: '', ouverte: 0, recule: false, bruit: 0, geant: 'dort', gt: 0, leve: 0, heure: 10, aiguille: 10, ...suite,
  };
  const [texte, reponse] = M.enigmes[Math.floor(Math.random() * M.enigmes.length)]; Object.assign(etat, { texte, reponse, heure: reponse === 10 ? 3 : 10 });
  const r = choses.relais[etat.relais], pris = new Set(etat.pris);
  j = { x: r.x, y: 0, vx: 0, vy: 0, sens: 1, sol: true, pont: false, mobile: null, air: 0, coup: 0, repos: 0, mal: 0, sauf: 0, grimpe: null, phase: 0, ecrase: 0, bond: false, fini: 0 };
  j.y = solSous(j.x, r.y - 60, true); j.surX = j.x; j.surY = j.y;
  etat.objets = [];
  for (const q of ['piece', 'coeur', 'cle', 'cristal']) for (const o of choses[q] || []) if (!pris.has(o.i)) etat.objets.push({ quoi: q === 'cristal' ? o.nom : q, cristal: q === 'cristal', x: o.x, y: o.y + (q === 'cle' ? 34 : 0), fil: o.fil, i: o.i, d: o.i });
  for (const o of choses.coffre) { o.ouvert = etat.ouverts.includes(o.i); if (o.ouvert && !etat.cristaux.includes(o.de)) sortirDuCoffre(o); }
  etat.casse = choses.casse.filter((o) => !pris.has(o.i)).map((o) => ({ ...o, y: solSous(o.x, o.y ?? -50, true) + 6, casse: 0 }));
  etat.ombres = [
    ...(choses.ombre || []).map((o, k) => ({ genre: 'marche', de: o.x - 80, a: o.x + 80, ...o, y: solSous(o.x, (o.y ?? -20) - 30, !!o.pont), sens: k % 2 ? 1 : -1, h: 0, vh: 0, eveil: o.dort ? 0 : 1, d: k * .7, vie: o.genre === 'grosse' ? 3 : 1, t: o.genre === 'grosse' ? 1.9 : 1, sauf: 0 })),
    ...(choses.mite || []).map((o, k) => ({ ...o, genre: 'mite', x0: o.x, y0: o.y, r: o.r || 130, sens: 1, h: 0, eveil: 1, d: k * 1.3, vie: 1, t: 1, sauf: 0 })),
  ];
  for (const o of choses.rebond) o.p = 0;
  for (const m of M.mobiles) Object.assign(m, { x: m.x0, y: m.y0, pese: 0, parti: 0, chute: 0 });
  particules = []; temps = 0; ditJusqua = 0; voile = 0; nuit = 0; $('parole').hidden = true; $('porte').hidden = true; peindreEtat();
}
function sortirDuCoffre(o) { etat.objets.push({ quoi: o.de, cristal: true, x: o.x, y: o.y - 150, i: o.i }); }
function sauvegarder() { const { pieces, cle, cristaux, relais, temps: t, pris, ouverts, dits, chutes } = etat; garder('partie', { pieces, cle, cristaux, relais, temps: t, pris, ouverts, dits, chutes }); }

// ---------- paroles
let ditJusqua = 0, ditDepuis = 0;
function dire(t, d = 3.4) {
  if (!t) return; const p = $('parole'); if (p.textContent !== t || p.hidden) { p.textContent = t; ditDepuis = temps; }
  p.hidden = false; p.classList.toggle('dessous', j.y < 760); ditJusqua = temps + d;
}
function parler() {
  const p = $('parole');
  if (etat.file.length && (p.hidden || temps - ditDepuis > 2.6)) dire(etat.file.shift(), 4.2);
  else if (!p.hidden && temps > ditJusqua) p.hidden = true;
}

function eclats(x, y, n, coul, v = 260, g = 700) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); particules.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .4, a, l: 10 + Math.random() * 18, vie: .35 + Math.random() * .4, t: 0, coul: coul[i % coul.length], g }); }
}

function blesser(sens, chute) {
  if (j.sauf > 0 && !chute) return;
  etat.vies--; j.sauf = 1.6; j.mal = .4; j.coup = 0; j.grimpe = null; sons.jouer('mal'); peindreEtat();
  if (etat.vies <= 0) {
    const r = choses.relais[etat.relais]; etat.vies = 3; peindreEtat(); voile = 1; j.x = r.x; j.y = solSous(j.x, r.y - 60, true); j.surX = j.x; j.surY = j.y; j.vx = j.vy = 0; j.mal = 0; j.sol = true; etat.bruit = 0; etat.geant = 'dort';
    dire('Le chevalier reprend son souffle au dernier bougeoir.'); preparer(j.x); return;
  }
  if (chute) { voile = .8; j.x = j.surX; j.y = j.surY; j.vx = j.vy = 0; j.mal = 0; j.sol = false; etat.chutes++; } else { j.vx = sens * 420; j.vy = -420; j.sol = false; }
}

// ---------- le géant : il dort, il gronde, il regarde
const dans = (l, x = j.x) => l.find((z) => x > z.x && x < z.x1);
function bruit(n) { if (!M.geant || etat.geant !== 'dort' || mode !== 'jeu') return; etat.bruit = Math.min(100, etat.bruit + n * (dans(choses.calme) ? 2 : 1)); }
function geant(dt) {
  if (!M.geant) return; etat.gt += dt;
  const vu = choses.visage.some((v) => Math.abs(v.x - cam - W / 2) < W * .5 + 300);      // sa tête est déjà là, couchée sur la table
  const but = etat.geant !== 'dort' && !vu ? 1 : 0; etat.leve += (but - etat.leve) * Math.min(1, dt * (but ? 5 : 3)); etat.vu = vu;
  if (etat.geant === 'dort') {
    etat.bruit = Math.max(0, etat.bruit - dt * 6);
    if (etat.bruit >= 99) { etat.geant = 'gronde'; etat.gt = 0; sons.jouer('gronde'); sons.ronfler(false); dire('Il se réveille. Plus un geste !', 1.4); }
  } else if (etat.geant === 'gronde') { if (etat.gt > 1.3) { etat.geant = 'regarde'; etat.gt = 0; sons.jouer('regarde'); } }
  else {
    const bouge = !j.grimpe ? Math.abs(j.vx) > 40 || (!j.sol && j.air > .1) || j.coup > 0 : e.saut || e.bas;
    if (etat.gt > .4 && bouge && j.sauf <= 0) { blesser(-j.sens); dire('Il vous a vu !', 2); etat.gt = 9; }
    if (etat.gt > 2.6) { if (etat.gt < 9) dire('Il se rendort…', 1.6); etat.geant = 'dort'; etat.bruit = 0; sons.ronfler(true); }
  }
}
const fige = () => etat.geant === 'regarde';

const DEMI = 24, TAILLE = 138;
function murA(x, y) { for (let h = 30; h <= TAILLE; h += 12) if (plein(x, y - h)) return true; return false; }
function pousser(dx) { const s = Math.sign(dx); if (s && !murA(j.x + dx + s * DEMI, j.y)) j.x = borne(j.x + dx, 30, M.largeur - 40); }

function plateformes(dt) {
  for (const m of M.mobiles) {
    const x = m.x, y = m.y;
    if (m.cede) {
      if (m.parti) { m.parti += dt; m.chute += 1500 * dt; m.y += m.chute * dt; if (m.parti > 3) Object.assign(m, { parti: 0, chute: 0, y: m.y0, pese: 0 }); }
      else if (j.mobile === m && j.sol && !fige()) { m.pese += dt; if (m.pese > .75) { m.parti = .01; j.mobile = null; j.sol = false; j.vy = 60; sons.jouer('bascule'); bruit(6); } } else m.pese = Math.max(0, m.pese - dt * .5);
      continue;
    }
    const s = .5 - .5 * Math.cos(temps / m.t * Math.PI * 2 + m.ph); m.x = m.x0 + m.dx * s; m.y = m.y0 + m.dy * s;
    if (j.mobile === m && j.sol) { pousser(m.x - x); j.y += m.y - y; }
  }
}

function pasDeJeu(dt) {
  temps += dt; if (mode === 'jeu') etat.temps += dt;
  parler(); voile = Math.max(0, voile - dt * 1.6);
  const P = choses.porte[0], actif = mode === 'jeu' && !j.fini;
  let dir = actif && j.mal <= 0 ? (e.droite ? 1 : 0) - (e.gauche ? 1 : 0) : 0;
  if (j.fini) dir = j.x < P.x ? 1 : 0;
  veutSaut -= dt; veutEpee -= dt; passe -= dt; j.sauf -= dt; j.mal -= dt; j.repos -= dt; j.ecrase = Math.max(0, j.ecrase - dt * 5);
  plateformes(dt); if (mode === 'jeu') geant(dt);

  // échelles
  const E = choses.echelle.find((o) => Math.abs(j.x - o.x) < 46 && j.y > o.haut - 40 && j.y < o.bas + 20);
  if (actif && !j.grimpe && E) {
    if (j.y > E.haut + 30 && e.saut && veutSaut > 0) { j.grimpe = E; veutSaut = 0; }
    if (j.sol && Math.abs(j.y - E.haut) < 14 && e.bas) { j.grimpe = E; j.y = E.haut + 34; }
  }
  if (j.grimpe) {
    const o = j.grimpe, v = e.saut ? -250 : e.bas ? 280 : 0; j.vx = 0; j.vy = 0; j.sol = false; j.mobile = null; j.x += (o.x - 4 - j.x) * Math.min(1, dt * 14); j.y += v * dt; j.phase += Math.abs(v) * dt * .02;
    if (j.y <= o.haut) { j.y = o.haut; j.grimpe = null; j.sol = true; j.pont = true; veutSaut = 0; }
    else if (j.y >= o.bas) { j.y = o.bas; j.grimpe = null; j.sol = true; }
    else if (dir && !(e.saut || e.bas)) { j.grimpe = null; j.vx = dir * 260; j.vy = -120; passe = .1; j.sens = dir; }
    objets(dt); monstres(dt); return;
  }

  // course
  const cible = dir * (j.coup > 0 && j.sol ? 150 : 400), acc = j.sol ? 3000 : 2000;
  j.vx += Math.max(-acc * dt, Math.min(acc * dt, cible - j.vx));
  if (dir && j.coup <= 0) j.sens = dir;
  let nx = borne(j.x + j.vx * dt, 30, M.largeur - 40);
  if (P && !etat.ouverte && nx > P.bloque) { nx = Math.min(j.x, P.bloque); j.vx = Math.min(0, j.vx); }
  const s = Math.sign(nx - j.x);
  if (s && murA(nx + s * DEMI, j.y)) { nx = j.x; j.vx = 0; }
  j.x = nx;
  const S = actif && choses.souffle.find((z) => j.x > z.x && j.x < z.x1 && j.y < z.y1 + 30);
  if (S && !fige()) { const f = Math.sin(temps / S.t * Math.PI * 2); pousser(f * 150 * dt); if (!calme && Math.random() < Math.abs(f) * .12) particules.push({ x: cam + Math.random() * W, y: 480 + Math.random() * 340, vx: f * 420, vy: 0, a: 0, l: 60 + Math.random() * 60, vie: .7, t: 0, coul: '#d9c3a4', g: 0, fin: 2.2 }); }

  // saut
  j.air = j.sol ? 0 : j.air + dt;
  if (actif && j.sol && j.pont && e.bas && !E) { passe = .28; j.sol = false; j.mobile = null; j.y += 8; j.air = 1; }
  if (actif && veutSaut > 0 && (j.sol || j.air < .1) && j.mal <= 0) { j.vy = -930; j.sol = false; j.mobile = null; j.air = 1; veutSaut = 0; j.bond = false; sons.jouer('saut'); }
  if (!j.sol) {
    if (j.vy < -330 && !e.saut && !j.bond) j.vy += 3600 * dt;        // saut court si l'on relâche
    j.vy = Math.min(1100, j.vy + 2300 * dt);
    const y0 = j.y; j.y += j.vy * dt;
    if (j.vy < 0) { if (plein(j.x, j.y - TAILLE)) { j.vy = 0; j.y = y0; } }
    else {
      if (actif) for (const m of choses.rebond) if (Math.abs(j.x - m.x) < 82 && y0 <= m.y - 66 && j.y >= m.y - 72) { j.vy = -1330; j.bond = true; m.p = 1; j.y = m.y - 74; sons.jouer('champi'); bruit(4); }
      if (j.vy > 0) {
        let t = null;
        for (const d of [0, -14, 14]) { t = surface(j.x + d, y0 - 4, j.y, passe <= 0); if (t) break; }
        if (t) { j.y = t.y; j.sol = true; j.pont = t.pont; j.mobile = t.mobile || null; if (j.vy > 500) { j.ecrase = 1; sons.jouer('sol'); } if (j.vy > 1000) bruit(14); j.vy = 0; j.bond = false; }
      }
    }
  } else {
    let t = surface(j.x, j.y - 24, j.y + 24, passe <= 0);
    if (!t) for (const d of [-14, 14]) t ||= surface(j.x + d, j.y - 14, j.y + 14, passe <= 0);
    if (t) { j.y = t.y; j.pont = t.pont; j.mobile = t.mobile || null; } else { j.sol = false; j.mobile = null; j.vy = 0; }
    if (j.sol && !j.mobile && ![-90, 0, 90].some((d) => dans(choses.liquide, j.x + d)) && [-60, 60].every((d) => { const t = surface(j.x + d, j.y - 40, j.y + 40); return t && !t.mobile; })) { j.surX = j.x; j.surY = j.y; }
  }
  const Q = dans(choses.liquide);
  if (actif && ((Q && !j.pont && j.y >= Q.y - 10) || j.y > VIDE)) { if (Q) eclats(j.x, Q.y, 10, [Q.coul || '#c0703a', '#efcf94'], 240); blesser(0, true); }

  const av = j.phase; j.phase += Math.abs(j.vx) * dt * .0245;
  if (j.sol && Math.abs(j.vx) > 80 && Math.floor(av / 5) !== Math.floor(j.phase / 5)) { sons.jouer('pas'); if (!calme) particules.push({ x: j.x - j.sens * 14, y: j.y - 4, vx: -j.vx * .2, vy: -70, a: Math.random() * 3, l: 9, vie: .3, t: 0, coul: M.poussiere, g: 500 }); }

  // épée
  if (j.coup > 0) { j.coup -= dt; if (j.coup < .27 && j.coup > .10) frapper(); }
  else if (actif && veutEpee > 0 && j.repos <= 0 && j.mal <= 0) { j.coup = .34; j.repos = .40; veutEpee = 0; sons.jouer('epee'); }

  if (actif) { objets(dt); lieux(); } else if (j.fini) finir(dt);
  monstres(dt); gouttes(dt);
}

function frapper() {
  const px = j.x + j.sens * 74, py = j.y - 74;
  for (const o of etat.ombres) if (!o.mort && o.sauf <= 0 && Math.abs(o.x - px) < 92 * (o.t > 1 ? 1.35 : 1) && Math.abs(o.y - o.h - (o.genre === 'mite' ? 0 : 48 * o.t) - py) < 96 * (o.t > 1 ? 1.4 : 1)) vaincre(o);
  for (const o of etat.casse) if (!o.casse && Math.abs(o.x - px) < 88 && Math.abs(o.y - 48 - py) < 96) {
    o.casse = .01; etat.pris.push(o.i); sons.jouer('casse'); bruit(28); eclats(o.x, o.y - 46, 12, ['#6b4b3e', '#936a49', '#453438'], 300);
    if (o.coeur && etat.vies < 3) etat.objets.push({ quoi: 'coeur', x: o.x, y: o.y - 60 }); else etat.objets.push({ quoi: 'piece', x: o.x - 22, y: o.y - 54, d: 0 }, { quoi: 'piece', x: o.x + 22, y: o.y - 54, d: 2 });
  }
}
function vaincre(o) {
  o.vie--; sons.jouer('touche'); eclats(o.x, o.y - o.h - (o.genre === 'mite' ? 0 : 48 * o.t), calme ? 8 : 26, ['#1b1c2a', '#2c3340', '#40505a'], 340, 300); bruit(12);
  if (o.vie > 0) { o.sauf = .7; o.t *= .82; o.x = borne(o.x + Math.sign(o.x - j.x) * 60, o.de, o.a); return; }
  o.mort = true; if (o.coeur) etat.objets.push({ quoi: etat.vies < 3 ? 'coeur' : 'piece', x: o.x, y: o.y - 60, d: 0 });
}

function monstres(dt) {
  const gele = fige();
  for (const o of etat.ombres) {
    if (o.mort || Math.abs(o.x - j.x) > 2600) continue;
    o.d += dt; o.sauf -= dt; if (gele) continue;
    const dx = j.x - o.x, haut = 48 * o.t;
    if (o.genre === 'mite') {
      const vise = mode === 'jeu' && Math.hypot(j.x - o.x0, j.y - 70 - o.y0) < o.r + 250, tx = vise ? borne(j.x, o.x0 - o.r * 1.7, o.x0 + o.r * 1.7) : o.x0 + Math.cos(o.d * .9) * o.r, ty = vise ? borne(j.y - 70, o.y0 - o.r, o.y0 + o.r * 1.6) : o.y0 + Math.sin(o.d * 1.7) * o.r * .4;
      const l = Math.hypot(tx - o.x, ty - o.y) || 1, v = Math.min(l * 3, vise ? 135 : 120) * dt; o.x += (tx - o.x) / l * v; o.y += (ty - o.y) / l * v + Math.sin(o.d * 7) * .35; o.sens = Math.sign(tx - o.x) || 1;
      if (mode === 'jeu' && !j.fini && o.sauf <= 0 && Math.abs(dx) < 46 && o.y > j.y - TAILLE - 20 && o.y < j.y + 24) { if (j.vy > 120 && j.y < o.y + 20) { vaincre(o); j.vy = e.saut ? -860 : -560; j.sol = false; j.bond = true; } else blesser(Math.sign(dx) || 1); }
      continue;
    }
    const proche = Math.abs(dx) < 330 * Math.sqrt(o.t) && Math.abs(j.y - o.y) < 130 * o.t;
    if (!o.eveil) { if (proche) o.eveil = .01; continue; }
    if (o.eveil < 1) { o.eveil = Math.min(1, o.eveil + dt * 1.8); continue; }
    const vite = (proche && mode === 'jeu' ? 150 : 72) * (o.t > 1 ? .8 : 1); if (proche && Math.abs(dx) > 20) o.sens = Math.sign(dx);
    const nx = o.x + o.sens * vite * dt; if (nx < o.de || nx > o.a) { if (!proche) o.sens *= -1; } else o.x = nx;
    o.y = surface(o.x, o.y - 40, o.y + 40, !!o.pont)?.y ?? o.y;
    if (o.genre === 'saute') { if (o.h <= 0 && Math.sin(o.d * 2.4) > .92) { o.vh = 620; o.h = 1; } if (o.h > 0) { o.vh -= 1700 * dt; o.h = Math.max(0, o.h + o.vh * dt); } o.saut = o.h; }
    else o.saut = Math.abs(Math.sin(o.d * (vite > 100 ? 9 : 5))) * (vite > 100 ? 22 : 10) * o.t;
    if (mode !== 'jeu' || j.fini || o.sauf > 0) continue;
    if (Math.abs(dx) < 34 + 22 * o.t && j.y > o.y - 44 * o.t - haut - o.saut && j.y - TAILLE < o.y - o.h) {
      if (j.vy > 120 && j.y < o.y - o.h - 34 * o.t) { vaincre(o); j.vy = e.saut ? -860 : -560; j.sol = false; j.bond = true; } else blesser(Math.sign(dx) || 1);
    }
  }
  for (const m of choses.rebond) m.p = Math.max(0, m.p - dt * 2.4);
  for (const o of etat.casse) if (o.casse) o.casse += dt;
}

/** Cire chaude : la goutte gonfle, tombe, éclabousse. */
function gouttes(dt) {
  if (fige()) return;
  for (const g of choses.goutte) {
    if (Math.abs(g.x - j.x) > 2000) continue;
    g.d = (g.d ?? -(g.ph || 0)) + dt; const t = g.d - .9; g.ty = t < 0 ? g.y : g.y + 700 * t * t; g.gonfle = borne(g.d / .9, 0, 1);
    if (g.ty > g.sol) { if (Math.abs(g.x - j.x) < 900) sons.jouer('goutte'); eclats(g.x, g.sol, 5, ['#efcf94', '#d2a56a'], 150); g.d = .9 - (g.p || 2.4); g.ty = g.y; }
    else if (mode === 'jeu' && t > 0 && Math.abs(g.x - j.x) < 32 && g.ty > j.y - TAILLE && g.ty < j.y) { blesser(j.x < g.x ? -1 : 1); g.d = .9 - (g.p || 2.4); }
  }
}

function objets() {
  etat.objets = etat.objets.filter((o) => {
    if (Math.abs(o.x - j.x) > 52 || Math.abs(o.y - (j.y - 70)) > 100) return true;
    if (o.i != null && !etat.ouverts.includes(o.i)) etat.pris.push(o.i);
    if (o.quoi === 'piece') { etat.pieces++; sons.jouer('piece'); eclats(o.x, o.y, 5, ['#e2c65c', '#c08a45'], 130); if (etat.pieces % 40 === 0 && etat.vies < 3) { etat.vies++; sons.jouer('cle'); dire('Quarante pièces : un cœur de plus.', 2.4); } }
    else if (o.quoi === 'coeur') { etat.vies = Math.min(3, etat.vies + 1); sons.jouer('cle'); }
    else if (o.quoi === 'cle') { etat.cle = true; sons.jouer('cle'); dire('Une clé. Quelque part, un coffre l’attend.'); }
    else if (o.cristal) { etat.cristaux.push(o.quoi); sons.jouer('cristal'); eclats(o.x, o.y, 14, ['#ece6bd', TEINTES[o.quoi]], 240); const r = 3 - etat.cristaux.length; dire(r ? `Le cristal ${o.quoi}. Encore ${r}.` : 'Les trois cristaux sont là. À la porte !'); }
    if (o.quoi !== 'piece') sauvegarder(); peindreEtat(); return false;
  });
}

function lieux() {
  choses.relais.forEach((r, i) => {                  // les bougeoirs s'allument au passage
    if (i === etat.relais || Math.abs(j.x - r.x) > 60 || Math.abs(j.y - r.y) > 150) return;
    const neuf = i > etat.relais; etat.relais = i; if (neuf) { sons.jouer('bougie'); etat.vies = Math.min(3, etat.vies + 1); peindreEtat(); eclats(r.x, r.y - 90, 8, ['#f3c469', '#e58a3c'], 150); } sauvegarder();
  });
  for (const d of choses.dit) if (!etat.dits.includes(d.i) && Math.abs(j.x - d.x) < (d.l || 120) && (d.y == null || Math.abs(j.y - d.y) < 130)) { etat.dits.push(d.i); etat.file.push(d.t); }
  for (const o of choses.coffre) if (!o.ouvert && Math.abs(j.x - o.x) < 90 && Math.abs(j.y - o.y) < 80) {
    if (etat.cle) { o.ouvert = true; etat.ouverts.push(o.i); etat.cle = false; sons.jouer('casse'); bruit(10); sortirDuCoffre(o); peindreEtat(); }
    else dire(o.indice || 'Fermé à clé. Elle doit briller quelque part, en hauteur.', .6);
  }
  for (const s of choses.stele) if (Math.abs(j.x - s.x) < 80 && j.sol) dire('« ' + etat.texte + ' »', .4);
  const P = choses.porte[0]; if (!P) return;
  if (j.x < P.approche) etat.recule = false;
  if (!etat.ouverte && j.x > P.approche + 80 && j.sol) {
    if (etat.cristaux.length < 3) dire(M.manque + Object.values(NOMS).filter((n) => !etat.cristaux.includes(n)).join(' et le ') + '.', .4);
    else if (!etat.recule) ouvrirEnigme();
  }
}

// ---------- énigme de la porte : un ordre de pierres, ou une heure sur le cadran
function ouvrirEnigme() {
  mode = 'enigme'; etat.pose = M.porte === 'heure' ? 'bvr' : ''; relacher(); j.vx = 0; $('parole').hidden = true; touches(false);
  $('devinette').textContent = '« ' + etat.texte + ' »';
  if (M.porte === 'heure') {
    const h = document.createElement('output'), b = (t, l, f) => { const x = document.createElement('button'); x.textContent = t; x.setAttribute('aria-label', l); x.onclick = f; return x; }, tourne = (d) => { etat.heure = (etat.heure + d + 11) % 12 + 1; h.textContent = etat.heure + ' h'; sons.jouer('tic'); };
    h.textContent = etat.heure + ' h'; $('choix').replaceChildren(b('−', 'Une heure de moins', () => tourne(-1)), h, b('+', 'Une heure de plus', () => tourne(1)), b('Sonner', 'Sonner l’heure', () => (etat.heure === etat.reponse ? ouvrir() : refuser('L’horloge reste muette.'))));
  } else $('choix').replaceChildren(...['b', 'v', 'r'].map((k) => {
    const b = document.createElement('button'), t = document.createElement('canvas'); dessinerObjet(t, NOMS[k], 58);
    b.append(t, NOMS[k][0].toUpperCase() + NOMS[k].slice(1)); b.onclick = () => poser(k, b); return b;
  }));
  $('choix').classList.toggle('heure', M.porte === 'heure'); $('porte').hidden = false; $('porte').classList.remove('non');
}
function ouvrir() { etat.ouverte = .01; $('porte').hidden = true; mode = 'jeu'; j.fini = .01; sons.jouer('porte'); touches(false); garder('partie', null); }
function refuser(t) {
  sons.jouer('non'); $('porte').classList.remove('non'); void $('porte').offsetWidth; $('porte').classList.add('non');
  $('devinette').textContent = '« ' + etat.texte + ' » ' + t;
}
function poser(k, b) {
  if (etat.pose.includes(k) || etat.ouverte) return;
  etat.pose += k; b.classList.add('pose'); sons.jouer('pose');
  if (etat.pose.length < 3) return;
  if (etat.pose === etat.reponse) ouvrir();
  else setTimeout(() => { refuser('Les pierres rejettent cet ordre.'); etat.pose = ''; for (const x of $('choix').children) x.classList.remove('pose'); }, 450);
}
$('reculer').onclick = () => { $('porte').hidden = true; mode = 'jeu'; etat.recule = true; if (M.porte === 'ordre') etat.pose = ''; touches(true); };

function finir(dt) {
  const P = choses.porte[0]; etat.ouverte = Math.min(1, etat.ouverte + dt * .7); j.fini += dt;
  if (etat.ouverte < 1) { j.vx = 0; j.x = Math.min(j.x, P.bloque); }
  if (j.x >= P.x - 4) { j.vx = 0; j.gagne = (j.gagne || 0) + dt; if (j.gagne > 1.5 && mode === 'jeu') bilan(); }
}
const duree = (n) => (n >= 60 ? `${Math.floor(n / 60)} min ${n % 60} s` : `${n} s`);
function bilan() {
  mode = 'fin'; const s = Math.round(etat.temps), r = +retrouver('record') || 0; if (!r || s < r) garder('record', s);
  $('titre-fin').textContent = M.fin;
  $('bilan').textContent = `Traversée en ${duree(s)}, avec ${etat.pieces} pièces sur ${choses.piece.length + 2 * choses.casse.length}. ` + (!r ? 'Votre premier temps est noté.' : s < r ? `Record battu : l’ancien était de ${duree(r)}.` : `Votre record reste ${duree(r)}.`);
  $('fin').hidden = false; $('etat').hidden = true; $('rejouer').focus({ preventScroll: true });
}

// ---------- dessin
let W = 1920, k = 1, finesse = H, lent = 0;
function mesurer() {
  const r = $('scene').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, finesse / r.height);
  toile.width = Math.round(r.width * d); toile.height = Math.round(r.height * d); k = toile.height / H; W = toile.width / k;
  if (etat) peindreEtat();
}
function bande(p) {
  for (let i = 0; i < p.n; i++) {
    const im = images[`${M.id}/${p.nom}-${i}`]; let a = -cam * p.par + i * p.w / p.s; const l = im.width / p.s;
    if (p.tour) { a = ((a + l) % p.tour + p.tour) % p.tour - l; }                    // un plan qui se répète
    for (; a < W; a += p.tour || 1e9) { if (a + l < 0) continue; const x = Math.round(a * k); c.drawImage(im, x, 0, Math.round((a + l) * k) - x, toile.height); }
  }
}
function objet(n, x, y, o = {}) {
  const [sx, sy, w, h, ax, ay] = OBJETS[n], ww = w / DENSITE * (o.s || 1), hh = h / DENSITE * (o.s || 1);
  c.save(); c.translate((x - cam) * k, y * k); if (o.a != null) c.globalAlpha = o.a; if (o.r) c.rotate(o.r); if (o.pli) c.transform(1, 0, o.pli, 1, 0, 0); if (o.sx) c.scale(o.sx, o.sy);
  c.drawImage(images.objets, sx, sy, w, h, -ww * ax * k, -hh * ay * k, ww * k, hh * k); c.restore();
}
function dessinerObjet(t, n, px) {
  const [x, y, w, h] = OBJETS[n], d = Math.min(3, devicePixelRatio || 1), e = px / Math.max(w, h);
  t.width = w * e * d; t.height = h * e * d; t.style.width = w * e + 'px'; t.style.height = h * e + 'px'; t.getContext('2d').drawImage(images.objets, x, y, w, h, 0, 0, t.width, t.height);
}
const voit = (x, m = 120) => x > cam - m && x < cam + W + m;
function forme(p, coul, a = 1) { c.globalAlpha = a; c.fillStyle = coul; c.beginPath(); p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; i ? c.quadraticCurveTo((x - cam) * k, y * k, ((x + u) / 2 - cam) * k, (y + v) / 2 * k) : c.moveTo(((x + u) / 2 - cam) * k, (y + v) / 2 * k); }); const [x, y] = p[0], [u, v] = p[1]; c.quadraticCurveTo((x - cam) * k, y * k, ((x + u) / 2 - cam) * k, (y + v) / 2 * k); c.fill(); c.globalAlpha = 1; }
function flamme(x, y, t = 1) {
  const b = calme ? 0 : Math.sin(temps * 9 + x) * 5 + Math.sin(temps * 5.3 + x * 2) * 4, h = calme ? 1 : 1 + Math.sin(temps * 11 + x * 3) * .05;
  for (const [z, col] of [[1, '#e07f3a'], [.66, '#f6bf5a'], [.34, '#fdf0c0']]) forme([[0, 8], [-26, -4], [-26, -40], [-10 + b * .4, -74], [b, -122 * h], [12 + b * .4, -72], [28, -38], [24, -4]].map(([u, v]) => [x + u * z * t, y + v * z * t]), col);
}
function ombreAuSol(x, y, r) { const s = solSous(x, y - 20, true); if (s - y > 420 || s > 1060) return; const f = 1 - (s - y) / 520; c.fillStyle = `rgb(20 26 32 / ${.36 * f})`; c.beginPath(); c.ellipse((x - cam) * k, (s + 3) * k, r * f * k, r * .15 * f * k, 0, 0, 7); c.fill(); }

function image() {
  const A = C.anim;
  if (j.gagne) return A.victoire[Math.floor(temps * 3) % 2];
  if (j.mal > 0) return A.touche[0];
  if (j.coup > 0) return j.coup > .27 ? A.arme[0] : A.coup[j.coup > .12 ? 0 : 1];
  if (j.grimpe) return A.course[Math.floor(j.phase * 1.4) % 2 ? 2 : 7];
  if (!j.sol) return j.vy < 60 ? A.saut[Math.floor(temps * 7) % 2] : A.chute[0];
  if (Math.abs(j.vx) > 40) return A.course[Math.floor(j.phase) % A.course.length];
  return A.repos[Math.floor(temps * 4) % 4];
}
function chevalier() {
  if (j.sauf > 0 && j.mal <= 0 && Math.floor(temps * 14) % 2) return;
  const i = image(), q = 1 - .10 * Math.sin(j.ecrase * 3), sens = j.grimpe ? (Math.floor(j.phase * 1.4) % 2 ? 1 : -1) : j.sens;
  c.save(); c.translate((j.x - cam) * k, (j.y + 5) * k); c.scale(sens * (2 - q), q);
  c.drawImage(images.chevalier, i % C.col * C.w, Math.floor(i / C.col) * C.h, C.w, C.h, -C.ax / DENSITE * k, -C.ay / DENSITE * k, C.w / DENSITE * k, C.h / DENSITE * k); c.restore();
}

/** Un œil du géant, plus ou moins ouvert, qui suit le chevalier. */
function oeil(x, y, o, t = 1) {
  if (o < .04) return;
  objet('oeil', x, y, { sx: t, sy: t * o }); const a = Math.atan2(j.y - 70 - y, j.x - x);
  objet('iris', x + Math.cos(a) * 34 * t, y + Math.sin(a) * 14 * t * o, { sx: t * 1.15, sy: t * 1.15 * o });
}
const ouvertureYeux = () => (etat.geant === 'regarde' ? Math.min(1, etat.gt * 6, Math.max(0, (2.75 - Math.min(etat.gt, 2.75)) * 6)) : etat.geant === 'gronde' ? .12 * (1 + Math.sin(temps * 20)) : 0);
function teteDuGeant() {
  if (etat.leve < .01) return; const im = images[M.id + '/geant'], l = im.width / .8, h = im.height / .8, x = cam + W / 2 - l / 2 + (W * .5 - (j.x - cam)) * .06, y = H - (H - 60) * etat.leve + (etat.geant === 'gronde' ? Math.sin(temps * 30) * 3 : 0);
  c.drawImage(im, (x - cam) * k, y * k, l * k, h * k); for (const d of [375, 725]) oeil(x + d, y + 500, ouvertureYeux());
}

let nappe;                                           // l'obscurité, dessinée petite puis agrandie
function obscurite() {
  nappe ||= document.createElement('canvas'); const q = .22, w = Math.ceil(W * q), h = Math.ceil(H * q); if (nappe.width !== w || nappe.height !== h) { nappe.width = w; nappe.height = h; }
  const g = nappe.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = `rgb(24 16 34 / ${.93 * nuit})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
  const trou = (x, y, r, i) => {
    if (x < cam - r || x > cam + W + r) return; const v = calme ? 1 : 1 + Math.sin(temps * 6 + i * 2.1) * .025;
    for (const [z, a] of [[1, .34], [.8, .5], [.58, .8]]) { g.fillStyle = `rgb(0 0 0 / ${a})`; g.beginPath(); for (let u = 0; u < 36; u++) { const t = u / 36 * 6.283, R = r * z * v * (1 + .035 * Math.sin(t * 3 + i + z * 9) + .02 * Math.sin(t * 7 + i * 2)); g[u ? 'lineTo' : 'moveTo']((x - cam + Math.cos(t) * R) * q, (y + Math.sin(t) * R) * q); } g.fill(); }
  };
  trou(j.x, j.y - 70, 270, 0); choses.flamme.forEach((f, i) => trou(f.x, f.y - 40, 330 + 130 * f.t, i + 1)); choses.lumiere.forEach((f, i) => trou(f.x, f.y, f.r, i + 40)); choses.relais.forEach((r, i) => { if (i <= etat.relais) trou(r.x, r.y - 90, 300, i + 60); });
  c.imageSmoothingEnabled = true; c.drawImage(nappe, 0, 0, toile.width, toile.height);
}

function ouvrage() {                                 // la porte de fin, propre à chaque niveau
  const P = choses.porte[0]; if (!P || !voit(P.x, 700)) return; const o = etat.ouverte;
  if (M.porte === 'ordre') { const rh = 236 * (1 - o); if (o < 1) c.drawImage(images[M.id + '/racines'], 0, 280 * o, 260, 280 * (1 - o), (P.x - 108 - cam) * k, (P.y - 230) * k, 214 * k, rh * k); }
  else {
    if (o) forme([[P.x - 72, 856], [P.x - 76, 700], [P.x - 40, 650], [P.x, 640], [P.x + 40, 650], [P.x + 76, 700], [P.x + 72, 856], [P.x, 858]], '#f6cf7c', Math.min(1, o * 1.2));
    etat.aiguille += ((etat.heure - etat.aiguille + 18) % 12 - 6) * .12;
    for (const [a, l, w] of [[0, 122, 7], [etat.aiguille / 12, 82, 10]]) { const t = a * 6.283, u = [Math.sin(t), -Math.cos(t)], n = [-u[1], u[0]], R = (s, v) => [P.x + u[0] * s + n[0] * v, 380 + u[1] * s + n[1] * v]; forme([R(-24, -w * .6), R(-24, w * .6), R(l * .6, w), R(l, 0), R(l * .6, -w)], '#2a1d26'); }
    objet('piece0', P.x, 380, { s: .8 });
  }
  [...(o ? (M.porte === 'ordre' ? etat.reponse : 'bvr') : etat.pose)].forEach((p, i) => objet(NOMS[p], P.pose[i][0], P.pose[i][1], { s: P.t || .66 }));
}

function dessiner(dt) {
  // caméra
  const L = M.largeur, P = choses.porte[0], but = mode === 'accueil' ? (choses.relais[etat.relais].x < 400 ? 0 : borne(j.x - W * .72, 0, L - W)) : mode === 'enigme' ? borne(P.x - W * (W > 1300 ? .70 : .60), 0, L - W) : borne(j.x - W * .42 + j.sens * W * .07, 0, L - W);
  cam += (but - cam) * Math.min(1, dt * (Math.abs(but - cam) > W ? 60 : 4)); cam = borne(cam, 0, L - W);
  for (const p of M.plans) if (p.par < 1) bande(p);
  if (M.geant) teteDuGeant();
  for (const m of visibles(cam, cam + W)) { const im = m.vue || m.sol; if (im) { const a = (m.i * M.morceau - cam) * k, x = Math.round(a); c.drawImage(im, x, 0, Math.round(a + im.width * k) - x, toile.height); } }
  if (etat.vu) for (const v of choses.visage) for (const s of [-1, 1]) oeil(v.x + s * v.ecart, v.y, ouvertureYeux(), 1.15);
  ouvrage();
  for (const f of choses.flamme) if (voit(f.x)) flamme(f.x, f.y, f.t);
  for (const t of touffes) if (voit(t.x, 90)) objet('touffe' + t.i, t.x, t.y, { s: t.s, pli: calme ? 0 : Math.sin(temps * 1.3 + t.x * .012) * .10 + Math.max(0, 1 - Math.abs(t.x - j.x) / 70) * .22 * Math.sign(t.x - j.x) });
  choses.relais.forEach((r, i) => { if (voit(r.x)) { objet('bougeoir', r.x, r.y); if (i <= etat.relais) flamme(r.x + 1, r.y - 62, .42); } });
  for (const o of choses.echelle) if (!o.peinte && voit(o.x)) { const h = OBJETS.echelle[3] / DENSITE, t = (o.bas - o.haut + 36) / h; objet('echelle', o.x, o.bas + 6, { sx: 1, sy: t }); }
  for (const m of M.mobiles) if (voit(m.x)) {
    if (m.fil) { c.strokeStyle = '#2a1d26'; c.lineWidth = 3 * k; for (const d of [-13, 13]) { c.beginPath(); c.moveTo((m.x - cam) * k, 0); c.lineTo((m.x + d - cam) * k, (m.y + 6) * k); c.stroke(); } }
    const v = m.pese && !m.parti && !calme ? Math.sin(temps * 50) * m.pese * 4 : 0; objet(m.sorte, m.x + v, m.y - 3, { r: m.parti ? m.parti * .9 : 0, s: m.s });
  }
  for (const m of choses.rebond) if (voit(m.x)) { const p = Math.sin(m.p * 9) * m.p * .22; objet(m.sorte || 'champignon', m.x, m.y, { sx: 1 + p, sy: 1 - p }); }
  for (const o of choses.coffre) if (voit(o.x)) objet(o.ouvert ? 'coffreO' : 'coffre', o.x, o.y);
  for (const b of etat.casse) if (!voit(b.x)) continue; else if (!b.casse) objet(b.sorte, b.x, b.y); else if (b.casse < 3) objet('debris', b.x, b.y, { a: Math.min(1, 3 - b.casse) });
  for (const p of etat.objets) {
    const f = calme ? 0 : Math.sin(temps * 2.4 + p.x * .01) * 6;
    if (!voit(p.x, 80)) continue;
    if (p.quoi === 'piece') objet('piece' + [0, 1, 2, 3, 2, 1][Math.floor(temps * 7 + p.d) % 6], p.x, p.y + f * .5);
    else if (p.quoi === 'cle') { const b = calme ? 0 : Math.sin(temps * 1.7) * .10; if (p.fil) { c.strokeStyle = '#3a2f30'; c.lineWidth = 2.4 * k; c.beginPath(); c.moveTo((p.x - cam) * k, p.fil * k); c.lineTo((p.x - Math.sin(b) * 60 - cam) * k, (p.y - 28) * k); c.stroke(); } objet('cle', p.x - Math.sin(b) * 80, p.y, { r: -.72 + b }); }
    else objet(p.quoi, p.x, p.y + 34 + f, { s: p.quoi === 'coeur' ? .8 : 1 });
  }
  for (const g of choses.goutte) if (voit(g.x) && g.d > 0) objet('goutte', g.x, g.ty ?? g.y, { s: .4 + .8 * g.gonfle });
  for (const m of etat.ombres) {
    if (m.mort || !voit(m.x, 200)) continue;
    if (m.genre === 'mite') { objet('mite' + Math.floor(m.d * 9) % 2, m.x, m.y); continue; }
    const y = m.y + 8 - (m.saut || 0), v = m.eveil;
    if (v > 0) { if (v >= 1) ombreAuSol(m.x, m.y, 48 * m.t); const s = (.3 + .7 * v) * m.t; objet('ombre' + Math.floor(m.d * 7) % 4, m.x, y, { a: m.sauf > 0 ? .55 : v, sx: s, sy: s * (1 + Math.min(.3, (m.saut || 0) * .004)) }); }
  }
  if (!j.grimpe) ombreAuSol(j.x, j.y, 50);
  chevalier();
  for (const m of visibles(cam, cam + W)) if (m.avant) { const im = m.avant; c.drawImage(im, (m.i * M.morceau - cam) * k, (H - im.height) * k, im.width * k, im.height * k); }
  particules = particules.filter((p) => (p.t += dt) < p.vie);
  c.lineCap = 'round';
  for (const p of particules) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const r = 1 - p.t / p.vie; c.strokeStyle = p.coul; c.lineWidth = (p.fin || 6) * r * k; c.beginPath(); c.moveTo((p.x - cam) * k, p.y * k); c.lineTo((p.x + Math.cos(p.a) * p.l * r - cam) * k, (p.y + Math.sin(p.a) * p.l * r) * k); c.stroke(); }
  if (!calme && M.feuilles && nuit < .3) for (const f of feuilles) {
    f.t += dt; f.y += 46 * dt; f.x += (Math.sin(f.t * 1.2 + f.p) * 50 - 24) * dt; if (f.y > H) { f.y = -20; f.x = cam + Math.random() * W * 1.2; }
    if (f.x < cam - 60) f.x += Math.max(W + 110, cam - f.x); else if (f.x > cam + W + 60) f.x -= Math.max(W + 110, f.x - cam - W); objet('feuille' + f.i, f.x, f.y, { r: Math.sin(f.t * 1.6 + f.p) * 1.1 });
  }
  for (const p of M.plans) if (p.par >= 1) bande(p);
  nuit += ((dans(choses.sombre) ? 1 : 0) - nuit) * Math.min(1, dt * 1.6); if (nuit > .02) obscurite();
  for (const m of etat.ombres) {                     // les yeux brillent même dans le noir
    if (m.mort || !voit(m.x)) continue; const v = m.eveil, mi = m.genre === 'mite';
    objet('yeux', m.x + m.sens * (mi ? 3 : 9 * v * m.t), mi ? m.y - 1 : m.y + 8 - (m.saut || 0) - 58 * m.t, { sx: mi ? .62 : m.t, sy: Math.sin(m.d * .9 + m.x) > .985 && v ? .15 : mi ? .62 : m.t });
  }
  if (voile > 0) { c.fillStyle = `rgb(28 40 54 / ${Math.min(1, voile)})`; c.fillRect(0, 0, toile.width, toile.height); }
  const b = document.querySelector('[data-t=bas]'), vb = mode === 'jeu' && ((j.sol && j.pont) || !!j.grimpe); if (b.hidden === vb) { b.hidden = !vb; if (!vb) e.bas = false; }
  if (M.geant) peindreSommeil();
}

function planchette(t, l, h, f) { const d = Math.min(3, devicePixelRatio || 1); if (t.width !== Math.round(l * d)) { t.width = Math.round(l * d); t.height = Math.round(h * d); t.style.width = l + 'px'; t.style.height = h + 'px'; } const g = t.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, l, h); f(g); }
function vignette(g, n, x, y, s, a = 1) { const [sx, sy, w, hh] = OBJETS[n], r = s / hh; g.globalAlpha = a; g.drawImage(images.objets, sx, sy, w, hh, x - w * r / 2, y - s / 2, w * r, s); g.globalAlpha = 1; }
function peindreEtat() {
  if (!images.objets) return;
  planchette($('vies'), 126, 40, (g) => [0, 1, 2].forEach((i) => vignette(g, i < etat.vies ? 'coeur' : 'coeur0', 20 + i * 42, 20, 34)));
  planchette($('butin'), etat.cle ? 142 : 104, 40, (g) => { ['bleu', 'vert', 'rouge'].forEach((n, i) => vignette(g, n, 14 + i * 34, 20, 38, etat.cristaux.includes(n) ? 1 : .28)); if (etat.cle) vignette(g, 'cle', 122, 20, 36); });
  $('vies').setAttribute('aria-label', `${etat.vies} cœurs sur 3`); $('butin').setAttribute('aria-label', `${etat.cristaux.length} cristaux sur 3`);
}
/** L'œil du géant, en haut de l'écran : plus il s'ouvre, plus il va se réveiller. */
let dernierOeil = -1;
function peindreSommeil() {
  const o = etat.geant === 'regarde' ? 1 : etat.geant === 'gronde' ? .92 : Math.round(etat.bruit * .8) / 100; if (o === dernierOeil) return; dernierOeil = o;
  planchette($('sommeil'), 66, 40, (g) => {
    g.strokeStyle = '#ece6bd'; g.lineWidth = 3.5; g.lineCap = 'round';
    if (o < .06) { g.beginPath(); g.moveTo(8, 17); g.quadraticCurveTo(33, 31, 58, 17); g.stroke(); for (const [a, b, u, v] of [[17, 24, 13, 30], [33, 27, 33, 34], [49, 24, 53, 30]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(u, v); g.stroke(); } return; }
    g.save(); g.translate(33, 20); g.scale(1, .25 + .75 * o); vignette(g, 'oeil', 0, 0, 34); vignette(g, 'iris', 0, 0, 21); g.restore();
  });
}

// ---------- commandes
function relacher() { for (const n in e) e[n] = false; document.querySelectorAll('.appui').forEach((x) => x.classList.remove('appui')); }
function appuyer(n, v) { if (n === 'epee') { if (v) veutEpee = .15; return; } if (n === 'saut' && v && !e.saut) veutSaut = .13; e[n] = v; }
const CLAVIER = { ArrowLeft: 'gauche', KeyA: 'gauche', ArrowRight: 'droite', KeyD: 'droite', ArrowUp: 'saut', KeyW: 'saut', Space: 'saut', ArrowDown: 'bas', KeyS: 'bas', KeyX: 'epee', KeyJ: 'epee', Enter: 'epee' };
addEventListener('keydown', (v) => { if (v.code === 'Escape' || v.code === 'KeyP') { mode === 'pause' ? reprendre() : pause(); return; } const n = CLAVIER[v.code]; if (!n || mode !== 'jeu') return; v.preventDefault(); if (!v.repeat) appuyer(n, true); });
addEventListener('keyup', (v) => { const n = CLAVIER[v.code]; if (n) appuyer(n, false); });
const doigts = new Map();
function marche(v) {                                  // on peut glisser d'une flèche à l'autre sans lever le doigt
  const r = $('marche').getBoundingClientRect(), d = v.clientX > r.left + r.width / 2; e.gauche = !d; e.droite = d;
  $('marche').children[0].classList.toggle('appui', !d); $('marche').children[1].classList.toggle('appui', d);
}
$('marche').addEventListener('pointerdown', (v) => { v.preventDefault(); $('marche').setPointerCapture(v.pointerId); doigts.set(v.pointerId, 'marche'); marche(v); });
$('marche').addEventListener('pointermove', (v) => { if (doigts.get(v.pointerId) === 'marche') marche(v); });
for (const t of document.querySelectorAll('[data-t]')) {
  t.addEventListener('pointerdown', (v) => { v.preventDefault(); t.setPointerCapture(v.pointerId); doigts.set(v.pointerId, t.dataset.t); t.classList.add('appui'); appuyer(t.dataset.t, true); });
}
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (v) => {
  const d = doigts.get(v.pointerId); if (!d) return; doigts.delete(v.pointerId);
  if (d === 'marche') { e.gauche = e.droite = false; for (const x of $('marche').children) x.classList.remove('appui'); } else { appuyer(d, false); document.querySelector(`[data-t=${d}]`).classList.remove('appui'); }
});
addEventListener('contextmenu', (v) => v.preventDefault());
const touches = (v) => { $('touches').hidden = !v; };

// ---------- écrans
function commencer(suite) {
  sons.demarrer(); sons.ambiance(M.ambiance); sons.ronfler(true); garder('partie', suite || null); nouvelle(suite); mode = 'jeu'; cam = borne(j.x - W * .35, 0, M.largeur - W); relacher(); preparer(j.x);
  for (const n of ['accueil', 'fin', 'arret']) $(n).hidden = true; $('etat').hidden = false; $('sommeil').hidden = !M.geant; dernierOeil = -1; touches(true); if (!suite) dire(M.intro, 4);
}
let avant = 'jeu';
function pause() { if (mode !== 'jeu' && mode !== 'enigme') return; avant = mode; mode = 'pause'; relacher(); $('ou').textContent = `${M.nom}, ${Math.round(j.x / M.largeur * 100)} % du chemin`; $('arret').hidden = false; sons.dormir(true); $('reprendre').focus({ preventScroll: true }); }
function reprendre() { mode = avant; $('arret').hidden = true; sons.dormir(false); }
let muet = false;
$('jouer').onclick = () => commencer(retrouver('partie')); $('debut').onclick = $('rejouer').onclick = $('recommencer').onclick = () => commencer();
$('pause').onclick = pause; $('reprendre').onclick = reprendre;
$('son').onclick = () => { muet = !muet; sons.couper(muet); $('son').textContent = muet ? 'Remettre le son' : 'Couper le son'; };
for (const n of ['autre', 'niveaux']) $(n).onclick = () => { sons.dormir(true); accueil(M.id); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('resize', mesurer);

/** Écran d'accueil : le niveau choisi est peint derrière. */
async function accueil(id) {
  const N = NIVEAUX.find((n) => n.id === id) || NIVEAUX[0]; mode = 'charge'; relacher(); touches(false);
  for (const n of ['fin', 'arret', 'etat', 'jouer', 'debut']) $(n).hidden = true; for (const n of ['accueil', 'chargement']) $(n).hidden = false; $('parole').hidden = true;
  $('nom').textContent = document.title = N.nom; try { localStorage.setItem('chevalier-niveau', N.id); } catch { /* stockage refusé */ }
  for (const b of $('lesquels').children) b.setAttribute('aria-pressed', b.dataset.id === N.id);
  let ou = 0; try { const p = JSON.parse(localStorage.getItem(`chevalier-${N.id}-partie`)); ou = p?.relais || 0; } catch { /* rien de gardé */ }
  try { if (!await charger(N, ou ? ou * 3000 : 0, (p) => { $('chargement').textContent = `On prépare les couleurs… ${Math.round(p * 100)} %`; })) return; }
  catch (x) { $('chargement').textContent = `Une image n’a pas pu être chargée (${x.message}). Vérifiez la connexion, puis rechargez la page.`; return; }
  const partie = retrouver('partie'); touffes = [];
  const r = (n) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
  if (M.herbe) for (let x = 20, i = 0; x < M.largeur; x += 40 + r(i) * 110, i++) { const s = surface(x, 100, 1000, false); if (s && s.y > 380 && !M.objets.some((o) => (o.q === 'nu' || o.q === 'liquide') && x > o.x - 30 && x < o.x1 + 30) && surface(x - 26, s.y - 14, s.y + 14, false) && surface(x + 26, s.y - 14, s.y + 14, false)) touffes.push({ x, y: s.y + 5, i: Math.floor(r(i + 9) * 5), s: .6 + r(i + 5) * .5 }); }
  feuilles = Array.from({ length: 12 }, (_, i) => ({ x: r(i) * 1900, y: r(i + 20) * H, t: 0, p: i, i: i % 3 }));
  for (const t of document.querySelectorAll('#touches canvas')) { const [x, y, w, h] = OBJETS[t.dataset.i]; t.width = w; t.height = h; t.getContext('2d').drawImage(images.objets, x, y, w, h, 0, 0, w, h); }
  nouvelle(partie); mesurer(); cam = 0; mode = 'accueil'; if (!etat.relais) { j.x = W > 1300 ? W * .72 : N.vue; j.sens = -1; } else cam = borne(j.x - W * .72, 0, M.largeur - W); j.y = solSous(j.x, etat.relais ? j.y - 60 : -50, true); preparer(j.x);
  $('chargement').hidden = true; $('jouer').hidden = false; $('jouer').textContent = partie ? 'Reprendre au bougeoir' : N.entrer; $('debut').hidden = !partie;
  $('aide').textContent = matchMedia('(pointer: coarse)').matches ? (innerHeight > innerWidth ? 'Le jeu est plus beau avec le téléphone couché.' : '') : 'Flèches pour courir, Espace pour sauter, X pour l’épée, bas pour descendre.';
  if (!boucle.lance) { boucle.lance = true; requestAnimationFrame(boucle); }
}
$('lesquels').replaceChildren(...NIVEAUX.map((n) => { const b = document.createElement('button'), i = new Image(); i.src = `images/${n.id}/vignette.webp`; i.alt = ''; b.dataset.id = n.id; b.append(i, n.nom); b.onclick = () => { if (M?.id !== n.id || mode !== 'accueil') accueil(n.id); }; return b; }));

let avantT = 0, reste = 0, garde = 0;
function boucle(t) {
  requestAnimationFrame(boucle); const dt = Math.min(.05, (t - avantT) / 1000 || 0); avantT = t; if (mode === 'pause' || mode === 'charge') return;
  if (t - garde > 250) { garde = t; preparer(j.x); }
  if (pret(j.x)) avancer(dt); else if (mode === 'jeu') { $('parole').hidden = false; $('parole').textContent = 'La suite est en train de sécher…'; ditJusqua = 0; }
  dessiner(dt);
  lent = dt > .024 ? lent + 1 : Math.max(0, lent - 1);                 // appareil lent : on dessine moins fin
  if (lent > 50 && finesse > 560) { finesse *= .78; lent = 0; mesurer(); }
}
function avancer(dt) { reste += dt; while (reste >= 1 / 120) { pasDeJeu(1 / 120); reste -= 1 / 120; } }

Promise.all([document.fonts.load('700 40px Almendra'), document.fonts.load('400 20px Almendra')]).finally(() => {
  let id = null; try { id = localStorage.getItem('chevalier-niveau'); } catch { /* stockage refusé */ } accueil(new URLSearchParams(location.search).get('niveau') || id);
});

// Pour les essais automatiques (outils/chevalier/essais).
globalThis.essai = { get j() { return j; }, get etat() { return etat; }, get mode() { return mode; }, get M() { return M; }, get choses() { return choses; }, get W() { return W; }, get temps() { return temps; }, set temps(v) { temps = v; }, set cam(v) { cam = v; }, e, appuyer, avancer, pas: pasDeJeu, dessiner, surface, plein, preparer, commencer, bruit, accueil };

import { DENSITE, CHEVALIER as C, OBJETS } from './sprites.js';
import { SOL } from './niveau1-sol.js';
import { PLANS } from './niveau1-plans.js';
import { NIVEAU as N } from './niveau1.js';
import * as sons from './sons.js';

const $ = (i) => document.getElementById(i);
const toile = $('vue'), c = toile.getContext('2d', { alpha: false });
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const H = 1080, L = SOL.largeur, PAS = SOL.pas;
const NOMS = { b: 'bleu', v: 'vert', r: 'rouge' };

// ---------- images
const images = {}, aCharger = ['chevalier', 'objets', 'foret-ciel', 'foret-racines', 'foret-ronces-0', 'foret-ronces-1'];
for (let i = 0; i < Math.ceil(L / 1240); i++) aCharger.push('foret-sol-' + i);
for (const p of PLANS) for (let i = 0; i < p.n; i++) aCharger.push(`foret-${p.nom}-${i}`);
let faits = 0;
const charge = (n) => new Promise((ok, non) => {
  const i = new Image();
  i.onload = () => { images[n] = i; faits++; $('chargement').textContent = `On prépare les couleurs… ${Math.round(faits / aCharger.length * 100)} %`; ok(); };
  i.onerror = () => non(new Error(n));
  i.src = `images/${n}.webp`;
});

// ---------- terrain
const grille = [];                                   // par colonne : [haut, bas, haut, bas…] en unités
for (const col of SOL.cols) grille.push(col.map((v) => v * PAS));
function plein(x, y) {
  const col = grille[Math.floor(x / PAS)]; if (!col) return x < 0 || x > L;
  for (let i = 0; i < col.length; i += 2) if (y >= col[i] && y < (col[i + 1] ?? H + 400)) return true;
  return false;
}
/** Premier sol sous x entre y0 et y1 ; les ponts se traversent par-dessous. */
function surface(x, y0, y1, ponts = true) {
  let m = null; const col = grille[Math.floor(x / PAS)];
  if (col) for (let i = 0; i < col.length; i += 2) if (col[i] >= y0 && col[i] <= y1) { m = { y: col[i], pont: false }; break; }
  if (ponts) for (const p of SOL.ponts) {
    const k = (x - p.x) / 8; if (k < 0 || k >= p.y.length - 1) continue;
    const y = p.y[k | 0] + (p.y[(k | 0) + 1] - p.y[k | 0]) * (k % 1);
    if (y >= y0 && y <= y1 && (!m || y < m.y)) m = { y, pont: true };
  }
  return m;
}
const solSous = (x, y = -50) => surface(x, y, H + 200)?.y ?? H;

// ---------- partie
let j, etat, cam = 0, temps = 0, mode = 'accueil', particules = [], feuilles = [], touffes = [];
const e = { gauche: false, droite: false, saut: false, bas: false };
let veutSaut = 0, veutEpee = 0, passe = 0;

function nouvelle() {
  j = { x: N.depart, y: 0, vx: 0, vy: 0, sens: 1, sol: true, pont: false, air: 0, coup: 0, repos: 0, mal: 0, sauf: 0, grimpe: false, phase: 0, ecrase: 0, surX: N.depart, surY: 0, bond: false, fini: 0 };
  j.y = solSous(j.x); j.surY = j.y;
  const [texte, ordre] = N.enigmes[Math.floor(Math.random() * N.enigmes.length)];
  etat = {
    vies: 3, pieces: 0, cle: false, coffre: 0, cristaux: [], relais: N.depart, temps: 0, texte, ordre, pose: '', ouverte: 0, recule: false, chutes: 0,
    objets: [
      ...N.cristaux.map((o) => ({ quoi: o.nom, cristal: true, x: o.x, y: solSous(o.x, o.sousY) - 46 })),
      { quoi: 'cle', x: N.cle.x, y: N.cle.y + 34, fil: N.cle.y - 56 },
      ...N.pieces.map(([x, y], i) => ({ quoi: 'piece', x, y, d: i })),
    ],
    ombres: N.ombres.map((o, i) => ({ ...o, y: solSous(o.x, o.sousY), sens: i % 2 ? 1 : -1, vy: 0, eveil: o.dort ? 0 : 1, d: i * .7, sousY: o.sousY ?? -50 })),
    casse: N.casse.map((o) => ({ ...o, y: solSous(o.x) + 6, casse: 0 })),
    champignons: N.champignons.map((o) => ({ ...o, y: solSous(o.x, o.sousY) + 6, p: 0 })),
    coffreY: solSous(N.coffre.x, N.coffre.sousY) + 6,
  };
  particules = []; ditJusqua = 0; $('parole').hidden = true; $('porte').hidden = true; peindreEtat();
}

let ditJusqua = 0;
function dire(t, d = 3.4) { const p = $('parole'); if (p.textContent !== t || p.hidden) p.textContent = t; p.hidden = false; p.classList.toggle('dessous', j.y < 760); ditJusqua = temps + d; }

function eclats(x, y, n, coul, v = 260, g = 700) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); particules.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .4, a, l: 10 + Math.random() * 18, vie: .35 + Math.random() * .4, t: 0, coul: coul[i % coul.length], g }); }
}

function blesser(sens, chute) {
  if (j.sauf > 0 && !chute) return;
  etat.vies--; j.sauf = 1.5; j.mal = .4; j.coup = 0; j.grimpe = false; sons.jouer('mal'); peindreEtat();
  if (etat.vies <= 0) { etat.vies = 3; peindreEtat(); voile = 1; j.x = etat.relais; j.y = solSous(j.x); j.vx = j.vy = 0; j.mal = 0; dire('Le chevalier reprend son souffle un peu plus tôt.'); return; }
  if (chute) { voile = .8; j.x = j.surX; j.y = j.surY; j.vx = j.vy = 0; j.mal = 0; etat.chutes++; } else { j.vx = sens * 420; j.vy = -420; j.sol = false; }
}
let voile = 0;

const DEMI = 24, TAILLE = 138;
function murA(x, y) { for (let h = 30; h <= TAILLE; h += 12) if (plein(x, y - h)) return true; return false; }

function pasDeJeu(dt) {
  temps += dt; if (mode === 'jeu') etat.temps += dt;
  if (!$('parole').hidden && temps > ditJusqua) $('parole').hidden = true;
  voile = Math.max(0, voile - dt * 1.6);
  const actif = mode === 'jeu' && !j.fini;
  let dir = actif && j.mal <= 0 ? (e.droite ? 1 : 0) - (e.gauche ? 1 : 0) : 0;
  if (j.fini) dir = j.x < N.porte.x ? 1 : 0;
  veutSaut -= dt; veutEpee -= dt; passe -= dt; j.sauf -= dt; j.mal -= dt; j.repos -= dt; j.ecrase = Math.max(0, j.ecrase - dt * 5);

  // échelle
  const surEchelle = Math.abs(j.x - N.echelle.x) < 46;
  const hautEch = surface(N.echelle.x, 300, 900).y;
  if (actif && !j.grimpe && surEchelle) {
    if (j.y > hautEch + 30 && j.y <= N.echelle.bas + 12 && e.saut && veutSaut > 0) { j.grimpe = true; veutSaut = 0; }
    if (j.sol && j.pont && e.bas) { j.grimpe = true; j.y = hautEch + 34; }
  }
  if (j.grimpe) {
    const v = e.saut ? -250 : e.bas ? 280 : 0; j.vx = 0; j.vy = 0; j.sol = false; j.x += (N.echelle.x - 4 - j.x) * Math.min(1, dt * 14); j.y += v * dt; j.phase += Math.abs(v) * dt * .02;
    if (j.y <= hautEch) { j.y = hautEch; j.grimpe = false; j.sol = true; j.pont = true; veutSaut = 0; }
    else if (j.y >= N.echelle.bas) { j.y = N.echelle.bas; j.grimpe = false; j.sol = true; }
    else if (dir) { j.grimpe = false; j.vx = dir * 260; j.vy = -120; passe = .1; j.sens = dir; }
    objets(dt); monstres(dt); return;
  }

  // course
  const cible = dir * (j.coup > 0 && j.sol ? 150 : 400), acc = j.sol ? 3000 : 2000;
  j.vx += Math.max(-acc * dt, Math.min(acc * dt, cible - j.vx));
  if (dir && j.coup <= 0) j.sens = dir;
  let nx = Math.max(30, Math.min(L - 40, j.x + j.vx * dt));
  if (!etat.ouverte && nx > N.porte.bloque) { nx = N.porte.bloque; j.vx = Math.min(0, j.vx); }
  const s = Math.sign(nx - j.x);
  if (s && murA(nx + s * DEMI, j.y)) { nx = j.x; j.vx = 0; }
  j.x = nx;

  // saut
  j.air = j.sol ? 0 : j.air + dt;
  if (actif && j.sol && j.pont && e.bas && !surEchelle) { passe = .28; j.sol = false; j.y += 8; j.air = 1; }
  if (actif && veutSaut > 0 && (j.sol || j.air < .1) && j.mal <= 0) { j.vy = -930; j.sol = false; j.air = 1; veutSaut = 0; j.bond = false; sons.jouer('saut'); }
  if (!j.sol) {
    if (j.vy < -330 && !e.saut && !j.bond) j.vy += 3600 * dt;        // saut court si l'on relâche
    j.vy = Math.min(1100, j.vy + 2300 * dt);
    const y0 = j.y; j.y += j.vy * dt;
    if (j.vy < 0) { if (plein(j.x, j.y - TAILLE)) { j.vy = 0; j.y = y0; } }
    else {
      if (actif) for (const m of etat.champignons) if (Math.abs(j.x - m.x) < 82 && y0 <= m.y - 66 && j.y >= m.y - 72) { j.vy = -1330; j.bond = true; m.p = 1; j.y = m.y - 74; sons.jouer('champi'); }
      if (j.vy > 0) {
        let t = null;
        for (const d of [0, -14, 14]) { t = surface(j.x + d, y0 - 4, j.y, passe <= 0); if (t) break; }
        if (t) { j.y = t.y; j.sol = true; j.pont = t.pont; if (j.vy > 500) { j.ecrase = 1; sons.jouer('sol'); } j.vy = 0; j.bond = false; }
      }
    }
  } else {
    let t = surface(j.x, j.y - 24, j.y + 24, passe <= 0);
    if (!t) for (const d of [-14, 14]) t ||= surface(j.x + d, j.y - 14, j.y + 14, passe <= 0);
    if (t) { j.y = t.y; j.pont = t.pont; } else { j.sol = false; j.vy = 0; }
    if (j.sol && !j.pont && surface(j.x - 60, j.y - 40, j.y + 40, false) && surface(j.x + 60, j.y - 40, j.y + 40, false)) { j.surX = j.x; j.surY = j.y; }
  }
  if (j.y > N.ravins + 40 && actif) blesser(0, true);
  for (const r of N.relais) if (j.x > r && r > etat.relais && j.y < 740) etat.relais = r;   // pas depuis la grotte

  const av = j.phase; j.phase += Math.abs(j.vx) * dt * .0245;
  if (j.sol && Math.abs(j.vx) > 80 && Math.floor(av / 5) !== Math.floor(j.phase / 5)) { sons.jouer('pas'); if (!calme) particules.push({ x: j.x - j.sens * 14, y: j.y - 4, vx: -j.vx * .2, vy: -70, a: Math.random() * 3, l: 9, vie: .3, t: 0, coul: '#94a744', g: 500 }); }

  // épée
  if (j.coup > 0) {
    j.coup -= dt;
    if (j.coup < .27 && j.coup > .10) frapper();
  } else if (actif && veutEpee > 0 && j.repos <= 0 && j.mal <= 0) { j.coup = .34; j.repos = .40; veutEpee = 0; sons.jouer('epee'); }

  if (actif) { objets(dt); lieux(); } else if (j.fini) finir(dt);
  monstres(dt);
}

function frapper() {
  const px = j.x + j.sens * 74, py = j.y - 74;
  for (const o of etat.ombres) if (!o.mort && Math.abs(o.x - px) < 92 && Math.abs(o.y - 48 - py) < 96) vaincre(o);
  for (const o of etat.casse) if (!o.casse && Math.abs(o.x - px) < 88 && Math.abs(o.y - 48 - py) < 96) {
    o.casse = .01; sons.jouer('casse'); eclats(o.x, o.y - 46, 12, ['#6b4b3e', '#936a49', '#453438'], 300);
    if (o.coeur && etat.vies < 3) { etat.objets.push({ quoi: 'coeur', x: o.x, y: o.y - 60 }); } else { etat.objets.push({ quoi: 'piece', x: o.x - 22, y: o.y - 54, d: 0 }, { quoi: 'piece', x: o.x + 22, y: o.y - 54, d: 2 }); }
  }
}
function vaincre(o) { o.mort = true; sons.jouer('touche'); eclats(o.x, o.y - 48, calme ? 8 : 26, ['#1b1c2a', '#2c3340', '#40505a'], 340, 300); }

function monstres(dt) {
  for (const o of etat.ombres) {
    if (o.mort) continue;
    o.d += dt; const dx = j.x - o.x, proche = Math.abs(dx) < 330 && Math.abs(j.y - o.y) < 130;
    if (!o.eveil) { if (proche) o.eveil = .01; continue; }
    if (o.eveil < 1) { o.eveil = Math.min(1, o.eveil + dt * 1.8); continue; }
    const vite = proche && mode === 'jeu' ? 150 : 72; if (proche && Math.abs(dx) > 20) o.sens = Math.sign(dx);
    const nx = o.x + o.sens * vite * dt; if (nx < o.de || nx > o.a) { if (!proche) o.sens *= -1; } else o.x = nx;
    o.y = surface(o.x, o.y - 40, o.y + 40, false)?.y ?? o.y; o.saut = Math.abs(Math.sin(o.d * (vite > 100 ? 9 : 5))) * (vite > 100 ? 22 : 10);
    if (mode !== 'jeu' || j.fini) continue;
    if (Math.abs(dx) < 56 && j.y > o.y - 92 - o.saut && j.y - TAILLE < o.y) {
      if (j.vy > 120 && j.y < o.y - 34) { vaincre(o); j.vy = e.saut ? -860 : -560; j.sol = false; j.bond = true; } else blesser(Math.sign(dx) || 1);
    }
  }
  for (const m of etat.champignons) m.p = Math.max(0, m.p - dt * 2.4);
  for (const o of etat.casse) if (o.casse) o.casse += dt;
}

function objets() {
  etat.objets = etat.objets.filter((o) => {
    if (Math.abs(o.x - j.x) > 52 || Math.abs(o.y - (j.y - 70)) > 100) return true;
    if (o.quoi === 'piece') { etat.pieces++; sons.jouer('piece'); eclats(o.x, o.y, 5, ['#e2c65c', '#c08a45'], 130); }
    else if (o.quoi === 'coeur') { etat.vies = Math.min(3, etat.vies + 1); sons.jouer('cle'); }
    else if (o.quoi === 'cle') { etat.cle = true; sons.jouer('cle'); dire(etat.coffre ? '' : 'Une clé. Quelque part, un coffre l’attend.'); }
    else if (o.cristal) { etat.cristaux.push(o.quoi); sons.jouer('cristal'); eclats(o.x, o.y, 14, ['#ece6bd', { bleu: '#6fa8dc', rouge: '#d8605a', vert: '#7fc45a' }[o.quoi]], 240); const r = 3 - etat.cristaux.length; dire(r ? `Le cristal ${o.quoi}. Encore ${r}.` : 'Les trois cristaux sont là. À la porte !'); }
    peindreEtat(); return false;
  });
}

function lieux() {
  // échelle : dit une fois comment descendre, une fois comment monter
  if (j.sol && Math.abs(j.x - N.echelle.x) < 60) {
    if (j.pont && !etat.ditBas) { etat.ditBas = true; dire('Une échelle, juste en dessous. La flèche du bas pour descendre.'); }
    else if (!j.pont && etat.cristaux.length && !etat.ditHaut) { etat.ditHaut = true; dire('Gardez Saut appuyé pour grimper.'); }
  }
  // coffre
  if (!etat.coffre && Math.abs(j.x - N.coffre.x) < 90 && Math.abs(j.y - etat.coffreY) < 80) {
    if (etat.cle) { etat.coffre = 1; etat.cle = false; sons.jouer('casse'); etat.objets.push({ quoi: 'rouge', cristal: true, x: N.coffre.x, y: etat.coffreY - 150 }); peindreEtat(); }
    else dire('Fermé à clé. Quelque chose brille à une branche, sur le tronc couché.');
  }
  // stèle
  if (Math.abs(j.x - N.stele) < 80 && j.sol) dire('« ' + etat.texte + ' »', .4);
  // porte
  const P = N.porte;
  if (j.x < P.approche) etat.recule = false;
  if (!etat.ouverte && j.x > P.approche + 80 && j.sol) {
    if (etat.cristaux.length < 3) {
      const m = Object.values(NOMS).filter((n) => !etat.cristaux.includes(n));
      dire(`La porte attend trois cristaux. Il manque le ${m.join(' et le ')}.`, .4);
    } else if (!etat.recule) ouvrirEnigme();
  }
}

// ---------- énigme de la porte
function ouvrirEnigme() {
  mode = 'enigme'; etat.pose = ''; relacher(); j.vx = 0; $('parole').hidden = true; touches(false);
  $('devinette').textContent = '« ' + etat.texte + ' »';
  $('choix').replaceChildren(...['b', 'v', 'r'].map((k) => {
    const b = document.createElement('button'), t = document.createElement('canvas'); dessinerObjet(t, NOMS[k], 58);
    b.append(t, NOMS[k][0].toUpperCase() + NOMS[k].slice(1)); b.onclick = () => poser(k, b); return b;
  }));
  $('porte').hidden = false; $('porte').classList.remove('non');
}
function poser(k, b) {
  if (etat.pose.includes(k) || etat.ouverte) return;
  etat.pose += k; b.classList.add('pose'); sons.jouer('pose');
  if (etat.pose.length < 3) return;
  if (etat.pose === etat.ordre) { etat.ouverte = .01; $('porte').hidden = true; mode = 'jeu'; j.fini = .01; sons.jouer('porte'); touches(false); }
  else setTimeout(() => {
    sons.jouer('non'); $('porte').classList.remove('non'); void $('porte').offsetWidth; $('porte').classList.add('non'); etat.pose = '';
    $('devinette').textContent = '« ' + etat.texte + ' » Les pierres rejettent cet ordre.';
    for (const x of $('choix').children) x.classList.remove('pose');
  }, 450);
}
$('reculer').onclick = () => { $('porte').hidden = true; mode = 'jeu'; etat.recule = true; etat.pose = ''; touches(true); };

function finir(dt) {
  etat.ouverte = Math.min(1, etat.ouverte + dt * .7); j.fini += dt;
  if (etat.ouverte < 1) { j.vx = 0; j.x = Math.min(j.x, N.porte.bloque); }
  if (j.x >= N.porte.x - 4) { j.vx = 0; j.gagne = (j.gagne || 0) + dt; if (j.gagne > 1.5 && mode === 'jeu') bilan(); }
}
function bilan() {
  mode = 'fin'; const s = Math.round(etat.temps), t = (n) => (n >= 60 ? `${Math.floor(n / 60)} min ${n % 60} s` : `${n} s`); let r = 0;
  try { r = +localStorage.getItem('chevalier-foret-record') || 0; if (!r || s < r) localStorage.setItem('chevalier-foret-record', s); } catch { /* stockage refusé */ }
  $('bilan').textContent = `Traversée en ${t(s)}, avec ${etat.pieces} pièces sur ${N.pieces.length + 2 * N.casse.length}. ` + (!r ? 'Votre premier temps est noté.' : s < r ? `Record battu : l’ancien était de ${t(r)}.` : `Votre record reste ${t(r)}.`);
  $('fin').hidden = false; $('etat').hidden = true; $('rejouer').focus({ preventScroll: true });
}

// ---------- dessin
let W = 1920, k = 1, finesse = H, lent = 0;
function mesurer() {
  const r = $('scene').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, finesse / r.height);
  toile.width = Math.round(r.width * d); toile.height = Math.round(r.height * d); k = toile.height / H; W = toile.width / k;
  if (etat) peindreEtat();
}
function bande(prefixe, x, w, par, s, n) {
  const dx = -cam * par;
  for (let i = 0; i < n; i++) {
    const im = images[prefixe + i]; if (!im) continue;
    const a = dx + i * w / s, b = a + im.width / s; if (b < 0 || a > W) continue;
    const p = Math.round(a * k); c.drawImage(im, p, 0, Math.round(b * k) - p, toile.height);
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
function ombreAuSol(x, y, r) { const s = solSous(x, y - 20); if (s - y > 420) return; const f = 1 - (s - y) / 520; c.fillStyle = `rgb(20 32 32 / ${.36 * f})`; c.beginPath(); c.ellipse((x - cam) * k, (s + 3) * k, r * f * k, r * .15 * f * k, 0, 0, 7); c.fill(); }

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

function dessiner(dt) {
  // caméra
  const but = mode === 'accueil' ? 0 : mode === 'enigme' ? N.porte.x - W * (W > 1300 ? .70 : .60) : Math.max(0, Math.min(L - W, j.x - W * .42 + j.sens * W * .07));
  cam += (but - cam) * Math.min(1, dt * (Math.abs(but - cam) > W ? 60 : 4)); cam = Math.max(0, Math.min(L - W, cam));
  const ciel = images['foret-ciel'], cw = Math.max(W, 2000); c.drawImage(ciel, (W - cw) * .55 * k, 0, cw * k, toile.height);
  for (const p of PLANS.slice(0, 3)) bande(`foret-${p.nom}-`, 0, p.w, p.par, p.s, p.n);
  bande('foret-sol-', 0, 1240, 1, 1, Math.ceil(L / 1240));
  // racines de la porte : elles se retirent vers le linteau
  const o = etat.ouverte, rh = 236 * (1 - o); if (o < 1) c.drawImage(images['foret-racines'], 0, 280 * o, 260, 280 * (1 - o), (5534 - cam) * k, 296 * k, 214 * k, rh * k);
  // cristaux posés dans le linteau
  const pose = etat.ouverte ? etat.ordre : etat.pose; [...pose].forEach((p, i) => objet(NOMS[p], [5560, 5642, 5724][i], [292, 284, 288][i], { s: .66 }));
  for (const t of touffes) if (t.x > cam - 90 && t.x < cam + W + 90) objet('touffe' + t.i, t.x, t.y, { s: t.s, pli: calme ? 0 : Math.sin(temps * 1.3 + t.x * .012) * .10 + Math.max(0, 1 - Math.abs(t.x - j.x) / 70) * .22 * Math.sign(t.x - j.x) });
  objet('echelle', N.echelle.x, N.echelle.bas + 6);
  for (const m of etat.champignons) { const p = Math.sin(m.p * 9) * m.p * .22; objet('champignon', m.x, m.y, { sx: 1 + p, sy: 1 - p }); }
  objet(etat.coffre ? 'coffreO' : 'coffre', N.coffre.x, etat.coffreY);
  for (const b of etat.casse) if (!b.casse) objet(b.quoi, b.x, b.y); else if (b.casse < 3) objet('debris', b.x, b.y, { a: Math.min(1, 3 - b.casse) });
  for (const p of etat.objets) {
    const f = calme ? 0 : Math.sin(temps * 2.4 + p.x * .01) * 6;
    if (p.x < cam - 80 || p.x > cam + W + 80) continue;
    if (p.quoi === 'piece') objet('piece' + [0, 1, 2, 3, 2, 1][Math.floor(temps * 7 + p.d) % 6], p.x, p.y + f * .5);
    else if (p.quoi === 'cle') { const b = calme ? 0 : Math.sin(temps * 1.7) * .10; c.strokeStyle = '#3a2f30'; c.lineWidth = 2.4 * k; c.beginPath(); c.moveTo((p.x - cam) * k, p.fil * k); c.lineTo((p.x - Math.sin(b) * 60 - cam) * k, (p.y - 28) * k); c.stroke(); objet('cle', p.x - Math.sin(b) * 80, p.y, { r: -.72 + b }); }
    else objet(p.quoi, p.x, p.y + 34 + f, { s: p.quoi === 'coeur' ? .8 : 1 });
  }
  for (const m of etat.ombres) {
    if (m.mort || m.x < cam - 120 || m.x > cam + W + 120) continue;
    const y = m.y + 8 - (m.saut || 0), v = m.eveil;
    if (v > 0) { if (v >= 1) ombreAuSol(m.x, m.y, 48); const s = .3 + .7 * v; objet('ombre' + Math.floor(m.d * 7) % 4, m.x, y, { a: v, sx: s, sy: s * (1 + (m.saut || 0) * .004) }); }
    objet('yeux', m.x + m.sens * 9 * v, y - 58, { sx: 1, sy: Math.sin(m.d * .9 + m.x) > .985 && v ? .15 : 1 });
  }
  if (!j.grimpe) ombreAuSol(j.x, j.y, 50);
  chevalier();
  // ronces, éclats, feuilles, premier plan
  for (let i = 0; i < 2; i++) { const im = images['foret-ronces-' + i], a = i * 3100 - cam; if (a < W && a + im.width > 0) c.drawImage(im, a * k, 920 * k, im.width * k, 160 * k); }
  particules = particules.filter((p) => (p.t += dt) < p.vie);
  c.lineCap = 'round';
  for (const p of particules) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const r = 1 - p.t / p.vie; c.strokeStyle = p.coul; c.lineWidth = 6 * r * k; c.beginPath(); c.moveTo((p.x - cam) * k, p.y * k); c.lineTo((p.x + Math.cos(p.a) * p.l * r - cam) * k, (p.y + Math.sin(p.a) * p.l * r) * k); c.stroke(); }
  if (!calme) for (const f of feuilles) {
    f.t += dt; f.y += 46 * dt; f.x += (Math.sin(f.t * 1.2 + f.p) * 50 - 24) * dt; if (f.y > H) { f.y = -20; f.x = cam + Math.random() * W * 1.2; }
    if (f.x < cam - 60) f.x += W + 110; else if (f.x > cam + W + 60) f.x -= W + 110; objet('feuille' + f.i, f.x, f.y, { r: Math.sin(f.t * 1.6 + f.p) * 1.1 });
  }
  const d = PLANS[3]; bande('foret-devant-', 0, d.w, d.par, d.s, d.n);
  if (voile > 0) { c.fillStyle = `rgb(28 48 54 / ${Math.min(1, voile)})`; c.fillRect(0, 0, toile.width, toile.height); }
  const b = document.querySelector('[data-t=bas]'), vb = mode === 'jeu' && ((j.sol && j.pont) || j.grimpe); if (b.hidden === vb) { b.hidden = !vb; if (!vb) e.bas = false; }
}

function peindreEtat() {
  if (!images.objets) return;
  const d = Math.min(3, devicePixelRatio || 1), h = 40, faire = (t, l, liste) => {
    t.width = l * d; t.height = h * d; t.style.width = l + 'px'; t.style.height = h + 'px'; const g = t.getContext('2d'); g.scale(d, d);
    for (const [n, x, s, a] of liste) { const [sx, sy, w, hh] = OBJETS[n], r = s / hh; g.globalAlpha = a; g.drawImage(images.objets, sx, sy, w, hh, x - w * r / 2, h / 2 - s / 2, w * r, s); }
  };
  faire($('vies'), 126, [0, 1, 2].map((i) => [i < etat.vies ? 'coeur' : 'coeur0', 20 + i * 42, 34, 1]));
  faire($('butin'), etat.cle ? 142 : 104, [...['bleu', 'vert', 'rouge'].map((n, i) => [n, 14 + i * 34, 38, etat.cristaux.includes(n) ? 1 : .28]), ...(etat.cle ? [['cle', 122, 36, 1]] : [])]);
  $('vies').setAttribute('aria-label', `${etat.vies} cœurs sur 3`); $('butin').setAttribute('aria-label', `${etat.cristaux.length} cristaux sur 3`);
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
function commencer() { sons.demarrer(); nouvelle(); mode = 'jeu'; cam = 0; relacher(); for (const n of ['accueil', 'fin', 'arret']) $(n).hidden = true; $('etat').hidden = false; touches(true); dire('Trois cristaux ouvrent la porte de pierres, tout au bout de la forêt.', 4.5); }
let avant = 'jeu';
function pause() { if (mode !== 'jeu' && mode !== 'enigme') return; avant = mode; mode = 'pause'; relacher(); $('arret').hidden = false; sons.dormir(true); $('reprendre').focus({ preventScroll: true }); }
function reprendre() { mode = avant; $('arret').hidden = true; sons.dormir(false); }
let muet = false;
$('jouer').onclick = $('rejouer').onclick = commencer; $('pause').onclick = pause; $('reprendre').onclick = reprendre;
$('recommencer').onclick = commencer;
$('son').onclick = () => { muet = !muet; sons.couper(muet); $('son').textContent = muet ? 'Remettre le son' : 'Couper le son'; };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('resize', mesurer);

let avantT = 0, reste = 0;
function boucle(t) {
  requestAnimationFrame(boucle); const dt = Math.min(.05, (t - avantT) / 1000 || 0); avantT = t; if (mode === 'pause') return;
  avancer(dt); dessiner(dt);
  lent = dt > .024 ? lent + 1 : Math.max(0, lent - 1);                 // appareil lent : on dessine moins fin
  if (lent > 50 && finesse > 560) { finesse *= .78; lent = 0; mesurer(); }
}
function avancer(dt) { reste += dt; while (reste >= 1 / 120) { pasDeJeu(1 / 120); reste -= 1 / 120; } }

Promise.all([...aCharger.map(charge), document.fonts.load('700 40px Almendra'), document.fonts.load('400 20px Almendra')]).then(() => {
  const r = (n) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); };
  for (let x = 20, i = 0; x < L; x += 40 + r(i) * 110, i++) { const s = surface(x, 100, 1000); if (s && !s.pont && s.y > 480 && surface(x - 26, s.y - 14, s.y + 14, false) && surface(x + 26, s.y - 14, s.y + 14, false)) touffes.push({ x, y: s.y + 5, i: Math.floor(r(i + 9) * 5), s: .6 + r(i + 5) * .5 }); }
  feuilles = Array.from({ length: 12 }, (_, i) => ({ x: r(i) * 1900, y: r(i + 20) * H, t: 0, p: i, i: i % 3 }));
  for (const t of document.querySelectorAll('#touches canvas')) { const [x, y, w, h] = OBJETS[t.dataset.i]; t.width = w; t.height = h; t.getContext('2d').drawImage(images.objets, x, y, w, h, 0, 0, w, h); }
  nouvelle(); mesurer(); j.x = W > 1300 ? W * .76 : 700; j.y = solSous(j.x); j.sens = -1; $('chargement').hidden = true; $('jouer').hidden = false; $('aide').hidden = false;
  $('aide').textContent = matchMedia('(pointer: coarse)').matches ? (innerHeight > innerWidth ? 'Le jeu est plus beau avec le téléphone couché.' : '') : 'Flèches pour courir, Espace pour sauter, X pour l’épée, bas pour descendre d’un tronc.';
  requestAnimationFrame(boucle);
}).catch((x) => { $('chargement').textContent = `Une image n’a pas pu être chargée (${x.message}). Vérifiez la connexion, puis rechargez la page.`; });

// Pour les essais automatiques (outils/chevalier/essais).
globalThis.essai = { get j() { return j; }, get etat() { return etat; }, get mode() { return mode; }, e, appuyer, avancer, dessiner, surface, commencer, NIVEAU: N };

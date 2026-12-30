// Affichage à plat : jauges, boutons, dialogues, carnet, petite carte. Ne décide d'aucune règle.
import { N, EAU, H, SOL, S, PONT } from './monde.js';
import { ecran } from './scene.js';
import { son } from './sons.js';

export const $ = id => document.getElementById(id);
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };

// ---------- Icônes : dessins de onze carreaux ----------
const TEINTES = { w: '#f1e7cd', o: '#e0702a', j: '#f0ad3a', r: '#cf3f35', v: '#6f8f3a', V: '#a3c25a', s: '#7ff0d0', b: '#8a5c38', B: '#5a3a24', g: '#9aa39e', G: '#5f6b6a', n: '#131c1c' };
const DESSINS = {
  bourg: '...........|.w.......w.|.ww.jjj.ww.|..wjjjjjw..|..jjjjjjj..|.jjBjjjBjj.|jjjjjjjjjjj|.wwwwwwwww.|.wwwBBBwww.|.wwwBBBwww.|.wwwBBBwww.',
  antre: '...ggggg...|..ggggggg..|.gggnnnggg.|.ggnnnnngg.|ggnnnnnnngg|ggnnsnsnngg|ggnnnnnnngg|ggnnnnnnngg|ggnnnnnnngg|ggGGGGGGGgg|gGGGGGGGGGg',
  bourse: '...j...j...|....jjj....|.....B.....|....bbb....|...bbbbb...|..bbbbbbb..|.bbbjjjbbb.|.bbjjbjjbb.|.bbbjjjbbb.|.bbbbbbbbb.|..BBBBBBB..',
  repere: '.....j.....|....jjj....|.....j.....|....ggg....|....gGg....|....ggg....|...ggggg...|...gGgGg...|...ggggg...|..ggggggg..|.GGGGGGGGG.',
  porte: '.w.......w.|.ww.....ww.|..wwwwwww..|..ggggggg..|..gg...gg..|..gg.s.gg..|..gs...sg..|..gg...gg..|..gg...gg..|..gg...gg..|.GGG...GGG.',
  graine: '...........|........vv.|.......vVv.|......bbv..|.....bjjb..|..w.bjjb...|.w..bbbb...|w..w.bb....|..w........|.w.........|...........',
  racines: '....V......|...VvV..V..|....v..VvV.|....b...v..|.b..b..bb..|.bb.bb.b..b|..b..bbb.bb|b.bb..b..b.|bb.b.bb.bb.|.b.bbb..b..|BBBBBBBBBBB',
  fleur: '...........|....ss.....|...ssss....|.ss.ww.ss..|ssswjjwsss.|ssswjjwsss.|.ss.ww.ss..|...ssss....|....ssv.vv.|.....vvvv..|.....v.....',
  pluie: 'o....j...r.|oo..jj..rr.|.o...j...r.|...........|..r...o...j|..rr..oo.jj|...r...o..j|...........|j...r...o..|jj..rr..oo.|.j...r...o.',
  patte: '..w..w..w..|.ww.ww.www.|.ww.ww.ww..|w..........|ww.wwwww.ww|ww.wwwwwwww|...wwwwwww.|..wwwwwwww.|..wwwwwwww.|..www..ww..|...........',
  charge: '...........|w......bb..|.w...bbbbb.|ww..bbbbbbb|..w.bbnbbbb|www.bbbbbww|..w.bbbbwnn|ww..bbbbbbb|.w...bbbbb.|w......bb..|...........',
  ecorce: '.bbbbbbbbb.|.bBbbBbbBb.|.bBbbBbbBb.|.bbbBbbBbb.|.bbbBbbBbb.|.bBbbbBbbb.|..bBbbBbb..|..bbBbbBb..|...bBbbb...|....bbb....|.....b.....',
  secousse: '....bbb....|....bbb....|...bbbbb...|...bbbbb...|....www....|j....n....j|.j..nnn..j.|GGGnnGnnGGG|gGnnGGGnnGg|gnnggGggnng|nngggggggnn',
  griffe: '.........w.|.....w..ww.|.w...w..w..|.w..ww.ww..|ww..w..w...|w..ww.ww...|w..w..w....|w.ww.ww..r.|..w..w..r..|.ww.w..r...|.w.........',
  saut: '....w......|...www.....|..wwwww....|.wwwwwww...|...www.....|...www.....|...www.....|...........|..vVv.vVv..|.vVVVvVVVv.|vvvvvvvvvvv',
  bond: '........oo.|......ooooo|.....ooono.|....oooooo.|...ooooo.oo|..oooo.....|.ooo.oo....|oo.....w...|o...w.....w|..w.....w..|.w.........',
  ombre: '...GGGGG...|..GnnnnnG..|.GnnnnnnnG.|GnnnnnnnnnG|GnssnnnssnG|GnsnnnnnsnG|GnnnnnnnnnG|.GnnnnnnnG.|..GnnnnnG..|...GGGGG...|...........',
  lacere: 'w....w....w|w....w....w|.w....w...w|.w....w...w|.wr...wr..w|..r....r..r|..rr...rr.r|...r....r..|...r....r..|........r..|...........',
  baie: '......vvv..|....vvv....|...v.v.....|..rr..v....|.rrrr.rr...|.rwrrrrrr..|.rrrrrwrr..|..rr.rrrr..|....r.rr...|...rrrr....|....rr.....',
  baton: '.....bbb...|....b.ssb..|....b.ss...|....bb.....|.....b.....|.....b.....|....bb.....|....b......|....b......|...bb......|...b.......',
  masse: '......wggw.|.....wggggw|.....gggGgg|.....ggGGgg|.....wgggGw|.....bwggw.|....bb.w...|...bb......|..bb.......|.bb........|.jj........',
  grande: 'vvvvvvvv...|gggbggbgg..|gGgbgGbgg..|ggsbsgbsg..|gGgbggbGg..|gggbggbgg..|....bb.....|.....bb....|......bb...|.......bb..|........jj.',
  cape: '...jjjjj...|..vvvvvvv..|..vGvvvGv..|.vvGvvvGvv.|.vvGvvvGvv.|.vvGvvvGvv.|vvvGvvvGvvv|vvvGvvvGvvv|vvvGvvvGvvv|v.vv.v.vv.v|...........',
  talisman: '..b.....b..|..b.....b..|...b...b...|....b.b....|.....j.....|...jjjjj...|..jssssjj..|..jswssjj..|..jssssjj..|...jjjjj...|.....j.....',
  besace: '...........|...nnnnn...|..n.....n..|.bbbbbbbbb.|bBbbbbbbbBb|bBBBBjBBBBb|bbbbbjbbbbb|bbbbbbbbbbb|bbbbbbbbbbb|.bbbbbbbbb.|...........',
  galet: '...........|...........|....ggg....|..gggggg...|.ggsssgggg.|.gsgggsggg.|ggsgsgsgggg|.gsgssggGG.|.ggsgggGG..|...GGGG....|...........',
  caravane: '...........|..wwwwww...|.wwwwwwww..|.wrwwrwwr..|.wrwwrwwr..|.bbbbbbbbbb|..bbbbbbb..|..nn...nn..|.njjn.njjn.|..nn...nn..|...........',
  assis: '...........|...bbb.....|..bbbbb....|..bbbb.....|...vv......|..vvvv.....|..vvvvv....|..vvvvbbbb.|..bbbbbbbww|.jjjjjjjjj.|...........',
  esquive: '.......ss..|......sss..|.....sss...|..gggss....|.gg.ggs....|.g...gg....|.g....gg.g.|.gg....ggg.|..gg..gggg.|...ggggg...|...........',
  sang: '.....r.....|.....r.....|....rrr....|....rrr....|...rrrrr...|..rrrrrrr..|..rwrrrrr..|..rwrrrrr..|..rrwrrrr..|...rrrrr...|...........',
  poison: '.....V.....|....V.V....|.....V.....|....nnn....|...nnnnn...|..nnVnnnn..|.nnnnnnVnn.|.nnVnnnnnn.|.nnnnnVnnn.|..nnnnnnn..|...nnnnn...',
  boue: '...........|...BB......|..BbbB.....|...BB...BB.|......BbbB.|..b...BB...|.bbb.......|bbBbbb.bbb.|bBbbbbbbBbb|bbbbBbbbbbb|.bbbbbbbbb.',
  toile: 'w....w....w|.w...w...w.|..w..w..w..|...wwwww...|...w.w.w...|wwwwwwwwwww|...w.w.w...|...wwwww...|..w..w..w..|.w...w...w.|w....w....w',
  flamme: '.....s.....|....ss.....|....sss....|.s..ssss...|.ss.sssss..|.sssswsss..|sssswwwsss.|ssswwwwsss.|.sswwwwss..|..sswwss...|...ssss....',
  peur: '...........|...wwwww...|..wwwwwww..|.wwnnwnnww.|.wwnnwnnww.|.wwwwwwwww.|.wwwnnnwww.|..wwnnnww..|..wwnnnww..|...wwwww...|...........',
  plume: '........gg.|......gggg.|.....gGggg.|....gGggg..|...gGgggg..|...Gggg....|..Ggggg....|..Ggg......|.G.........|.G.........|w..........',
  poing: '...........|..oo.oo....|.ooooooooo.|.ooooooooo.|.oBooBooBo.|.ooooooooo.|ooooooooooo|ooooooooooo|.ooooooooo.|..ooooooo..|...bbbbb...',
  souche: '...........|..v........|.vVv.......|..v........|..bjjjjjb..|.bjbbbbbjb.|.bjbjjjbjb.|.bjbbbbbjb.|.bbjjjjjbb.|.bBbbBbbBb.|bb.bb.bb.bb',
  vent: '...........|.....www...|....w...w..|........w..|wwwwwwww...|...........|wwwwwwwww..|.........w.|.www..w..w.|......ww...|...........',
  tasse: '....w.w....|...w.w.....|....w.w....|...........|.ooooooo...|.ojjjjjooo.|.ooooooo.o.|.ooooooo.o.|.oooooooo..|..ooooo....|.wwwwwww...',
  spore: '.....V.....|..V.....V..|....vvv....|...vVVVv...|V.vVwwVVv.V|..vVwVVVv..|..vVVVVVv..|...vVVVv..V|.V..vvv....|......V....|...V.......',
  givre: '.....s.....|..s..s..s..|...s.s.s...|....sss....|.s..sws..s.|sssswwwssss|.s..sws..s.|....sss....|...s.s.s...|..s..s..s..|.....s.....',
  gland: '.....B.....|.....B.....|...BBBBB...|..BbBbBbB..|.BbBbBbBbB.|..ooooooo..|..ojooooo..|..ojooooo..|...ooooo...|....ooo....|.....b.....',
  cornes: 'w.........w|w.........w|ww.......ww|.w.......w.|.ww.....ww.|.jjw...wjj.|..www.www..|...wwwww...|..bbbbbbb..|..bnbbbnb..|...bbbbb...',
  sabots: '..bb...bb..|..bb...bb..|..bb...bb..|.jjjj.jjjj.|.bbbb.bbbb.|.bbbb.bbbb.|.jjjj.jjjj.|.nnnn.nnnn.|nnnnn.nnnnn|nn.nn.nn.nn|...........',
  poisson: '...........|....ww.....|..ssssss..s|.sssssssss.|ssnsswssss.|sssswssssss|.sssswsss.s|..ssssss..s|....ww.....|...........|...........',
  main: '....w......|....w.w....|..w.w.w.w..|..w.w.w.w..|..wwwwwww..|w.wwwwwww..|wwwwwwwww..|.wwwwwwww..|..wwwwwww..|...wwwww...|...........',
};
const cache = {};
export function icone(nom) {
  if (!cache[nom]) { const c = document.createElement('canvas'); c.width = c.height = 11; const g = c.getContext('2d'); DESSINS[nom].split('|').forEach((l, y) => [...l].forEach((k, x) => { if (TEINTES[k]) { g.fillStyle = TEINTES[k]; g.fillRect(x, y, 1, 1); } })); cache[nom] = c.toDataURL(); }
  return cache[nom];
}

// ---------- Touches : on affiche la lettre réelle du clavier ----------
export const lettres = { KeyQ: 'Q', KeyE: 'E', KeyF: 'F', KeyC: 'C', KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D' };
if (/^fr/i.test(navigator.language)) Object.assign(lettres, { KeyQ: 'A', KeyW: 'Z', KeyA: 'Q' });
navigator.keyboard?.getLayoutMap?.().then(m => { for (const k in lettres) if (m.get(k)) lettres[k] = m.get(k).toUpperCase(); }).catch(() => {});

// ---------- Barre d'actions ----------
const boutons = {};
export function creerActions(liste) {
  $('actions').replaceChildren(...liste.map(a => {
    const b = el('button', `act ${a.classe || ''}`), i = el('img'), t = el('div', 'temps'), s = el('span', 'sec'), k = el('kbd', '', a.touche), n = el('span', 'n'); i.alt = '';
    b.type = 'button'; b.append(i, t, s, k, n); boutons[a.id] = { b, i, t, s, n };
    const lacher = () => { b.classList.remove('appui'); a.fin?.(); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('appui'); a.debut(); }); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, lacher);
    b.addEventListener('click', e => { if (e.detail === 0) { a.debut(); lacher(); } }); b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  }));
}
export function montrerAction(id, { image, nom, reste = 0, total = 1, manque = false, verrou = false, actif = false, nombre = '', cache = false, brille = false }) {
  const o = boutons[id]; if (!o) return; const cle = [image, nom, reste.toFixed(1), manque, verrou, actif, nombre, cache, brille].join(); if (o.cle === cle) return; o.cle = cle;
  o.b.hidden = cache; if (image && o.src !== image) { o.src = image; o.i.src = image; } o.b.setAttribute('aria-label', nom); o.b.title = nom;
  o.t.style.transform = `scaleY(${verrou ? 0 : Math.min(1, reste / total)})`; o.s.textContent = reste > 0.95 ? Math.ceil(reste) : ''; o.n.textContent = nombre;
  o.b.classList.toggle('manque', manque && !verrou); o.b.classList.toggle('verrou', verrou); o.b.classList.toggle('actif', actif); o.b.classList.toggle('brille', brille);
}

// ---------- Jauges ----------
const texte = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const barre = (id, v) => { $(id).style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; };
export function montrerEtat({ nom, visage, forme, pv, pvMax, jauge, nomJauge, xp, points, repos }) {
  $('hud').classList.toggle('repose', !!repos);
  texte('nom', nom); if ($('visage').src !== visage) $('visage').src = visage; $('hud').dataset.forme = forme;
  barre('b-vie', pv / pvMax); texte('t-vie', `${Math.ceil(pv)} / ${pvMax}`); barre('b-jauge', jauge / 100); texte('t-jauge', `${nomJauge} ${Math.floor(jauge)}`); barre('b-xp', xp); $('pastille').hidden = !points;
}
/** Effets en cours : [{ id, icone, nom, texte, bon, reste, n }]. */
const pastilles = new Map();
export function montrerEffets(l) {
  for (const [id, p] of pastilles) if (!l.some(e => e.id === id)) { p.remove(); pastilles.delete(id); }
  for (const e of l) { let p = pastilles.get(e.id); if (!p) { p = el('div', 'effet ' + (e.bon ? 'bon' : e.neutre ? '' : 'mauvais')); const i = el('img'); i.src = icone(e.icone); i.alt = e.nom; p.title = `${e.nom}. ${e.texte}`; p.append(i, el('b'), el('span')); pastilles.set(e.id, p); $('effets')[e.bon ? 'prepend' : 'append'](p); }
    const s = e.reste >= 60 ? `${Math.ceil(e.reste / 60)} min` : `${Math.ceil(e.reste)} s`, n = e.n > 1 ? String(e.n) : ''; if (p.lastChild.textContent !== s) p.lastChild.textContent = s; if (p.children[1].textContent !== n) p.children[1].textContent = n; p.classList.toggle('fin', e.reste < 2); }
}
export function montrerQuete(titre, t) { texte('q-titre', titre); texte('q-texte', t); }
/** Cadre de la cible : gardien, ou bête visée. */
export function montrerCible(b, sort) { const c = $('boss'); c.hidden = !b; if (!b) return; c.classList.toggle('simple', !b.d.boss); texte('boss-nom', b.d.boss ? b.nom : `${b.nom}, niveau ${b.niveau}`); barre('boss-vie', b.pv / b.pvMax); texte('t-boss', `${Math.max(0, Math.ceil(b.pv))} / ${b.pvMax}`); $('boss-sort').hidden = !sort; if (sort) { texte('t-sort', sort); barre('b-sort', b.prep); } }
/** Entrain : points gagnés à chaque coup porté, dépensés par le coup final. */
export function montrerEntrain(n) { const e = $('entrain'); if (e.n === n) return; e.n = n; e.setAttribute('aria-label', `Entrain ${n} sur 5`); [...e.children].forEach((p, i) => p.classList.toggle('la', i < n)); e.classList.toggle('pret', n >= 3); }
/** Le geste en cours : { nom, t, d }. */
export function montrerGeste(g) { const e = $('geste'); e.hidden = !g; if (g) { e.lastElementChild.textContent = g.nom; e.firstElementChild.style.transform = `scaleX(${Math.min(1, g.t / g.d)})`; } }
export function montrerAgir(t) { const b = $('agir'); b.hidden = !t; if (t) { b.lastElementChild.textContent = t; b.firstElementChild.textContent = lettres.KeyF; } }

let minuteur;
export function annoncer(titre, sous = '', duree = 3200) { const a = $('annonce'); a.children[0].textContent = titre; a.children[1].textContent = sous; a.classList.add('la'); clearTimeout(minuteur); minuteur = setTimeout(() => a.classList.remove('la'), duree); }
export function avis(t, bon = false, couleur = '') { const p = el('p', bon ? 'bon' : '', t); p.style.color = couleur; $('avis').append(p); while ($('avis').children.length > 3) $('avis').firstChild.remove(); setTimeout(() => p.remove(), 3200); }

// ---------- Textes au-dessus du monde ----------
const F = $('flottants'), coups = [];
export function chiffre(x, y, z, t, classe = '') { if (coups.length > 26) coups.shift().e.remove(); const e = el('div', 'coup ' + classe, t); F.append(e); coups.push({ e, x: x + (Math.random() - 0.5) * 0.7, y, z, t: 0 }); }
const barres = [], marqueurs = [];
const reserve = (l, i, faire) => l[i] ||= (() => { const e = faire(); F.append(e); return e; })();
export function flotter(dt, betes, signes) {
  for (let i = coups.length - 1; i >= 0; i--) { const c = coups[i]; c.t += dt; if (c.t > 0.9) { c.e.remove(); coups.splice(i, 1); continue; } const [x, y] = ecran(c.x, c.y + c.t * 1.6, c.z); c.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${c.t < 0.1 ? 0.6 + c.t * 5 : 1})`; c.e.style.opacity = c.t > 0.6 ? (0.9 - c.t) / 0.3 : 1; }
  let i = 0;
  for (const b of betes) { if (i > 11) break; const [x, y, ok] = ecran(b.x, b.y + b.haut + 0.45, b.z); if (!ok) continue; const e = reserve(barres, i++, () => { const d = el('div', 'pv'); d.append(el('span'), el('div')); d.lastChild.append(el('i')); d.append(el('p')); d.append(el('em')); d.lastChild.append(el('i')); return d; }); e.hidden = false; e.style.transform = `translate(${x - 30}px,${y - 22}px)`; const t = `${b.nom} ${b.niveau}`; if (e.firstChild.textContent !== t) e.firstChild.textContent = t; e.children[1].firstChild.style.transform = `scaleX(${Math.max(0, b.pv / b.pvMax)})`; e.classList.toggle('aieul', !!b.aieul); if (e.danger !== b.danger) { e.danger = b.danger; e.firstChild.dataset.danger = b.danger ?? ''; } const f = b.icones || ''; if (e.cle !== f) { e.cle = f; e.children[2].replaceChildren(...f.split(' ').filter(Boolean).slice(0, 5).map(k => { const i = el('img'); i.src = icone(k); i.alt = ''; return i; })); } e.lastChild.hidden = !b.incante; if (b.incante) e.lastChild.firstChild.style.transform = `scaleX(${b.prep})`; e.classList.toggle('visee', !!b.visee); }
  for (; i < barres.length; i++) barres[i].hidden = true;
  let j = 0; for (const s of signes) { const [x, y, ok] = ecran(s.x, s.y, s.z); if (!ok) continue; const e = reserve(marqueurs, j++, () => el('div', 'marqueur')); e.hidden = false; if (e.textContent !== s.t) e.textContent = s.t; e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  for (; j < marqueurs.length; j++) marqueurs[j].hidden = true;
}
export function montrerCap(b, dist) {
  const c = $('cap'); c.hidden = !b || dist < 7; if (c.hidden) return;
  let [x, y, ok] = ecran(...b); const l = innerWidth, h = innerHeight, m = 40, bas = h - (document.body.classList.contains('tactile') ? 270 : 120), haut = 190;
  if (!ok) { x = l - x; y = h; } const cx = l / 2, cy = h * 0.5, dx = x - cx, dy = y - cy, k = Math.min(1, (l / 2 - m) / (Math.abs(dx) || 1), dy < 0 ? (cy - Math.min(haut, cy - 30)) / -dy : (Math.max(bas, cy + 30) - cy) / (dy || 1));
  c.style.transform = `translate(${cx + dx * k}px,${cy + dy * k}px) translate(-50%,-50%)`; c.lastElementChild.textContent = `${Math.round(dist)} pas`;
}

// ---------- Cartes ----------
let fondCarte;
export function dessinerFond() {
  const c = fondCarte || (fondCarte = document.createElement('canvas')); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  const T = { [S.HERBE]: [140, 154, 70], [S.CHEMIN]: [205, 170, 112], [S.ROCHE]: [146, 148, 142], [S.SOUSBOIS]: [128, 108, 52], [S.VASE]: [104, 112, 68], [S.SABLE]: [197, 173, 122] };
  for (let i = 0; i < N * N; i++) { const p = PONT[i], e = H[i] < EAU && !p, c = e ? [47, 122, 124] : p ? [138, 98, 64] : T[SOL[i]], d = i > N ? H[i] - H[i - N] : 0, k = e ? 1 : 0.82 + H[i] * 0.02 + Math.max(-0.3, Math.min(0.2, d * 0.12)); im.data.set([c[0] * k, c[1] * k, c[2] * k, 255], i * 4); }
  g.putImageData(im, 0, 0);
}
const point = (g, x, y, c, r) => { g.fillStyle = '#131c1c'; g.fillRect(x - r - 1.5, y - r - 1.5, r * 2 + 3, r * 2 + 3); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); };
/** Le N du nord : toutes les cartes ont le nord en haut. */
function nord(g, x, y, p) { g.save(); g.font = `700 ${p}px Mukta, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = p / 4; g.strokeStyle = '#131c1c'; g.fillStyle = '#f0ad3a'; g.strokeText('N', x, y); g.fillText('N', x, y); g.beginPath(); g.moveTo(x, y + p * 0.12 - p * 1.2); g.lineTo(x + p * 0.28, y - p * 0.76); g.lineTo(x - p * 0.28, y - p * 0.76); g.fill(); g.restore(); }
/** Petite carte, nord en haut. fond : dessine le sol à l'échelle k, héros au centre ; sans lui, c'est la vallée. */
export function dessinerMini(j, but, points, fond) {
  const g = $('mini').getContext('2d'), T = 232, k = fond ? 2.4 : 4; g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#22302f'; g.fillRect(0, 0, T, T);
  g.translate(T / 2, T / 2); if (fond) fond(g, k); else g.drawImage(fondCarte, -j.x * k, -j.z * k, N * k, N * k);
  const pose = (x, z, c, r, bord) => { const X = (x - j.x) * k, Y = (z - j.z) * k, m = Math.max(Math.abs(X), Math.abs(Y)); if (m > 104 && !bord) return; const f = m > 100 ? 100 / m : 1; g.setTransform(1, 0, 0, 1, T / 2, T / 2); point(g, X * f, Y * f, c, r); };
  for (const p of points) pose(p.x, p.z, p.c, p.r || 4); if (but) pose(but[0], but[1], '#f0ad3a', 7, true);
  g.setTransform(1, 0, 0, 1, T / 2, T / 2); g.rotate(Math.PI - j.dir); g.fillStyle = '#131c1c'; g.beginPath(); g.moveTo(0, -14); g.lineTo(11, 11); g.lineTo(-11, 11); g.fill(); g.fillStyle = '#f1e7cd'; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 8); g.lineTo(-7, 8); g.fill();
  g.setTransform(1, 0, 0, 1, 0, 0); nord(g, T / 2, 30, 34);
}
export function grandeCarte(j, but, noms, sortie) {
  const c = el('canvas'); c.id = 'grande'; c.width = c.height = 960; c.setAttribute('aria-label', 'Carte de la vallée'); const g = c.getContext('2d'), k = 6; g.imageSmoothingEnabled = false; g.drawImage(fondCarte, 0, 0, 960, 960); g.textAlign = 'center'; g.lineJoin = 'round';
  for (const [t, x, z] of noms) { g.font = "700 38px 'Grenze Gotisch', serif"; g.strokeStyle = '#131c1c'; g.lineWidth = 7; g.strokeText(t, x * k, z * k); g.fillStyle = '#f1e7cd'; g.fillText(t, x * k, z * k); }
  if (sortie) { const p = 44, i = enImage('porte', () => p), poser = () => { g.imageSmoothingEnabled = false; g.fillStyle = '#131c1c'; g.fillRect(sortie[0] * k - 27, sortie[1] * k - 27, 54, 54); g.drawImage(i, sortie[0] * k - p / 2, sortie[1] * k - p / 2, p, p); }; if (i.complete && i.width) poser(); else i.addEventListener('load', poser, { once: true }); }
  if (but) point(g, but[0] * k, but[1] * k, '#f0ad3a', 11); point(g, j.x * k, j.z * k, '#fff', 9); nord(g, 905, 80, 56); return c;
}

/** Carte d'un grand pays : une image, des noms, des repères. v : { x, z, k } centre et grossissement. toucher(x, z) rend la case touchée. */
const dessins = new Map(); /** Une icône en image, prête à dessiner sur une carte. */
const enImage = (nom, puis) => { let i = dessins.get(nom); if (!i) { i = new Image(); i.src = icone(nom); dessins.set(nom, i); } if (!i.complete) i.addEventListener('load', puis, { once: true }); return i; };
export function carteDuPays(image, L, v, j, noms, lieux, reperes, choisi, toucher) {
  const c = el('canvas'), T = 1080, l = L / v.k, x0 = Math.min(L - l, Math.max(0, v.x - l / 2)), z0 = Math.min(L - l, Math.max(0, v.z - l / 2)), e = T / l, X = x => (x - x0) * e, Z = z => (z - z0) * e; c.id = 'grande'; c.className = 'pays'; c.width = c.height = T; c.setAttribute('aria-label', 'Carte des grandes landes'); const g = c.getContext('2d');
  const peindre = () => {
    const i = image.width / L; g.fillStyle = '#22302f'; g.fillRect(0, 0, T, T); g.imageSmoothingEnabled = v.k < 2; if (image.width) g.drawImage(image, x0 * i, z0 * i, l * i, l * i, 0, 0, T, T); g.textAlign = 'center'; g.lineJoin = 'round';
    const mot = (t, x, z, p, c = '#f1e7cd') => { g.font = `700 ${p}px 'Grenze Gotisch', serif`; g.strokeStyle = '#131c1c'; g.lineWidth = p / 5; const m = g.measureText(t).width / 2 + 14; x = Math.min(T - m, Math.max(m, x)); g.strokeText(t, x, z); g.fillStyle = c; g.fillText(t, x, z); };
    for (const r of [...lieux, ...reperes]) { if (r.icone) { const p = r.p || 44, i = enImage(r.icone, () => peindre()), a = X(r.x) - p / 2, b = Z(r.z) - p / 2; if (i.complete && i.width) { g.imageSmoothingEnabled = false; if (r.pale) g.globalAlpha = 0.62; g.fillStyle = '#131c1c'; g.fillRect(a - 5, b - 5, p + 10, p + 10); g.drawImage(i, a, b, p, p); g.globalAlpha = 1; } if (r.nom && !r.petit) mot(r.nom, X(r.x), b - 14, r.t || 38, r.c); continue; } if (r.signe) { mot(r.signe, X(r.x), Z(r.z) + 18, 58, r.c); continue; } point(g, X(r.x), Z(r.z), r.c, r.r || (r.petit ? 7 : 12)); if (!r.petit) mot(r.nom, X(r.x), Z(r.z) - 24, 42); } for (const n of noms) { mot(n.court, X(n.x), Z(n.z), 46); mot(`niv. ${n.niv[0]} à ${n.niv[1]}`, X(n.x), Z(n.z) + 34, 30); }
    const cinq = 1680 * e; g.fillStyle = '#131c1c'; g.fillRect(24, T - 40, cinq + 8, 16); g.fillStyle = '#f1e7cd'; g.fillRect(28, T - 36, cinq, 8); mot('5 minutes à pied', 28 + cinq / 2, T - 54, 42);
    g.save(); g.translate(X(j.x), Z(j.z)); g.rotate(Math.PI - j.dir); for (const [q, t] of [['#131c1c', 27], ['#fff', 19]]) { g.fillStyle = q; g.beginPath(); g.moveTo(0, -t); g.lineTo(t * 0.75, t * 0.75); g.lineTo(-t * 0.75, t * 0.75); g.fill(); } g.restore();
    nord(g, T - 60, 90, 60);
    if (choisi) { g.lineWidth = 10; g.strokeStyle = '#131c1c'; g.strokeRect(X(choisi.x) - 20, Z(choisi.z) - 20, 40, 40); g.lineWidth = 5; g.strokeStyle = '#f0ad3a'; g.strokeRect(X(choisi.x) - 20, Z(choisi.z) - 20, 40, 40); }
  };
  peindre(); if (!image.complete) image.addEventListener('load', peindre, { once: true }); c.onclick = ev => { const b = c.getBoundingClientRect(); toucher(x0 + (ev.clientX - b.left) / b.width * l, z0 + (ev.clientY - b.top) / b.height * l); }; return c;
}

// ---------- Dialogue ----------
let suiteDialogue = null;
export const enDialogue = () => !$('dialogue').hidden;
/** Affiche une réplique et attend un choix. Rend l'indice choisi. */
export function dire(nom, t, choix = ['Continuer'], image = '') {
  return new Promise(ok => {
    son('parle'); $('d-nom').textContent = nom; $('d-texte').textContent = t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); /* pas de ponctuation seule à la ligne */ $('d-visage').src = image; $('d-visage').hidden = !image; $('dialogue').hidden = false;
    const finir = i => { if (suiteDialogue !== finir) return; suiteDialogue = null; $('dialogue').hidden = true; ok(i); }; suiteDialogue = finir;
    $('d-choix').replaceChildren(...choix.map((c, i) => { const b = el('button', '', c); b.type = 'button'; b.onclick = () => finir(i); return b; })); $('d-choix').firstChild.focus({ focusVisible: false, preventScroll: true }); $('dialogue').scrollTop = 0;
  });
}

// ---------- Carnet ----------
export const carnetOuvert = () => !$('carnet').hidden;
let onglet = 0, pages = [], dessous = null;
export function definirPages(p) { pages = p; $('onglets').replaceChildren(...p.map(([t], i) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('role', 'tab'); b.onclick = () => { son('page'); tourner(i); }; return b; })); }
export function tourner(i = onglet) { onglet = (i + pages.length) % pages.length; const y = $('page').scrollTop; [...$('onglets').children].forEach((b, k) => b.setAttribute('aria-selected', k === onglet)); $('onglets').children[onglet].scrollIntoView({ block: 'nearest', inline: 'nearest' }); $('page').replaceChildren(...pages[onglet][1]()); $('page').scrollTop = i === undefined ? y : 0; }
export function rafraichir() { const y = $('page').scrollTop; $('page').replaceChildren(...pages[onglet][1]()); $('page').scrollTop = y; }
export function ouvrirCarnet(i) { son('page'); $('carnet').hidden = false; tourner(i); $('page').focus(); }
export function fermerCarnet() { $('carnet').hidden = true; if (dessous) { definirPages(dessous); dessous = null; onglet = 0; } }
/** L'étal d'un marchand prend la place du carnet, le temps de l'affaire. */
export function ouvrirEtal(p) { dessous ??= pages; definirPages(p); ouvrirCarnet(0); }
$('fermer').onclick = fermerCarnet;
let gx = null; $('page').addEventListener('pointerdown', e => { gx = [e.clientX, e.clientY]; }); $('page').addEventListener('pointerup', e => { if (gx && Math.abs(e.clientX - gx[0]) > 70 && Math.abs(e.clientY - gx[1]) < 50) tourner(onglet + (e.clientX < gx[0] ? 1 : -1)); gx = null; });
export const h = (t, a = {}, ...enfants) => { const e = document.createElement(t); for (const k in a) if (k in e) e[k] = a[k]; else e.setAttribute(k, a[k]); e.append(...enfants.filter(x => x != null && x !== false)); return e; };

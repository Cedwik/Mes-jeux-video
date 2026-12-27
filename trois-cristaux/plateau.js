// Tirage d'un plateau : une boucle au hasard, deux raccourcis dangereux, et le contenu des cases.
// Les carrefours sont posés sur un quadrillage large (4 x 5) ; les cases entre deux carrefours
// évitent que deux chemins voisins se touchent. Grille finale : 7 colonnes, 9 rangées.
//
// Une case : { c, l, h, type, espece?, axe?, voie, suite: [indices], avant: [indices] }
// Les indices 0 à n-1 forment la boucle (0 = départ) ; les raccourcis viennent après.
// voie : 'tronc' (passage obligé), 'detour' (évité par un raccourci) ou 'raccourci'.

const GC = 4, GL = 5; // carrefours possibles
let hasard = Math.random; // remplacé par un tirage à graine quand il faut le même plateau pour tous
const alea = n => Math.floor(hasard() * n);
const melanger = t => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = alea(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const voisins = n => { const x = n % GC, y = (n / GC) | 0; return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && a < GC && b >= 0 && b < GL).map(([a, b]) => b * GC + a); };

// Boucle simple de la longueur voulue, partant de la rangée du bas.
function boucle(longueur) {
  const depart = (GL - 1) * GC + 1 + alea(2), chemin = [depart], vus = new Set(chemin); let essais = 4000;
  const avancer = () => {
    if (--essais < 0) return false;
    const ici = chemin[chemin.length - 1];
    if (chemin.length === longueur) return voisins(ici).includes(depart);
    for (const v of melanger(voisins(ici))) {
      if (vus.has(v)) continue;
      chemin.push(v); vus.add(v); if (avancer()) return true; chemin.pop(); vus.delete(v);
    }
    return false;
  };
  return avancer() ? chemin : null;
}

// Raccourcis possibles entre deux carrefours de la boucle : direct, ou par un carrefour libre.
function raccourcis(b) {
  const rang = new Map(b.map((n, i) => [n, i])), res = [];
  b.forEach((n, i) => {
    if (i === 0) return;
    const ajouter = (j, via) => { const gagne = 2 * (j - i) - 1 - (via === null ? 1 : 3); if (j > i + 1 && j < b.length && gagne >= 3 && 2 * (j - i) - 1 <= 13) res.push({ i, j, via }); };
    for (const v of voisins(n)) { if (rang.has(v)) ajouter(rang.get(v), null); else for (const w of voisins(v)) if (rang.has(w) && w !== n) ajouter(rang.get(w), v); }
  });
  return res;
}

function essayer() {
  const b = boucle([14, 16][alea(2)]); if (!b) return null;
  const candidats = melanger(raccourcis(b)), r1 = candidats[0]; if (!r1) return null;
  const r2 = candidats.find(r => (r.j < r1.i || r.i > r1.j) && r.via !== r1.via || ((r.j < r1.i || r.i > r1.j) && r.via === null)); if (!r2) return null;
  const pos = n => [2 * (n % GC), 2 * ((n / GC) | 0)], entre = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const cases = [], n = 2 * b.length;
  const poser = ([c, l], voie) => cases.push({ c, l, h: 0, type: '', voie, suite: [], avant: [] }) - 1;
  b.forEach((x, i) => { poser(pos(x), 'tronc'); poser(entre(pos(x), pos(b[(i + 1) % b.length])), 'tronc'); });
  const lier = (x, y) => { cases[x].suite.push(y); cases[y].avant.push(x); };
  for (let i = 0; i < n; i++) lier(i, (i + 1) % n);
  const courts = [r1, r2].sort((x, y) => x.i - y.i).map(({ i, j, via }) => {
    for (let k = 2 * i + 1; k < 2 * j; k++) cases[k].voie = 'detour';
    const A = pos(b[i]), B = pos(b[j]), pts = via === null ? [entre(A, B)] : [entre(A, pos(via)), pos(via), entre(pos(via), B)];
    const ids = pts.map(p => poser(p, 'raccourci')); [2 * i, ...ids].forEach((x, k) => lier(x, [...ids, 2 * j][k]));
    return ids;
  });

  // reliefs : douce ondulation sur la boucle, pente entre les deux bouts d'un raccourci
  const phase = hasard() * 6; for (let i = 0; i < n; i++) cases[i].h = Math.round(1.4 + 1.4 * Math.sin(phase + i * 2 * Math.PI * 3 / n));
  for (const ids of courts) { const a = cases[cases[ids[0]].avant[0]].h, z = cases[cases[ids[ids.length - 1]].suite[0]].h; ids.forEach((x, k) => { cases[x].h = Math.round(a + (z - a) * (k + 1) / (ids.length + 1)); }); }

  // contenu
  const carrefour = x => x.suite.length > 1 || x.avant.length > 1, libre = i => !cases[i].type;
  cases[0].type = 'depart';
  for (const ids of courts) ids.forEach((x, k) => { cases[x].type = ids.length === 3 && k === 1 ? 'coffre' : 'pics'; });
  // boss : passages obligés, répartis sur la boucle, jamais collés à un carrefour ni au départ
  const surs = [...Array(n).keys()].filter(i => i > 3 && i < n - 1 && cases[i].voie === 'tronc' && ![cases[i], cases[i - 1]].some(carrefour));
  const rangs = [0.33, 0.62, 0.92].map(f => surs.reduce((m, i) => (Math.abs(i - f * n) < Math.abs(m - f * n) ? i : m), surs[0]));
  if (surs.length < 3 || rangs[1] - rangs[0] < 4 || rangs[2] - rangs[1] < 4) return null;
  ['golem', 'sorciere', 'dragon'].forEach((e, k) => Object.assign(cases[rangs[k]], { type: 'boss', espece: e }));
  const mettre = (type, liste, ok = () => true) => { const i = melanger(liste).find(x => libre(x) && ok(x)); if (i !== undefined) cases[i].type = type; return i !== undefined; };
  const tout = [...Array(n).keys()].filter(i => !carrefour(cases[i])), detour = tout.filter(i => cases[i].voie === 'detour'), tronc = tout.filter(i => cases[i].voie === 'tronc');
  const seul = t => i => cases[(i + 1) % n].type !== t && cases[(i + n - 1) % n].type !== t;
  // un détour vaut le coup : une stèle dans chacun, et le cœur dans l'un des deux
  for (const { i, j } of [r1, r2]) if (!mettre('stele', detour.filter(x => x > 2 * i && x < 2 * j))) return null;
  mettre('coeur', detour) || mettre('coeur', tout);
  mettre('cle', tout.filter(i => i < n * 0.6)); 
  for (let k = 0; k < 3; k++) mettre('stele', tout, seul('stele'));
  for (let k = courts.filter(x => x.length === 3).length; k < 2; k++) mettre('coffre', tout.filter(i => i > n * 0.35));
  for (let k = 0; k < 3; k++) mettre('pics', tronc.filter(i => i > 1), i => seul('pics')(i) && cases[(i + n - 3) % n].type !== 'ressort');
  for (let k = 0; k < 2; k++) mettre('ressort', tout, i => seul('ressort')(i) && !['pics', 'ressort'].includes(cases[(i + 3) % n].type) && cases[(i + n - 3) % n].type !== 'ressort');
  const droite = i => { const a = cases[(i + n - 1) % n], z = cases[(i + 1) % n]; return a.c === z.c || a.l === z.l; };
  for (let k = 0; k < 2; k++) mettre('pont', tout, i => droite(i) && seul('pont')(i));
  cases.forEach((x, i) => { if (!x.type) x.type = 'piece'; if (x.type === 'pont') x.axe = cases[(i + n - 1) % n].l === x.l ? 'x' : 'z'; });

  // décor : quelques cases vides de la grille
  const pris = new Set(cases.map(x => `${x.c},${x.l}`)), decor = [];
  for (let l = 0; l < 9; l++) for (let c = 0; c < 7; c++) if (!pris.has(`${c},${l}`) && hasard() < 0.45) decor.push([c, l, alea(6), alea(4)]);
  return { n, cases, courts, decor };
}

export function tirerPlateau(source = Math.random) {
  hasard = source;
  for (;;) { const p = essayer(); if (p) return p; }
}

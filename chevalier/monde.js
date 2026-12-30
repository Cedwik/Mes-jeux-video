// Le monde affiché : images, terrain et collisions du niveau en cours.
// Les niveaux sont longs : le terrain est une suite de morceaux, chargés en tâche de fond
// et décodés seulement autour du chevalier pour ménager la mémoire du téléphone.
export const H = 1080, PAS = 4;
export const images = {};                            // images gardées en entier
export let M = null;                                 // niveau en cours : largeur, cols, ponts, objets, plans, réglages
let morceaux = [], tour = 0;

const adresse = (n) => `images/${n}.webp`;
function image(n) { return new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error(n)); i.src = adresse(n); }); }
async function insister(n) { for (let k = 0; ; k++) try { return await image(n); } catch (x) { if (k >= 3) throw x; await new Promise((r) => setTimeout(r, 600 << k)); } }

/** Charge un niveau ; `x` : l'endroit où l'on va jouer d'abord. */
export async function charger(reglages, x, avance) {
  const moi = ++tour, id = reglages.id;
  const [sol, plans] = (await Promise.all([import(`./niveaux/${id}-sol.js`), import(`./niveaux/${id}-plans.js`)])).map((m) => m.default);
  const cols = []; for (const [n, ...c] of sol.cols) { const u = c.map((v) => v * PAS); for (let i = 0; i < n; i++) cols.push(u); }
  const noms = ['chevalier', 'objets', ...(reglages.geant ? [`${id}/geant`] : []), ...(reglages.porte === 'ordre' ? [`${id}/racines`] : [])];
  for (const p of plans) for (let i = 0; i < p.n; i++) noms.push(`${id}/${p.nom}-${i}`);
  const nb = Math.ceil(sol.largeur / sol.morceau), liste = Array.from({ length: nb }, (_, i) => ({ i }));
  const ici = Math.floor(x / sol.morceau), premiers = liste.filter((m) => Math.abs(m.i - ici) < 3);
  let faits = 0; const total = noms.length + premiers.length, un = (p) => p.then((v) => { if (moi === tour) avance(++faits / total); return v; });
  const prendre = async (m) => { m.sol ||= await insister(`${id}/sol-${m.i}`); if (sol.avant?.includes(m.i)) m.avant ||= await insister(`${id}/avant-${m.i}`); };
  await Promise.all([...noms.map((n) => (images[n] ? un(Promise.resolve()) : un(insister(n).then((i) => { images[n] = i; })))), ...premiers.map((m) => un(prendre(m)))]);
  if (moi !== tour) return false;
  for (const m of morceaux) m.vue?.close?.();
  for (const n in images) if (n.includes('/') && !noms.includes(n)) delete images[n];
  morceaux = liste; M = { ...reglages, ...sol, cols, plans, mobiles: [] };
  (async () => { for (const m of [...liste].sort((a, b) => Math.abs(a.i - ici - .4) - Math.abs(b.i - ici - .4))) { if (moi !== tour) return; try { await prendre(m); } catch { m.rate = true; } } })();
  await preparer(x); return true;
}

/** Garde décodés les morceaux proches de x, rend les autres. */
export function preparer(x) {
  const t = M.morceau, a = [];
  for (const m of morceaux) {
    const loin = m.i * t - x;
    if (loin > -3200 && loin < 3800) { if (!m.vue && m.sol && !m.encours && globalThis.createImageBitmap) { m.encours = true; a.push(createImageBitmap(m.sol).then((v) => { m.vue = v; m.encours = false; }, () => { m.encours = false; })); } }
    else if (loin < -4600 || loin > 5200) { m.vue?.close?.(); m.vue = null; }
    if (m.rate && Math.abs(loin) < 5000) { m.rate = false; insister(`${M.id}/sol-${m.i}`).then((v) => { m.sol = v; }, () => { m.rate = true; }); }
  }
  return Promise.all(a);
}
export const pret = (x) => [x - 500, x + 900].every((v) => { const m = morceaux[Math.floor(Math.max(0, Math.min(M.largeur - 1, v)) / M.morceau)]; return !!m.sol; });
export function* visibles(a, b) { for (let i = Math.max(0, Math.floor(a / M.morceau)); i < morceaux.length && i * M.morceau < b; i++) yield morceaux[i]; }

// ---------- terrain
export function plein(x, y) {
  const col = M.cols[Math.floor(x / PAS)]; if (!col) return x < 0 || x > M.largeur;
  for (let i = 0; i < col.length; i += 2) if (y >= col[i] && y < (col[i + 1] ?? H + 400)) return true;
  return false;
}
/** Premier sol sous x entre y0 et y1 ; ponts et plateformes mobiles se traversent par-dessous. */
export function surface(x, y0, y1, ponts = true) {
  let m = null; const col = M.cols[Math.floor(x / PAS)];
  if (col) for (let i = 0; i < col.length; i += 2) if (col[i] >= y0 && col[i] <= y1) { m = { y: col[i], pont: false }; break; }
  if (ponts) {
    for (const p of M.ponts) {
      const k = (x - p.x) / 8; if (k < 0 || k >= p.y.length - 1) continue;
      const y = p.y[k | 0] + (p.y[(k | 0) + 1] - p.y[k | 0]) * (k % 1);
      if (y >= y0 && y <= y1 && (!m || y < m.y)) m = { y, pont: true };
    }
    for (const p of M.mobiles) if (Math.abs(x - p.x) < p.w / 2 && !p.parti && p.y >= y0 && p.y <= y1 && (!m || p.y < m.y)) m = { y: p.y, pont: true, mobile: p };
  }
  return m;
}
export const solSous = (x, y = -50, ponts = false) => surface(x, y, H + 200, ponts)?.y ?? H;

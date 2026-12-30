// Tout ce qui s'affiche en 3D : terrain, plantes, eau, lumière, caméra, particules et marques au sol.
import * as THREE from 'three';
import { Tas, OMBRE, matiere, commun, hasard } from './voxels.js';
import { N, EAU, S, H, SOL, PONT, PONT_BOIS, ZONES, LIEUX, sol, relief, versChemin, obstacle, gene } from './monde.js';
import { DECOR, coeurTronc, coeurFeuillage } from './modeles.js';
import * as Encre from './encre.js';

export const scene = new THREE.Scene();
const CIEL = new THREE.Color('#c9d6c8'), CIEL_MALADE = new THREE.Color('#7d8794'), LUMIERE = new THREE.Color('#ffdca6'), LUMIERE_MALADE = new THREE.Color('#c3cbe0');
scene.background = CIEL.clone(); scene.fog = new THREE.Fog(CIEL.clone(), 34, 84);
/** Tout ce qui n'appartient qu'à la vallée, pour pouvoir la cacher d'un coup. */
export const vallee = new THREE.Group(); scene.add(vallee);
export const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 170);
const ambiance = new THREE.HemisphereLight('#dbe9f2', '#7c6844', 1.5), soleil = new THREE.DirectionalLight(LUMIERE, 2.7);
soleil.castShadow = true; soleil.shadow.camera.left = soleil.shadow.camera.bottom = -26; soleil.shadow.camera.right = soleil.shadow.camera.top = 26; soleil.shadow.camera.near = 1; soleil.shadow.camera.far = 90; soleil.shadow.bias = -0.0008; soleil.shadow.normalBias = 0.05;
scene.add(ambiance, soleil, soleil.target);
ZONES.forEach(([x, z, r], i) => commun.uZones.value[i].set(x, z, r, 0));

export let rendu;
export const vue = { encre: false, angle: 0, pente: 0.68, dist: 17, secousse: 0, qualite: 1, sousTerre: false };
export function demarrerRendu(canvas) {
  rendu = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  reglerQualite(vue.qualite); tailler(); addEventListener('resize', tailler);
}
export function reglerQualite(q) {
  vue.qualite = q; const t = [1024, 1536, 2048][q];
  soleil.shadow.mapSize.set(t, t); soleil.shadow.map?.dispose(); soleil.shadow.map = null; tailler();
}
function tailler() {
  if (!rendu) return; rendu.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][vue.qualite])); rendu.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 52 : 40; camera.updateProjectionMatrix();
}

// ---------- Terrain ----------
const palette = {
  [S.HERBE]: ['#8c9a45', '#a3a24a', '#79904a'], [S.CHEMIN]: ['#b08a58', '#a37d4d', '#bb9765'], [S.ROCHE]: ['#8f918b', '#7f837f', '#9d9c92'],
  [S.SOUSBOIS]: ['#8a7a3e', '#a1733a', '#77803f'], [S.VASE]: ['#6f7648', '#7d7a4c', '#62703f'], [S.SABLE]: ['#c5ad7a', '#b79f6e', '#cdb786'],
  [S.NEIGE]: ['#e6e9e6', '#d8dfe0', '#f1f1ea'], [S.LANDE]: ['#8d7a4a', '#96704f', '#7f8248'], [S.PRE]: ['#9fa84a', '#b0ae52', '#8b9d49'],
  [S.CENDRE]: ['#675a4d', '#75614d', '#594f47'],
};
const T = (c) => new THREE.Color(c);
export const tons = Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, v.map(T)])), terre = [T('#77543a'), T('#6a4a34')], strates = [T('#80827c'), T('#73746f'), T('#8c877a'), T('#686c6c')], fond = T('#5a6a5a');
const h = (x, z) => x < 0 || z < 0 || x >= N || z >= N ? 0 : H[z * N + x];
export const matTerrain = matiere({ GRAIN: 1 });
export function construireTerrain() {
  const P = 20;
  for (let cz = 0; cz < N; cz += P) for (let cx = 0; cx < N; cx += P) {
    const t = new Tas();
    for (let z = cz; z < cz + P; z++) for (let x = cx; x < cx + P; x++) {
      const y = h(x, z), s = SOL[z * N + x], r = relief(x, z, 9, 5), c = (y < EAU ? fond : tons[s][r > 0.6 ? 1 : r < 0.36 ? 2 : 0]);
      const o = (a, b) => { const p = h(x + a, z) > y ? 1 : 0, q = h(x, z + b) > y ? 1 : 0, d = h(x + a, z + b) > y ? 1 : 0; return OMBRE[p && q ? 0 : 3 - p - q - d]; };
      t.face([[x, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z]], [0, 1, 0], c, [o(-1, -1), o(-1, 1), o(1, 1), o(1, -1)]);
      for (const [dx, dz, a, b] of [[1, 0, [1, 1], [1, 0]], [-1, 0, [0, 0], [0, 1]], [0, 1, [0, 1], [1, 1]], [0, -1, [1, 0], [0, 0]]]) {
        const v = h(x + dx, z + dz);
        for (let k = v; k < y; k++) {
          const haut = y - 1 - k, col = s === S.ROCHE || haut > 3 || y > 9 && haut > 0 ? strates[(k + Math.round(r * 2)) % 4] : haut === 0 ? c : terre[k % 2], bas = k === v ? 0.62 : 0.94;
          t.face([[x + a[0], k, z + a[1]], [x + b[0], k, z + b[1]], [x + b[0], k + 1, z + b[1]], [x + a[0], k + 1, z + a[1]]], [dx, 0, dz], col, [bas, bas, 0.94, 0.94]);
        }
      }
    }
    const m = new THREE.Mesh(t.geometrie(), matTerrain); m.receiveShadow = m.castShadow = true; vallee.add(m);
  }
  const e = new Tas(), bleu = T('#2f8583');
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (h(x, z) < EAU) {
    const b = (a, d) => [h(x + a, z), h(x, z + d), h(x + a, z + d)].some(v => v >= EAU) ? 1.5 : 1;
    e.face([[x, 1.62, z], [x, 1.62, z + 1], [x + 1, 1.62, z + 1], [x + 1, 1.62, z]], [0, 1, 0], bleu, [b(-1, -1), b(-1, 1), b(1, 1), b(1, -1)]);
  }
  const eau = new THREE.Mesh(e.geometrie(), matiere({ EAU: 1 }, { transparent: true, opacity: 0.86 })); eau.receiveShadow = true; vallee.add(eau);
  tablier(PONT_BOIS, 4, ['#8a6240', '#79543a', '#9a7049']);
}
/** Dessine un pont posé case par case. Rend le maillage, pour l'animer. */
export function tablier(cases, y, couleurs, racines = false) {
  const g = new THREE.Group(), mat = matiere({ GRAIN: 1 });
  const geo = new THREE.BoxGeometry(1, 1, 1), blanc = new Float32Array(geo.attributes.position.count * 3).fill(1); geo.setAttribute('color', new THREE.BufferAttribute(blanc, 3));
  const n = cases.length * (racines ? 3 : 3), im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); let i = 0;
  for (const [x, z] of cases) for (let k = 0; k < 3; k++) {
    const r = hasard(x, k, z), ep = racines ? 0.3 + r * 0.25 : 0.22;
    m.compose(new THREE.Vector3(x + 0.17 + k * 0.33, y - ep / 2 + (racines ? (r - 0.6) * 0.16 : 0), z + 0.5), q, new THREE.Vector3(0.3, ep, racines ? 1 : 1.02));
    im.setMatrixAt(i, m); im.setColorAt(i++, c.set(couleurs[Math.floor(r * couleurs.length)]));
  }
  im.castShadow = im.receiveShadow = true; g.add(im); vallee.add(g); return { groupe: g, maillage: im, total: n };
}

// ---------- Plantes et bâtisses ----------
export const matDecor = matiere({ TROUE: 1 }), matPlante = matiere({ VENT: 1 });
export const matVif = matiere({ VIF: 1 }), matBrut = matiere({});
const geos = new Map();
export const geoDecor = (nom, v = 0, gros = 1) => { const k = `${nom}${v}/${gros}`; if (!geos.has(k)) { const g = DECOR[nom](v, gros); g.name = nom; geos.set(k, g); } return geos.get(k); };
export function objet(nom, x, z, { v = 0, rot = 0, taille = 1, vif = false, dy = 0, troue = false } = {}) {
  const m = new THREE.Mesh(geoDecor(nom, v), vif ? matVif : troue ? matDecor : matBrut); m.position.set(x, sol(x, z) + dy, z); m.rotation.y = rot; m.scale.setScalar(taille); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}
const T_LOT = 16, lointains = []; // lots de plantes, cachés au-delà d'une distance
export const HUTTES = [[68, 118, 0.9], [66, 130, 1.5], [93, 131, -1.6], [93, 117, -0.9], [80, 138, 3.14]];
export let flamme;
export function semerDecor(reserve) {
  const lots = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), hautY = new THREE.Vector3(0, 1, 0);
  const ajoute = (nom, v, x, z, t, rot, mat, ombre) => { const k = `${nom}|${v}|${x / T_LOT | 0}|${z / T_LOT | 0}`; if (!lots.has(k)) lots.set(k, { nom, v, mat, ombre, l: [] }); lots.get(k).l.push(m.compose(new THREE.Vector3(x, sol(x, z) - 0.02, z), q.setFromAxisAngle(hautY, rot), new THREE.Vector3(t, t, t)).clone()); };
  const loin = (x, z, d) => reserve.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + d) && versChemin(x, z) > 2.2 + d;
  // arbres, sur une grille un peu bousculée
  for (let gz = 0; gz < N; gz += 3) for (let gx = 0; gx < N; gx += 3) {
    const x = gx + 0.5 + hasard(gx, 1, gz) * 2.4, z = gz + 0.5 + hasard(gx, 2, gz) * 2.4, r = hasard(gx, 3, gz), y = sol(x, z), s = SOL[(z | 0) * N + (x | 0)];
    if (y < 3 && s !== S.VASE || y < EAU + 1 || s === S.SABLE || s === S.CHEMIN || !loin(x, z, 0.8) || Math.abs(sol(x + 1, z) - y) + Math.abs(sol(x - 1, z) - y) + Math.abs(sol(x, z + 1) - y) + Math.abs(sol(x, z - 1) - y) > 2) continue;
    const bois = s === S.SOUSBOIS, mont = y > 9, bordure = Math.min(x, z, N - x, N - z) < 14;
    if (r > (bois ? 0.46 : mont ? 0.2 : s === S.VASE ? 0.16 : bordure ? 0.4 : relief(x, z, 14, 8) > 0.56 ? 0.24 : 0.035)) continue;
    const nom = mont ? 'pin' : s === S.VASE ? 'saule' : 'arbre', t = 0.8 + hasard(gx, 4, gz) * 0.5;
    ajoute(nom, nom === 'arbre' ? Math.floor(hasard(gx, 5, gz) * 4) : 0, x, z, t, hasard(gx, 6, gz) * 6.28, matDecor, true); obstacle(x, z, 0.5 * t);
  }
  // petites plantes
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    const i = z * N + x, s = SOL[i], y = H[i], r = hasard(x, 11, z); if (y <= EAU && s !== S.VASE && s !== S.SABLE || y < EAU || PONT[i]) continue;
    const px = x + 0.2 + hasard(x, 12, z) * 0.6, pz = z + 0.2 + hasard(x, 13, z) * 0.6, t = 0.8 + hasard(x, 14, z) * 0.7, rot = r * 60, lande = relief(x, z, 11, 21) > 0.52;
    if (gene(px, pz, 0.1) || Math.hypot(x - LIEUX.village[0], z - LIEUX.village[1]) < 8) continue;
    const nom = s === S.CHEMIN ? (r < 0.02 ? 'caillou' : null) : s === S.ROCHE ? (r < 0.09 ? 'caillou' : r < 0.16 ? 'bruyere' : null) : s === S.SOUSBOIS ? (r < 0.17 ? 'fougere' : r < 0.2 ? 'champi' : r < 0.26 ? 'herbe' : null)
      : s === S.VASE ? (r < 0.16 ? 'roseau' : r < 0.26 ? 'herbe' : null) : s === S.SABLE ? (r < 0.05 ? 'caillou' : r < 0.09 ? 'roseau' : null) : r < (lande ? 0.34 : 0.03) ? 'bruyere' : r < 0.46 ? 'herbe' : r > 0.985 ? 'caillou' : null;
    if (nom) ajoute(nom, 0, px, pz, nom === 'caillou' ? t * 0.8 : t, rot, nom === 'caillou' ? matBrut : matPlante, false);
  }
  for (const { nom, v, mat, ombre, l } of lots.values()) { const im = new THREE.InstancedMesh(geoDecor(nom, v), mat, l.length); l.forEach((a, i) => im.setMatrixAt(i, a)); im.castShadow = ombre; im.receiveShadow = true; im.computeBoundingSphere(); vallee.add(im); lointains.push([im, im.boundingSphere.center, ombre ? 66 : 27]); }
  // village
  HUTTES.forEach(([x, z, rot], i) => { objet('hutte', x, z, { v: i % 2, rot, troue: true }); obstacle(x, z, 3.1); });
  flamme = objet('feu', 80, 124, { vif: true }); objet('foyer', 80, 124); obstacle(80, 124, 1.1);
  objet('enclume', 87.5, 121, { rot: 0.6 }); obstacle(87.5, 121, 0.7); objet('chaudron', 72.5, 122); obstacle(72.5, 122, 0.7);
  for (const [x, z, r] of [[74, 112, 0], [77, 111.5, 0.1], [84.5, 111.5, -0.1], [87.5, 112.5, -0.3]]) objet('boisier', x, z, { rot: r });
  // l'Arbre-cœur
  const [ax, az] = LIEUX.arbre, tronc = new THREE.Mesh(coeurTronc(), matBrut), feuilles = new THREE.Mesh(coeurFeuillage(), matDecor);
  tronc.position.set(ax, 6, az - 3); feuilles.position.set(ax, 6, az - 3); tronc.castShadow = tronc.receiveShadow = true; vallee.add(tronc, feuilles); obstacle(ax, az - 3, 4.4);
}

// ---------- Particules : de petits cubes ----------
const MAX = 420, cube = new THREE.BoxGeometry(1, 1, 1);
const poudre = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), MAX); poudre.frustumCulled = false; scene.add(poudre);
const grains = Array.from({ length: MAX }, () => ({ v: 0 })); let suivant = 0;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
for (let i = 0; i < MAX; i++) { poudre.setMatrixAt(i, _m.makeScale(0, 0, 0)); poudre.setColorAt(i, _c.set('#fff')); }
export function eclats(x, y, z, couleurs, n = 10, { force = 3, haut = 3, taille = 0.13, vie = 0.7, grav = 9, large = 0.3 } = {}) {
  for (let k = 0; k < n; k++) {
    const i = suivant = (suivant + 1) % MAX, a = Math.random() * 6.28, f = force * (0.4 + Math.random() * 0.6);
    Object.assign(grains[i], { x: x + (Math.random() - 0.5) * large, y: y + (Math.random() - 0.5) * large, z: z + (Math.random() - 0.5) * large, a: Math.cos(a) * f, b: haut * (0.4 + Math.random() * 0.8), c: Math.sin(a) * f, v: vie * (0.6 + Math.random() * 0.6), d: vie, g: grav, t: taille * (0.6 + Math.random() * 0.8) });
    poudre.setColorAt(i, _c.set(couleurs[Math.random() * couleurs.length | 0]));
  }
  poudre.instanceColor.needsUpdate = true;
}
function bougerGrains(dt) {
  grains.forEach((g, i) => { if (g.v <= 0) return; g.v -= dt; g.b -= g.g * dt; g.x += g.a * dt; g.y += g.b * dt; g.z += g.c * dt; const t = g.v <= 0 ? 0 : g.t * Math.min(1, g.v / g.d * 2); poudre.setMatrixAt(i, _m.compose(_p.set(g.x, g.y, g.z), _q.setFromEuler(_e.set(g.v * 5, g.v * 4, 0)), _s.set(t, t, t))); });
  poudre.instanceMatrix.needsUpdate = true;
}

// ---------- Marques au sol, qui annoncent les coups ----------
const disque = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), carre = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), couronne = new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2);
const hautAutour = (x, z, r) => { let m = sol(x, z); for (let a = 0; a < 8; a++) { const y = sol(x + Math.cos(a * 0.785) * r * 0.8, z + Math.sin(a * 0.785) * r * 0.8); if (y - m <= 1.5) m = Math.max(m, y); } return m; };
export function marque({ x, z, rayon = 0, long = 0, large = 1, dir = 0, couleur = '#e2402c' }) {
  const g = new THREE.Group(), mat = o => new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: o, depthWrite: false });
  const b = new THREE.Mesh(rayon ? disque : carre, mat(0.24)), p = new THREE.Mesh(rayon ? disque : carre, mat(0.42)); g.add(b, p); p.position.y = 0.02;
  if (rayon) { const c = new THREE.Mesh(couronne, mat(0.9)); g.add(c); c.scale.setScalar(rayon); b.scale.setScalar(rayon); } else { b.scale.set(large, 1, long); g.rotation.y = dir; }
  g.position.set(x, hautAutour(x, z, rayon || 1) + 0.07, z); scene.add(g);
  return { avance(t) { t = Math.min(1, Math.max(0.01, t)); if (rayon) p.scale.setScalar(rayon * t); else p.scale.set(large, 1, long * t); }, fin() { g.removeFromParent(); g.children.forEach(m => m.material.dispose()); } };
}

let cercle;
/** Anneau au sol sous la bête visée. */
export function cercler(b, t) { if (!cercle) { cercle = new THREE.Mesh(couronne, new THREE.MeshBasicMaterial({ color: '#f1e7cd', transparent: true, opacity: 0.75, depthWrite: false })); scene.add(cercle); } cercle.visible = !!b; if (b) { cercle.position.set(b.x, b.y + 0.12, b.z); cercle.scale.setScalar(b.r + 0.55 + Math.sin(t * 5) * 0.05); } }
// ---------- Traînée des coups d'arme : un arc pâle qui s'efface ----------
const trainees = [];
/** sens : 1 de droite à gauche, -1 l'inverse, 0 de haut en bas. */
export function trainee(x, y, z, dir, rayon, arc, sens, couleur = '#fff3cf') {
  const vertical = sens === 0, o = vertical ? 1.5 : arc * 0.95, g = new THREE.RingGeometry(rayon * 0.74, rayon * 0.96, 14, 1, -o, o * 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })), p = new THREE.Group(); // l'anneau part vers +x, on l'oriente vers +z
  if (vertical) { m.rotation.y = -Math.PI / 2; m.position.y = 0.2; } else m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); p.add(m); p.position.set(x, y, z); p.rotation.y = dir; scene.add(p); trainees.push({ p, m, t: 0 });
}
function bougerTrainees(dt) { for (let i = trainees.length - 1; i >= 0; i--) { const a = trainees[i]; a.t += dt; a.m.material.opacity = 0.34 * (1 - a.t / 0.2); if (a.t > 0.2) { a.p.removeFromParent(); a.m.geometry.dispose(); a.m.material.dispose(); trainees.splice(i, 1); } } }

// ---------- Caméra et image ----------
const but = new THREE.Vector3(), oeil = new THREE.Vector3(); let premier = true, brume = 0; const RAS = 0.06;
export function placerCamera(j, dt, malade) {
  but.lerp(_p.set(j.x, j.y + 1.5, j.z), premier ? 1 : 1 - Math.exp(-dt * 9));
  // sous RAS, l'œil reste au ras du sol, s'approche, et c'est le regard qui monte vers le ciel
  const haut = Math.max(0, RAS - vue.pente), p = Math.max(RAS, vue.pente), d = vue.dist * (1 - Math.min(0.6, haut * 0.9)), c = Math.cos(p), leve = Math.tan(Math.min(1.1, haut)) * d;
  oeil.set(but.x + Math.sin(vue.angle) * c * d, but.y + Math.sin(p) * d, but.z + Math.cos(vue.angle) * c * d);
  for (let t = 0.25; t <= 1; t += 0.25) { const y = sol(mix(but.x, oeil.x, t), mix(but.z, oeil.z, t)); if (y < 25 || !vallee.visible) oeil.y = Math.max(oeil.y, but.y + (y + 0.8 - but.y) / t); }
  if (vallee.visible) for (const [im, c, p] of lointains) im.visible = Math.hypot(c.x - j.x, c.z - j.z) < p * (vue.qualite ? 1 : 0.75) + 8;
  vue.secousse = Math.max(0, vue.secousse - dt * 2.2); const s = vue.secousse ** 2 * 0.5;
  camera.position.lerp(oeil, premier ? 1 : 1 - Math.exp(-dt * 14)); premier = false;
  camera.lookAt(but.x + (Math.random() - 0.5) * s, but.y + leve + (Math.random() - 0.5) * s, but.z);
  commun.uJoueur.value.set(j.x, j.y + 1.2, j.z);
  soleil.target.position.set(Math.round(j.x), j.y, Math.round(j.z)); soleil.position.copy(soleil.target.position).add(_p.set(22, 34, 17));
  brume += ((malade ? 1 : 0) - brume) * (1 - Math.exp(-dt * 1.2));
  scene.background.lerpColors(CIEL, CIEL_MALADE, brume); scene.fog.color.copy(scene.background); soleil.color.lerpColors(LUMIERE, LUMIERE_MALADE, brume); soleil.intensity = 2.7 - brume * 0.8; ambiance.intensity = 1.5;
  if (vue.ciel && !vue.sousTerre) { const c = vue.ciel; scene.background.copy(c.fond); scene.fog.color.copy(c.fond); scene.fog.near = portee * 0.22 * (1 - c.voile * 0.75); scene.fog.far = portee * (1 - c.voile * 0.68); soleil.color.copy(c.soleil); soleil.intensity = c.si; ambiance.intensity = c.ai; }
  if (vue.sousTerre) { scene.background.set('#0d1216'); scene.fog.color.copy(scene.background); soleil.color.set('#8fa6d8'); soleil.intensity = 0.7; ambiance.intensity = 0.55; }
}
const mix = (a, b, t) => a + (b - a) * t;
/** Éloigne ou rapproche la brume et le fond de l'image. */
let portee = 100;
export function horizon(debut, fin) { portee = fin; scene.fog.near = debut; scene.fog.far = fin; camera.far = fin * 1.35 + 60; camera.updateProjectionMatrix(); }
export const recaler = () => { premier = true; };
export function dessiner(dt, temps) { commun.uTemps.value = temps; bougerGrains(dt); bougerTrainees(dt); if (vue.encre) Encre.dessiner(rendu, scene, camera, soleil, ambiance, vue); else rendu.render(scene, camera); }
export function ecran(x, y, z) { _p.set(x, y, z).project(camera); return [(_p.x + 1) / 2 * innerWidth, (1 - _p.y) / 2 * innerHeight, _p.z < 1]; }

/** Portrait d'un modèle, rendu une fois en petite image. */
export function portrait(etre, { y = 1.9, d = 5, x = 0 } = {}) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 0.1, 30), l = new THREE.DirectionalLight('#ffe2b8', 2.8); l.position.set(3, 5, 5); s.add(new THREE.HemisphereLight('#dff0ff', '#8a6a48', 1.9), l, etre.racine);
  etre.racine.rotation.y = 0.45; c.position.set(x, y + 0.5, d); c.lookAt(x, y, 0);
  const T = 144, cible = new THREE.WebGLRenderTarget(T, T, { samples: 4 }), px = new Uint8Array(T * T * 4); cible.texture.colorSpace = THREE.SRGBColorSpace;
  const encre = commun.uEncre.value; commun.uEncre.value = 0;
  rendu.setRenderTarget(cible); rendu.setClearColor(0, 0); rendu.clear(); rendu.render(s, c); rendu.readRenderTargetPixels(cible, 0, 0, T, T, px); rendu.setRenderTarget(null); cible.dispose(); commun.uEncre.value = encre;
  const k = document.createElement('canvas'); k.width = k.height = T; const g = k.getContext('2d'), im = g.createImageData(T, T);
  for (let r = 0; r < T; r++) im.data.set(px.subarray((T - 1 - r) * T * 4, (T - r) * T * 4), r * T * 4); 
  g.putImageData(im, 0, 0); return k.toDataURL();
}

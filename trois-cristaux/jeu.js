// Les Trois Cristaux : plateau, tours de jeu, caméra et interface.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chargerModeles, modele, creerRendu, eclairer, matieres, trait, ecran, teindre } from './rendu.js';
import { enigmeStele, serrure, ruse, EPREUVES, parNom, typo } from './enigmes.js';
import { tirerPlateau } from './plateau.js';
import { RELIQUES, tirerReliques, PRIX_HEROS, TALENTS, TENUES, profil, garder, payer } from './tresors.js';
import { MONSTRES, MONDES, REPEINTS, niveau, ficheMonstre } from './mondes.js';
import { SUCCES, defiDu, dateDuJour, dateLisible, scoreDefi, noterDefi, noter, noterEnigme, noterMonstre, nouveauxSucces } from './carnet.js';
import { son, reglerMuet } from './sons.js';

const VERSION = 'Version 0.7.1, 30 décembre 2026';
const CLE_PARTIE = 'trois-cristaux-partie', CLE_REGLAGES = 'trois-cristaux-reglages';
const $ = id => document.getElementById(id);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lire = c => { try { return JSON.parse(localStorage.getItem(c)); } catch { return null; } };
const ecrire = (c, v) => { try { v === null ? localStorage.removeItem(c) : localStorage.setItem(c, JSON.stringify(v)); } catch { /* stockage indisponible */ } };

// ------------------------------------------------------------------ données du jeu
const HEROS = [
  { id: 'chevalier', nom: 'Le Chevalier', pouvoir: 'Arrête un piège sur deux, et pare à +1 en combat.', coeurs: 3 },
  { id: 'mage', nom: 'La Mage', pouvoir: 'Un indice gratuit par énigme, et frappe à +1 en combat.', coeurs: 3 },
  { id: 'voleur', nom: 'Le Voleur', pouvoir: 'Relance les dés une fois par tour et une fois par combat.', coeurs: 4 },
  { id: 'nain', nom: 'Le Nain', pouvoir: 'Robuste : six cœurs au lieu de trois.', coeurs: 6 },
  { id: 'archere', nom: 'L’Archère', pouvoir: 'Sa flèche enlève un cœur à chaque monstre avant le combat.', coeurs: 4 },
  { id: 'barde', nom: 'Le Barde', pouvoir: 'Sa chanson calme les monstres : ils ne le poursuivent pas.', coeurs: 5 },
];
let CASES = [], N = 0; // plateau en cours, voir plateau.js : N cases de boucle, puis les raccourcis
const FLAIR = 6;
const BUT = 3, PAS = 2.12;
const NOMS = { depart: 'Arrivée', piece: 'Une pièce', stele: 'Une énigme', pics: 'Des pics', pont: 'Une pièce', ressort: 'Un ressort', cle: 'Une clé', coffre: 'Un coffre', coeur: 'Un cœur', boss: 'Un boss', vide: 'Chemin libre' };
const centre = i => new THREE.Vector3((CASES[i].c - 3) * PAS, 1.6 + 0.28 * CASES[i].h, (CASES[i].l - 4) * PAS);

// ------------------------------------------------------------------ scène
const canvas = $('scene');
let rendu, scene, camera, sceneDes, camDes, partie = null, choisi = 0, phase = 'accueil';
const objets = [], heros = {}, anneaux = [], des = [];
let drapeau, points;

// Fusionne tout le décor fixe : une maille par matière au lieu de plusieurs centaines.
function fusionner(groupe) {
  groupe.updateMatrixWorld(true);
  const lots = new Map();
  groupe.traverse(o => {
    if (!o.isMesh) return;
    const contour = o.name === 'contour', cle = contour ? 'contour' : o.material.uuid;
    const g = o.geometry.clone();
    if (!g.attributes.lisse) g.setAttribute('lisse', g.attributes.normal.clone());
    g.applyMatrix4(o.matrixWorld);
    g.attributes.lisse.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(o.matrixWorld));
    if (!lots.has(cle)) lots.set(cle, { mat: o.material, geos: [], ombre: o.castShadow && !contour, recoit: !contour });
    lots.get(cle).geos.push(g);
  });
  const res = new THREE.Group();
  for (const { mat, geos, ombre, recoit } of lots.values()) {
    const m = new THREE.Mesh(mergeGeometries(geos), mat);
    m.castShadow = ombre; m.receiveShadow = recoit; res.add(m);
    geos.forEach(g => g.dispose());
  }
  return res;
}

const poseur = groupe => (nom, x, y, z, e = 1, rot = 0, ey = e) => { const m = modele(nom); m.position.set(x, y, z); m.scale.set(e, ey, e); m.rotation.y = rot; groupe.add(m); return m; };

// Change de monde : couleurs du terrain, table, ciel et lumières.
let mondeActuel = -1, table3d = null, lumieres;
function peindre(k) {
  if (k === mondeActuel) return; mondeActuel = k; const m = MONDES[k];
  REPEINTS.forEach(n => teindre(modele(n), m.teintes));
  scene.background.set(m.ciel); lumieres.soleil.color.set(m.soleil); lumieres.soleil.intensity = m.force; lumieres.ambiance.color.set(m.ambiance[0]); lumieres.ambiance.groundColor.set(m.ambiance[1]); lumieres.ambiance.intensity = m.ambiance[2];
  if (table3d) { scene.remove(table3d); table3d.traverse(o => o.geometry?.dispose()); }
  const fixe = new THREE.Group(), poser = poseur(fixe);
  poser('table', 0, 0, 0); poser('tapis', 0, 0, 0);

  // accessoires autour du plateau
  poser('pile_pieces', 6.9, 0, 10.35, .9); poser('jeton_rouge', -7.1, 0, 10.35, .9); poser('jeton_vert', -6, .0, 10.3, .9, .5);
  poser('carte_bleue', -9.9, 0.02, -3, 1.5, .35); poser('carte_rouge', -10.2, .1, -.6, 1.5, .1); poser('carte_verte', -10, .18, 2, 1.5, -.15);
  poser('d20', 10.6, .5, 4, 1.4, .4); poser('de_orange', 11.4, .55, 1.4, 1.2, .5); poser('pile_pieces', 10.8, 0, -3, 1.4);
  poser('carte_verte', -9.8, -.3, 16.2, 1.3, .5); poser('d20', 9.6, .3, 15.8, 1.1, 1); poser('pile_pieces', 10.6, -.36, 14.2, 1.1);
  table3d = fusionner(fixe); scene.add(table3d);
}

// Installe un plateau à la place du précédent : cases, objets animés et décor.
let plan = null, plateau3d = null;
function monter(p, monde = 0) {
  peindre(monde);
  if (plateau3d) { scene.remove(plateau3d); plateau3d.userData.fixe.traverse(o => o.geometry?.dispose()); } // les objets mobiles partagent la géométrie des modèles
  plan = p; CASES = p.cases; N = p.n; objets.length = 0;
  const fixe = new THREE.Group(), mobiles = new THREE.Group(), poser = poseur(fixe);
  CASES.forEach((k, i) => {
    const type = k.type;
    const p = centre(i), ey = p.y / 1.6;
    const nom = type === 'pont' ? 'case_pont' : ['pics', 'depart', 'coffre', 'boss'].includes(type) ? 'case_pierre' : type === 'stele' || type === 'ressort' ? 'case_chemin' : `case_herbe${i % 3 + 1}`;
    const b = poser(nom, p.x, p.y, p.z, 1, 0, ey);
    b.scale.set(1.03, ey, 1.03);
    if (k.axe === 'x') b.rotation.y = Math.PI / 2;
    if (k.suite.length > 1) { // panneau au carrefour
      const q = poser('panneau', p.x - 0.62, p.y, p.z - 0.66, 0.95); q.rotation.y = 0.25;
    }
    const o = { type, i, base: p.clone() };
    if (type === 'piece' || type === 'pont') { o.m = modele('piece'); o.m.position.copy(p).y += 0.62; }
    if (type === 'coeur') { o.m = modele('coeur'); o.m.position.copy(p).y += 0.68; }
    if (type === 'cle') { o.m = modele('cle'); o.m.position.copy(p).y += 0.72; }
    if (type === 'stele') {
      o.m = modele('stele'); o.m.position.copy(p).add(new THREE.Vector3(0, 0, -0.62)); o.m.scale.setScalar(0.92);
      o.cristal = modele('eclat'); o.cristal.scale.setScalar(0.62); o.cristal.position.copy(p).add(new THREE.Vector3(0, 1.75, -0.62)); mobiles.add(o.cristal);
    }
    if (type === 'boss') { o.cristal = modele('cristal'); o.cristal.position.copy(p); mobiles.add(o.cristal); }
    if (type === 'coffre') { o.m = modele('coffre'); o.m.position.copy(p).add(new THREE.Vector3(0, 0, -0.45)); o.m.scale.setScalar(1.05); o.couvercle = o.m.getObjectByName('coffre_couvercle'); }
    if (type === 'pics') { poser('pics_socle', p.x, p.y, p.z); o.m = modele('pics'); o.m.position.copy(p).y -= 0.42; }
    if (type === 'ressort') {
      poser('ressort_socle', p.x, p.y + 0.02, p.z);
      o.m = new THREE.Group(); o.spire = modele('ressort_spirale'); o.plateau = modele('ressort_plateau'); o.spire.position.y = 0.12; o.m.add(o.spire, o.plateau); o.m.position.copy(p);
      o.tendre = k => { o.spire.scale.y = k; o.plateau.position.y = 0.12 + 0.5 * k; }; o.tendre(0.35);
    }
    if (o.m) mobiles.add(o.m);
    objets.push(o);
  });
  const d = centre(0); poser('drapeau_mat', d.x + 0.72, d.y, d.z - 0.72);
  drapeau = modele('drapeau'); drapeau.position.set(d.x + 0.72, d.y, d.z - 0.72); mobiles.add(drapeau);

  // îlots décoratifs dans les creux
  const DECOR = MONDES[mondeActuel].decor;
  plan.decor.forEach(([c, l, quoi, relief]) => {
    const x = (c - 3) * PAS, z = (l - 4) * PAS, h = 0.35 + 0.15 * relief;
    poser(`case_herbe${(c + l) % 3 + 1}`, x, h, z, 0.96, 0, h / 1.6);
    DECOR[quoi].forEach(([n, dx, dz, e, t = 0]) => poser(n, x + dx, h, z + dz, e, t));
  });
  plateau3d = new THREE.Group(); const f = fusionner(fixe); plateau3d.add(f, mobiles); plateau3d.userData.fixe = f; scene.add(plateau3d);
}

function construire() {
  scene = new THREE.Scene(); scene.background = new THREE.Color('#4a2f1f');
  scene.fog = null;
  lumieres = eclairer(scene);

  HEROS.forEach((h, k) => {
    const m = modele(h.id); const g = n => m.getObjectByName(`${h.id}_${n}`);
    heros[h.id] = { m, corps: g('corps'), torse: g('torse'), tete: g('tete'), bD: g('brasD'), bG: g('brasG'), jD: g('jambeD'), jG: g('jambeG'), cape: g('cape'), pose: 'repos', k };
    scene.add(m);
  });
  HEROS.forEach(h => habiller(h.id)); rangerHeros();

  for (const c of ['#a566ff', '#a566ff', '#ff9a2e', '#ff9a2e']) // deux anneaux par dé, au cas où il mène à un carrefour
  {
    const a = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.98, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    a.visible = false; scene.add(a); anneaux.push(a);
  }
  points = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial(), 60); points.visible = false; points.frustumCulled = false; scene.add(points);

  camera = new THREE.PerspectiveCamera(36, 1, 0.5, 120);
  sceneDes = new THREE.Scene(); camDes = new THREE.OrthographicCamera(0, 1, 1, 0, -300, 300);
  sceneDes.add(new THREE.HemisphereLight(0xfff3dc, 0x8a7f9c, 1.7)); const l = new THREE.DirectionalLight(0xfff0d2, 2.1); l.position.set(-1, 2, 2.4); sceneDes.add(l);
  for (const n of ['de_violet', 'de_orange']) { const m = modele(n); m.scale.setScalar(58); sceneDes.add(m); des.push({ m, but: new THREE.Quaternion(), axe: new THREE.Vector3(1, 0, 0), y: 0 }); }
}

// ------------------------------------------------------------------ monstres : pions et animations
const pions = new Map(); // monstre de la partie -> pion 3D
const ECHELLE_M = 0.76, ECHELLE_B = 0.84;
function creerPion(m) {
  const o = modele(m.espece), g = n => o.getObjectByName(`${m.espece}_${n}`);
  const p = { m: o, corps: g('corps'), masse: g('masse'), aD: g('aileD'), aG: g('aileG'), torse: g('torse'), tete: g('tete'), bD: g('brasD'), bG: g('brasG'), jD: g('jambeD'), jG: g('jambeG'), k: Math.random() * 6, coup: 0, saut: 0, mal: 0, e: MONSTRES[m.espece].boss ? ECHELLE_B : ECHELLE_M };
  o.scale.setScalar(p.e); o.position.copy(centre(m.pos)); scene.add(o); pions.set(m, p); return p;
}
function viderPions() { pions.forEach(p => scene.remove(p.m)); pions.clear(); }
function animerPion(p, t) {
  const s = Math.sin(t * 3 + p.k);
  p.corps.rotation.set(p.coup * 0.35 - p.mal * 0.5, 0, p.mal * 0.15 * Math.sin(t * 45));
  if (p.masse) { const e = 1 + 0.06 * s + 0.22 * p.saut - 0.25 * p.coup; p.masse.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e)); }
  if (p.aD && p.torse) { const b = Math.sin(t * 2.4 + p.k) + 2 * p.coup; p.aD.rotation.z = -0.16 * b; p.aG.rotation.z = 0.16 * b; } else if (p.aD) { const b = Math.sin(t * 11 + p.k); p.aD.rotation.z = -0.5 * b; p.aG.rotation.z = 0.5 * b; p.corps.position.y = 0.19 + 0.09 * Math.sin(t * 2.6 + p.k) - 0.05 * b; }
  if (p.torse) { p.tete.rotation.set(0.05 * s, 0.22 * Math.sin(t * 0.9 + p.k), 0.05 * Math.sin(t * 1.7)); p.bD.rotation.set(-0.15 * s - 2.1 * p.coup, 0, 0); p.bG.rotation.x = 0.1 * s; if (p.jD) { p.jD.rotation.x = -0.8 * p.saut; p.jG.rotation.x = 0.6 * p.saut; } }
}

const HAUTEUR_TABLE = -0.37, ECHELLE = 0.82;
const habiller = id => teindre(heros[id].m, TENUES[id].find(t => t.id === profil.portees[id])?.teintes || []);
// Accueil : les héros forment une ronde. Celui qu'on regarde est toujours au centre, devant le milieu du plateau.
const placeHeros = k => ((k - choisi + HEROS.length + 2) % HEROS.length - 2) * 2.7;
function tournerRonde(dt) {
  HEROS.forEach((h, k) => { const p = heros[h.id].m.position, but = placeHeros(k), e = but - p.x; p.x = calme || Math.abs(e) > 8 ? but : p.x + e * (1 - Math.exp(-dt * 7)); });
}
function rangerHeros(joueur) {
  HEROS.forEach((h, k) => {
    const o = heros[h.id]; o.m.scale.setScalar(ECHELLE); o.m.rotation.y = 0; o.pose = 'repos';
    if (h.id !== joueur) o.m.position.set(joueur ? (k - 2.5) * 2.7 : placeHeros(k), HAUTEUR_TABLE, 15);
  });
}

// ------------------------------------------------------------------ temps et animations
let temps = 0, vitesse = 1;
const anims = new Set();
const lisse = t => t * t * (3 - 2 * t);
function animer(duree, fn) {
  return new Promise(fin => { anims.add({ t: 0, duree, fn, fin }); });
}
const attendre = ms => animer(ms / 1000, () => {});

// La caméra regarde « cible » depuis (lacet, tangage, distance).
const cam = { cible: new THREE.Vector3(0, 0.6, 15), lacet: 0, tang: 0.2, dist: 9, vCible: new THREE.Vector3(0, 0.6, 15), vLacet: 0, vTang: 0.2, vDist: 9 };
let duel = null; // { h, m, boss } : pions face à face, pour la caméra
let zoom = 1, vueLarge = false, largeur = 1, haut = 1;
let hautFiche = 400, basTitre = 90;
const mesurerAccueil = () => { if ($('accueil').hidden) return; hautFiche = document.querySelector('.socle').getBoundingClientRect().top; basTitre = document.querySelector('#accueil h1').getBoundingClientRect().bottom; };
function viser() {
  const portrait = haut > largeur;
  if (phase === 'accueil') {
    cam.vLacet = 0; cam.vTang = 0.2;
    if (!portrait && haut <= 520) { cam.vCible.set(0.9, 1.05, 15); cam.vDist = 7; } // téléphone couché : la fiche est à droite
    else { // le héros tient entre le titre et sa fiche
      const t = hautFiche / haut, d = Math.min(14, Math.max(8, 4.3 / Math.max(t - (portrait ? 0.1 : basTitre / haut - 0.05), 0.1)));
      cam.vCible.set(0, 0.65 * d * (t - 0.52) - 0.4, 15); cam.vDist = d;
    }
  } else if (duel) {
    cam.vCible.copy(duel.h.position).add(duel.m.position).multiplyScalar(0.5); cam.vCible.y += portrait ? 0.95 : 0.1; cam.vDist = (portrait ? Math.max(12, 7.2 * haut / largeur) : 10) * zoom * (duel.boss ? 1.12 : 1);
  } else if (vueLarge) {
    cam.vCible.set(0, 0, portrait ? 0.8 : 0.6); cam.vDist = Math.max(35, 18.6 / (2 * Math.tan(0.314) * largeur / haut)) * zoom; cam.vTang = Math.max(cam.vTang, 1.02);
  } else {
    cam.vCible.copy(heros[partie.heros].m.position).add(new THREE.Vector3(0, portrait ? -0.6 : 0, portrait ? -1 : -0.4)); cam.vCible.y = Math.min(cam.vCible.y, 3.2); cam.vDist = (portrait ? 21.5 : 17) * zoom;
  }
}
function placerCamera(dt) {
  if (phase === 'accueil') tournerRonde(dt);
  viser();
  const k = calme ? 1 : 1 - Math.exp(-dt * 5);
  cam.cible.lerp(cam.vCible, k); cam.lacet += (cam.vLacet - cam.lacet) * Math.min(1, k * 2); cam.tang += (cam.vTang - cam.tang) * Math.min(1, k * 2); cam.dist += (cam.vDist - cam.dist) * k;
  const c = Math.cos(cam.tang);
  camera.position.set(cam.cible.x + cam.dist * c * Math.sin(cam.lacet), cam.cible.y + cam.dist * Math.sin(cam.tang), cam.cible.z + cam.dist * c * Math.cos(cam.lacet));
  camera.lookAt(cam.cible);
}

function animerHeros(h, t) {
  const r = Math.sin(t * 2.2 + h.k);
  h.torse.scale.y = 1 + 0.014 * r; h.tete.rotation.set(0.03 * r, 0.1 * Math.sin(t * 0.7 + h.k * 2), 0);
  h.bD.rotation.set(0, 0, -0.05 - 0.04 * r); h.bG.rotation.set(0, 0, 0.05 + 0.04 * r); h.jD.rotation.x = h.jG.rotation.x = 0; h.corps.rotation.set(0, 0, 0); h.corps.position.y = 0.19;
  if (h.cape) h.cape.rotation.x = 0.05 + 0.04 * Math.sin(t * 1.7 + h.k);
  if (h.pose === 'saut') { const s = h.saut; h.jD.rotation.x = -0.9 * s; h.jG.rotation.x = 0.7 * s; h.bD.rotation.x = -1.5 * s; h.bG.rotation.x = 0.8 * s; h.torse.rotation.x = 0.16 * s; if (h.cape) h.cape.rotation.x = 0.75 * s; } else h.torse.rotation.x = 0;
  if (h.pose === 'mal') { h.corps.rotation.x = -0.32; h.bD.rotation.z = -1.3; h.bG.rotation.z = 1.3; h.corps.rotation.z = 0.12 * Math.sin(t * 40); }
  if (h.pose === 'joie') { const s = Math.abs(Math.sin(t * 6)); h.corps.position.y = 0.19 + 0.35 * s; h.bD.rotation.set(-2.6, 0, -0.3); h.bG.rotation.set(-2.6 + 0.3 * s, 0, 0.3); h.jD.rotation.x = -0.4 * s; h.jG.rotation.x = 0.4 * s; }
  if (h.pose === 'frappe') { h.bD.rotation.set(-2.4 + 2.9 * h.saut, 0, 0); h.torse.rotation.x = 0.3 * h.saut; }
  if (h.pose === 'garde') { h.bG.rotation.set(-1.1, -0.7, 0); h.corps.rotation.x = 0.08; }
}

let dernier = 0, lent = 0, densite = Math.min(devicePixelRatio || 1, 2);
function pas(ms) {
  const dt = Math.min(0.05, (ms - dernier) / 1000 || 0) * vitesse; dernier = ms; temps += dt;
  for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.duree); a.fn(k); if (k >= 1) { anims.delete(a); a.fin(); } }
  for (const o of objets) {
    if ((o.type === 'piece' || o.type === 'pont' || o.type === 'coeur' || o.type === 'cle') && !o.pris) { o.m.visible = !partie || !monstreEn(o.i); o.m.rotation.y = temps * 1.8 + o.i; o.m.position.y = o.base.y + (o.type === 'piece' || o.type === 'pont' ? 0.62 : 0.72) + 0.07 * Math.sin(temps * 2.4 + o.i); }
    if (o.cristal && !o.pris) { o.cristal.rotation.y = temps * 1.2 + o.i; o.cristal.position.y = o.base.y + (o.type === 'boss' ? 2.95 : 1.75) + 0.09 * Math.sin(temps * 2 + o.i); }
  }
  drapeau.rotation.y = 0.18 * Math.sin(temps * 1.6); drapeau.scale.x = 1 + 0.04 * Math.sin(temps * 3.1);
  Object.values(heros).forEach(h => animerHeros(h, temps)); pions.forEach(p => animerPion(p, temps));
  anneaux.forEach((a, k) => { if (a.visible) a.scale.setScalar(1 + 0.07 * Math.sin(temps * 5 + k * 2)); });
  placerCamera(dt);
  return dt;
}
function dessiner() {
  rendu.autoClear = true; rendu.render(scene, camera);
  if (!$('choix-des').hidden) { placerDes(); rendu.autoClear = false; rendu.clearDepth(); const s = rendu.shadowMap.enabled; rendu.render(sceneDes, camDes); rendu.shadowMap.enabled = s; }
}
function boucle(ms) {
  const brut = ms - dernier; pas(ms); dessiner();
  // téléphone à la peine : on réduit la finesse plutôt que la fluidité
  if (brut > 30 && brut < 400) lent++; else if (lent > 0) lent -= 0.5;
  if (lent > 50 && densite > 1) { densite = Math.max(1, densite * 0.75); lent = 0; tailler(); }
  requestAnimationFrame(boucle);
}
function tailler() {
  largeur = innerWidth || 1; haut = innerHeight || 1;
  rendu.setPixelRatio(densite); rendu.setSize(largeur, haut, false); ecran.value.set(largeur, haut);
  trait.value = largeur < 600 ? 1.7 : 2.1;
  camera.aspect = largeur / haut; camera.fov = 36; camera.updateProjectionMatrix();
  camDes.right = largeur; camDes.top = haut; camDes.updateProjectionMatrix(); placerDes();
}

// ------------------------------------------------------------------ dés
const FACES = { 1: [90, 0], 2: [0, 0], 3: [0, -90], 4: [0, 90], 5: [0, 180], 6: [-90, 0] };
function placerDes() {
  document.querySelectorAll('.fenetre').forEach((f, k) => { const r = f.getBoundingClientRect(); if (r.width) { des[k].x = r.left + r.width / 2; des[k].yb = haut - (r.top + r.height / 2); des[k].m.position.set(des[k].x, des[k].yb + des[k].y, 0); } });
}
async function roulerDes(valeurs) {
  $('choix-des').hidden = false; $('choix-des').classList.add('roule'); placerDes(); son('de');
  const incline = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, -0.35, 0));
  await Promise.all(des.map((d, k) => {
    const [x, y] = FACES[valeurs[k]].map(a => a * Math.PI / 180);
    d.but.setFromEuler(new THREE.Euler(x, y, 0)).premultiply(incline); d.axe.set(1, k ? 0.6 : -0.7, 0.3).normalize();
    const q = new THREE.Quaternion();
    return animer(calme ? 0.2 : 0.85 + k * 0.15, t => { const r = 1 - (1 - t) ** 2; q.setFromAxisAngle(d.axe, (1 - r) * 15); d.m.quaternion.copy(q).multiply(d.but); d.y = Math.abs(Math.cos(t * Math.PI * 2.5)) * 90 * (1 - t); d.m.position.y = d.yb + d.y; });
  }));
  $('choix-des').classList.remove('roule');
}

// ------------------------------------------------------------------ interface
const icone = (n, c) => `<svg aria-hidden="true" class="${c}"><use href="#i-${n}"/></svg>`;
let avant = {};
function afficher() {
  const p = partie, max = Math.max(HEROS.find(h => h.id === p.heros).coeurs, p.coeurs);
  $('coeurs').innerHTML = max > 3 ? icone('coeur', 'plein-coeur') + `<span>${p.coeurs}</span>` : Array.from({ length: max }, (_, i) => icone('coeur', i < p.coeurs ? 'plein-coeur' : 'vide')).join('');
  $('coeurs').setAttribute('aria-label', `${p.coeurs} cœurs`);
  $('cristaux').innerHTML = Array.from({ length: BUT }, (_, i) => icone('cristal', i < p.cristaux ? 'plein-cristal' : 'vide')).join('');
  $('cristaux').setAttribute('aria-label', `${p.cristaux} cristaux sur ${BUT}`);
  $('bourse').innerHTML = icone('piece', '') + `<span>${p.pieces}</span>` + (p.eclats ? icone('cristal', 'eclat') + `<span>${p.eclats}</span>` : '') + (p.cle ? icone('cle', '') : '');
  $('bourse').setAttribute('aria-label', `${p.pieces} pièces${p.eclats ? `, ${p.eclats} éclats` : ''}${p.cle ? ', une clé' : ''}`);
  $('reliques').hidden = !p.reliques.length || !!duel; $('reliques').innerHTML = p.reliques.map(id => RELIQUES[id].icone).join('');
  for (const [k, id] of [['coeurs', 'coeurs'], ['cristaux', 'cristaux'], ['pieces', 'bourse'], ['cle', 'bourse'], ['eclats', 'bourse']]) if (avant[k] !== undefined && avant[k] !== p[k]) { const e = $(id); e.classList.remove('bond'); void e.offsetWidth; e.classList.add('bond'); }
  avant = { coeurs: p.coeurs, cristaux: p.cristaux, pieces: p.pieces, cle: p.cle, eclats: p.eclats };
}
let finAnnonce;
function annoncer(texte, duree = 2600) {
  const a = $('annonce'); a.textContent = typo(texte); a.classList.add('visible'); clearTimeout(finAnnonce);
  finAnnonce = setTimeout(() => a.classList.remove('visible'), duree);
}

let retour = null;
function ouvrirCarte(titre, couleur, contenu) {
  if ($('voile').hidden) retour = document.activeElement;
  $('carte').dataset.c = couleur; $('carte-titre').textContent = titre; $('carte-corps').replaceChildren(...contenu);
  $('voile').hidden = false; $('carte').scrollTop = 0; for (const s of ['accueil', 'jeu']) $(s).inert = true;
  $('carte').focus({ preventScroll: true });
}
function fermerCarte() { $('voile').hidden = true; for (const s of ['accueil', 'jeu']) $(s).inert = false; retour?.focus?.({ preventScroll: true }); }
const creer = (b, c, t, f) => { const e = document.createElement(b); if (c) e.className = c; if (t) e.textContent = typo(t); if (f) { e.type = 'button'; e.onclick = f; } return e; };

let enigmeCourante = null;
function jouerEnigme(e) {
  enigmeCourante = e;
  return new Promise(fin => {
    let clos = false;
    const finir = ok => { if (clos) return; clos = true; enigmeCourante = null; fermerCarte(); son(ok ? 'juste' : 'faux'); noterEnigme(ok); recompenser(); fin(ok); };
    const zone = creer('div'); zone.style.cssText = 'display:flex;flex-direction:column;gap:14px';
    const aide = creer('p', 'aide'); aide.hidden = true; aide.setAttribute('role', 'status');
    let gratuit = partie.heros === 'mage' || relique('loupe');
    const prix = () => { ind.textContent = gratuit ? 'Indice gratuit' : 'Indice, 2 pièces'; ind.disabled = !gratuit && partie.pieces < 2; };
    const ind = creer('button', '', '', () => {
      if (clos || (e.indicePossible && !e.indicePossible())) return;
      if (gratuit) gratuit = false; else { if (partie.pieces < 2) return; partie.pieces -= 2; afficher(); }
      aide.textContent = typo(e.indice()); aide.hidden = false; prix();
    });
    const abandon = creer('button', '', e.renoncer ? e.renoncer : e.sansPeine ? 'Laisser le coffre' : 'Renoncer, −1\u00a0cœur', () => finir(false));
    prix();
    const bas = creer('div', 'bas'); bas.append(ind, abandon);
    ouvrirCarte(e.titre, e.couleur, [creer('p', 'consigne', e.consigne), zone, aide, bas]);
    e.monter(zone, { gagner: () => finir(true), perdre: () => finir(false), son, attendre });
  });
}

function regles() {
  const l = creer('ul', 'regles');
  ['Trois boss gardent chacun un cristal : le golem, la sorcière et le dragon. Battez-les, puis revenez au drapeau à damier.', 'Le plateau change à chaque partie. À un carrefour, choisissez le raccourci, court mais piégé, ou le détour, plus sûr et mieux garni.', 'À chaque tour, lancez deux dés et choisissez lequel jouer. Les anneaux montrent où vous arriverez.', 'Une stèle pose une énigme : réussie, elle donne un éclat ; ratée, elle coûte un cœur.',
    'Les pics coûtent un cœur. Le ressort vous envoie trois cases plus loin.', 'Un monstre barre la route : les deux dés servent au combat, l’un frappe, l’autre pare. Fuir vous fait reculer de trois cases.', 'La ruse : devinez la faiblesse d’un monstre et vos coups comptent double. Raté, il attaque à +1.', 'Un éclat enlève un cœur à n’importe quel adversaire, sans lancer de dé.', 'Un boss a trois cœurs, et une épreuve avant chacun. Réussie, son armure tombe à 4 ; ratée, elle reste à 6.', 'Chaque victoire ouvre un niveau plus dur, dans un autre monde, avec d’autres monstres. Leurs manies sont notées dans votre carnet une fois battus.', 'Le défi du jour propose le même plateau à tout le monde. Comparez vos scores.', 'Un coffre s’ouvre avec une clé, ou en trouvant sa combinaison. Il contient cinq pièces et un cœur.', 'Deux pièces achètent un indice.', 'Chaque boss vaincu vous laisse choisir une relique, valable jusqu’à la fin de la partie.', 'À la fin, vos pièces rejoignent votre trésor, même après une défaite. Il débloque héros, tenues et talents.', 'Glissez le doigt pour tourner autour du plateau, pincez pour zoomer.']
    .forEach(t => l.append(creer('li', '', t)));
  ouvrirCarte('Règles du jeu', 'bleu', [l, creer('button', 'principal', "J'ai compris", fermerCarte)]);
}
function menu() {
  const s = creer('button', 'petit', '', () => { reglages.muet = !reglages.muet; reglerMuet(reglages.muet); ecrire(CLE_REGLAGES, reglages); s.textContent = reglages.muet ? 'Son : coupé' : 'Son : activé'; son('piece'); });
  s.textContent = reglages.muet ? 'Son : coupé' : 'Son : activé';
  const q = creer('button', 'petit', "Revenir au choix du héros", () => { fermerCarte(); versAccueil(); });
  ouvrirCarte('Réglages', 'or', [s, creer('button', 'petit', 'Règles du jeu', regles), q, creer('button', 'principal', 'Continuer', fermerCarte), creer('p', 'version', VERSION)]);
}
const reglages = lire(CLE_REGLAGES) || { muet: false }; reglerMuet(reglages.muet);

// ------------------------------------------------------------------ succès, carnet et défi du jour
let fileSucces = Promise.resolve();
function recompenser() { // les succès s'affichent l'un après l'autre
  for (const s of nouveauxSucces()) fileSucces = fileSucces.then(async () => {
    const e = $('succes'); e.innerHTML = `${icone('coupe', '')}<div><b>${typo(s.nom)}</b><span>Succès : +${s.prime} pièces</span></div>`; e.classList.add('visible'); son('cristal');
    await attendre(3200); e.classList.remove('visible'); await attendre(300);
  });
  if (phase === 'accueil' && !$('accueil').hidden) montrerHeros();
}
function carnet(page = 'monstres') {
  const onglets = creer('div', 'onglets'), l = creer('div', 'articles'), faits = profil.succes || [], especes = Object.entries(MONSTRES), vaincus = especes.filter(([e]) => profil.bestiaire?.[e]?.vaincus).length;
  for (const [id, t] of [['monstres', `Bestiaire ${vaincus}/${especes.length}`], ['succes', `Succès ${faits.length}/${SUCCES.length}`]]) { const b = creer('button', '', t, () => carnet(id)); b.setAttribute('aria-pressed', id === page); onglets.append(b); }
  if (page === 'monstres') for (const [id, m] of especes) {
    const v = profil.bestiaire?.[id], d = creer('div', `espece${v ? '' : ' inconnue'}`);
    d.innerHTML = `<img src="portraits/${id}.webp" alt="" width="84" height="84"><div><b>${v ? m.nom : 'Pas encore croisé'}</b><span>${typo(!v ? (m.boss ? 'Un boss vous attend.' : 'Il rôde quelque part.') : v.vaincus ? m.note : 'Battez-le pour en savoir plus.')}</span>${v ? `<span class="chiffres">${v.vaincus ? `Vaincu ${v.vaincus} fois` : 'Jamais vaincu'}</span>` : ''}</div>`; l.append(d);
  } else for (const s of [...SUCCES].sort((a, b) => faits.includes(b.id) - faits.includes(a.id))) {
    const ok = faits.includes(s.id), d = creer('div', `exploit${ok ? ' fait' : ''}`), n = s.ou();
    d.innerHTML = `${icone('coupe', '')}<div><b>${typo(s.nom)}</b><span>${typo(s.texte)}</span>${!ok && s.but > 1 ? `<div class="jauge" role="img" aria-label="${n} sur ${s.but}"><i style="width:${100 * n / s.but}%"></i><em>${n}/${s.but}</em></div>` : ''}</div><strong>${ok ? 'Obtenu' : `+${s.prime}${icone('piece', '')}`}</strong>`; l.append(d);
  }
  ouvrirCarte('Votre carnet', 'or', [onglets, l, creer('button', 'principal', 'Fermer', fermerCarte)]);
}
const texteDefi = (jour, e) => `Les Trois Cristaux, défi du ${dateLisible(jour)}\n${'💎'.repeat(e.resume.cristaux)}${'🪨'.repeat(BUT - e.resume.cristaux)} ${e.score} points avec ${e.resume.heros}, ${e.resume.gagne ? `victoire en ${e.resume.tours} tours` : `tombé au tour ${e.resume.tours}`}.\nFerez-vous mieux ?\n${location.origin}${location.pathname}`;
async function partager(texte, bouton) {
  try { if (navigator.share) { await navigator.share({ text: texte }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(texte); bouton.textContent = 'Score copié'; } catch { const z = creer('textarea', 'copie'); z.value = texte; z.readOnly = true; z.rows = 5; bouton.replaceWith(z); z.select(); }
}
const boutonPartage = jour => { const b = creer('button', 'second', 'Partager mon score', () => partager(texteDefi(jour, profil.defis[jour]), b)); return b; };
function voirDefi() {
  const jour = dateDuJour(), d = defiDu(jour, HEROS.map(h => h.id)), r = niveau(d.niveau), h = HEROS.find(x => x.id === d.heros), fait = profil.defis?.[jour];
  const bloc = creer('div', 'defi'); bloc.innerHTML = `<i style="background:${MONDES[r.monde].pastille}">${d.niveau}</i><div><b>${r.nom}</b><span>${typo(`avec ${h.nom.replace(/^Le /, 'le ').replace(/^La /, 'la ').replace(/^L’/, 'l’')}`)}</span></div>`;
  const c = [creer('p', 'consigne', 'Le même plateau, le même héros et les mêmes reliques pour tout le monde, jusqu’à minuit. Les talents restent à la maison.'), bloc];
  if (fait) c.push(creer('p', 'solde', `${fait.score} points`), creer('p', 'compte', `Votre meilleur score en ${fait.essais} essai${fait.essais > 1 ? 's' : ''}.`), boutonPartage(jour));
  c.push(creer('button', 'principal', fait ? 'Faire mieux' : 'Relever le défi', () => { fermerCarte(); commencer(null, d); }), creer('button', 'petit', 'Fermer', fermerCarte));
  ouvrirCarte(`Défi du ${dateLisible(jour)}`, 'or', c);
}

// ------------------------------------------------------------------ accueil
const possede = id => profil.heros.includes(id);
function montrerHeros() {
  const h = HEROS[choisi], prix = PRIX_HEROS[h.id], ok = possede(h.id);
  $('h-nom').textContent = h.nom; $('h-pouvoir').textContent = typo(h.pouvoir); requestAnimationFrame(mesurerAccueil); Object.values(heros).forEach(x => { x.pose = 'repos'; });
  $('jouer').innerHTML = ok ? ($('reprendre').hidden ? 'Jouer' : 'Nouvelle') : `${$('reprendre').hidden ? 'Débloquer' : ''} ${prix}${icone('piece', '')}`; $('jouer').setAttribute('aria-label', ok ? 'Jouer' : `Débloquer ce héros, ${prix} pièces`); $('jouer').disabled = !ok && profil.or < prix;
  $('tresors').querySelector('span').textContent = `Trésor ${profil.or}`; $('monde').querySelector('i').textContent = niv; $('monde').querySelector('i').style.background = MONDES[niveau(niv).monde].pastille; $('monde').setAttribute('aria-label', `Niveau ${niv} : ${niveau(niv).nom}. Changer de niveau`);
}
function debloquer(id) { if (!payer(PRIX_HEROS[id])) return; profil.heros.push(id); garder(); son('victoire'); montrerHeros(); recompenser(); const h = heros[id]; h.pose = 'joie'; attendre(1200).then(() => { if (phase === 'accueil') h.pose = 'repos'; }); }
function boutique(defile = 0) {
  const refaire = () => { garder(); montrerHeros(); boutique($('carte').scrollTop); }, solde = creer('p', 'solde'); solde.innerHTML = `${icone('piece', '')}<span>${profil.or}</span>`;
  // Un article : à acheter, à choisir, ou déjà choisi.
  const article = (nom, effet, prix, acquis, actif, acheter, choisir, teintes) => {
    const l = creer('div', 'article'), d = creer('div'); d.append(creer('b', '', nom), creer('span', '', effet));
    if (teintes) { const p = creer('div', 'pastilles'); teintes.slice(0, 4).forEach(([, c]) => { const i = creer('i'); i.style.background = c; p.append(i); }); d.append(p); }
    const b = creer('button', acquis ? (actif ? 'pris' : 'libre') : '', '', () => { if (acquis) choisir?.(); else if (payer(prix)) { acheter(); son('victoire'); recompenser(); } refaire(); });
    if (acquis) b.textContent = actif ? 'Choisi' : choisir ? 'Choisir' : 'Débloqué'; else { b.innerHTML = `${prix}${icone('piece', '')}`; b.setAttribute('aria-label', `Acheter ${nom}, ${prix} pièces`); b.disabled = profil.or < prix; }
    l.append(d, b); return l;
  };
  const rayon = (titre, l) => { const d = creer('div', 'articles'); d.append(...l); return [creer('h3', 'rayon', titre), d]; }, h = HEROS[choisi];
  ouvrirCarte('Votre trésor', 'or', [solde, creer('p', 'compte', 'Chaque partie le remplit, gagnée ou perdue.'),
    ...rayon('Talents, un par partie', Object.entries(TALENTS).map(([id, t]) => article(t.nom, t.effet, t.prix, profil.talents.includes(id), profil.talent === id, () => { profil.talents.push(id); profil.talent = id; }, () => { profil.talent = profil.talent === id ? '' : id; }))),
    ...rayon('Nouveaux héros', HEROS.filter(x => PRIX_HEROS[x.id]).map(x => article(x.nom, x.pouvoir, PRIX_HEROS[x.id], possede(x.id), false, () => profil.heros.push(x.id)))),
    ...rayon(`Tenues : ${h.nom}`, [article('Tenue d’origine', 'Celle des premiers jours.', 0, true, !profil.portees[h.id], null, () => { delete profil.portees[h.id]; habiller(h.id); }), ...TENUES[h.id].map(t => article(t.nom, '', t.prix, profil.tenues.includes(`${h.id}-${t.id}`), profil.portees[h.id] === t.id, () => { profil.tenues.push(`${h.id}-${t.id}`); profil.portees[h.id] = t.id; habiller(h.id); }, () => { profil.portees[h.id] = t.id; habiller(h.id); }, t.teintes))]),
    creer('button', 'principal', 'Fermer', fermerCarte)]);
  $('carte').scrollTop = defile;
}
function voirReliques() {
  const l = creer('div', 'offres'); partie.reliques.forEach(id => { const r = RELIQUES[id], d = creer('div', 'offre'); d.innerHTML = `${r.icone}<div><b>${r.nom}</b><span>${typo(r.effet)}</span></div>`; l.append(d); });
  ouvrirCarte('Vos reliques', 'or', [l, creer('button', 'principal', 'Continuer', fermerCarte)]);
}
function changerHeros(d) { choisi = (choisi + d + HEROS.length) % HEROS.length; montrerHeros(); son('saut'); const h = heros[HEROS[choisi].id]; h.pose = 'joie'; animer(0.55, () => {}).then(() => { if (phase === 'accueil') h.pose = 'repos'; }); }
let numero = 0; // chaque partie a son numéro : les attentes d'une partie quittée ne reprennent pas
const partieSauvee = () => { const p = lire(CLE_PARTIE); return p?.v === 6 ? p : null; }; // une partie d'une ancienne version n'a pas de plateau enregistré
let niv = Math.min(profil.niveau || 1, profil.choix || 99), regle = niveau(niv); // niveau choisi à l'accueil, puis règles de la partie
function choisirNiveau() {
  const max = profil.niveau || 1, l = creer('div', 'offres niveaux');
  for (let n = max + 1; n >= 1; n--) {
    const r = niveau(n), ferme = n > max, b = creer('button', `offre${n === niv ? ' actuel' : ''}`, '', () => { niv = profil.choix = n; garder(); fermerCarte(); versAccueil(); });
    b.disabled = ferme; b.innerHTML = `<i style="background:${ferme ? '#8d8272' : MONDES[r.monde].pastille}">${n}</i><div><b>${r.nom}</b><span>${typo(ferme ? `Gagnez au niveau ${max} pour l’ouvrir.` : `${n === niv ? 'Niveau choisi. ' : ''}Prime de victoire : ${r.prime} pièces.`)}</span></div>`; l.append(b);
  }
  ouvrirCarte('Où partir ?', 'or', [l, creer('button', 'principal', 'Fermer', fermerCarte)]);
}
function versAccueil() {
  choisirVoie = null; $('carrefour').hidden = true;
  if (!plan || partie || mondeActuel !== niveau(niv).monde) monter(tirerPlateau(), niveau(niv).monde); partie = null; // le plateau montré derrière les héros est celui de la prochaine partie
  numero++; finDuel(); viderPions(); phase = 'accueil'; vueLarge = false; zoom = 1; $('vue').setAttribute('aria-pressed', 'false'); rangerHeros(); anneaux.forEach(a => { a.visible = false; });
  $('jeu').hidden = true; $('accueil').hidden = false; $('choix-des').hidden = true; $('annonce').classList.remove('visible');
  $('reprendre').hidden = !partieSauvee(); montrerHeros();
}

function commencer(sauvee, defi) {
  numero++; finDuel(); viderPions();
  const h = sauvee || defi ? HEROS.find(x => x.id === (sauvee || defi).heros) : HEROS[choisi], talent = defi ? '' : profil.talent;
  regle = niveau((sauvee || defi)?.niveau || niv); if (sauvee || defi) monter((sauvee || defi).plan, regle.monde);
  partie = sauvee || { v: 6, niveau: regle.n, defi: defi?.jour, offres: defi?.offres, reliques: [], phenix: talent === 'phenix', plan, trace: [], eclats: +(talent === 'eclat'), heros: h.id, pos: 0, coeurs: h.coeurs, cristaux: 0, pieces: talent === 'bourse' ? 6 : 0, cle: talent === 'cle', tours: 0, pris: [], pics: 0, memoire: { vues: [], derniere: '' } };
  if (!partie.monstres) { partie.monstres = CASES.flatMap(({ type, espece }, pos) => (type === 'boss' ? [{ espece, pos, vie: MONSTRES[espece].vie, quart: -1 }] : [])); peupler(defi?.hasard); }
  partie.monstres.forEach(m => { creerPion(m); regarder(m); });
  avant = {}; phase = 'jeu'; vueLarge = false; zoom = 1; cam.vLacet = 0; cam.vTang = 0.86;
  rangerHeros(h.id); heros[h.id].m.position.copy(centre(partie.pos)); objets.forEach(poserObjet); orienter(partie.pos);
  $('accueil').hidden = true; $('jeu').hidden = false; afficher(); pretALancer();
  if (!sauvee) { sauver(); annoncer(`${regle.nom}, niveau ${regle.n}. Trois boss gardent les cristaux : battez-les, puis revenez au drapeau.`, 5000); }
  if (!sauvee && talent === 'relique') choisirRelique('Votre héritage').then(sauver); else if (partie.offre) choisirRelique('Votre relique').then(sauver);
}
function poserObjet(o) {
  o.pris = partie.pris.includes(o.i);
  if (['piece', 'pont', 'coeur', 'cle'].includes(o.type)) { o.m.visible = !o.pris; o.m.scale.setScalar(1); }
  if (o.cristal) { o.cristal.visible = !o.pris; o.cristal.scale.setScalar(o.type === 'boss' ? 0.75 : 0.62); }
  if (o.couvercle) o.couvercle.rotation.x = o.pris ? -1.7 : 0;
}
const sauver = () => ecrire(CLE_PARTIE, partie);
const nomCase = i => NOMS[partie.pris.includes(i) || (CASES[i].type === 'stele' && partie.cristaux >= BUT) ? 'vide' : CASES[i].type];

const nomBut = i => { const g = monstreEn(i); return g ? MONSTRES[g.espece].nom : nomCase(i); };

// ------------------------------------------------------------------ tour de jeu
let relanceLibre = false, tirage = [1, 1];
function pretALancer() {
  $('choix-des').hidden = true; $('relance').hidden = true; $('lancer').hidden = false; $('lancer').disabled = false; anneaux.forEach(a => { a.visible = false; });
}
async function lancer(relance = false) {
  const moi = numero;
  $('lancer').hidden = true; $('relance').hidden = true; anneaux.forEach(a => { a.visible = false; });
  if (!relance) { partie.tours++; relanceLibre = (partie.heros === 'voleur') + relique('plume'); } else relanceLibre--;
  const a = 1 + Math.floor(Math.random() * 6); let b = 1 + Math.floor(Math.random() * 5); if (b >= a) b++; // deux valeurs différentes : toujours un vrai choix
  tirage = [a, b];
  document.querySelectorAll('.de').forEach(x => { x.disabled = true; });
  await roulerDes(tirage); if (moi !== numero) return;
  document.querySelectorAll('.de').forEach((x, k) => {
    const buts = destinations(tirage[k]).slice(0, 2); x.disabled = false;
    x.querySelector('b').textContent = `${tirage[k]} case${tirage[k] > 1 ? 's' : ''}`; x.querySelector('i').textContent = [...new Set(buts.map(nomBut))].map((t, i) => (i ? t[0].toLowerCase() + t.slice(1) : t)).join(' ou ');
    buts.forEach((v, i) => { const a = anneaux[k * 2 + i]; a.position.copy(centre(v)).y += 0.17 + k * 0.01; a.material.color.set(k ? '#ff9a2e' : '#a566ff'); a.visible = true; });
  });
  $('relance').hidden = !relanceLibre;
}
// Où mènent n pas : une case, ou plusieurs s'il y a un carrefour. Un monstre arrête la marche ; avec trois cristaux, le drapeau aussi.
function destinations(n, de = partie.pos) {
  if (!n) return [de];
  return [...new Set(CASES[de].suite.flatMap(v => ((v === 0 && partie.cristaux >= BUT) || monstreEn(v) ? [v] : destinations(n - 1, v))))];
}

function orienter(i) {
  const a = centre(i), b = centre(CASES[i].suite[0]); heros[partie.heros].m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
}
async function sauter(vers, haut_ = 0.9, duree = 0.34) {
  const h = heros[partie.heros], a = h.m.position.clone(), b = centre(vers), cap = Math.atan2(b.x - a.x, b.z - a.z), dep = h.m.rotation.y;
  let ecart = cap - dep; ecart = Math.atan2(Math.sin(ecart), Math.cos(ecart)); h.pose = 'saut'; son('saut');
  await animer(duree, t => {
    h.m.position.lerpVectors(a, b, lisse(t)); h.m.position.y += haut_ * 4 * t * (1 - t); h.saut = Math.sin(t * Math.PI); h.m.rotation.y = dep + ecart * Math.min(1, t * 2);
    const e = t < 0.85 ? 1 : 1 - 0.12 * Math.sin((t - 0.85) / 0.15 * Math.PI); h.m.scale.set(ECHELLE, ECHELLE * e, ECHELLE);
  });
  h.pose = 'repos';
}
async function avancer(k) {
  const moi = numero;
  document.querySelectorAll('.de').forEach(x => { x.disabled = true; });
  $('choix-des').hidden = true; $('relance').hidden = true; anneaux.forEach((a, i) => { a.visible = a.visible && i >> 1 === k; }); vueLarge = false; $('vue').setAttribute('aria-pressed', 'false');
  for (let i = 0; i < tirage[k]; i++) { if (await unPas(moi)) return; }
  anneaux.forEach(a => { a.visible = false; });
  await resoudre(moi);
}
function arriver(v) { partie.trace = [...partie.trace, partie.pos].slice(-8); partie.pos = v; }
let choisirVoie = null;
// Au carrefour, le joueur choisit : raccourci dangereux ou détour plus sûr.
async function prendreVoie(moi) {
  const voies = CASES[partie.pos].suite; if (voies.length < 2) return voies[0];
  anneaux.forEach(a => { a.visible = false; }); voies.forEach((v, k) => { const a = anneaux[k * 2]; a.position.copy(centre(v)).y += 0.19; a.material.color.set(CASES[v].voie === 'raccourci' ? '#ff4a3d' : '#7be04a'); a.visible = true; });
  document.querySelectorAll('#carrefour button').forEach((b, k) => {
    const court = CASES[voies[k]].voie === 'raccourci', route = []; let i = voies[k]; while (CASES[i].avant.length < 2) { route.push(i); i = CASES[i].suite[0]; }
    const compte = t => route.filter(x => CASES[x].type === t && !partie.pris.includes(x)).length, garde = route.map(monstreEn).filter(Boolean).length;
    const vu = [[compte('pics'), 'piège'], [garde, 'monstre'], [compte('coffre'), 'coffre'], [compte('stele'), 'stèle'], [compte('coeur'), 'cœur']].filter(([n]) => n).map(([n, t]) => `${n} ${t}${n > 1 ? 's' : ''}`);
    b.querySelector('b').textContent = court ? 'Le raccourci' : 'Le détour'; b.querySelector('i').textContent = `${route.length} case${route.length > 1 ? 's' : ''}${vu.length ? ' : ' + vu.slice(0, 3).join(', ') : ''}`; b.querySelector('i').textContent = typo(b.querySelector('i').textContent);
    b.classList.toggle('court', court);
  });
  $('carrefour').hidden = false; const k = await new Promise(ok => { choisirVoie = ok; }); choisirVoie = null; $('carrefour').hidden = true;
  anneaux.forEach(a => { a.visible = false; }); return voies[k];
}
async function unPas(moi) {
  const v = await prendreVoie(moi); if (moi !== numero) return true;
  const garde = monstreEn(v);
  if (garde && !await combattre(garde, moi)) return true;
  if (moi !== numero) return true;
  await sauter(v); if (moi !== numero) return true;
  arriver(v);
  if (partie.pos === 0) {
    if (partie.cristaux >= BUT) { anneaux.forEach(a => { a.visible = false; }); victoire(); return true; }
    partie.pris = partie.pris.filter(i => !['piece', 'pont', 'coeur', 'cle'].includes(CASES[i].type)); objets.forEach(poserObjet); peupler();
    const m = BUT - partie.cristaux; annoncer(`Un tour complet. Il manque ${m} crista${m > 1 ? 'ux' : 'l'}.`);
  }
  return false;
}
async function ramasser(o) {
  partie.pris.push(o.i); o.pris = true; const m = o.cristal || o.m, y = m.position.y, e = m.scale.x;
  await animer(0.45, t => { m.position.y = y + 1.1 * lisse(t); m.rotation.y += 0.35; m.scale.setScalar(e * (t < 0.7 ? 1 + 0.4 * t : (1 - t) / 0.3 * 1.28 + 0.001)); });
  m.visible = false; m.position.y = y; m.scale.setScalar(e);
}
const relique = id => partie.reliques.includes(id); // relique possédée dans cette partie
const placesCoeurs = () => Math.max(5, HEROS.find(h => h.id === partie.heros).coeurs) + (relique('coeur') ? 2 : 0);
const plusCoeur = () => { partie.coeurs = Math.min(partie.coeurs + 1, placesCoeurs()); };
const plusPieces = n => { partie.pieces += n * (relique('bourse') ? 2 : 1); };
// Plume de phénix : une seconde chance par partie.
function secourir() { if (!partie.phenix) return false; partie.phenix = false; partie.coeurs = 2; afficher(); son('coeur'); annoncer('La plume de phénix vous relève, avec 2 cœurs.', 3000); return true; }
function prendreRelique(id) {
  partie.reliques.push(id); if (id === 'coeur') { plusCoeur(); plusCoeur(); } if (id === 'griffe') partie.eclats += 3;
  son('cristal'); afficher(); annoncer(`${RELIQUES[id].nom} : ${RELIQUES[id].effet}`, 3600);
}
// L'offre reste dans la partie tant que le choix n'est pas fait.
function choisirRelique(titre) {
  partie.offre ||= partie.offres ? partie.offres.shift() || [] : tirerReliques(partie.reliques); if (!partie.offre.length) { partie.offre = null; return Promise.resolve(); }
  return new Promise(fin => {
    const l = creer('div', 'offres');
    partie.offre.forEach(id => { const r = RELIQUES[id], b = creer('button', 'offre', '', () => { partie.offre = null; fermerCarte(); prendreRelique(id); fin(); }); b.innerHTML = `${r.icone}<div><b>${r.nom}</b><span>${typo(r.effet)}</span></div>`; l.append(b); });
    ouvrirCarte(titre, 'or', [creer('p', 'consigne', 'Choisissez une relique. Elle vous sert jusqu’à la fin de la partie.'), l]);
  });
}
async function blesser() {
  const h = heros[partie.heros]; partie.coeurs--; afficher(); son('mal'); h.pose = 'mal'; await attendre(800); h.pose = 'repos';
}
async function feter(ms = 900) { const h = heros[partie.heros]; h.pose = 'joie'; await attendre(ms); h.pose = 'repos'; }

function finTour() { sauver(); orienter(partie.pos); partie.monstres.forEach(regarder); pretALancer(); }

// ------------------------------------------------------------------ monstres : règles
const monstreEn = i => partie.monstres.find(m => m.pos === i);
const autour = i => [...CASES[i].suite, ...CASES[i].avant];
function distances(de) { // nombre de cases jusqu'à chaque case, dans les deux sens de marche
  const d = Array(CASES.length).fill(99), file = [de]; d[de] = 0;
  for (const i of file) for (const j of autour(i)) if (d[j] === 99) { d[j] = d[i] + 1; file.push(j); }
  return d;
}
const versHeros = (i, d) => autour(i).reduce((m, j) => (d[j] < d[m] ? j : m));
const tournerVers = (o, p) => { o.rotation.y = Math.atan2(p.x - o.position.x, p.z - o.position.z); };
function regarder(m) { const p = pions.get(m); if (p) tournerVers(p.m, centre(versHeros(m.pos, distances(partie.pos)))); }
// Complète la bande, jamais près du héros ni au départ : un gluant garde chaque raccourci, les autres rôdent sur la boucle.
function peupler(hasard = Math.random) {
  const d = distances(partie.pos), moitie = k => CASES.map((_, i) => i).filter(i => i > 0 && i < N && (i * 2 < N) === (k === 0));
  const zones = [plan.courts[0], moitie(0), plan.courts[1], moitie(1)];
  regle.bande.forEach((espece, q) => {
    if (partie.monstres.some(m => m.quart === q)) return;
    const libres = (zones[q] || moitie(q % 2)).filter(i => !monstreEn(i) && CASES[i].type !== 'boss' && d[i] > 3);
    if (!libres.length) return;
    const m = { espece, quart: q, pos: libres[Math.floor(hasard() * libres.length)], vie: MONSTRES[espece].vie };
    partie.monstres.push(m); if (phase === 'jeu') { creerPion(m); regarder(m); }
  });
}
async function vaincre(m) {
  const p = pions.get(m); partie.monstres = partie.monstres.filter(x => x !== m); plusPieces(2); if (MONSTRES[m.espece].soin || relique('fiole')) plusCoeur(); if (MONSTRES[m.espece].braise) partie.eclats++; noterMonstre(m.espece, 'vaincus'); noter(MONSTRES[m.espece].boss ? 'boss' : 'monstres'); recompenser(); son('piece'); afficher();
  eclats(p.m.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 26);
  await animer(0.35, t => { p.m.scale.set(p.e * (1 + t * 0.5), p.e * (1 - t) + 0.001, p.e * (1 + t * 0.5)); });
  scene.remove(p.m); pions.delete(m);
  if (MONSTRES[m.espece].boss) {
    partie.cristaux++; plusPieces(3); plusCoeur(); plusCoeur(); son('cristal'); afficher();
    const r = BUT - partie.cristaux; annoncer(r > 0 ? `Un cristal ! Encore ${r}.` : 'Les cristaux sont réunis. Au drapeau !', 3400); const moi = numero; await Promise.all([ramasser(objets[m.pos]), feter(1100)]); if (moi === numero) await choisirRelique(`Le trésor ${{ golem: 'du Golem', sorciere: 'de la Sorcière', dragon: 'du Dragon' }[m.espece]}`);
  }
}
async function bond(m, vers) {
  const p = pions.get(m), a = p.m.position.clone(), b = centre(vers); tournerVers(p.m, b); m.pos = vers;
  await animer(0.3, t => { p.m.position.lerpVectors(a, b, lisse(t)); p.m.position.y += 2.4 * t * (1 - t); p.saut = Math.sin(t * Math.PI); }); p.saut = 0;
}
// Chacun flaire le héros à six cases. Renvoie false si la partie ou le tour s'arrête là.
async function deplacerMonstres(moi) {
  let attaquant = null; const trajets = [], d = distances(partie.pos);
  for (const m of partie.monstres) {
    let reste = MONSTRES[m.espece].pas; if (!reste) continue;
    const chasse = d[m.pos] <= (relique('cape') ? 2 : FLAIR) && partie.pos !== 0 && partie.heros !== 'barde', route = [];
    if (!chasse) { if (Math.random() < 0.5) continue; reste = 1; }
    let ici = m.pos;
    while (reste-- > 0) {
      const v = chasse ? versHeros(ici, d) : autour(ici)[Math.floor(Math.random() * autour(ici).length)];
      if (v === partie.pos) { if (v !== 0 && !attaquant) attaquant = m; break; }
      if (v === 0 || partie.monstres.some(x => x !== m && x.pos === v)) break;
      route.push(v); ici = v;
    }
    if (route.length) { m.pos = ici; trajets.push((async () => { for (const v of route) { await bond(m, v); m.pos = ici; } })()); }
  }
  await Promise.all(trajets); if (moi !== numero) return false;
  if (attaquant) { annoncer(`${MONSTRES[attaquant.espece].nom} vous attaque !`, 2200); if (!await combattre(attaquant, moi)) return false; }
  return moi === numero;
}

const SECOURS = ['ruse', 'eclat', 'relance', 'fuir'];
let decider = null;
function finDuel() { decider = null; duel = null; $('duel').hidden = true; SECOURS.forEach(b => { $(b).hidden = true; }); $('choix-des').hidden = true; $('vue').hidden = false; $('reliques').hidden = !partie?.reliques?.length; }
// Combat au contact, d'une case à l'autre. Vrai si le monstre est vaincu ; sinon la suite du tour est déjà réglée.
async function combattre(m, moi) {
  const f = ficheMonstre(m.espece, regle), h = heros[partie.heros], p = pions.get(m), fini = () => moi !== numero, avantCam = [cam.vLacet, cam.vTang];
  const bonusF = (partie.heros === 'mage') + relique('epee'), bonusP = (partie.heros === 'chevalier') + relique('ecu'); let relance = (partie.heros === 'voleur') + relique('sablier'), degats = 1, rage = 0, ruseLibre = !f.boss, armure = f.armure, etape = -1;
  noterMonstre(m.espece, 'vus'); tournerVers(h.m, p.m.position); tournerVers(p.m, h.m.position); duel = { h: h.m, m: p.m, boss: f.boss }; vueLarge = false; $('vue').hidden = true; $('lancer').hidden = true; anneaux.forEach(a => { a.visible = false; });
  // caméra de profil, du côté le plus proche de la vue actuelle
  const cap = h.m.rotation.y; cam.vLacet = [1, -1].map(s => { let l = cap + s * (Math.PI / 2 - 0.35); l -= Math.round((l - cam.lacet) / (2 * Math.PI)) * 2 * Math.PI; return l; }).sort((a, b) => Math.abs(a - cam.lacet) - Math.abs(b - cam.lacet))[0]; cam.vTang = 0.5;
  const quitter = () => { finDuel(); [cam.vLacet, cam.vTang] = avantCam; };
  const vies = () => { $('duel-vie').innerHTML = Array.from({ length: f.vie }, (_, i) => icone('coeur', i < m.vie ? 'plein-coeur' : 'vide')).join(''); $('duel-vie').setAttribute('aria-label', `${m.vie} cœurs`); };
  const toucher = async n => { m.vie = Math.max(0, m.vie - n); son('coup'); vies(); p.mal = 1; if (m.vie <= 0) annoncer(f.boss ? `${f.nom} s’effondre !` : `${f.nom} est hors de combat. Deux pièces${f.soin ? ' et un cœur' : f.braise ? ' et un éclat' : ''} !`, 2600); await attendre(260); p.mal = 0; };
  $('duel').classList.toggle('boss', !!f.boss); $('reliques').hidden = true; vies(); $('duel-nom').textContent = f.nom;
  if (partie.heros === 'archere' && !f.boss) { $('duel').hidden = false; $('duel-attaque').textContent = $('duel-armure').textContent = '?'; $('duel-note').textContent = 'Votre flèche part la première.'; await attendre(500); if (fini()) return false; await toucher(1); if (fini()) return false; if (m.vie <= 0) { quitter(); await vaincre(m); return !fini(); } }
  while (true) {
    if (f.boss && etape !== f.vie - m.vie) { // une épreuve avant chaque cœur
      etape = f.vie - m.vie; $('duel').hidden = true; annoncer(`${f.nom} dresse son bouclier.`, 1300); await attendre(900); if (fini()) return false;
      const ok = await jouerEnigme(EPREUVES[m.espece](etape)); if (fini()) return false;
      armure = ok ? regle.brise : f.armure; annoncer(ok ? 'Son bouclier se brise !' : 'Son bouclier tient bon.', 1800);
    }
    const force = rage + f.attaque[0] + Math.floor(Math.random() * (f.attaque[1] - f.attaque[0] + 1));
    $('duel').hidden = false; $('duel-attaque').textContent = force; $('duel-armure').textContent = armure;
    const noter = () => { $('duel-note').textContent = typo(degats > 1 ? 'Faiblesse trouvée : vos coups comptent double.' : f.toile ? 'Pris dans sa toile : impossible de fuir. Frappez, ou parez.' : 'Un dé frappe : égalez son armure. L’autre pare : égalez son attaque.'); }; noter();
    let choix = 'relance', premier = true;
    while (choix === 'relance') {
      SECOURS.forEach(b => { $(b).hidden = true; }); if (!premier) relance--; premier = false;
      tirage = [0, 0].map(() => 1 + Math.floor(Math.random() * 6)); const boutons = [...document.querySelectorAll('.de')]; boutons.forEach(b => { b.disabled = true; });
      await roulerDes(tirage); if (fini()) return false;
      boutons.forEach((b, k) => { b.disabled = false; b.querySelector('b').textContent = `Frappe ${tirage[k] + bonusF}`; b.querySelector('i').textContent = `et parade ${tirage[1 - k] + bonusP}`; });
      do { // la ruse et les éclats se jouent en plus des dés
        $('relance').hidden = !relance; $('fuir').hidden = !!f.toile; $('ruse').hidden = !ruseLibre; $('eclat').hidden = !partie.eclats; $('eclat').textContent = `Éclat (${partie.eclats})`;
        choix = await new Promise(ok => { decider = ok; }); decider = null; if (fini()) return false;
        if (choix === 'ruse') {
          ruseLibre = false; const ok = await jouerEnigme(ruse()); if (fini()) return false;
          if (ok) { noter('ruses'); recompenser(); degats = 2; noter(); annoncer('Bien vu ! Vos coups comptent double.', 2000); } else { rage = 1; annoncer('Mauvaise piste : dès la prochaine manche, il attaque à +1.', 2600); }
        } else if (choix === 'eclat') { partie.eclats--; afficher(); await toucher(1); if (fini()) return false; }
      } while (m.vie > 0 && (choix === 'ruse' || (choix === 'eclat' && !f.boss)));
    }
    $('choix-des').hidden = true; SECOURS.forEach(b => { $(b).hidden = true; });
    if (m.vie <= 0) { quitter(); await vaincre(m); return !fini(); }
    if (choix === 'eclat') continue; // boss : l'éclat ouvre l'étape suivante

    if (choix === 'fuir') {
      quitter(); noter('fuites'); recompenser(); annoncer('Vous battez en retraite.', 2000);
      // recul de trois cases au plus, sur ses propres pas, sans passer un monstre ni le drapeau
      for (let k = 0; k < 3 && partie.pos !== 0; k++) { const v = partie.trace.length ? partie.trace.pop() : CASES[partie.pos].avant[0]; if (monstreEn(v)) break; await sauter(v); if (fini()) return false; partie.pos = v; }
      finTour(); return false;
    }
    const frappe = tirage[choix] + bonusF, parade = tirage[1 - choix] + bonusP, a = h.m.position.clone(), b = p.m.position.clone();
    h.pose = 'frappe'; son('saut');
    await animer(0.26, t => { h.saut = t; h.m.position.lerpVectors(a, b, 0.32 * lisse(t)); }); if (fini()) return false;
    if (frappe >= armure) { if (m.vie > degats) annoncer('Touché !', 1200); await toucher(degats); if (fini()) return false; } else { son('bouclier'); annoncer('Son armure tient bon.', 1200); }
    await animer(0.3, t => { h.saut = 1 - t; h.m.position.lerpVectors(a, b, 0.32 * (1 - lisse(t))); }); h.pose = 'repos'; if (fini()) return false;
    if (m.vie <= 0) { quitter(); await vaincre(m); return !fini(); }
    await attendre(350); if (fini()) return false;
    await animer(0.24, t => { p.coup = t; p.m.position.lerpVectors(b, a, 0.32 * lisse(t)); }); if (fini()) return false;
    const pare = parade >= force; if (pare) { h.pose = 'garde'; son('bouclier'); annoncer('Bien paré.', 1200); } else { const pris = Math.min(f.vol || 0, partie.pieces); partie.pieces -= pris; annoncer(pris ? `Un cœur perdu, et ${pris} pièce${pris > 1 ? 's' : ''} volée${pris > 1 ? 's' : ''} !` : 'Vous perdez un cœur.', 1500); }
    const retour = animer(0.3, t => { p.coup = 1 - t; p.m.position.lerpVectors(b, a, 0.32 * (1 - lisse(t))); });
    if (pare) await attendre(450); else await blesser(); await retour; if (fini()) return false; h.pose = 'repos';
    if (partie.coeurs <= 0 && !secourir()) { quitter(); defaite(); return false; }
  }
}

async function resoudre(moi) {
  const o = objets[partie.pos], libre = !o.pris, fini = () => moi !== numero;
  await attendre(120); if (fini()) return;
  if ((o.type === 'piece' || o.type === 'pont') && libre) { son('piece'); plusPieces(1); afficher(); annoncer(relique('bourse') ? 'Deux pièces de plus.' : 'Une pièce de plus.', 1500); await ramasser(o); }
  else if (o.type === 'coeur' && libre) { son('coeur'); plusCoeur(); afficher(); annoncer('Vous regagnez un cœur.'); await ramasser(o); }
  else if (o.type === 'cle' && libre) { son('cle'); partie.cle = true; afficher(); annoncer('Une clé ! Elle ouvrira un coffre.'); await ramasser(o); }
  else if (o.type === 'pics' && relique('bottes')) { son('bouclier'); annoncer('Vos bottes ferrées marchent sur les pics.', 2000); }
  else if (o.type === 'pics') {
    const garde = partie.heros === 'chevalier' && partie.pics++ % 2 === 0, y = o.base.y, h = heros[partie.heros];
    if (garde) { h.pose = 'garde'; son('bouclier'); annoncer('Votre bouclier arrête les pics. Le prochain piège passera.', 3200); } else annoncer('Des pics ! Vous perdez un cœur.');
    const monte = animer(0.12, t => { o.m.position.y = y - 0.42 + (garde ? 0.24 : 0.5) * t; });
    if (garde) { await monte; await attendre(700); h.pose = 'repos'; } else { await monte; await blesser(); }
    if (fini()) return;
    await animer(0.3, t => { o.m.position.y = y + (garde ? -0.18 : 0.08) * (1 - t) - 0.42 * t; });
  } else if (o.type === 'ressort') {
    annoncer('Le ressort vous propulse trois cases plus loin !'); son('ressort'); const route = [partie.pos]; while (route.length < 4) route.push(CASES[route[route.length - 1]].suite[0]);
    const but = route[3], arret = route.slice(0, 3).some(i => CASES[i].suite.length > 1) || route.slice(1).some(i => i === 0 || MONSTRES[monstreEn(i)?.espece]?.boss);
    animer(0.5, t => o.tendre(0.35 + 1.1 * Math.sin(Math.min(1, t * 1.6) * Math.PI) * (1 - t * 0.4))).then(() => o.tendre(0.35));
    if (arret) for (let i = 0; i < 3; i++) { if (await unPas(moi)) return; } else { await sauter(but, 3.4, 0.95); if (fini()) return; arriver(but); const dessous = monstreEn(but); if (dessous) { noter('ecrases'); annoncer('Vous écrasez un monstre en retombant !', 2600); await vaincre(dessous); if (fini()) return; } }
    return resoudre(moi);
  } else if (o.type === 'stele' && libre && partie.cristaux < BUT) {
    annoncer('La stèle s’éveille.', 1200); await attendre(500); if (fini()) return;
    const ok = await jouerEnigme(enigmeStele(partie.memoire)); if (fini()) return;
    if (ok) {
      partie.eclats++; son('cristal'); afficher();
      annoncer('Un éclat ! Il enlèvera un cœur à un adversaire.', 3200); await Promise.all([ramasser(o), feter()]);
    } else { annoncer('La stèle garde son éclat. Vous perdez un cœur.', 3000); await blesser(); }
  } else if (o.type === 'coffre' && libre) {
    let ok = partie.cle || relique('rossignol');
    if (relique('rossignol')) son('cle'); else if (ok) { partie.cle = false; son('cle'); annoncer('La clé tourne dans la serrure.', 1500); await attendre(500); } else ok = await jouerEnigme(serrure());
    if (fini()) return;
    if (ok) {
      noter('coffres'); recompenser(); partie.pris.push(o.i); o.pris = true; son('cristal'); await animer(0.45, t => { o.couvercle.rotation.x = -1.7 * lisse(t); });
      plusPieces(5); plusCoeur(); afficher(); eclats(o.base.clone().add(new THREE.Vector3(0, 0.6, -0.4)), 18); annoncer(`${relique('bourse') ? 'Dix' : 'Cinq'} pièces et un cœur !`, 2800); await feter();
    } else annoncer('Le coffre reste fermé.');
  }
  if (fini()) return;
  if (partie.coeurs <= 0 && !secourir()) return defaite();
  if (!await deplacerMonstres(moi)) return;
  finTour();
}

function eclats(ou, n) {
  if (calme) return Promise.resolve();
  const c = ['#ffd34d', '#de3b32', '#53c4f7', '#8fd05a', '#a566ff'].map(x => new THREE.Color(x)), v = [], mat = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3();
  for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 1 + Math.random() * 2.2; v.push([Math.cos(a) * r, 4 + Math.random() * 3.5, Math.sin(a) * r]); points.setColorAt(i, c[i % 5]); }
  points.instanceColor.needsUpdate = true; points.visible = true; points.count = n;
  return animer(1.5, t => { const s = t * 1.5; for (let i = 0; i < n; i++) { p.set(ou.x + v[i][0] * s, ou.y + v[i][1] * s - 5 * s * s, ou.z + v[i][2] * s); q.setFromAxisAngle(new THREE.Vector3(0.6, 0.8, 0), s * 9 + i); mat.compose(p, q, new THREE.Vector3().setScalar(1 - t * 0.8)); points.setMatrixAt(i, mat); } points.instanceMatrix.needsUpdate = true; if (t >= 1) points.visible = false; });
}
// Les pièces rejoignent le trésor, même en cas de défaite.
function verser(gagne) {
  const lignes = [[partie.pieces, 'en poche'], [5, 'pour l’aventure'], [partie.cristaux * 5, `pour ${partie.cristaux} crista${partie.cristaux > 1 ? 'ux' : 'l'}`], [gagne ? regle.prime : 0, 'pour la victoire']].filter(([n]) => n);
  const total = lignes.reduce((t, [n]) => t + n, 0); profil.or += total; garder();
  const z = creer('p', 'solde'); z.innerHTML = `${icone('piece', '')}<span>+${total}</span>`;
  return [z, creer('p', 'compte', `${lignes.map(([n, t]) => `${n} ${t}`).join(', ')}. Votre trésor : ${profil.or}.`)];
}
// Fin d'un défi : score, meilleur score du jour et partage.
function finDefi(gagne) {
  if (!partie.defi) return [];
  const score = scoreDefi(partie, gagne), mieux = noterDefi(partie.defi, score, { cristaux: partie.cristaux, tours: partie.tours, gagne, heros: HEROS.find(h => h.id === partie.heros).nom.replace(/^L/, 'l') });
  return [creer('p', 'solde', `${score} points`), creer('p', 'compte', mieux ? 'Votre meilleur score du jour.' : `Votre meilleur score du jour reste à ${profil.defis[partie.defi].score}.`), boutonPartage(partie.defi)];
}
async function victoire() {
  const moi = numero, h = heros[partie.heros]; phase = 'fin'; ecrire(CLE_PARTIE, null); h.pose = 'joie'; h.m.rotation.y = 0; son('victoire');
  annoncer('Le drapeau est à vous !', 2500); eclats(centre(0).add(new THREE.Vector3(0, 1, 0)), 60); await attendre(2400); if (moi !== numero) return;
  noter('victoires'); (profil.gagnants ||= {})[partie.heros] = 1; if (partie.coeurs === 1) noter('souffle'); if (partie.coeurs >= 5) noter('intact'); if (partie.tours <= 8) noter('eclair'); if (partie.pieces >= 40) noter('riche');
  const defi = finDefi(true), nouveauMonde = !partie.defi && regle.n >= (profil.niveau || 1); if (nouveauMonde) { profil.niveau = regle.n + 1; niv = profil.choix = profil.niveau; }
  const cle = `record-${regle.n}`, record = reglages[cle]; const nouveau = !record || partie.tours < record; if (nouveau) { reglages[cle] = partie.tours; ecrire(CLE_REGLAGES, reglages); }
  ouvrirCarte('Victoire !', 'vert', [creer('p', 'bilan', `${HEROS.find(x => x.id === partie.heros).nom} réunit les trois cristaux en ${partie.tours} tours, avec ${partie.reliques.length} relique${partie.reliques.length > 1 ? 's' : ''}.`), ...defi, ...verser(true),
    creer('p', 'compte', nouveauMonde ? `Niveau ${niv} ouvert : ${niveau(niv).nom}.` : nouveau ? 'Votre meilleure partie à ce niveau.' : `Votre record à ce niveau reste à ${record} tours.`), creer('button', 'principal', nouveauMonde ? 'Continuer' : 'Rejouer', () => { fermerCarte(); versAccueil(); })]); recompenser();
}
async function defaite() {
  const moi = numero; phase = 'fin'; ecrire(CLE_PARTIE, null); heros[partie.heros].pose = 'mal'; son('defaite'); noter('defaites'); if (partie.pieces >= 40) noter('riche'); await attendre(900); if (moi !== numero) return;
  ouvrirCarte('La quête s’arrête ici', 'rouge', [creer('p', 'bilan', `Plus un seul cœur. Vous aviez ${partie.cristaux} crista${partie.cristaux > 1 ? 'ux' : 'l'} sur ${BUT} après ${partie.tours} tour${partie.tours > 1 ? 's' : ''}.`), ...finDefi(false), ...verser(false), creer('button', 'principal', 'Retenter la quête', () => { fermerCarte(); versAccueil(); })]); recompenser();
}

// ------------------------------------------------------------------ gestes
function brancher() {
  $('jouer').onclick = () => { const id = HEROS[choisi].id; if (!possede(id)) return debloquer(id); son('juste'); commencer(null); }; $('tresors').onclick = () => boutique(); $('defi').onclick = voirDefi; $('carnet').onclick = () => carnet(); $('monde').onclick = choisirNiveau; $('reliques').onclick = voirReliques;
  $('reprendre').onclick = () => { const p = partieSauvee(); if (p) { choisi = HEROS.findIndex(h => h.id === p.heros); commencer(p); } };
  $('h-avant').onclick = () => changerHeros(-1); $('h-apres').onclick = () => changerHeros(1);
  $('regles-accueil').onclick = regles; $('ouvrir-menu').onclick = menu; $('lancer').onclick = () => lancer(); $('relance').onclick = () => (decider ? decider('relance') : duel || lancer(true)); for (const b of ['fuir', 'ruse', 'eclat']) $(b).onclick = () => decider?.(b);
  document.querySelectorAll('.de').forEach((b, k) => { b.onclick = () => (decider ? decider(k) : duel || avancer(k)); });
  document.querySelectorAll('#carrefour button').forEach((b, k) => { b.onclick = () => choisirVoie?.(k); });
  $('vue').onclick = () => { vueLarge = !vueLarge; zoom = 1; if (!vueLarge) cam.vTang = 0.86; $('vue').setAttribute('aria-pressed', vueLarge); };
  const doigts = new Map(); let ecart = 0, parcours = 0, x0 = 0;
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* sans capture */ } doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) { parcours = 0; x0 = e.clientX; } ecart = 0; });
  canvas.addEventListener('pointermove', e => {
    const d = doigts.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; doigts.set(e.pointerId, [e.clientX, e.clientY]); parcours += Math.abs(dx) + Math.abs(dy);
    if (phase === 'accueil') return;
    if (doigts.size === 1) { cam.vLacet -= dx * 0.007; cam.vTang = Math.min(1.35, Math.max(0.4, cam.vTang + dy * 0.005)); } else { const [a, b] = [...doigts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) zoom = Math.min(1.8, Math.max(0.5, zoom * ecart / l)); ecart = l; }
  });
  const lever = e => {
    if (!doigts.delete(e.pointerId)) return; ecart = 0; if (e.type === 'pointercancel' || doigts.size) return;
    if (phase === 'accueil') { const dx = e.clientX - x0; if (Math.abs(dx) > 40) changerHeros(dx > 0 ? -1 : 1); return; }
    if (parcours < 10 && (choisirVoie || (!$('choix-des').hidden && !$('choix-des').classList.contains('roule')))) { // toucher un anneau joue ce dé
      let mieux = 48, k = -1; anneaux.forEach((a, i) => { if (!a.visible) return; const v = a.position.clone().project(camera), l = Math.hypot((v.x + 1) / 2 * largeur - e.clientX, (1 - v.y) / 2 * haut - e.clientY); if (l < mieux) { mieux = l; k = i >> 1; } }); if (choisirVoie) { if (k >= 0) choisirVoie(k); } else if (k >= 0 && !duel) avancer(k);
    }
  };
  canvas.addEventListener('pointerup', lever); canvas.addEventListener('pointercancel', lever);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (phase !== 'accueil') zoom = Math.min(1.8, Math.max(0.5, zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });
  addEventListener('resize', tailler); new ResizeObserver(placerDes).observe($('choix-des')); const o = new ResizeObserver(mesurerAccueil); [$('accueil'), document.querySelector('.socle'), document.querySelector('#accueil h1')].forEach(e => o.observe(e));
}

try {
  rendu = creerRendu(canvas);
  await chargerModeles(); construire(); brancher(); tailler();
  viser(); cam.cible.copy(cam.vCible); cam.dist = cam.vDist;
  $('attente').hidden = true; versAccueil(); requestAnimationFrame(boucle);
} catch (e) {
  console.error(e); $('attente-texte').textContent = 'Le plateau 3D n’a pas pu s’afficher. Rechargez la page, ou essayez avec Chrome à jour.';
}
if (location.hostname === 'localhost') window.essai = { profil, carnet, voirDefi, recompenser, choisirRelique, prendreRelique, boutique, get monstres() { return partie.monstres; }, regler: f => f(partie), poser: i => { partie.pos = i; partie.monstres = partie.monstres.filter(m => MONSTRES[m.espece].boss || (pions.get(m) && scene.remove(pions.get(m).m), pions.delete(m), false)); heros[partie.heros].m.position.copy(centre(i)); }, placer: (k, i) => { const m = partie.monstres[k]; m.pos = i; pions.get(m).m.position.copy(centre(i)); }, get partie() { return partie; }, get enigme() { return enigmeCourante; }, get phase() { return phase; }, vite: v => { vitesse = v; }, commencer, jouerEnigme, parNom, tirerPlateau, get cases() { return CASES; }, rendu, matieres };

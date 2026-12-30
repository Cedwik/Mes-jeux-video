// La salle de concert : table, amplis, DJ, public, lumières et caméra. Rien ici ne décide des règles.
import * as THREE from 'three';
import { L, W, BUT, BANDE, COIN, R_PALET } from './regles.js';
import { Rendu, studio } from './rendu.js';
import { COULEURS, peint, tour, boule, fondre, musicien, tambour } from './personnages.js';

const [BLEU, ORANGE] = COULEURS.equipes, additif = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
let graine = 11; const h = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const plat = (pts, c, n) => tour([...pts].reverse(), c, n); // profil vu de dessus, du centre vers le bord
const toile = (w, hh, dessin) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; dessin(c.getContext('2d'), w, hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const caisse = (w, hh, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), typeof m === 'number' ? peint(m) : m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const halo = toile(128, 128, g => { const d = g.createRadialGradient(64, 64, 4, 64, 64, 64); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.4, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); });

function solPeint() {
  return toile(2048, Math.round(2048 * W / L), (g, w, hh) => {
    const X = x => (x + L) / (2 * L) * w, u = w / (2 * L);
    g.fillStyle = '#221a2c'; g.fillRect(0, 0, w, hh);
    // Lattes de scène, une teinte chacune.
    for (let i = 0; i < 16; i++) for (let x = -h() * 500; x < w;) {
      const l = 300 + h() * 420, y = i * hh / 16, v = h(); g.fillStyle = `rgba(${v > 0.5 ? '130,92,96' : '8,4,16'},${0.05 + h() * 0.13})`; g.fillRect(x, y, l, hh / 16);
      g.strokeStyle = 'rgba(0,0,0,.38)'; g.lineWidth = 3; g.strokeRect(x, y, l, hh / 16);
      for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(230,190,170,${h() * 0.05})`; g.lineWidth = 1 + h() * 2; const yy = y + h() * hh / 16; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + l, yy + h() * 4 - 2); g.stroke(); }
      x += l;
    }
    for (const [a, b, c] of [[0, X(-BANDE), '30,96,220'], [X(BANDE), w, '236,104,20']]) {
      const d = g.createLinearGradient(a, 0, b, 0); d.addColorStop(a ? 1 : 0, `rgba(${c},.5)`); d.addColorStop(a ? 0 : 1, `rgba(${c},.16)`); g.fillStyle = d; g.fillRect(a, 0, b - a, hh);
    }
    // Usure : traces de disques et de semelles.
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,235,210,${0.02 + h() * 0.06})`; g.lineWidth = 1 + h() * 5; g.beginPath(); g.arc(h() * w, h() * hh, 40 + h() * 260, h() * 6, h() * 6 + 0.5); g.stroke(); }
    // Bande neutre : tapis clair bordé de ruban de chantier.
    g.fillStyle = '#4b5570'; g.fillRect(X(-BANDE), 0, X(BANDE) - X(-BANDE), hh);
    for (let i = 0; i < 8; i++) for (const s of [0, 1]) { g.fillStyle = `rgba(${h() > 0.5 ? '255,255,255' : '0,0,20'},${h() * 0.07})`; g.fillRect(X(-BANDE) + s * u * BANDE, i * hh / 8, u * BANDE - 3, hh / 8 - 3); }
    for (const s of [-1, 1]) {
      const x = X(s * (BANDE - 0.2)) - 0.2 * u, l = 0.4 * u; g.save(); g.beginPath(); g.rect(x, 0, l, hh); g.clip(); g.fillStyle = '#efe0c2'; g.fillRect(x, 0, l, hh); g.fillStyle = s < 0 ? '#2866cc' : '#e0701a';
      for (let y = -l; y < hh; y += 84) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * 0.9 * s); g.lineTo(x + l, y + 42 + l * 0.9 * s); g.lineTo(x, y + 42); g.fill(); }
      g.restore();
    }
    // Rond central, laissé au pinceau : l'épaisseur varie.
    g.strokeStyle = '#efe0c2'; for (let a = 0; a < 6.28; a += 0.05) { g.lineWidth = 7 + Math.sin(a * 3) * 2.5; g.globalAlpha = 0.75 + Math.sin(a * 17) * 0.15; g.beginPath(); g.arc(w / 2, hh / 2, 0.95 * u, a, a + 0.07); g.stroke(); }
    g.globalAlpha = 1;
  });
}

class Trainee { // ruban derrière un palet ou un disque lancé
  constructor(scene, couleur, n = 22) {
    this.n = n; this.pts = []; this.couleur = new THREE.Color(couleur); const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const i = []; for (let k = 0; k < n - 1; k++) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); g.setIndex(i);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...additif })); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  avancer(x, z, r, force, y = 0.1) {
    this.pts.unshift([x, z, force]); if (this.pts.length > this.n) this.pts.pop();
    const P = this.geo.attributes.position, C = this.geo.attributes.color, t = this.pts;
    for (let k = 0; k < this.n; k++) {
      const a = t[Math.min(k, t.length - 1)], b = t[Math.min(k + 1, t.length - 1)], c = t[Math.max(0, Math.min(k, t.length - 1) - 1)], dx = c[0] - b[0], dz = c[1] - b[1], d = Math.hypot(dx, dz) || 1, q = 1 - k / (this.n - 1), l = r * (0.35 + 0.65 * q);
      P.setXYZ(k * 2, a[0] - dz / d * l, y, a[1] + dx / d * l); P.setXYZ(k * 2 + 1, a[0] + dz / d * l, y, a[1] - dx / d * l);
      const f = a[2] * q * q; for (const o of [0, 1]) C.setXYZ(k * 2 + o, this.couleur.r * f, this.couleur.g * f, this.couleur.b * f);
    }
    P.needsUpdate = C.needsUpdate = true;
  }
  couper() { this.pts = []; }
}

export class Salle {
  constructor(canvas) {
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; this.densite = Math.min(devicePixelRatio || 1, 2); this.rendu = new Rendu(R); this.cote = 0;
    const S = this.S = new THREE.Scene(); S.background = new THREE.Color(0x1d1426); S.fog = new THREE.Fog(0x1d1426, 34, 62); S.environment = studio(R); S.environmentIntensity = 0.55;
    this.cam = new THREE.PerspectiveCamera(34, 1, 1, 120); this.temps = 0; this.secousse = 0; this.fete = [0, 0]; this.marge = { haut: 0, bas: 0 };
    S.add(new THREE.HemisphereLight(0xffeedd, 0x3a2440, 0.75));
    const d = new THREE.DirectionalLight(0xffe6c4, 1.55); d.position.set(-3, 16, 7); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 2, far: 34 }); d.shadow.bias = -0.002; d.shadow.normalBias = 0.03; S.add(d);
    this.lampes = [[-7.5, BLEU], [7.5, ORANGE]].map(([x, c]) => { const p = new THREE.PointLight(c, 90, 22, 1.6); p.position.set(x, 4.5, -2); S.add(p); return p; });
    this.table(); this.scene(); this.guirlandes(); this.public(); this.etincelles(); this.faisceaux(); this.confettis(); this.palets = new Map(); this.joueurs = []; this.bonus(); this.taille();
  }
  table() {
    const S = this.S, sol = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 2 * W), this.rendu.parquet(solPeint())); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; S.add(sol); const socle = caisse(2 * L + 4, 1.4, 2 * W + 1.1, 0x4c2f33, 0, -0.75, 0); S.add(socle); this.sansReflet = [sol, socle];
    // Dalles lumineuses en forme de touche « lecture », tournées vers l'adversaire.
    const f = new THREE.Shape(), a = 0.42; f.moveTo(-a * 0.8, -a); f.lineTo(-a * 0.8, a); f.lineTo(a, 0); f.closePath(); const g = new THREE.ShapeGeometry(f); g.rotateX(-Math.PI / 2);
    this.dalles = [];
    for (const s of [-1, 1]) for (const x of [2.95, 4.75, 6.55, 8.35]) for (const z of [-3.4, 0, 3.4]) this.dalles.push({ x: s * x, z, s, v: 0.2 });
    this.dallesM = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ ...additif }), this.dalles.length); const m = new THREE.Matrix4();
    this.dalles.forEach((q, i) => { m.makeRotationY(q.s < 0 ? 0 : Math.PI); m.setPosition(q.x, 0.015, q.z); this.dallesM.setMatrixAt(i, m); this.dallesM.setColorAt(i, new THREE.Color(1, 1, 1)); }); S.add(this.dallesM);
    // Bandes : tasseaux crème, liseré lumineux, pans coupés aux angles.
    this.liseres = [];
    const bande = (l, x, z, ry, c) => { const o = new THREE.Group(); o.add(caisse(l, 0.42, 0.34, COULEURS.creme, 0, 0.21, -0.17)); const q = new THREE.Mesh(new THREE.BoxGeometry(l, 0.09, 0.05), new THREE.MeshBasicMaterial({ color: c })); q.position.set(0, 0.2, 0.012); o.add(q); this.liseres.push({ m: q.material, c: new THREE.Color(c).multiplyScalar(1.5), eq: x < 0 ? 0 : 1, choc: 0, x, z }); o.position.set(x, 0, z); o.rotation.y = ry; S.add(o); };
    for (const s of [-1, 1]) {
      const c = s < 0 ? BLEU : ORANGE, l = L - COIN + 0.1; bande(l, s * l / 2, -W, 0, c); bande(l, s * l / 2, W, Math.PI, c);
      for (const t of [-1, 1]) {
        bande(COIN * Math.SQRT2 + 0.25, s * (L - COIN / 2), t * (W - COIN / 2), Math.atan2(-s, -t), c);
        const f2 = new THREE.Shape(); f2.moveTo(0, 0); f2.lineTo(COIN, 0); f2.lineTo(0, COIN); const e = new THREE.Mesh(new THREE.ExtrudeGeometry(f2, { depth: 0.36, bevelEnabled: false }), peint(0x4c2f33)); e.rotation.x = -Math.PI / 2; e.position.set(s * L, 0, t * W); e.scale.set(-s, t, 1); e.material = e.material.clone(); e.material.side = THREE.DoubleSide; S.add(e);
      }
    }
    // Les buts : un mur d'amplis par camp.
    const toileHP = c => toile(256, 256, g => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 6) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(i, 0, 2, 256); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, i, 256, 2); } });
    this.amplis = []; this.rideaux = [];
    for (const s of [-1, 1]) {
      const c = s < 0 ? BLEU : ORANGE, n = 4, l = 2 * BUT / n, grille = new THREE.MeshStandardMaterial({ map: toileHP(s < 0 ? '#2a5fc4' : '#dd7420'), emissive: c, emissiveIntensity: 0.45, roughness: 0.8 });
      for (let i = 0; i < n; i++) {
        const a = new THREE.Group(); a.add(caisse(1.1, 1.25, l - 0.08, 0x3a2430, 0.55, 0.62), caisse(1.16, 0.14, l - 0.02, COULEURS.creme, 0.56, 1.28));
        const f = new THREE.Mesh(new THREE.PlaneGeometry(l - 0.26, 1.02), grille); f.rotation.y = -Math.PI / 2; f.position.set(-0.012, 0.62, 0); a.add(f);
        const hp = plat([[0, 0.02], [0.12, 0.06], [0.16, 0.02], [0.4, 0.13], [0.45, 0.16], [0.47, 0.1]], 0x2a1b22); hp.rotation.z = Math.PI / 2; hp.position.set(0, 0.62, 0); a.add(hp); a.hp = hp; hp.userData.anime = true;
        for (let k = 0; k < 4; k++) { const b = plat([[0, 0.1], [0.06, 0.1], [0.075, 0]], [0xd13f3f, 0xf3e2c0, 0xf3e2c0, 0xe7b53a][k], 12); b.position.set(0.3, 1.35, -l * 0.3 + k * l * 0.2); a.add(b); }
        a.position.set(s * (L + 0.75), 0, -BUT + l * (i + 0.5)); if (s < 0) a.rotation.y = Math.PI; S.add(fondre(a)); this.amplis.push({ g: a, eq: s < 0 ? 0 : 1, k: i });
      }
      const seuil = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2 * BUT), new THREE.MeshBasicMaterial({ color: c })); seuil.rotation.x = -Math.PI / 2; seuil.position.set(s * (L + 0.37), 0.012, 0); S.add(seuil); this.sansReflet.push(seuil); this.liseres.push({ m: seuil.material, c: new THREE.Color(c).multiplyScalar(1.15), eq: s < 0 ? 0 : 1, choc: 0, x: s * L, z: 0 });
      const r = new THREE.Mesh(new THREE.PlaneGeometry(2 * BUT, 1, 60, 1), new THREE.MeshStandardMaterial({ color: 0xc02f3c, emissive: 0x6a1020, side: THREE.DoubleSide, roughness: 0.7 })); const P = r.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 9) * 0.09); r.geometry.computeVertexNormals(); r.rotation.y = Math.PI / 2; r.position.set(s * L, 0.5, 0); r.scale.y = 0.001; r.visible = false; r.castShadow = true; S.add(r); this.rideaux.push(r);
    }
  }
  scene() {
    const S = this.S, z = -W - 0.6; S.add(caisse(26, 0.9, 6, 0x5a3437, 0, -1, z - 3.2));
    // Rideau de fond peint.
    const fond = toile(1024, 256, (g, w, hh) => { for (let x = 0; x < w; x += 16) { const v = Math.sin(x * 0.09) * 0.5 + Math.sin(x * 0.031 + 2) * 0.5; g.fillStyle = `hsl(${352 + v * 6},${50 + v * 6}%,${21 + v * 9}%)`; g.fillRect(x, 0, 17, hh); } g.fillStyle = 'rgba(20,8,22,.35)'; g.fillRect(0, hh * 0.72, w, hh); });
    const r = new THREE.Mesh(new THREE.PlaneGeometry(34, 8), new THREE.MeshLambertMaterial({ map: fond })); r.position.set(0, 3.8, z - 6); S.add(r);
    this.enceintes = [];
    for (const [x, t] of [[-10.6, 1], [-7.7, 1.25], [-4.7, 1.05], [4.7, 1.05], [7.7, 1.25], [10.6, 1]]) {
      const c = x < 0 ? BLEU : ORANGE, e = new THREE.Group(); e.add(caisse(2.4, 3, 1.9, 0x3a2430, 0, 1.5, 0), caisse(2.5, 0.16, 2, COULEURS.creme, 0, 3.05, 0));
      const cones = [[0.85, 1.05], [0.42, 2.35]].map(([q, y]) => { const hp = plat([[0, 0.05], [q * 0.26, 0.14], [q * 0.34, 0.05], [q * 0.85, 0.3], [q, 0.32], [q * 1.06, 0.1]], 0x211620); hp.rotation.x = Math.PI / 2; hp.position.set(0, y, 0.95); const b = boule(q * 0.3, c, 0, y, 1.02, [1, 1, 0.6]); b.material = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2, roughness: 0.4 }); hp.userData.anime = true; e.add(hp, b); return [hp, b]; });
      e.position.set(x, -0.55, z - 2.1); e.scale.setScalar(t); S.add(fondre(e)); this.enceintes.push({ e, cones, t });
    }
    // Le DJ : un poulpe, parce qu'il a assez de bras pour tout mixer.
    const dj = this.dj = new THREE.Group(), P = 0xd9536a, tete = new THREE.Group();
    tete.add(boule(0.95, P, 0, 0.95, 0, [1, 1.18, 0.95]), boule(0.72, P, 0, 0.25, 0.05, [1.05, 0.7, 1]));
    for (const s of [-1, 1]) tete.add(boule(0.25, 0xfff6e4, s * 0.36, 0.55, 0.68, [1, 1.1, 0.7]), boule(0.13, 0x1a1116, s * 0.33, 0.52, 0.86), boule(0.3, 0xefc24a, s * 0.98, 0.75, 0.05, [0.55, 1, 1]));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.09, 8, 24, Math.PI), peint(0xefc24a)); arc.position.set(0, 0.95, 0.05); arc.scale.y = 1.15; tete.add(arc); [[-0.4, 1.6, 0.6], [0.3, 1.75, 0.5], [0.55, 1.35, 0.68]].forEach(p => tete.add(boule(0.12, 0xf0909a, ...p, [1, 1, 0.5]))); tete.position.y = 1.35; dj.add(fondre(tete)); dj.tete = tete; dj.bras = [];
    for (let k = 0; k < 6; k++) {
      const s = k % 2 ? 1 : -1, n = Math.floor(k / 2), haut = n === 2, b = new THREE.Group(), pts = haut ? [[0, 0, 0], [0.7, 0.15, 0], [1.25, 0.9, 0.1], [1.05, 1.75, 0.1], [1.35, 2.1, 0.1]] : [[0, 0, 0], [0.5 + n * 0.45, 0.35, 0.4], [0.75 + n * 0.55, 0.15, 1], [0.6 + n * 0.6, -0.12, 1.45]];
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))), 18, 0.17, 10), peint(P, 40)); m.castShadow = true; b.add(m); const [fx, fy, fz] = pts.at(-1); b.add(boule(0.17, P, fx * s, fy, fz)); b.position.set(s * 0.4, 1.4, 0.1); dj.add(fondre(b)); dj.bras.push({ b, haut, s, n });
    }
    dj.position.set(0, -0.6, z - 2.3); dj.scale.setScalar(0.92); S.add(dj);
    const pupitre = new THREE.Group(); pupitre.add(caisse(5, 1.15, 1.5, COULEURS.creme, 0, 0.58), caisse(5.2, 0.14, 1.7, 0x3a2430, 0, 1.2));
    this.barres = []; for (let i = 0; i < 14; i++) { const c = i < 7 ? BLEU : ORANGE, b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.7) })); b.position.set(-2.15 + i * 0.331, 0.6, 0.78); pupitre.add(b); this.barres.push(b); }
    this.platines = [-1.45, 1.45].map(x => { const p = plat([[0, 0.05], [0.18, 0.05], [0.19, 0.04], [0.62, 0.04], [0.62, 0]], 0x1c1220); p.add(caisse(0.5, 0.02, 0.08, x < 0 ? BLEU : ORANGE, 0.33, 0.05, 0)); p.position.set(x, 1.28, 0.1); p.userData.anime = true; pupitre.add(p); return p; });
    pupitre.position.set(0, -0.55, z - 0.9); S.add(pupitre);
  }
  public() {
    const corps = new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.38, 0.5], [0.3, 0.9], [0.14, 1.02], [0.16, 1.06], [0.32, 1.22], [0.34, 1.4], [0.22, 1.62], [0, 1.68]].map(p => new THREE.Vector2(...p)), 12), T = [0x6d4c7d, 0x9a5a4a, 0x4a6a78, 0xb98a4a, 0x5a7a5a, 0xa84a5c, 0xd0b48a];
    this.gens = [];
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) this.gens.push({ x: s * (L + 3.2 + r * 1.05 + h() * 0.35), y: -1.35 + r * 0.22, z: -6 + i * 1.02 + (r % 2) * 0.5 + h() * 0.3, eq: s < 0 ? 0 : 1, ph: h(), t: 0.85 + h() * 0.35 });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) this.gens.push({ x: -12 + i * 1.04 + h() * 0.3, y: -2.35, z: W + 1.9 + r * 1.1 + h() * 0.3, eq: i < 12 ? 0 : 1, ph: h(), t: 0.85 + h() * 0.3 });
    const m = this.gensM = new THREE.InstancedMesh(corps, new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.5 }), this.gens.length); m.frustumCulled = false;
    this.gens.forEach((q, i) => m.setColorAt(i, new THREE.Color(T[Math.floor(h() * T.length)]).multiplyScalar(0.8).lerp(new THREE.Color(q.eq ? ORANGE : BLEU), 0.22))); this.S.add(m);
    // Un spectateur sur trois agite un bâton lumineux.
    this.batons = this.gens.map((q, i) => i).filter(() => h() < 0.36); const b = this.batonsM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.055, 0.6, 3, 8).translate(0, 0.45, 0), new THREE.MeshBasicMaterial(), this.batons.length); b.frustumCulled = false;
    this.batons.forEach((g, i) => b.setColorAt(i, new THREE.Color(h() < 0.75 ? (this.gens[g].eq ? 0xff9a3c : 0x58a6ff) : h() < 0.5 ? 0xff5a86 : 0xd2f23c).multiplyScalar(2.1))); this.S.add(b);
    const fosse = caisse(60, 0.2, 40, 0x2a1b30, 0, -2.6, 0); this.S.add(fosse); this.sansReflet.push(m, b, fosse);
  }
  guirlandes() { // ampoules le long de la scène et sur les amplis
    const P = []; for (let x = -11.5; x <= 11.6; x += 0.82) P.push([x, 0.02, -W - 0.75]); for (const s of [-1, 1]) for (let z = -BUT; z <= BUT + 0.1; z += BUT / 5) P.push([s * (L + 1.88), 1.45 + Math.abs(Math.sin(z * 1.65)) * -0.12, z]);
    const m = this.ampoules = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial(), P.length), M = new THREE.Matrix4(); P.forEach((p, i) => { m.setMatrixAt(i, M.makeTranslation(...p)); m.setColorAt(i, new THREE.Color(1, 1, 1)); }); this.S.add(m);
  }
  etincelles() {
    const n = 140; this.eclats = Array.from({ length: n }, () => ({ v: 0 })); this.eclatNo = 0; const m = this.eclatsM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.34), new THREE.MeshBasicMaterial({ ...additif }), n); m.frustumCulled = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) { m.setMatrixAt(i, z); m.setColorAt(i, new THREE.Color(1, 1, 1)); } this.S.add(m);
    this.ondes = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ ...additif })); o.rotation.x = -Math.PI / 2; o.position.y = 0.05; o.visible = false; this.S.add(o); return { o, v: 0 }; }); this.ondeNo = 0;
  }
  // Gerbe d'étincelles là où le palet est frappé ; force de 0 à 1.
  jaillir(x, z, couleur, force) {
    const c = new THREE.Color(couleur).lerp(new THREE.Color(0xffffff), 0.35).multiplyScalar(2.2); for (let k = 0; k < 4 + force * 14; k++) { const i = this.eclatNo = (this.eclatNo + 1) % this.eclats.length, a = Math.random() * 6.28, v = (3 + Math.random() * 9) * (0.4 + force); Object.assign(this.eclats[i], { x, y: 0.2, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.5 + Math.random() * 5 * force, v: 0.22 + Math.random() * 0.3, d: 0.5 }); this.eclatsM.setColorAt(i, c); } this.eclatsM.instanceColor.needsUpdate = true; if (force > 0.45) this.onde(x, z, couleur, 1 + force);
  }
  onde(x, z, couleur, r) { const q = this.ondes[this.ondeNo = (this.ondeNo + 1) % this.ondes.length]; q.o.position.set(x, 0.05, z); q.o.material.color.set(couleur).multiplyScalar(1.6); q.c = q.o.material.color.clone(); q.v = 1; q.r = r; }
  effets(dt, son) {
    const M = this._m, V = this._v, Q = this._q, U = this._w ||= new THREE.Vector3(), D = this._d ||= new THREE.Vector3(), Z = this._z ||= new THREE.Vector3(0, 0, 1);
    this.eclats.forEach((e, i) => { if (!(e.v > 0)) { if (e.v !== null) { e.v = null; this.eclatsM.setMatrixAt(i, M.makeScale(0, 0, 0)); } return; } e.v -= dt; e.vy -= 14 * dt; e.x += e.vx * dt; e.y = Math.max(0.05, e.y + e.vy * dt); e.z += e.vz * dt; const k = Math.max(0, e.v) / e.d; Q.setFromUnitVectors(Z, D.set(e.vx, e.vy, e.vz).normalize()); this.eclatsM.setMatrixAt(i, M.compose(V.set(e.x, e.y, e.z), Q, U.set(k * 1.4, k * 1.4, 0.5 + k))); }); this.eclatsM.instanceMatrix.needsUpdate = true;
    for (const q of this.ondes) { q.o.visible = q.v > 0; if (q.v > 0) { q.v -= dt * 2.6; q.o.scale.setScalar(0.4 + (1 - q.v ** 2) * q.r); q.o.material.color.copy(q.c).multiplyScalar(Math.max(0, q.v)); } }
    const n = this.ampoules.count, C = this._c, pas = Math.floor(son.temps * 2); for (let i = 0; i < n; i++) this.ampoules.setColorAt(i, C.set(0xffd08a).multiplyScalar((i + pas) % 3 ? 0.55 : 1.9)); this.ampoules.instanceColor.needsUpdate = true;
    this.batons.forEach((g, i) => { const q = this.gens[g], f = this.fete[q.eq] > 0 ? 1 : 0.35 + son.energie * 0.35, y = Math.abs(Math.sin((son.temps + q.ph * 0.35) * Math.PI)) * f * 0.5; Q.setFromAxisAngle(Z, Math.sin((son.temps + q.ph * 0.4) * Math.PI) * 0.75 * f); this.batonsM.setMatrixAt(i, M.compose(V.set(q.x + 0.3, q.y + 1.35 * q.t + y, q.z), Q, U.set(1, 1, 1))); }); this.batonsM.instanceMatrix.needsUpdate = true;
  }
  faisceaux() {
    this.rayons = []; const g = new THREE.CylinderGeometry(0.12, 1.5, 1, 20, 1, true); g.translate(0, -0.5, 0);
    const tx = toile(4, 64, (c, w, hh) => { const d = c.createLinearGradient(0, 0, 0, hh); d.addColorStop(0, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = d; c.fillRect(0, 0, w, hh); });
    for (const [x, c] of [[-9, BLEU], [-4, 0x9ec4ff], [4, 0xffd08a], [9, ORANGE]]) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, color: c, side: THREE.DoubleSide, opacity: 0.32, ...additif, fog: false })), t = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: halo, color: c, opacity: 0.3, ...additif })); t.rotation.x = -Math.PI / 2; t.position.y = 0.02; m.position.set(x, 8, -W - 3); this.S.add(m, t); this.rayons.push({ m, t, x });
    }
  }
  confettis() {
    const n = 170; this.conf = Array.from({ length: n }, () => ({ v: 0 })); const m = this.confM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.13), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n), C = [COULEURS.creme, 0xd13f3f, 0xe7b53a]; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(C[i % 3])); this.S.add(m); this.cacher = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, this.cacher);
  }
  bonus() {
    const g = this.bonusG = new THREE.Group(); this.bonusT = {};
    const dessin = { // un symbole par bonus
      ampli: c => { c.beginPath(); c.arc(64, 64, 34, 0, 7); c.stroke(); c.beginPath(); c.arc(64, 64, 12, 0, 7); c.fill(); for (let k = 0; k < 4; k++) { c.save(); c.translate(64, 64); c.rotate(k * Math.PI / 2 + 0.78); c.fillRect(40, -5, 16, 10); c.restore(); } },
      rappel: c => { for (const x of [46, 82]) { c.beginPath(); c.arc(x, 64, 22, 0, 7); c.stroke(); c.beginPath(); c.arc(x, 64, 6, 0, 7); c.fill(); } },
      rideau: c => { c.fillRect(24, 28, 80, 10); for (let x = 28; x < 100; x += 19) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x + 14, 40); c.lineTo(x + 14, 92); c.quadraticCurveTo(x + 7, 104, x, 92); c.fill(); } },
      bemol: c => { c.beginPath(); c.moveTo(48, 20); c.lineTo(48, 100); c.quadraticCurveTo(96, 72, 80, 54); c.quadraticCurveTo(66, 46, 48, 66); c.stroke(); },
    };
    for (const k in dessin) this.bonusT[k] = toile(128, 128, c => { c.fillStyle = '#e7b53a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = c.fillStyle = '#2a1520'; c.lineWidth = 10; c.lineCap = 'round'; dessin[k](c); });
    this.bonusF = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshBasicMaterial()); this.bonusF.rotation.x = -Math.PI / 2; this.bonusF.position.y = 0.21; const b = tour([[0.6, 0], [0.7, 0.03], [0.7, 0.18], [0.58, 0.23]], 0xb9792a); g.add(this.bonusF, b); g.visible = false; this.S.add(g);
  }
  // Prépare les quatre musiciens d'un match.
  installer(match) {
    for (const j of this.joueurs) { this.S.remove(j.g); this.S.remove(j.t.mesh); }
    for (const p of this.palets.values()) { this.S.remove(p.g); this.S.remove(p.t.mesh); } this.palets.clear();
    this.joueurs = match.joueurs.map(j => {
      const g = new THREE.Group(), t = tambour(j.eq), m = musicien(j.perso, j.eq); m.groupe.position.y = 0.27; m.groupe.scale.setScalar(1.12); g.add(t, m.groupe);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: halo, color: COULEURS.equipes[j.eq], opacity: 0.6, ...additif })); o.rotation.x = -Math.PI / 2; o.position.y = 0.03; g.add(o); this.S.add(g);
      return { j, g, t: new Trainee(this.S, COULEURS.equipes[j.eq], 14), tam: t, m, o, cap: j.eq ? -Math.PI / 2 : Math.PI / 2, repere: null };
    });
  }
  // Anneau flottant au-dessus des musiciens dirigés par une personne.
  marquer(indices) {
    this.joueurs.forEach((v, i) => { if (v.repere) v.g.remove(v.repere); v.repere = null; const n = indices.indexOf(i); if (n < 0) return; const c = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 4), new THREE.MeshBasicMaterial({ color: n ? 0xe64f8a : 0xffffff })); c.rotation.x = Math.PI; v.g.add(c); v.repere = c; });
  }
  nouveauPalet() {
    const g = new THREE.Group(), tx = toile(128, 128, c => { c.fillStyle = '#d2f23c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(70,100,10,.55)'; c.lineWidth = 2; for (let r = 30; r < 62; r += 6) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } c.fillStyle = '#1c1220'; c.beginPath(); c.arc(64, 64, 21, 0, 7); c.fill(); c.fillStyle = '#f3e2c0'; c.fillRect(60, 46, 8, 14); });
    const f = new THREE.Mesh(new THREE.CircleGeometry(R_PALET, 32), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.5, 1.5, 1.5) })); f.rotation.x = -Math.PI / 2; f.position.y = 0.2; const b = tour([[R_PALET, 0.04], [R_PALET + 0.02, 0.12], [R_PALET, 0.2]], COULEURS.palet, 32); b.material = new THREE.MeshBasicMaterial({ color: 0xa8c820, side: THREE.DoubleSide });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: halo, color: COULEURS.palet, opacity: 0.55, ...additif })); o.rotation.x = -Math.PI / 2; o.position.y = 0.04; g.add(f, b, o); this.S.add(g); return { g, f, t: new Trainee(this.S, COULEURS.palet) };
  }
  jeter(x, z) { for (const c of this.conf) Object.assign(c, { x, y: 1, z: z + (Math.random() - 0.5) * 7, vx: -Math.sign(x) * (2 + Math.random() * 7), vy: 5 + Math.random() * 7, vz: (Math.random() - 0.5) * 6, v: 2.4 + Math.random(), r: Math.random() * 6 }); }
  choquer(x, z, eq) { let b = null, m = 1e9; for (const l of this.liseres) { const d = Math.hypot(Math.min(0, Math.abs(l.x - x) - 4), l.z - z) + (Math.sign(l.x) !== Math.sign(x) ? 4 : 0); if (d < m) { m = d; b = l; } } if (b) b.choc = 1; }
  taille() {
    const w = innerWidth, hh = innerHeight; this.R.setPixelRatio(this.densite); this.R.setSize(w, hh, false); this.cam.aspect = w / hh; this.portrait = w / hh < 0.95;
    // Recule la caméra jusqu'à ce que toute la table tienne entre les bandeaux.
    const c = this.cam, e = this.portrait ? 1.13 : 0.98, dir = this.portrait ? new THREE.Vector3((this.cote ? 1 : -1) * Math.cos(e), Math.sin(e), 0) : new THREE.Vector3(0, Math.sin(e), Math.cos(e)); c.up.set(0, 1, 0);
    const haut = 1 - 2 * this.marge.haut / hh, bas = -1 + 2 * this.marge.bas / hh, X = this.portrait ? L + 1.2 : L + 1.7, Z = this.portrait ? W + 0.45 : W + 0.3, pts = []; for (const x of [-X, X]) for (const z of [-Z, Z]) for (const y of [0, 1.1]) pts.push([x, y, z]);
    const vise = new THREE.Vector3(), v = new THREE.Vector3(); let dist = 60;
    for (let it = 0; it < 24; it++) {
      c.position.copy(vise).addScaledVector(dir, dist); c.lookAt(vise); c.updateMatrixWorld(); c.updateProjectionMatrix();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { v.set(...p).project(c); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const k = Math.max((x1 - x0) / 1.97, (y1 - y0) / (haut - bas)), dy = (y0 + y1) / 2 - (haut + bas) / 2, u = dy * dist * Math.tan(c.fov * Math.PI / 360) / Math.sin(e); if (this.portrait) vise.x += this.cote ? -u : u; else vise.z -= u; dist *= 1 + (k - 1) * 0.8;
    }
    this.base = c.position.clone(); this.vise = vise.clone(); this.rendu.taille(); this.S.fog.near = dist + 8; this.S.fog.far = dist + 40;
  }
  // Point de la table sous le doigt ou la souris.
  viser(px, py) { const v = new THREE.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(this.cam).sub(this.cam.position); const t = -this.cam.position.y / v.y; return { x: this.cam.position.x + v.x * t, z: this.cam.position.z + v.z * t }; }
  ecran(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  // Un portrait par musicien, pour les choix et le tableau d'affichage.
  portraits() {
    const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(220, 220); const out = {}, env = studio(R);
    for (const eq of [0, 1]) for (const p of ['gaspard', 'berthe', 'lupin', 'igor']) {
      const s = new THREE.Scene(), m = musicien(p, eq), c = new THREE.PerspectiveCamera(28, 1, 0.1, 20); R.toneMapping = THREE.ACESFilmicToneMapping; s.environment = env; s.environmentIntensity = 0.7; s.add(new THREE.HemisphereLight(0xfff2e0, 0x5a3a50, 1.7)); const d = new THREE.DirectionalLight(0xffe9cc, 2.4); d.position.set(2, 4, 4); s.add(d, m.groupe); m.groupe.rotation.y = eq ? -0.4 : 0.4; const y = { gaspard: 1.22, berthe: 1.3, lupin: 1.38, igor: 1.22 }[p]; c.position.set(0, y + 0.45, 3.7); c.lookAt(0, y, 0); R.render(s, c); out[p + eq] = R.domElement.toDataURL('image/webp', 0.9);
    }
    R.dispose(); R.forceContextLoss(); return out;
  }
  dessiner(match, dt, son) {
    const t = this.temps += dt, S = this.S, pulse = Math.pow(1 - son.phase, 3), M = this._m ||= new THREE.Matrix4(), Q = this._q ||= new THREE.Quaternion(), V = this._v ||= new THREE.Vector3(), U = this._u ||= new THREE.Vector3(1, 1, 1), E = this._e ||= new THREE.Euler(), C = this._c ||= new THREE.Color(), lisse = k => 1 - Math.exp(-dt * k);
    for (const e of [0, 1]) this.fete[e] = Math.max(0, this.fete[e] - dt);
    for (const v of this.joueurs) {
      const j = v.j, g = v.g, r = j.r, vit = Math.hypot(j.vx, j.vz); g.position.set(j.x, 0, j.z); v.tam.scale.set(r, 1, r); v.tam.rotation.y += dt * (0.6 + vit * 0.25) * (j.eq ? 1 : -1); v.o.scale.setScalar(r * 4.4 * (1 + (j.choc > 0 ? 0.35 : 0))); v.o.material.opacity = 0.45 + pulse * 0.2 + (j.elan > 0 ? 0.5 : 0) - (match.bemol[j.eq] > 0 ? 0.35 : 0);
      const p = match.palets[0]; let cap = p ? Math.atan2(p.x - j.x, p.z - j.z) : (j.eq ? -1 : 1) * Math.PI / 2; if (match.phase === 'but' || match.phase === 'fin') cap = this.portrait ? (this.cote ? 1 : -1) * Math.PI / 2 : 0;
      v.cap += Math.atan2(Math.sin(cap - v.cap), Math.cos(cap - v.cap)) * lisse(9); const m = v.m, joie = this.fete[j.eq] > 0, triste = this.fete[1 - j.eq] > 0; m.groupe.rotation.y = v.cap;
      // Penché dans le sens de la glisse, comme sur un vrai palet.
      const a = v.cap, av = j.vx * Math.sin(a) + j.vz * Math.cos(a), co = j.vx * Math.cos(a) - j.vz * Math.sin(a); m.corps.rotation.x += (av * 0.028 + (triste ? 0.35 : 0) - m.corps.rotation.x) * lisse(10); m.corps.rotation.z += (-co * 0.028 - m.corps.rotation.z) * lisse(10);
      const saut = joie ? Math.abs(Math.sin(t * 9 + j.rang)) * 0.55 : pulse * 0.05, ec = 1 + (j.choc > 0 ? -0.14 : 0) + pulse * 0.03; m.groupe.position.y = 0.27 + saut; m.corps.scale.y += (ec - m.corps.scale.y) * lisse(22); m.tete.rotation.x = triste ? 0.45 : Math.sin(son.temps * Math.PI) * 0.06;
      m.bras.forEach((b, i) => { const s = i ? 1 : -1, z = joie ? s * 2.5 : j.elan > 0 ? s * 1.5 : s * (0.45 + Math.sin(son.temps * Math.PI + i) * 0.12); b.rotation.z += (z - b.rotation.z) * lisse(14); b.rotation.x += ((j.elan > 0 ? 0.9 : 0) - b.rotation.x) * lisse(14); });
      v.t.avancer(j.x, j.z, r * 0.92, j.elan > 0 ? 0.95 : Math.max(0, vit - 7) * 0.05); if (v.repere) { v.repere.position.y = 3 + Math.sin(t * 5) * 0.12; v.repere.rotation.y = t * 2; }
    }
    for (const p of match.palets) if (!this.palets.has(p.id)) this.palets.set(p.id, this.nouveauPalet());
    for (const [id, v] of this.palets) {
      const p = match.palets.find(q => q.id === id); if (!p) { S.remove(v.g); S.remove(v.t.mesh); this.palets.delete(id); continue; }
      const vit = Math.hypot(p.vx, p.vz); v.g.position.set(p.x, 0.03, p.z); v.f.rotation.z += dt * (2 + vit * 0.6); v.t.avancer(p.x, p.z, R_PALET * 0.95, Math.min(1, 0.15 + vit / 18)); const a = match.phase === 'engagement' ? 1 + pulse * 0.25 : 1; v.g.scale.setScalar(a);
    }
    const b = match.bonus; this.bonusG.visible = !!b; if (b) { this.bonusF.material.map = this.bonusT[b.type]; this.bonusG.position.set(b.x, 0.05 + pulse * 0.12, b.z); this.bonusG.rotation.y = this.portrait ? (this.cote ? 1 : -1) * Math.PI / 2 : 0; this.bonusG.scale.setScalar(1.05 + pulse * 0.1); }
    this.dalles.forEach((d, i) => { let pr = 0; for (const p of match.palets) pr = Math.max(pr, 1 - Math.hypot(p.x - d.x, p.z - d.z) / 3); const e = d.s < 0 ? 0 : 1, vague = Math.pow(Math.max(0, Math.sin(son.temps * Math.PI / 2 - Math.abs(d.x) * 0.55 * -1)), 6); const cible = 0.16 + vague * 0.28 + pr * 0.75 + (this.fete[e] > 0 ? 0.5 * pulse + 0.2 : 0); d.v += (cible - d.v) * lisse(12); this.dallesM.setColorAt(i, C.set(e ? ORANGE : BLEU).multiplyScalar(d.v * 1.5)); }); this.dallesM.instanceColor.needsUpdate = true;
    for (const l of this.liseres) { l.choc = Math.max(0, l.choc - dt * 3); l.m.color.copy(l.c).multiplyScalar(0.85 + pulse * 0.25 + (this.fete[l.eq] > 0 ? 0.3 : 0)).lerp(C.set(0xffffff), l.choc * 0.8); }
    for (const a of this.amplis) { const k = this.fete[1 - a.eq] > 0 ? Math.sin(t * 40 + a.k * 2) * 0.12 : 0; a.g.position.y = Math.max(0, k); a.g.rotation.z = k * 0.4; a.g.hp.scale.y = 1 + pulse * 0.9; }
    for (const e of this.enceintes) { e.cones.forEach(([hp, bo], i) => { const k = i ? Math.pow(1 - (son.phase * 2) % 1, 3) : pulse; hp.scale.y = 1 + k * 0.5; bo.position.z = 1.02 + k * 0.12; }); e.e.scale.y = e.t * (1 + pulse * 0.02); }
    this.barres.forEach((q, i) => { const k = 0.15 + 0.85 * Math.abs(Math.sin(son.temps * 2.1 + i * 1.7) * Math.cos(son.temps * 1.3 + i * 0.6)) * (0.5 + son.energie * 0.5); q.scale.y += (k - q.scale.y) * lisse(18); q.position.y = 0.12 + q.scale.y / 2; });
    const dj = this.dj; dj.tete.rotation.z = Math.sin(son.temps * Math.PI) * 0.13; dj.tete.position.y = 1.35 + pulse * 0.13; for (const q of dj.bras) { if (q.haut) q.b.rotation.z = q.s * (Math.sin(son.temps * Math.PI + q.s) * 0.22 - (this.fete[0] + this.fete[1] > 0 ? 0.35 : 0)); else q.b.rotation.y = Math.sin(son.temps * Math.PI * (q.n ? 2 : 1) + q.s) * 0.16; } this.platines[0].rotation.y = -son.temps * 1.6; this.platines[1].rotation.y = -son.temps * 1.6 + Math.sin(son.temps * 6);
    this.gens.forEach((q, i) => { const f = this.fete[q.eq] > 0 ? 0.75 : 0.12 + son.energie * 0.18, y = Math.abs(Math.sin((son.temps + q.ph * 0.35) * Math.PI)) * f; M.makeScale(q.t, q.t, q.t); M.setPosition(q.x, q.y + y, q.z); this.gensM.setMatrixAt(i, M); }); this.gensM.instanceMatrix.needsUpdate = true;
    this.rayons.forEach((q, i) => { const a = t * 0.5 + i * 1.7, x = q.x * 0.75 + Math.sin(a) * 3.2, z = Math.cos(a * 0.8) * 3; q.t.position.x = x; q.t.position.z = z; V.set(x, 0, z).sub(q.m.position); q.m.scale.set(1, V.length(), 1); q.m.quaternion.setFromUnitVectors(this._bas ||= new THREE.Vector3(0, -1, 0), V.normalize()); q.m.material.opacity = 0.2 + pulse * 0.12; });
    this.rideaux.forEach((r, e) => { const c = match.rideau[e] ? 1 : 0.001; r.scale.y += (c - r.scale.y) * lisse(8); r.position.y = 1.15 - r.scale.y * 0.55; r.visible = r.scale.y > 0.02; });
    if (this.conf[0].v > -1) { this.conf.forEach((c, i) => { if (!(c.v > 0)) { this.confM.setMatrixAt(i, this.cacher); return; } c.v -= dt; c.vy -= 9 * dt; const f = Math.exp(-1.6 * dt); c.vx *= f; c.vy *= f; c.vz *= f; c.x += c.vx * dt; c.y = Math.max(0.05, c.y + c.vy * dt); c.z += c.vz * dt; if (c.y > 0.06) c.r += dt * 9; E.set(c.y > 0.06 ? c.r : Math.PI / 2, c.r * 0.6, 0); M.compose(V.set(c.x, c.y, c.z), Q.setFromEuler(E), U); this.confM.setMatrixAt(i, M); }); this.confM.instanceMatrix.needsUpdate = true; }
    this.lampes.forEach((l, i) => l.intensity = 55 + pulse * 28 + (this.fete[i] > 0 ? 90 : 0));
    this.secousse = Math.max(0, this.secousse - dt * 2.2); const s = this.secousse * this.secousse * 0.35; this.cam.position.set(this.base.x + Math.sin(t * 61) * s, this.base.y + Math.sin(t * 47) * s, this.base.z); this.effets(dt, son); this.rendu.dessiner(S, this.cam, [...this.sansReflet, this.dallesM, this.bonusF, ...this.rayons.flatMap(q => [q.m, q.t])]);
  }
}

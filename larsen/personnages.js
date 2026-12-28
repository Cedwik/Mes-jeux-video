// Les musiciens : des jouets en bois tourné, peints à la main. Tout est fait de profils tournés au tour.
import * as THREE from 'three';

export const COULEURS = { equipes: [0x2f7be8, 0xf5871f], palet: 0xd2f23c, creme: 0xf3e2c0, encre: 0x1c1220 };

const ombre = m => { m.castShadow = true; m.receiveShadow = true; return m; };

// Veines du bois et coups de pinceau, multipliés avec la couleur peinte.
function boisTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  let s = 3; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    const y = h() * 256; g.strokeStyle = `rgba(70,35,20,${0.03 + h() * 0.1})`; g.lineWidth = 1 + h() * 4; g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(80, y + h() * 10 - 5, 170, y + h() * 10 - 5, 256, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const BOIS = boisTexture(), cache = new Map();
export const peint = (couleur, brillance = 22) => {
  const k = couleur + '/' + brillance;
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: couleur, map: BOIS, roughness: brillance > 30 ? 0.3 : 0.44, envMapIntensity: 0.75 }));
  return cache.get(k);
};
// Réunit en un seul maillage les pièces peintes d'un groupe qui bougent ensemble (moins d'appels de dessin sur téléphone).
// Une pièce animée à part porte userData.anime.
const FONDU = new THREE.MeshStandardMaterial({ map: BOIS, vertexColors: true, roughness: 0.38, envMapIntensity: 0.75 });
export function fondre(groupe) {
  const l = groupe.children.filter(m => m.isMesh && !m.userData.anime && [...cache.values()].includes(m.material)); if (l.length < 2) return groupe;
  const P = [], N = [], U = [], C = [], I = []; let base = 0;
  for (const m of l) {
    m.updateMatrix(); const g = m.geometry.clone().applyMatrix4(m.matrix), a = g.attributes, c = m.material.color, n = a.position.count;
    for (const v of a.position.array) P.push(v); for (const v of a.normal.array) N.push(v); for (const v of a.uv.array) U.push(v);
    for (let i = 0; i < n; i++) C.push(c.r, c.g, c.b); if (g.index) for (const i of g.index.array) I.push(i + base); else for (let i = 0; i < n; i++) I.push(i + base); base += n; groupe.remove(m); g.dispose();
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, t] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, t)); g.setIndex(I);
  groupe.add(ombre(new THREE.Mesh(g, FONDU))); return groupe;
}
export const tour = (points, couleur, seg = 28) => ombre(new THREE.Mesh(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), seg), peint(couleur)));
export const boule = (r, couleur, x = 0, y = 0, z = 0, e = [1, 1, 1]) => { const m = ombre(new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), peint(couleur, 40))); m.position.set(x, y, z); m.scale.set(...e); return m; };
const cone = (r, h, couleur, x, y, z, rx = 0, rz = 0) => { const m = ombre(new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), peint(couleur))); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); return m; };
const capsule = (r, l, couleur, x, y, z, rx = 0, rz = 0) => { const m = ombre(new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), peint(couleur))); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); return m; };

function yeux(tete, y, z, ecart, r = 0.075, sourcil = 0x3a2018, fache = 0.25) {
  for (const s of [-1, 1]) {
    tete.add(boule(r * 1.55, 0xfff6e4, s * ecart, y, z - 0.02, [1, 1.15, 0.6]), boule(r, 0x1a1116, s * ecart * 0.92, y, z + 0.055, [1, 1.1, 0.7]), boule(r * 0.32, 0xffffff, s * ecart * 0.92 + 0.025, y + 0.035, z + 0.11));
    const q = capsule(r * 0.32, r * 1.5, sourcil, s * ecart, y + r * 2.05, z + 0.03, 0, Math.PI / 2 + s * fache); tete.add(q);
  }
}
// Chaque musicien regarde vers +z. Renvoie le groupe et les morceaux à animer.
const FAIRE = {
  gaspard(eq) {
    const corps = new THREE.Group(), tete = new THREE.Group(); tete.position.y = 1.08;
    corps.add(tour([[0, 0], [0.34, 0], [0.4, 0.06], [0.36, 0.3], [0.3, 0.42]], 0x7d2f2a), tour([[0.3, 0.42], [0.47, 0.5], [0.5, 0.68], [0.4, 0.92], [0.2, 1.06], [0, 1.08]], 0xf2e6d2));
    tete.add(boule(0.36, 0xf2e6d2, 0, 0.2, 0, [1, 1.12, 1]), cone(0.12, 0.34, 0xf2a71b, 0, 0.14, 0.44, Math.PI / 2), boule(0.09, 0xcf2c2c, 0, -0.03, 0.36, [0.8, 1.4, 0.7]));
    [[0.13, 0.27, 0.6], [0.16, 0.05, 0.68], [0.13, -0.17, 0.61]].forEach(([r, z, y]) => tete.add(boule(r, 0xcf2c2c, 0, y, z, [0.5, 1.25, 1])));
    yeux(tete, 0.27, 0.29, 0.15);
    [-0.5, -0.2, 0.1, 0.4].forEach((a, i) => corps.add(capsule(0.085, 0.42, [0x1f4a45, 0x7d2f2a, 0x1f4a45, 0xc7762a][i], (a + 0.05) * 0.35, 0.95 - Math.abs(a) * 0.1, -0.52, -0.75, -a * 0.9)));
    return { corps, tete, bras: [0.45, 0.78, 0xe4d2b4, 0.12] };
  },
  berthe(eq) {
    const corps = new THREE.Group(), tete = new THREE.Group(); tete.position.y = 1.12;
    corps.add(tour([[0, 0], [0.46, 0], [0.53, 0.07], [0.5, 0.34]], 0x3b4a3a), tour([[0.5, 0.34], [0.64, 0.46], [0.66, 0.66], [0.52, 0.98], [0.28, 1.12], [0, 1.14]], 0x8a5330), boule(0.4, 0xd9a875, 0, 0.68, 0.33, [1, 1, 0.85]));
    tete.add(boule(0.47, 0x8a5330, 0, 0.24, 0, [1.08, 0.95, 1]), boule(0.23, 0xe2b885, 0, 0.12, 0.36, [1.1, 0.8, 1]), boule(0.1, 0x241510, 0, 0.21, 0.58, [1.2, 0.8, 0.8]));
    for (const s of [-1, 1]) tete.add(boule(0.17, 0x8a5330, s * 0.36, 0.6, -0.02, [1, 1, 0.6]), boule(0.1, 0xe2b885, s * 0.36, 0.6, 0.07, [1, 1, 0.5]));
    yeux(tete, 0.34, 0.41, 0.19);
    return { corps, tete, bras: [0.62, 0.8, 0x8a5330, 0.16] };
  },
  lupin(eq) {
    const corps = new THREE.Group(), tete = new THREE.Group(); tete.position.y = 0.98;
    corps.add(tour([[0, 0], [0.29, 0], [0.34, 0.06], [0.33, 0.44], [0.38, 0.6]], 0x274b63), tour([[0.38, 0.6], [0.36, 0.76], [0.18, 0.96], [0, 0.98]], 0xd9cdbd), boule(0.14, 0xfffaf0, 0, 0.36, -0.36));
    tete.add(boule(0.34, 0xd9cdbd, 0, 0.18, 0, [1, 1.05, 1]), boule(0.055, 0xd9707a, 0, 0.17, 0.36), boule(0.13, 0xfffaf0, 0, 0.07, 0.27, [1.3, 0.8, 0.8]));
    for (const s of [-1, 1]) tete.add(capsule(0.1, 0.5, 0xd9cdbd, s * 0.17, 0.76, -0.04, -0.1, -s * 0.2), capsule(0.05, 0.4, 0xe0929a, s * 0.17, 0.77, 0.05, -0.1, -s * 0.2));
    yeux(tete, 0.27, 0.27, 0.14, 0.075, 0x8a7a6c, -0.2);
    return { corps, tete, bras: [0.38, 0.68, 0xd9cdbd, 0.1] };
  },
  igor(eq) {
    const corps = new THREE.Group(), tete = new THREE.Group(); tete.position.y = 0.98;
    corps.add(tour([[0, 0], [0.36, 0], [0.41, 0.06], [0.4, 0.3]], 0x4a2c4a), tour([[0.4, 0.3], [0.52, 0.42], [0.53, 0.62], [0.38, 0.88], [0.2, 1], [0, 1.02]], 0x2b2430), boule(0.27, 0xe9cfa4, 0, 0.6, 0.31, [1, 1.1, 0.8]));
    tete.add(boule(0.38, 0xe9cfa4, 0, 0.2, 0.02, [1.02, 1, 1]), cone(0.17, 0.34, 0xe9cfa4, 0, 0.13, 0.42, Math.PI / 2), boule(0.075, 0x241510, 0, 0.13, 0.6));
    for (let a = 0; a < 7; a++) { const t = -0.55 + a * 0.42; tete.add(cone(0.1, 0.42, a % 2 ? 0xd13f7a : 0x5b3a2c, 0, 0.24 + Math.cos(t) * 0.47, -Math.sin(t) * 0.47, -t)); }
    for (const s of [-1, 1]) for (let a = 0; a < 5; a++) { const t = 0.35 + a * 0.42; tete.add(cone(0.09, 0.34, 0x5b3a2c, s * 0.22, 0.22 + Math.cos(t) * 0.42, -Math.sin(t) * 0.42, -t, -s * 0.4)); }
    yeux(tete, 0.29, 0.31, 0.16, 0.075, 0x2a1410, 0.5);
    return { corps, tete, bras: [0.5, 0.7, 0x2b2430, 0.12] };
  },
};

// Une guitare en deux tours de main : caisse chantournée, manche, chevilles.
function guitare(caisseC, plaque, long = 1) {
  const f = new THREE.Shape(); f.moveTo(0, -0.34); f.bezierCurveTo(0.42, -0.36, 0.34, 0, 0.17, 0.02); f.bezierCurveTo(0.2, 0.1, 0.38, 0.12, 0.27, 0.36); f.bezierCurveTo(0.16, 0.26, 0.1, 0.22, 0, 0.24); f.bezierCurveTo(-0.1, 0.22, -0.16, 0.26, -0.27, 0.4); f.bezierCurveTo(-0.38, 0.12, -0.2, 0.1, -0.17, 0.02); f.bezierCurveTo(-0.34, 0, -0.42, -0.36, 0, -0.34);
  const g = new THREE.Group(), piece = (geo, c, x, y, z) => { const m = ombre(new THREE.Mesh(geo, peint(c, 40))); m.position.set(x, y, z); g.add(m); return m; };
  piece(new THREE.ExtrudeGeometry(f, { depth: 0.07, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 10 }), caisseC, 0, 0, 0); piece(new THREE.CircleGeometry(0.13, 20), plaque, 0.03, -0.08, 0.1); piece(new THREE.BoxGeometry(0.075, 0.75 * long, 0.05), 0x8a5a34, 0, 0.18 + 0.375 * long, 0.09); piece(new THREE.BoxGeometry(0.15, 0.2, 0.05), 0x2a1a1c, 0, 0.26 + 0.75 * long, 0.08);
  for (const s of [-1, 1]) for (const k of [0, 1]) piece(new THREE.SphereGeometry(0.03, 8, 6), 0xf3e2c0, s * 0.09, 0.22 + 0.75 * long + k * 0.09, 0.08); return fondre(g);
}
const micro = () => { const g = new THREE.Group(); g.add(capsule(0.045, 0.24, 0x2a1a1c, 0, 0, 0), boule(0.1, 0xd8d2c6, 0, 0.2, 0)); return fondre(g); };
const baguette = () => { const g = new THREE.Group(); g.add(capsule(0.03, 0.62, 0xe8c98e, 0, 0.2, 0), boule(0.05, 0xe8c98e, 0, 0.55, 0)); return fondre(g); };

export function musicien(perso, eq) {
  const g = new THREE.Group(), { corps, tete, bras: [bx, by, bc, br] } = FAIRE[perso](eq); corps.add(tete); g.add(corps);
  // Foulard aux couleurs de l'équipe.
  const f = ombre(new THREE.Mesh(new THREE.TorusGeometry(perso === 'berthe' ? 0.33 : 0.25, 0.1, 10, 24), peint(COULEURS.equipes[eq], 30)));
  f.rotation.x = Math.PI / 2; f.position.y = tete.position.y - 0.06; corps.add(f);
  const bras = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * bx * 0.9, by, 0); b.add(capsule(br, 0.24, bc, s * 0.06, -0.17, 0), boule(br * 1.25, bc, s * 0.09, -0.36, 0.02)); b.rotation.z = s * 0.45; corps.add(b); return b; });
  [corps, tete, ...bras].forEach(fondre);
  if (perso === 'gaspard') { const m = micro(); m.position.set(0.14, -0.4, 0.13); m.rotation.x = 0.7; bras[1].add(m); }
  if (perso === 'berthe') bras.forEach((b, i) => { const m = baguette(); m.position.set((i ? 1 : -1) * 0.12, -0.42, 0.12); m.rotation.set(1.05, 0, i ? 0.35 : -0.35); b.add(m); });
  if (perso === 'lupin' || perso === 'igor') { const l = perso === 'lupin', m = guitare(l ? 0xc02f3c : 0x2fa39a, l ? 0xf3e2c0 : 0x1c1220, l ? 0.85 : 1.1); m.scale.setScalar(l ? 0.85 : 0.95); m.position.set(0.04, l ? 0.5 : 0.52, l ? 0.36 : 0.56); m.rotation.set(-0.12, 0, l ? 1.05 : 1.1); corps.add(m); } return { groupe: g, corps, tete, bras };
}

// Le disque : une peau de tambour cerclée de lumière.
export function tambour(eq) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), col = eq ? ['#ffb13d', '#f07a12', '#fff0c4'] : ['#6fb4ff', '#1f63d8', '#dff0ff'];
  g.fillStyle = col[1]; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.fillStyle = col[2];
  for (let k = 0; k < 12; k++) for (const [a, b] of [[34, 66], [73, 106]]) { g.save(); g.rotate(k * Math.PI / 6); g.beginPath(); g.arc(0, 0, b, 0.05, Math.PI / 6 - 0.05); g.arc(0, 0, a, Math.PI / 6 - 0.08, 0.08, true); g.closePath(); g.globalAlpha = b > 80 ? 0.95 : 0.75; g.fill(); g.restore(); }
  g.globalAlpha = 1; g.strokeStyle = col[0]; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const o = new THREE.Group(), dessus = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.12, 1.12, 1.12) })); dessus.rotation.x = -Math.PI / 2; dessus.position.y = 0.27;
  const bord = ombre(tour([[0.94, 0], [1, 0.04], [1, 0.12], [0.95, 0.15], [0.95, 0.19], [1, 0.21], [1, 0.26], [0.97, 0.275]], COULEURS.equipes[eq], 40));
  bord.material = new THREE.MeshStandardMaterial({ color: COULEURS.equipes[eq], emissive: COULEURS.equipes[eq], emissiveIntensity: 1.5, roughness: 0.4 }); o.add(bord, dessus); o.dessus = dessus; o.bord = bord; return o;
}

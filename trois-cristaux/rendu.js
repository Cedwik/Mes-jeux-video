// Rendu cel shading : trois tons par couleur et contour noir (coque inversée).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLB } from './modeles.js';

const tons = new THREE.DataTexture(new Uint8Array([140, 200, 255]), 3, 1, THREE.RedFormat);
tons.minFilter = tons.magFilter = THREE.NearestFilter;
tons.needsUpdate = true;

export const matieres = {
  main: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tons }),
  detail: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tons }),
  glow: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tons, emissive: 0x2aa8d8, emissiveIntensity: 0.45 }),
};

// Épaisseur de contour constante à l'écran, réglée par « trait » (en pixels CSS).
export const trait = { value: 2.0 };
export const ecran = { value: new THREE.Vector2(1, 1) };
const contour = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { trait, ecran },
  vertexShader: `
    attribute vec3 lisse; uniform float trait; uniform vec2 ecran;
    void main() {
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = m * instanceMatrix;
      #endif
      vec4 p = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
      vec4 n = projectionMatrix * viewMatrix * m * vec4(lisse, 0.0);
      vec2 d = n.xy * ecran; float l = length(d);
      if (l > 0.0001) p.xy += d / l * trait * 2.0 / ecran * p.w * clamp(22.0 / p.w, 0.45, 1.25);
      p.z += 0.0004 * p.w;
      gl_Position = p;
    }`,
  fragmentShader: 'void main() { gl_FragColor = vec4(0.045, 0.028, 0.04, 1.0); }',
});

// Normales moyennées par position : le contour reste fermé sur les arêtes vives.
function normalesLisses(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, somme = new Map(), cles = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
    cles.push(k);
    const s = somme.get(k) || somme.set(k, [0, 0, 0]).get(k);
    s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i);
  }
  const t = new Float32Array(p.count * 3);
  cles.forEach((k, i) => t.set(somme.get(k), i * 3));
  geo.setAttribute('lisse', new THREE.BufferAttribute(t, 3));
}

const pieces = new Map();

export async function chargerModeles() {
  const octets = Uint8Array.from(atob(GLB), c => c.charCodeAt(0));
  const gltf = await new GLTFLoader().parseAsync(octets.buffer, '');
  const mailles = [];
  gltf.scene.traverse(o => { if (o.isMesh) mailles.push(o); });
  for (const o of mailles) {
    const nom = o.material.name.split('.')[0];
    o.material = matieres[nom] || matieres.main;
    o.castShadow = nom !== 'detail';
    o.receiveShadow = true;
    if (nom !== 'detail') {
      normalesLisses(o.geometry);
      const c = new THREE.Mesh(o.geometry, contour);
      c.name = 'contour';
      o.add(c);
    }
  }
  for (const o of [...gltf.scene.children]) { o.position.set(0, 0, 0); pieces.set(o.name, o); }
}

export function modele(nom) {
  const m = pieces.get(nom);
  if (!m) throw new Error(`Modèle absent : ${nom}`);
  return m.clone(true);
}

// Change des couleurs d'un personnage : les nuances d'une même couleur gardent leur ombre.
export function teindre(objet, teintes) {
  const paires = teintes.map(([a, b]) => { const d = new THREE.Color(a); return { d, a: new THREE.Color(b), n: Math.max(d.r, d.g, d.b) }; });
  objet.traverse(o => {
    const c = o.isMesh && o.name !== 'contour' && o.geometry.attributes.color; if (!c) return;
    const base = o.geometry.userData.couleurs ||= c.clone();
    for (let i = 0; i < c.count; i++) {
      let r = base.getX(i), g = base.getY(i), b = base.getZ(i), mieux = 0.16, choix = null; const m = Math.max(r, g, b);
      for (const p of paires) { // la paire la plus proche, en teinte d'abord, en clarté ensuite
        const k = m / p.n; if (k < 0.65 || k > 1.2) continue;
        const e = Math.abs(r / m - p.d.r / p.n) + Math.abs(g / m - p.d.g / p.n) + Math.abs(b / m - p.d.b / p.n);
        if (e < 0.07 && e + 0.25 * Math.abs(k - 1) < mieux) { mieux = e + 0.25 * Math.abs(k - 1); choix = p; }
      }
      if (choix) { const k = m / choix.n; r = Math.min(1, choix.a.r * k); g = Math.min(1, choix.a.g * k); b = Math.min(1, choix.a.b * k); }
      c.setXYZ(i, r, g, b);
    }
    c.needsUpdate = true;
  });
}

export function creerRendu(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NoToneMapping;
  return r;
}

export function eclairer(scene) {
  const h = new THREE.HemisphereLight(0xfff3dc, 0x8a7f9c, 1.5); scene.add(h);
  const s = new THREE.DirectionalLight(0xfff0d2, 2.3);
  s.position.set(-9, 22, 11);
  s.castShadow = true;
  s.shadow.mapSize.set(2048, 2048);
  Object.assign(s.shadow.camera, { left: -13, right: 13, top: 16, bottom: -16, near: 1, far: 60 });
  s.shadow.bias = -0.0008; s.shadow.normalBias = 0.05;
  scene.add(s);
  return { soleil: s, ambiance: h };
}

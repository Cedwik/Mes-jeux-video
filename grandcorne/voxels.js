// Atelier de sculpture : des petits cubes colorés, assemblés puis transformés en maillage.
import * as THREE from 'three';

export const hasard = (x, y = 0, z = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 - 1640531);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const cle = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
export const OMBRE = [0.52, 0.7, 0.86, 1]; // occlusion des angles, du plus creux au plus ouvert
const teinte = new THREE.Color();

/** Réunit positions, normales et couleurs avant de créer la géométrie. */
export class Tas {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  /** Une face carrée : quatre coins, une normale, une couleur et quatre valeurs d'ombre. */
  face(coins, n, rgb, ao) {
    const b = this.p.length / 3;
    for (let k = 0; k < 4; k++) {
      this.p.push(...coins[k]); this.n.push(...n);
      this.c.push(rgb.r * ao[k], rgb.g * ao[k], rgb.b * ao[k]);
    }
    if (ao[0] + ao[2] >= ao[1] + ao[3]) this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    else this.i.push(b + 1, b + 2, b + 3, b + 1, b + 3, b);
  }
  geometrie() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

export class Sculpture {
  constructor() { this.cubes = new Map(); }
  poser(x, y, z, c) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (typeof c === 'function') c = c(x, y, z);
    if (c == null) return this;
    this.cubes.set(cle(x, y, z), [x, y, z, c]);
    return this;
  }
  oter(x, y, z) { this.cubes.delete(cle(Math.round(x), Math.round(y), Math.round(z))); return this; }
  a(x, y, z) { return this.cubes.has(cle(x, y, z)); }
  boite(x0, y0, z0, x1, y1, z1, c) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.poser(x, y, z, c);
    return this;
  }
  boule(cx, cy, cz, rx, ry, rz, c) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1) this.poser(x, y, z, c);
    return this;
  }
  /** Trait épais passant par une liste de points [x, y, z, rayon]. */
  trait(points, c) {
    for (let k = 1; k < points.length; k++) {
      const [a, b] = [points[k - 1], points[k]], l = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.5) || 1;
      for (let i = 0; i <= l; i++) {
        const t = i / l, m = j => a[j] + (b[j] - a[j]) * t, r = Math.max(0.5, m(3));
        if (r <= 0.5) this.poser(m(0), m(1), m(2), c); else this.boule(m(0), m(1), m(2), r, r, r, c);
      }
    }
    return this;
  }
  /** La même forme en cubes k fois plus gros, pour les objets vus de loin. */
  reduire(k) {
    const r = new Sculpture(), n = new Map();
    for (const [x, y, z, c] of this.cubes.values()) { const q = [Math.round(x / k), Math.floor(y / k), Math.round(z / k)], i = q.join(); if (!n.has(i)) n.set(i, [0, q, c]); n.get(i)[0]++; }
    for (const [v, q, c] of n.values()) if (v > k * k * k * 0.3 || q[0] === 0 && q[2] === 0) r.poser(...q, c);
    return r;
  }
  miroir() { for (const [x, y, z, c] of [...this.cubes.values()]) this.poser(-x, y, z, c); return this; }
  /** sansDessous : les faces tournées vers le sol, jamais vues, ne sont pas créées. */
  geometrie(taille = 0.1, grain = 0.12, sansDessous = false) {
    const tas = new Tas();
    for (const [x, y, z, c] of this.cubes.values()) {
      teinte.set(c).multiplyScalar(1 - grain / 2 + hasard(x, y, z) * grain);
      for (const { n, u, v } of FACES) {
        if ((sansDessous && n[1] < 0) || this.a(x + n[0], y + n[1], z + n[2])) continue;
        const coins = [], ao = [];
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          coins.push([0, 1, 2].map(k => ([x, y, z][k] + n[k] / 2 + u[k] * i / 2 + v[k] * j / 2) * taille));
          const vois = (p, q) => this.a(x + n[0] + u[0] * p + v[0] * q, y + n[1] + u[1] * p + v[1] * q, z + n[2] + u[2] * p + v[2] * q) ? 1 : 0;
          const s1 = vois(i, 0), s2 = vois(0, j);
          ao.push(OMBRE[s1 && s2 ? 0 : 3 - s1 - s2 - vois(i, j)]);
        }
        tas.face(coins, n, teinte, ao);
      }
    }
    return tas.geometrie();
  }
}

// ---------- Matière commune ----------
// La Ronce éteint les couleurs du monde ; chaque source libérée les fait revenir en onde.
export const commun = {
  uTemps: { value: 0 },
  uZones: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, // x, z, rayon malade, rayon guéri
  uPres: { value: new THREE.Vector4() }, // carré couvert par le terrain fin
  uJoueur: { value: new THREE.Vector3() },
};
/** options : grain (petits carreaux de couleur), troue (s'efface devant le héros), vent, eau, vif (jamais éteint), loin (terrain grossier de l'horizon) */
export function matiere(options = {}, params = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...params });
  m.defines = {};
  for (const o of Object.keys(options)) if (options[o]) m.defines[o.toUpperCase()] = 1;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, commun);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vMonde; uniform float uTemps;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef VENT
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5;
        #else
          float ph = 0.;
        #endif
        transformed.x += sin(uTemps * 1.6 + ph) * .05 * position.y; transformed.z += cos(uTemps * 1.2 + ph) * .035 * position.y;
      #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 mo = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        mo = instanceMatrix * mo;
      #endif
      vMonde = (modelMatrix * mo).xyz;
      #ifdef GRAIN
        vMonde -= normal * .02; // un peu sous la face : la couleur ne tremble pas loin de l'origine
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMonde; uniform float uTemps; uniform vec4 uZones[4]; uniform vec3 uJoueur; uniform vec4 uPres;
      float alea(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef LOIN
        if (vMonde.x > uPres.x && vMonde.z > uPres.y && vMonde.x < uPres.z && vMonde.z < uPres.w) discard; // là, le terrain fin est en place
      #endif
      #ifdef TROUE
        vec3 vj = uJoueur - cameraPosition, vp = vMonde - cameraPosition;
        float lg = length(vj), av = dot(vp, vj / lg);
        if (av < lg - 1.2) {
          float ec = length(vp - vj / lg * av);
          if (ec < 3.4 && alea(floor(vec3(gl_FragCoord.xy * .5, 1.))) > smoothstep(1.7, 3.4, ec)) discard;
        }
      #endif
      #ifdef GRAIN
        vec3 pc = floor(vMonde * 4. + .002);
        diffuseColor.rgb *= .9 + .2 * alea(pc);
      #endif
      #ifdef EAU
        vec2 q = floor(vMonde.xz * 2.5) / 2.5;
        float o = sin(q.x * .9 + uTemps * .8 + sin(q.y * .6 + uTemps * .5) * 2.) + sin(q.y * 1.1 - uTemps * .7);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .74, .72), step(1.45, o) * .7);
        diffuseColor.rgb *= .92 + .16 * alea(vec3(q, 2.));
      #endif
      #ifndef VIF
        float mal = 0.;
        for (int i = 0; i < 4; i++) {
          float dz = distance(vMonde.xz, uZones[i].xy) + (alea(floor(vec3(vMonde.xz, 3.))) - .5) * 3.;
          mal = max(mal, (1. - smoothstep(uZones[i].z - 7., uZones[i].z, dz)) * smoothstep(uZones[i].w - 1., uZones[i].w + 2., dz));
        }
        float gris = dot(diffuseColor.rgb, vec3(.3, .55, .15));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gris) * vec3(.74, .78, .92) * .8 + vec3(.03, .028, .042), mal * .8);
      #endif`);
  };
  m.customProgramCacheKey = () => Object.keys(m.defines).join();
  return m;
}

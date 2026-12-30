// Dernière étape de l'image : le reflet de la salle sur le parquet verni, puis le rayonnement des lumières.
import * as THREE from 'three';

const plein = new THREE.PlaneGeometry(2, 2), oeil = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), VERT = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const passe = (frag, uniforms) => new THREE.Mesh(plein, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false }));
const cible = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o });

export class Rendu {
  constructor(R) {
    this.R = R; this.beau = true; this.reflet = cible({ samples: 0 }); this.image = cible({ samples: 4 }); this.flou = [0, 1, 2].flatMap(() => [cible({ depthBuffer: false }), cible({ depthBuffer: false })]);
    // Uniformes du parquet, lus par sa matière.
    this.sol = { tReflet: { value: this.reflet.texture }, ecran: { value: new THREE.Vector2(1, 1) }, force: { value: 0 } };
    this.clair = passe('varying vec2 v; uniform sampler2D t; void main() { vec3 c = min(texture2D(t, v).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.15, 2.4, l), 1.); }', { t: { value: null } });
    this.gauss = passe('varying vec2 v; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, v).rgb * .227; c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * .316; c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.finale = passe(`varying vec2 v; uniform sampler2D t, a, b, c; uniform float eclat; uniform vec3 teinte;
      vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main() { vec3 h = texture2D(a, v).rgb * .55 + texture2D(b, v).rgb * .5 + texture2D(c, v).rgb * .55; vec3 x = texture2D(t, v).rgb + h * eclat; vec2 q = v - .5; x *= 1. - dot(q, q) * .62; x += teinte * dot(q, q); x *= .78; float m = max(x.r, max(x.g, x.b)) + 1e-4; x = mix(film(x), x / m * film(vec3(m)).r, .72);
       
      float g = dot(x, vec3(.3, .59, .11)); x = mix(vec3(g), x, 1.1);
      gl_FragColor = linearToOutputTexel(vec4(x, 1.)); }`, { t: { value: this.image.texture }, a: { value: this.flou[0].texture }, b: { value: this.flou[2].texture }, c: { value: this.flou[4].texture }, eclat: { value: 0.5 }, teinte: { value: new THREE.Color(0, 0, 0) } });
  }
  taille() {
    const v = this.R.getDrawingBufferSize(new THREE.Vector2()), w = v.x, h = v.y; this.image.setSize(w, h); this.reflet.setSize(w >> 1, h >> 1); this.sol.ecran.value.set(w, h); let k = 2; for (let i = 0; i < 6; i += 2) { k *= 2; for (const f of [this.flou[i], this.flou[i + 1]]) f.setSize(Math.max(2, Math.floor(w / k)), Math.max(2, Math.floor(h / k))); }
  }
  poser(m, vers) { this.R.setRenderTarget(vers); this.R.render(m, oeil); }
  dessiner(S, cam, caches) {
    const R = this.R; if (!this.beau) { this.sol.force.value = 0; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.setRenderTarget(null); R.render(S, cam); return; }
    // Reflet : la même salle, retournée sous le sol, vue par la même caméra.
    const vus = caches.map(o => o.visible), fond = S.background, brume = S.fog, ombres = R.shadowMap.autoUpdate; R.toneMapping = THREE.NoToneMapping; caches.forEach(o => { o.visible = false; }); S.background = null; S.scale.y = -1; S.updateMatrixWorld(true); R.shadowMap.autoUpdate = false; R.setRenderTarget(this.reflet); R.setClearColor(0, 0); R.clear(); R.render(S, cam);
    S.scale.y = 1; S.updateMatrixWorld(true); caches.forEach((o, i) => { o.visible = vus[i]; }); S.background = fond; S.fog = brume; R.shadowMap.autoUpdate = ombres; this.sol.force.value = 1;
    R.setRenderTarget(this.image); R.clear(); R.render(S, cam);
    let source = this.image; for (let i = 0; i < 3; i++) {
      const [x, y] = [this.flou[i * 2], this.flou[i * 2 + 1]], u = this.gauss.material.uniforms;
      if (!i) { this.clair.material.uniforms.t.value = source.texture; this.poser(this.clair, x); source = x; }
      u.t.value = source.texture; u.d.value.set(1.2 / x.width, 0); this.poser(this.gauss, y); u.t.value = y.texture; u.d.value.set(0, 1.2 / x.height); this.poser(this.gauss, x); source = x;
    }
    this.poser(this.finale, null);
  }
  // Matière du parquet : reflet adouci, plus net à la jonction des lattes cirées.
  parquet(carte) {
    const m = new THREE.MeshStandardMaterial({ map: carte, roughness: 0.55, metalness: 0, envMapIntensity: 0.25 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.sol); s.fragmentShader = 'uniform sampler2D tReflet; uniform vec2 ecran; uniform float force;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `if (force > 0.) { vec2 p = gl_FragCoord.xy / ecran, k = vec2(1.6) / ecran; float r = diffuseColor.r * 6.; vec3 q = vec3(0.); for (int i = -2; i <= 2; i++) q += texture2D(tReflet, p + k * vec2(float(i) * .8, float(i) * 1.7 + r)).rgb + texture2D(tReflet, p + k * vec2(float(i) * 1.7, -float(i))).rgb; outgoingLight += min(q * .1, vec3(.8)) * .42; }\n#include <opaque_fragment>`); }; return m;
  }
}

// Petit studio de photo : de grandes boîtes à lumière qui se reflètent dans le vernis des jouets.
export function studio(R) {
  const s = new THREE.Scene(), b = (c, f, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(0x2a1e30); b(0xfff0d8, 7, 0, 6, 1.5, 5, 3); b(0x3b86ff, 4, -6, 1.5, 0, 3, 5); b(0xff8a26, 4, 6, 1.5, 0, 3, 5); b(0xffe2c0, 1.6, 0, 2, 7, 7, 2);
  const g = new THREE.PMREMGenerator(R), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
}

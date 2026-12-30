// Rendu à l'encre : la scène en aplats (voir matiere dans voxels.js), puis un seul passage plein écran
// qui trace les contours d'après la profondeur et peint un ciel en petits carrés.
import * as THREE from 'three';
import { commun } from './voxels.js';

let cible = null, taille = new THREE.Vector2(), avant = '';
const miel = new THREE.Color('#f3c98c'), gris = new THREE.Color();
const ecran = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), feuille = new THREE.Scene();
const passe = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { image: { value: null }, fond: { value: null }, res: { value: taille }, trait: { value: 1 }, pres: { value: 0.5 }, loin: { value: 100 }, pas: { value: 0.001 }, inv: { value: new THREE.Matrix4() }, monde: { value: new THREE.Matrix4() }, brume: { value: new THREE.Color() }, jour: { value: 1 }, temps: { value: 0 }, dehors: { value: 1 } },
  vertexShader: 'varying vec2 uvw; void main() { uvw = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    precision highp float; precision highp sampler2D;
    varying vec2 uvw; uniform sampler2D image, fond; uniform vec2 res; uniform float trait, pres, loin, pas, jour, temps, dehors; uniform mat4 inv, monde; uniform vec3 brume;
    float al(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float br(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(al(i), al(i + vec2(1, 0)), f.x), mix(al(i + vec2(0, 1)), al(i + vec2(1, 1)), f.x), f.y); }
    // inverse de la distance : varie en ligne droite sur une face plate, donc tout écart est une arête
    float iw(vec2 d) { float z = texture2D(fond, uvw + d / res).x; return (loin - z * (loin - pres)) / (loin * pres); }
    vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    vec3 ciel() {
      vec4 v = inv * vec4(uvw * 2. - 1., .5, 1.); vec3 r = normalize(mat3(monde) * (v.xyz / v.w));
      vec2 k = floor(vec2(atan(r.x, -r.z), asin(clamp(r.y, -1., 1.))) / .0131), a = k * .0131; // des carrés fixés au ciel
      float h = a.y + (br(k * .11) - .5) * .07; vec3 b = brume, haut = vec3(.17, .47, .49) * jour, c = h > .46 ? haut * .72 : h > .34 ? haut : h > .24 ? mix(b, haut, .72) : h > .15 ? mix(b, haut, .42) : h > .07 ? mix(b, haut, .16) : b;
      float ds = distance(a * vec2(cos(a.y), 1.), vec2(-.35, .3)); if (ds < .15) c = mix(c, vec3(1., .93, .76), ds < .137 ? .9 : .6) * mix(.8, 1., jour);
      vec2 n = k + vec2(temps * .35, 0.); n.x = floor(n.x);
      float n1 = br(n * vec2(.035, .11) + 3.) * .65 + br(n * vec2(.1, .24) + 9.) * .35, n2 = br((n - vec2(0., 3.)) * vec2(.035, .11) + 3.) * .65 + br((n - vec2(0., 3.)) * vec2(.1, .24) + 9.) * .35;
      if (n1 > .62 && a.y > .08) c = n2 > .62 ? mix(c, vec3(1., .92, .76), .25 + .65 * jour) : mix(c, vec3(.93, .60, .42), .2 + .6 * jour);
      return srgb(c);
    }
    void main() {
      vec3 c = srgb(texture2D(image, uvw).rgb); float z = texture2D(fond, uvw).x, i0 = iw(vec2(0.)), w = 1. / i0; bool vide = z > .99999;
      if (vide && dehors > .5) c = ciel();
      float main_ = .75 + .55 * br(gl_FragCoord.xy / (26. * trait)); // la main tremble un peu
      // trait épais : un saut net de profondeur
      float d = max(1., 2.3 * trait * main_ * clamp(1.35 - w / 55., .4, 1.)), ext = 0., q = d * .707, seuil = .55 + w * .035, m = w;
      float e[8]; e[0] = iw(vec2(d, 0.)); e[1] = iw(vec2(-d, 0.)); e[2] = iw(vec2(0., d)); e[3] = iw(vec2(0., -d)); e[4] = iw(vec2(q, q)); e[5] = iw(vec2(-q, -q)); e[6] = iw(vec2(q, -q)); e[7] = iw(vec2(-q, q));
      for (int k = 0; k < 4; k++) { float a = e[k * 2], b = e[k * 2 + 1], s = abs(a + b - 2. * i0), p = max(i0, max(a, b)); m = min(m, 1. / p); ext = max(ext, smoothstep(seuil, seuil * 1.5, s / (p * p) * (p > i0 ? 1. : p / min(a, b) * .5))); }
      // trait fin : un pli entre deux faces
      float f = max(1., trait * .9), l = max(abs(iw(vec2(f, 0.)) + iw(vec2(-f, 0.)) - 2. * i0), abs(iw(vec2(0., f)) + iw(vec2(0., -f)) - 2. * i0)), pli = smoothstep(.45, 1.1, l * w / (f * pas)) * clamp(1.25 - w / 42., 0., 1.);
      if (!vide) c = mix(c, c * vec3(.50, .42, .50), pli * .85);
      float air = vide ? 1. : 0.; c = mix(c, vec3(.13, .075, .14), ext * clamp(1.15 - m / 75., 0., 1.) * .93);
      gl_FragColor = vec4(c, 1.);
    }`,
});
{ const f = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), passe); f.frustumCulled = false; feuille.add(f); }

function preparer(rendu, qualite) {
  rendu.getDrawingBufferSize(taille); const k = `${taille.x}/${taille.y}/${qualite}`; if (k === avant) return; avant = k; cible?.depthTexture.dispose(); cible?.dispose();
  cible = new THREE.WebGLRenderTarget(taille.x, taille.y, { samples: qualite > 1 ? 4 : 0, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(taille.x, taille.y) });
  cible.texture.colorSpace = THREE.SRGBColorSpace; passe.uniforms.image.value = cible.texture; passe.uniforms.fond.value = cible.depthTexture;
}
export function dessiner(rendu, scene, camera, soleil, ambiance, vue) {
  preparer(rendu, vue.qualite); const u = passe.uniforms, s = soleil.color, fort = Math.max(s.r, s.g, s.b) * soleil.intensity / Math.PI, a = ambiance.intensity / 1.5;
  commun.uPlein.value = Math.max(fort, 0.1); commun.uOmbre.value.setRGB(0.36 * a, 0.29 * a, 0.53 * a);
  // l'air se réchauffe, le jour seulement
  const b = scene.background, clair = Math.max(b.r, b.g, b.b), jour = Math.min(1, clair / 0.62); if (!vue.sousTerre) b.lerp(gris.copy(miel).multiplyScalar(jour), 0.55 * jour); scene.fog.color.copy(b);
  u.trait.value = Math.max(0.8, taille.y / 1080, Math.min(taille.x, taille.y) / 620); u.pres.value = camera.near; u.loin.value = camera.far; u.pas.value = 2 * Math.tan(camera.fov * Math.PI / 360) / taille.y;
  u.inv.value.copy(camera.projectionMatrixInverse); u.monde.value.copy(camera.matrixWorld); u.brume.value.copy(b); u.jour.value = jour; u.temps.value = commun.uTemps.value; u.dehors.value = vue.sousTerre ? 0 : 1;
  rendu.setRenderTarget(cible); rendu.render(scene, camera); rendu.setRenderTarget(null); u.monde.value.copy(camera.matrixWorld); rendu.render(feuille, ecran);
}

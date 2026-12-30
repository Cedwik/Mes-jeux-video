// À importer en premier : permet de charger les modules du jeu dans node, avec la copie locale de three.
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return n(s === 'three' ? new URL('../../grandcorne/three/three.module.js', '${import.meta.url}').href : s, c); }`));

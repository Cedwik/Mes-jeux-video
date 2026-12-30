// Essai : passer du rendu habituel au rendu à l'encre pendant la partie, et comparer la fluidité.
import { vue } from './scene.js';
import { commun } from './voxels.js';

export function essayer(options, garder) {
  const bouton = document.getElementById('rendu'), nom = bouton.querySelector('b'), chiffre = bouton.querySelector('span');
  let images = 0, debut = 0;
  const poser = v => { vue.encre = options.encre = v; commun.uEncre.value = v ? 1 : 0; nom.textContent = v ? 'Encre' : 'Habituel'; chiffre.textContent = '…'; images = 0; debut = 0; bouton.setAttribute('aria-label', `Rendu ${v ? 'à l\'encre' : 'habituel'}, toucher pour changer`); };
  poser(options.encre ?? true);
  bouton.onclick = () => { poser(!vue.encre); garder(); bouton.blur(); };
  const compter = t => { // moyenne sur une seconde ; une image très longue (onglet caché) remet à zéro
    if (!debut) { debut = t; images = 0; } else if (++images && t - debut >= 1000) { if (t - debut < 3000) chiffre.textContent = `${Math.round(images * 1000 / (t - debut))} images/s`; debut = t; images = 0; }
    requestAnimationFrame(compter);
  };
  requestAnimationFrame(compter);
}

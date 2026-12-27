// Les cinq familles d'énigmes. Chaque fabrique renvoie :
// { titre, couleur, consigne, monter(zone, api), indice(), solution }
// api.gagner(), api.perdre(raison), api.son(nom), api.attendre(ms)

const alea = n => Math.floor(Math.random() * n);
const pioche = t => t[alea(t.length)];
export function melanger(t) {
  const a = [...t];
  for (let i = a.length - 1; i > 0; i--) { const j = alea(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Typographie française : espace insécable avant les signes doubles, trait d'union insécable.
export const typo = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/-(le|vous|je|il)\b/g, '\u2011$1');
const el = (balise, classe, texte) => {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = typo(texte);
  return e;
};
const bouton = (classe, texte) => { const b = el('button', classe, texte); b.type = 'button'; return b; };

// ---------------------------------------------------------------- devinettes
// Première réponse = la bonne. Pour en ajouter une, il suffit d'ajouter une ligne.
export const DEVINETTES = [
  ["J'ai des villes sans maisons, des forêts sans arbres et des mers sans eau. Que suis-je ?", ['Une carte', 'Un rêve', 'Un miroir', 'Un désert'], 'On la déplie quand on est perdu.'],
  ["Plus on m'enlève de matière, plus je deviens grand. Que suis-je ?", ['Un trou', 'Une montagne', 'Un feu', 'Un secret'], 'On tombe parfois dedans.'],
  ["Je parle sans bouche et je réponds toujours en dernier. Que suis-je ?", ["L'écho", 'Le vent', "L'ombre", 'Le silence'], 'Criez dans une grotte pour me rencontrer.'],
  ["Plus je sèche, plus je suis mouillée. Que suis-je ?", ['Une serviette', 'Une éponge de mer', 'La pluie', 'Une flaque'], 'Je sers après le bain.'],
  ["On me casse avant de se servir de moi. Que suis-je ?", ['Un œuf', 'Une épée', 'Une bougie', 'Une clé'], 'Je finis souvent dans une poêle.'],
  ["J'ai des dents, mais je ne mords jamais. Que suis-je ?", ['Un peigne', 'Un dragon', 'Un loup', 'Un piège à ours'], 'Je passe dans les cheveux.'],
  ["Je monte et je descends sans jamais bouger. Que suis-je ?", ['Un escalier', 'La marée', 'Un oiseau', 'La lune'], 'Vos pieds me connaissent bien.'],
  ["Je te suis au soleil et je disparais dans le noir. Que suis-je ?", ['Ton ombre', 'Ton reflet', 'Ton souffle', 'Ton nom'], 'Je suis plus longue le soir.'],
  ["Il t'appartient, mais les autres s'en servent plus que toi. Qu'est-ce ?", ['Ton prénom', 'Ton cheval', 'Ton épée', 'Ton argent'], 'On te le donne à la naissance.'],
  ["Dès que l'on me nomme, je disparais. Que suis-je ?", ['Le silence', 'Le fantôme', 'Le brouillard', 'Le sommeil'], 'Chut.'],
  ["J'ai un chapeau mais pas de tête, un pied mais pas de chaussure. Que suis-je ?", ['Un champignon', 'Un épouvantail', 'Un tabouret', 'Un clou'], 'Je pousse dans les bois après la pluie.'],
  ["Je suis plein de trous et pourtant je retiens l'eau. Que suis-je ?", ['Une éponge', 'Un filet', 'Un panier', 'Une passoire'], 'Pressez-moi pour voir.'],
  ["Trois chevaliers partagent trois miches en trois minutes. Au même rythme, combien de minutes faut-il à cent chevaliers pour partager cent miches ?", ['3', '100', '33', '300'], 'Chaque chevalier partage une miche.'],
  ["Le père de la mage a quatre filles : Avril, Mai, Juin, et la quatrième. La mage n'est ni Avril, ni Mai, ni Juin. Qui est la quatrième ?", ['La mage', 'Juillet', 'Août', 'Mars'], 'Relisez les premiers mots.'],
  ["Un nain a dix-sept moutons. Tous s'enfuient sauf neuf. Combien lui en reste-t-il ?", ['9', '8', '17', '0'], '« Sauf » est le mot important.'],
  ["Plus il y en a, moins on voit. Qu'est-ce ?", ["L'obscurité", 'La lumière', 'Les étoiles', 'Les fenêtres'], 'Une torche la fait fuir.'],
];

function devinette(vues) {
  let libres = DEVINETTES.map((_, i) => i).filter(i => !vues.includes(i));
  if (!libres.length) { vues.length = 0; libres = DEVINETTES.map((_, i) => i); }
  const n = pioche(libres); vues.push(n);
  const [question, reponses, aide] = DEVINETTES[n];
  return choix({ titre: 'La devinette', couleur: 'bleu', consigne: question, reponses: reponses.map(r => ({ texte: r })), aide });
}

// Énigme à quatre réponses ; reponses[0] est la bonne.
function choix({ titre, couleur, consigne, reponses, aide, dessin }) {
  return {
    titre, couleur, consigne, solution: { type: 'choix' },
    monter(zone, api) {
      if (dessin) zone.append(dessin());
      const g = el('div', reponses[0].svg ? 'choix images' : 'choix');
      melanger(reponses).forEach(r => {
        const b = bouton('reponse', r.texte);
        if (r.svg) { b.innerHTML = r.svg; b.setAttribute('aria-label', r.nom); }
        if (r === reponses[0]) b.dataset.juste = '1';
        b.onclick = async () => {
          g.querySelectorAll('button').forEach(x => { x.disabled = true; });
          const ok = r === reponses[0];
          b.classList.add(ok ? 'juste' : 'faux');
          if (!ok) g.querySelector('[data-juste]').classList.add('juste');
          await api.attendre(ok ? 650 : 1500);
          ok ? api.gagner() : api.perdre();
        };
        g.append(b);
      });
      zone.append(g);
    },
    indice: () => aide,
  };
}

// ---------------------------------------------------------------- suites et tableau de blasons
const FORMES = {
  étoile: 'M24 5l5.6 12.3 13.4 1.6-9.9 9.2 2.6 13.3L24 34.8 12.3 41.4l2.6-13.3L5 18.9l13.4-1.6z',
  losange: 'M24 4l15 20-15 20L9 24z',
  cercle: 'M24 6a18 18 0 1 0 .01 0z',
  bouclier: 'M8 8h32v15c0 10-7 16-16 21C15 39 8 33 8 23z',
};
const COULEURS = { rouge: '#e0402f', bleue: '#2f8fe0', jaune: '#f5bb2d' };
const blason = (f, c, n = 1) => {
  const p = { 1: [[0, 0, 1]], 2: [[-1, 11, .54], [23, 11, .54]], 3: [[11, -1, .52], [-1, 23, .52], [23, 23, .52]] }[n];
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${p.map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="${FORMES[f]}" fill="${COULEURS[c]}" stroke="#1d1218" stroke-width="${2.6 / s}" stroke-linejoin="round"/>`).join('')}</svg>`;
};

function blasons() {
  const f = melanger(Object.keys(FORMES)).slice(0, 3), c = melanger(Object.keys(COULEURS)), n = melanger([1, 2, 3]);
  const d1 = 1 + alea(2), d2 = 3 - d1;
  const cases = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) cases.push([f[(x + y * d1) % 3], c[(x + y * d2) % 3], n[y]]);
  const bon = cases[8], autre = (t, v) => pioche(t.filter(x => x !== v));
  const rep = v => ({ svg: blason(...v), nom: `${v[2]} ${v[0]}, couleur ${v[1]}` });
  const faux = [[autre(f, bon[0]), bon[1], bon[2]], [bon[0], autre(c, bon[1]), bon[2]], [bon[0], bon[1], autre(n, bon[2])]];
  return choix({
    titre: 'Le mur de blasons', couleur: 'vert', consigne: 'Un blason manque sur le mur. Lequel complète la dernière rangée ?',
    reponses: [bon, ...faux].map(rep),
    aide: 'Dans chaque rangée, chaque forme et chaque couleur apparaît une seule fois, et le nombre reste le même.',
    dessin() {
      const g = el('div', 'mur');
      g.innerHTML = cases.map((v, i) => `<div>${i < 8 ? blason(...v) : '<b>?</b>'}</div>`).join('');
      return g;
    },
  });
}

function suite() {
  const a = 1 + alea(6), k = 2 + alea(5), j = 1 + alea(3);
  const [t, aide] = pioche([
    () => [[0, 1, 2, 3, 4, 5].map(i => a + i * (k + 1)), "L'écart est toujours le même."],
    () => [[0, 1, 2, 3, 4, 5].map(i => (1 + a % 3) * 2 ** i), 'Chaque nombre dépend du précédent, deux fois.'],
    () => { const s = [a + 4]; for (let i = 0; i < 5; i++) s.push(s[i] + (i % 2 ? -j : k + j)); return [s, 'On avance, puis on recule un peu.']; },
    () => { const s = [a, a + k]; for (let i = 0; i < 4; i++) s.push(s[i] + s[i + 1]); return [s, 'Additionnez deux voisins.']; },
    () => { const s = [a]; for (let i = 1; i < 6; i++) s.push(s[i - 1] + i + j); return [s, "Regardez comment l'écart grandit."]; },
  ])();
  const bon = t[5], faux = new Set();
  for (const d of melanger([-1, 1, 2, -2, k, 3, -3, 10])) if (faux.size < 3 && bon + d > 0) faux.add(bon + d);
  return choix({
    titre: 'La suite gravée', couleur: 'vert', consigne: 'Quel nombre vient ensuite ?', aide,
    reponses: [bon, ...faux].map(n => ({ texte: String(n) })),
    dessin() { const g = el('div', 'suite'); [...t.slice(0, 5), '?'].forEach(n => g.append(el('span', n === '?' ? 'vide' : '', String(n)))); return g; },
  });
}

// ---------------------------------------------------------------- dalles lumineuses (3 x 3)
function dalles() {
  const appuis = new Set(melanger([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3 + alea(2)));
  const lum = Array(9).fill(true); let coups = 12, boutons = [];
  const croix = i => { const x = i % 3, y = (i / 3) | 0; return [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && a < 3 && b >= 0 && b < 3).map(([a, b]) => b * 3 + a); };
  appuis.forEach(i => croix(i).forEach(c => { lum[c] = !lum[c]; }));
  return {
    titre: 'Les dalles endormies', couleur: 'rouge', solution: { type: 'dalles', appuis },
    consigne: 'Allumez toutes les dalles. Chaque appui change la dalle et ses voisines directes.',
    monter(zone, api) {
      const g = el('div', 'dalles'), reste = el('p', 'compte');
      const peindre = () => {
        boutons.forEach((b, i) => { b.classList.toggle('allume', lum[i]); b.setAttribute('aria-pressed', lum[i]); b.setAttribute('aria-label', `Dalle ${i + 1}, ${lum[i] ? 'allumée' : 'éteinte'}`); });
        reste.textContent = `Encore ${coups} appui${coups > 1 ? 's' : ''}`;
      };
      boutons = lum.map((_, i) => {
        const b = bouton('dalle');
        b.onclick = async () => {
          if (coups <= 0 || lum.every(Boolean)) return;
          b.classList.remove('conseil'); coups--; croix(i).forEach(c => { lum[c] = !lum[c]; });
          appuis.has(i) ? appuis.delete(i) : appuis.add(i);
          api.son('dalle'); peindre();
          if (lum.every(Boolean)) { await api.attendre(600); api.gagner(); }
          else if (!coups) { await api.attendre(600); api.perdre(); }
        };
        g.append(b); return b;
      });
      peindre(); zone.append(g, reste);
    },
    indice() { const i = [...appuis][0]; boutons[i]?.classList.add('conseil'); return 'Appuyez sur la dalle entourée.'; },
  };
}

// ---------------------------------------------------------------- mémoire des runes
const RUNES = [['Feu', 'M24 6c4 8 12 12 12 22a12 12 0 0 1-24 0c0-5 3-8 5-11 1 4 3 5 4 5 1-6 0-10 3-16z', '#e0402f'], ['Eau', 'M24 5c7 11 13 17 13 25a13 13 0 0 1-26 0c0-8 6-14 13-25z', '#2f8fe0'],
  ['Feuille', 'M9 39C7 18 20 8 40 8c1 20-9 32-27 28l-2 5z', '#5fae35'], ['Soleil', 'M24 4l4 9 9-4-4 9 9 4-9 4 4 9-9-4-4 9-4-9-9 4 4-9-9-4 9-4-4-9 9 4z', '#f5bb2d']];
function runes() {
  const suiteR = [alea(4)]; while (suiteR.length < 5) suiteR.push(alea(4));
  let pos = 0, essais = 2, occupe = true, b = [], etat, api;
  const montrer = async () => {
    occupe = true; pos = 0; etat.textContent = 'Regardez bien'; b.forEach(x => { x.disabled = true; });
    await api.attendre(700);
    for (const r of suiteR) { if (!etat.isConnected) return; b[r].classList.add('vive'); api.son('rune' + r); await api.attendre(430); b[r].classList.remove('vive'); await api.attendre(170); }
    b.forEach(x => { x.disabled = false; }); etat.textContent = 'À vous : 0 sur 5'; occupe = false;
  };
  return {
    titre: 'Le chant des runes', couleur: 'violet', solution: { type: 'runes', suite: suiteR },
    consigne: 'Les runes s’éveillent dans un ordre précis. Répétez-le. Vous avez deux essais.',
    monter(zone, a) {
      api = a; const g = el('div', 'runes'); etat = el('p', 'compte'); etat.setAttribute('role', 'status');
      b = RUNES.map(([nom, d, c], i) => {
        const x = bouton('rune'); x.style.setProperty('--c', c); x.setAttribute('aria-label', nom);
        x.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}" fill="${c}" stroke="#1d1218" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
        x.onclick = async () => {
          if (occupe) return;
          x.classList.add('vive'); setTimeout(() => x.classList.remove('vive'), 180);
          if (suiteR[pos] === i) {
            api.son('rune' + i); pos++; etat.textContent = `À vous : ${pos} sur 5`;
            if (pos === 5) { occupe = true; await api.attendre(500); api.gagner(); }
          } else {
            occupe = true; essais--; api.son('faux');
            if (essais) { etat.textContent = 'Raté. Dernier essai.'; await api.attendre(900); montrer(); }
            else { etat.textContent = 'Les runes se taisent.'; await api.attendre(900); api.perdre(); }
          }
        };
        g.append(x); return x;
      });
      zone.append(g, etat); montrer();
    },
    indice() { if (!occupe) montrer(); return 'Les runes rejouent leur chant.'; },
    indicePossible: () => !occupe,
  };
}

// ---------------------------------------------------------------- serrure à combinaison
const RANG = ['premier', 'deuxième', 'troisième'];
export function serrure() {
  const tous = [];
  for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) for (let c = 1; c < 7; c++) if (a !== b && b !== c && a !== c) tous.push([a, b, c]);
  const code = pioche(tous), regles = [];
  const s = code[0] + code[1] + code[2];
  regles.push([`La somme des trois chiffres vaut ${s}.`, t => t[0] + t[1] + t[2] === s]);
  for (let i = 0; i < 3; i++) {
    regles.push([`Le ${RANG[i]} chiffre est ${code[i] % 2 ? 'impair' : 'pair'}.`, t => t[i] % 2 === code[i] % 2]);
    for (let j = 0; j < 3; j++) if (i !== j) {
      if (code[i] === 2 * code[j]) regles.push([`Le ${RANG[i]} chiffre est le double du ${RANG[j]}.`, t => t[i] === 2 * t[j]]);
      if (code[i] > code[j]) { const d = code[i] - code[j]; regles.push([`Le ${RANG[i]} chiffre dépasse le ${RANG[j]} de ${d}.`, t => t[i] - t[j] === d]); regles.push([`Le ${RANG[i]} chiffre est plus grand que le ${RANG[j]}.`, t => t[i] > t[j]]); }
    }
  }
  let reste = tous, indices = [];
  while (reste.length > 1) {
    // on garde une règle utile, pas forcément la plus forte, pour varier
    const utiles = melanger(regles).map(r => [r, reste.filter(r[1])]).filter(([, l]) => l.length < reste.length);
    const [r, l] = indices.length < 2 ? utiles[0] : utiles.sort((x, y) => x[1].length - y[1].length)[0];
    indices.push(r[0]); reste = l;
  }
  const val = [1, 2, 3]; let essais = 3, roues = [], montre = 0;
  return {
    titre: 'La serrure du coffre', couleur: 'or', solution: { type: 'serrure', code }, sansPeine: true,
    consigne: 'Pas de clé ? Trouvez la combinaison : trois chiffres différents, de 1 à 6.',
    monter(zone, api) {
      const l = el('ul', 'pistes'); indices.forEach(t => l.append(el('li', '', t)));
      const g = el('div', 'roues'), info = el('p', 'compte', 'Trois essais'); info.setAttribute('role', 'status');
      roues = val.map((v, i) => {
        const r = el('div', 'roue'), n = el('output', '', String(v)), h = bouton('fleche', '+'), b = bouton('fleche', '−');
        h.setAttribute('aria-label', `Augmenter le ${RANG[i]} chiffre`); b.setAttribute('aria-label', `Diminuer le ${RANG[i]} chiffre`);
        const mettre = x => { val[i] = (x + 5) % 6 + 1; n.textContent = val[i]; api.son('dalle'); };
        h.onclick = () => mettre(val[i] + 1); b.onclick = () => mettre(val[i] - 1);
        r.append(h, n, b); g.append(r); return { r, mettre };
      });
      const ok = bouton('principal', 'Ouvrir');
      ok.onclick = async () => {
        if (val.every((v, i) => v === code[i])) { ok.disabled = true; g.classList.add('juste'); await api.attendre(600); api.gagner(); return; }
        essais--; api.son('faux'); g.classList.remove('non'); void g.offsetWidth; g.classList.add('non');
        info.textContent = essais ? `La serrure résiste. Encore ${essais} essai${essais > 1 ? 's' : ''}.` : 'La serrure se bloque.';
        if (!essais) { ok.disabled = true; await api.attendre(1100); api.perdre(); }
      };
      zone.append(l, g, info, ok);
    },
    indice() { const i = montre++ % 3; roues[i].mettre(code[i]); roues[i].r.classList.add('conseil'); return `Le ${RANG[i]} chiffre est ${code[i]}.`; },
  };
}

// Tirage pour une stèle : jamais deux fois de suite la même famille.
export function enigmeStele(memoire) {
  const familles = { devinette: () => devinette(memoire.vues), blasons, suite, dalles, runes };
  const nom = pioche(Object.keys(familles).filter(f => f !== memoire.derniere));
  memoire.derniere = nom;
  return familles[nom]();
}
export const parNom = { devinette: () => devinette([]), blasons, suite, dalles, runes, serrure };

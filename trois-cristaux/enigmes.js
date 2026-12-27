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
      const g = el('div', reponses[0].svg ? 'choix images' : reponses.every(r => r.texte.length < 5) ? 'choix courts' : 'choix');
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
  const appuis = new Set(melanger([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4 + alea(2)));
  const lum = Array(9).fill(true); let coups = 10, boutons = [];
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
  const suiteR = [alea(4)]; while (suiteR.length < 6) suiteR.push(alea(4));
  let pos = 0, essais = 2, occupe = true, b = [], etat, api;
  const montrer = async () => {
    occupe = true; pos = 0; etat.textContent = 'Regardez bien'; b.forEach(x => { x.disabled = true; });
    await api.attendre(700);
    for (const r of suiteR) { if (!etat.isConnected) return; b[r].classList.add('vive'); api.son('rune' + r); await api.attendre(430); b[r].classList.remove('vive'); await api.attendre(170); }
    b.forEach(x => { x.disabled = false; }); etat.textContent = 'À vous : 0 sur 6'; occupe = false;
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
            api.son('rune' + i); pos++; etat.textContent = `À vous : ${pos} sur 6`;
            if (pos === 6) { occupe = true; await api.attendre(500); api.gagner(); }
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

// ---------------------------------------------------------------- ruse : la faiblesse d'un monstre
const ELEMENTS = {
  'Le feu': ['Elle dévore le bois, et l’eau la tue. Il en a peur.', 'Il fuit ce qui danse sans jambes au bout d’une torche.', 'Il n’approche jamais d’une cheminée en hiver.', 'Ni la pluie, ni l’herbe, ni le grand jour ne l’inquiètent.'],
  'L’eau': ['Il fait un long détour pour éviter les ponts.', 'Il craint ce qui court toujours sans avoir de pieds.', 'Il redoute ce qui tombe sans jamais se blesser.', 'Ni la torche, ni la forêt, ni midi ne l’effraient.'],
  'Les plantes': ['Il déteste ce qui boit par les pieds et grandit sans manger.', 'Il redoute le printemps, et respire mieux en automne.', 'Il ne supporte pas ce qui naît d’une graine.', 'Ni les flammes, ni la rivière, ni l’aube ne l’arrêtent.'],
  'La lumière du jour': ['Il ne sort qu’après le chant des chouettes.', 'Il craint ce qui se lève chaque matin sans avoir dormi.', 'Il fuit ce qui entre par la fenêtre sans la casser.', 'Ni le brasier, ni la mare, ni les ronces ne le gênent.'],
};
export function ruse() {
  const noms = Object.keys(ELEMENTS), bon = pioche(noms);
  return { ...choix({ titre: 'Trouver sa faiblesse', couleur: 'violet', consigne: `${pioche(ELEMENTS[bon])} Que craint-il ?`, reponses: [bon, ...noms.filter(n => n !== bon)].map(t => ({ texte: t })), aide: `Ce n’est pas ceci : ${pioche(noms.filter(n => n !== bon)).toLowerCase()}.` }), sansPeine: true, renoncer: 'Renoncer à la ruse' };
}

// ---------------------------------------------------------------- épreuves des boss, étape 0 à 2
const boss = (e, etape) => ({ ...e, titre: `${e.titre}, ${etape + 1}\u00a0sur\u00a03`, sansPeine: true, renoncer: 'Forcer le passage' });

// Golem : des pierres sur des balances, à classer par poids.
function balances(etape) {
  const n = [3, 4, 5][etape], c = Object.keys(COULEURS), pierres = melanger(Object.keys(FORMES).flatMap(f => c.map(k => [f, k]))).filter((p, i, t) => t.findIndex(q => q[0] === p[0] && q[1] === p[1]) === i);
  const ordre = []; for (const p of pierres) if (ordre.length < n && (n > 4 || !ordre.some(o => o[0] === p[0]))) ordre.push(p); // du plus lourd au plus léger
  const but = [0, n - 1, 1][etape], bon = ordre[but], rep = v => ({ svg: blason(...v), nom: `${v[0]}, couleur ${v[1]}` });
  const autres = melanger(ordre.filter(o => o !== bon)).slice(0, 3);
  return boss(choix({
    titre: 'Le poids des pierres', couleur: 'or', consigne: ['Quelle pierre est la plus lourde ?', 'Quelle pierre est la plus légère ?', 'Quelle pierre arrive deuxième, de la plus lourde à la plus légère ?'][etape],
    reponses: [bon, ...autres].map(rep), aide: 'Le plateau le plus bas porte la pierre la plus lourde. Reliez les balances entre elles.',
    dessin() {
      const g = el('div', 'balances');
      g.innerHTML = melanger(ordre.slice(1).map((l, i) => [ordre[i], l])).map(([lourd, leger]) => {
        const gauche = alea(2), bas = gauche ? 14 : 86, haut = 100 - bas, pose = (v, x, y) => `<svg x="${x - 15}" y="${y - 31}" width="30" height="30" viewBox="0 0 48 48">${blason(...v).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg><path d="M${x - 15} ${y}h30l-5 7h-20z" fill="#e2aa3e" stroke="#1d1218" stroke-width="2" stroke-linejoin="round"/>`;
        return `<svg viewBox="-4 0 108 88" role="img" aria-label="${lourd.join(' ')} pèse plus que ${leger.join(' ')}"><path d="M50 40V80M34 81h32" stroke="#1d1218" stroke-width="5" stroke-linecap="round"/><path d="M${bas} 58L${haut} 34" stroke="#5b3a24" stroke-width="5" stroke-linecap="round"/>${pose(lourd, bas, 60)}${pose(leger, haut, 36)}</svg>`;
      }).join('');
      return g;
    },
  }), etape);
}

// Sorcière : la valeur des ingrédients d'une potion.
const INGREDIENTS = {
  champignon: '<path d="M18 26h12l2 16H16z" fill="#f3e6cf"/><path d="M5 27C5 13 14 6 24 6s19 7 19 21z" fill="#d8382e"/><circle cx="17" cy="18" r="3.5" fill="#fff"/><circle cx="30" cy="16" r="4" fill="#fff"/>',
  fiole: '<path d="M19 5h10v12l11 20q2 6-5 6H13q-7 0-5-6l11-20z" fill="#69d84f"/><path d="M17 5h14" fill="none"/>',
  oeil: '<circle cx="24" cy="24" r="18" fill="#fff8ee"/><circle cx="24" cy="24" r="9" fill="#8a4fd0"/><circle cx="24" cy="24" r="4" fill="#1d1218"/>',
};
function chaudron(etape) {
  const [A, B, C] = melanger(Object.keys(INGREDIENTS)), v = {}, tires = melanger([2, 3, 4, 5, 6, 7, 8, 9]); [A, B, C].forEach((k, i) => { v[k] = tires[i]; });
  const lignes = [[[A, A], [A, B]], [[A, A, A], [A, B, B], [B, C]], [[A, B], [B, C], [A, C]]][etape], but = [[B, B, A], [A, C, C], [A, B, C]][etape];
  const somme = l => l.reduce((s, k) => s + v[k], 0), bon = somme(but), faux = new Set();
  for (const d of melanger([-1, 1, -2, 2, v[A], -v[B]])) if (faux.size < 3 && bon + d > 0) faux.add(bon + d);
  const ligne = (l, r) => `<div>${l.map(k => `<svg viewBox="0 0 48 48" role="img" aria-label="${k === 'oeil' ? 'œil' : k}"><g stroke="#1d1218" stroke-width="2.6" stroke-linejoin="round">${INGREDIENTS[k]}</g></svg>`).join('<i>+</i>')}<i>=</i><b>${r}</b></div>`;
  return boss(choix({
    titre: 'Le chaudron', couleur: 'violet', consigne: 'Chaque ingrédient a toujours la même valeur. Que vaut la dernière potion ?',
    reponses: [bon, ...faux].map(n => ({ texte: String(n) })),
    aide: etape < 2 ? `Commencez par la première ligne : un seul ingrédient, qui vaut ${v[A]}.` : 'Additionnez les trois lignes : chaque ingrédient y est exactement deux fois.',
    dessin() { const g = el('div', 'chaudron'); g.innerHTML = lignes.map(l => ligne(l, somme(l))).join('') + ligne(but, '?'); return g; },
  }), etape);
}

// Dragon : retenir le passage sûr entre les flammes.
function souffle(etape) {
  const L = [4, 4, 5][etape], H = [4, 5, 5][etape], long = [5, 7, 9][etape]; let chemin;
  do { // marche au hasard, de la rangée du bas à celle du haut
    chemin = [[alea(L), H - 1]];
    while (chemin[chemin.length - 1][1] > 0) {
      const [x, y] = chemin[chemin.length - 1], v = [[x, y - 1], [x - 1, y], [x + 1, y]].filter(([a, b]) => a >= 0 && a < L && !chemin.some(c => c[0] === a && c[1] === b)); chemin.push(pioche(v));
    }
  } while (chemin.length !== long);
  const suiteC = chemin.map(([x, y]) => y * L + x); let pos = 0, essais = 2, occupe = true, b = [], etat, api;
  const montrer = async () => {
    occupe = true; pos = 0; b.forEach(x => { x.disabled = true; x.classList.remove('sur', 'brule'); }); etat.textContent = 'Retenez le passage';
    await api.attendre(600);
    for (const c of suiteC) { if (!etat.isConnected) return; b[c].classList.add('sur'); api.son('dalle'); await api.attendre(300); }
    await api.attendre(700); b.forEach(x => { x.classList.remove('sur'); x.disabled = false; }); etat.textContent = 'À vous, en partant du bas'; occupe = false;
  };
  return boss({
    titre: 'Le souffle du dragon', couleur: 'rouge', solution: { type: 'souffle', suite: suiteC }, consigne: 'Un seul passage évite les flammes. Refaites-le, dalle après dalle. Deux essais.',
    monter(zone, a) {
      api = a; const g = el('div', 'souffle'); g.style.gridTemplateColumns = `repeat(${L}, 1fr)`; etat = el('p', 'compte'); etat.setAttribute('role', 'status');
      b = Array.from({ length: L * H }, (_, i) => {
        const x = bouton('braise'); x.setAttribute('aria-label', `Rangée ${H - ((i / L) | 0)} depuis le bas, colonne ${i % L + 1}`);
        x.onclick = async () => {
          if (occupe || suiteC.slice(0, pos).includes(i)) return;
          if (suiteC[pos] === i) { x.classList.add('sur'); api.son('dalle'); if (++pos === suiteC.length) { occupe = true; await api.attendre(500); api.gagner(); } return; }
          occupe = true; essais--; x.classList.add('brule'); api.son('mal');
          if (essais) { etat.textContent = 'Brûlé ! Dernier essai.'; await api.attendre(900); montrer(); } else { etat.textContent = 'Les flammes se referment.'; await api.attendre(900); api.perdre(); }
        };
        g.append(x); return x;
      });
      zone.append(g, etat); montrer();
    },
    indice() { montrer(); return 'Le passage se montre encore une fois.'; }, indicePossible: () => !occupe,
  }, etape);
}
export const EPREUVES = { golem: balances, sorciere: chaudron, dragon: souffle };

// Tirage pour une stèle : jamais deux fois de suite la même famille.
export function enigmeStele(memoire) {
  const familles = { devinette: () => devinette(memoire.vues), blasons, suite, dalles, runes };
  const nom = pioche(Object.keys(familles).filter(f => f !== memoire.derniere));
  memoire.derniere = nom;
  return familles[nom]();
}
export const parNom = { devinette: () => devinette([]), blasons, suite, dalles, runes, serrure, ruse, golem: () => balances(2), sorciere: () => chaudron(2), dragon: () => souffle(2) };

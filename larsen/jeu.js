// Chef d'orchestre : accueil, déroulement du match, affichage. Les règles sont dans regles.js.
import { Match, PERSOS, BONUS } from './regles.js';
import { Cerveau, NIVEAUX } from './ia.js';
import { Salle } from './scene.js';
import { Sons } from './sons.js';
import { Commandes } from './commandes.js';
import { dire, VOIX } from './commentaires.js';
import { Salon } from './salon.js';
import { nouveauCode, lireCode } from './reseau.js';

const $ = s => document.querySelector(s), NOMS = ['Basse-Cour', 'Haute-Tension'], CL = ['bleu', 'orange'], CLE = 'larsen-1';
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, tactile = matchMedia('(pointer: coarse)').matches;
const reglages = { perso: ['gaspard', 'igor'], mode: 'seul', salle: 'garage', buts: '5', bonus: 'oui', son: 'tout', gagnes: {}, nom: '' };
try { Object.assign(reglages, JSON.parse(localStorage.getItem(CLE)) || {}); } catch {}
if (reglages.son === true) reglages.son = 'tout'; if (reglages.son === false) reglages.son = 'muet'; // réglage de la version 0.1
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch {} };

let salle; try { salle = new Salle($('#vue')); } catch (e) { $('#panne').hidden = false; throw e; }
const sons = new Sons(), cmd = new Commandes($('#vue'), salle, $('#manches')), portraits = salle.portraits();
sons.regler(reglages.son); let sonAvant = reglages.son === 'muet' ? 'tout' : reglages.son;
let match, cerveaux = [], humains = [], etat = 'menu', arret = 0, finDans = 0, silence = 0, tourChoix = 0, compte = -1, paliers = 0, camp = 0;
const enLigne = () => salon.ouvert, invite = () => salon.ouvert && !salon.hote, solo = () => reglages.mode === 'seul' || reglages.mode === 'ligne';

// --- Accueil ---
const OPTIONS = {
  mode: [['seul', 'Seul'], ['ensemble', 'À deux,<br>ensemble'], ['face', 'À deux,<br>face à face'], ['ligne', 'En ligne']],
  salle: Object.entries(NIVEAUX).map(([k, n]) => [k, n.nom]), buts: [['3', '3'], ['5', '5'], ['9', '9']], bonus: [['oui', 'Avec'], ['non', 'Sans']], son: [['tout', 'Tous les sons'], ['effets', 'Sans musique'], ['muet', 'Aucun son']],
};
function accueil() {
  for (const d of document.querySelectorAll('.rangee')) { const n = d.dataset.nom; d.innerHTML = OPTIONS[n].map(([v, t]) => `<label><input type="radio" name="${n}" value="${v}" ${reglages[n] === v ? 'checked' : ''}><span>${t}${n === 'salle' ? `<small>${reglages.gagnes[v] ? 'déjà gagné' : { garage: 'facile', club: 'corsé', stade: 'féroce' }[v]}</small>` : ''}</span></label>`).join(''); }
  $('#nom').value = reglages.nom; dessinerPersos(); dessinerSalon();
}
function dessinerPersos() {
  const deux = !solo(), eq2 = reglages.mode === 'face' ? 1 : 0; $('#f-perso legend').textContent = deux ? `Vos musiciens : au joueur ${tourChoix + 1} de choisir` : 'Votre musicien';
  $('.persos').innerHTML = Object.entries(PERSOS).map(([k, p]) => { const j = reglages.perso.indexOf(k), pris = deux && j >= 0; return `<label class="${pris ? 'pris' : ''}"><input type="${deux ? 'button' : 'radio'}" name="perso" value="${k}" aria-label="${p.nom}, ${p.trait}${pris ? ', joueur ' + (j + 1) : ''}" ${!deux && j === 0 ? 'checked' : ''}><span><img alt="" src="${portraits[k + (j === 1 && deux ? eq2 : 0)]}"><b>${p.nom}</b><small>${p.trait}</small></span>${pris ? `<em>J${j + 1}</em>` : ''}</label>`; }).join('');
  $('#aide').innerHTML = aide(reglages.mode);
}
function choisir(k) {
  const p = reglages.perso, i = solo() ? 0 : tourChoix, autre = p.indexOf(k); if (autre === 1 - i) p[1 - i] = p[i]; p[i] = k; if (!solo()) tourChoix = 1 - tourChoix; garder(); dessinerPersos(); if (enLigne()) { salon.profil.perso = k; if (salon.hote) salon.places[0].perso = k; salon.publier(); dessinerSalon(); } $(`.persos [value=${k}]`)?.focus({ preventScroll: true });
}
const aide = m => m === 'ligne' ? aide('seul') : tactile
  ? { seul: 'Glissez un pouce n’importe où pour bouger. Touchez l’écran d’un autre doigt pour l’élan, qui frappe plus fort.', ensemble: 'Joueur 1 sur la moitié gauche de l’écran, joueur 2 sur la droite. Glissez pour bouger, un second doigt pour l’élan.', face: 'Téléphone debout, chacun de son côté de l’écran. Glissez pour bouger, un second doigt pour l’élan.' }[m]
  : { seul: 'Le disque suit la souris, un clic donne l’élan. Au clavier : ZQSD ou les flèches, et Espace. Une manette marche aussi.', ensemble: 'Joueur 1 : ZQSD et Espace. Joueur 2 : flèches et Entrée. Ou une manette chacun.', face: 'Joueur 1 : ZQSD et Espace. Joueur 2 : flèches et Entrée. Ou une manette chacun.' }[m];
$('#choix').addEventListener('change', e => { const { name, value } = e.target; if (name === 'perso') return choisir(value); if (!(name in OPTIONS)) return; reglages[name] = value; if (name === 'mode') { tourChoix = 0; $('#etat-ligne').hidden = true; dessinerPersos(); dessinerSalon(); } if (name === 'son') { changerSon(value); sons.reveiller(); } if (enLigne() && salon.hote) majReglages(); garder(); });
$('#choix').addEventListener('click', e => { if (e.target.type === 'button' && e.target.name === 'perso') choisir(e.target.value); });
$('#choix').addEventListener('submit', e => { e.preventDefault(); sons.reveiller(); if (reglages.mode === 'ligne' && !(enLigne() && salon.hote)) return; jouer(); });

// --- Salle en ligne ---
const salon = new Salon((type, d) => {
  if (type === 'places') { dessinerSalon(); if (d.arrive) dit(`${d.arrive} entre dans la salle.`); if (d.parti) { dit(`${d.parti} a quitté la salle.`); if (salon.match === match && Number.isInteger(d.rang) && etat !== 'menu') cerveaux[d.rang] = new Cerveau(match.joueurs[d.rang], reglages.salle); } }
  if (type === 'match') { sons.reveiller(); lancer(new Match({ equipes: d.equipes, objectif: d.objectif }), [d.rang], d.rang > 1 ? 1 : 0); salon.demarrer(match, d.rang); }
  if (type === 'evenement' && etat !== 'menu') evenement({ type: d.type, eq: d.eq ? 1 : 0, genre: Object.hasOwn(BONUS, d.genre) ? d.genre : 'ampli', contre: !!d.contre, v: +d.v || 0, j: match.joueurs[d.j], p: { x: +d.x || 0, z: +d.z || 0 } });
  if (type === 'pause' && etat !== 'menu') { if (d.oui) { etat = 'gel'; carton('Entracte', '', '<p>L’hôte a mis le match en pause.</p>', ''); } else if (etat === 'gel') reprendre(); }
  if (type === 'retour') { menu(); dit('L’hôte est revenu au salon.'); }
  if (type === 'ferme') { menu(); dit(d?.plein ? 'Cette salle est déjà pleine.' : 'La liaison avec la salle est coupée.'); }
});
function dit(t) { // message de la salle, sur l'accueil ou en sous-titre pendant le match
  const e = $('#etat-ligne'); e.textContent = t; e.hidden = !t || reglages.mode !== 'ligne';
  if (etat !== 'menu' && t) { const s = $('#sous-titre'); s.querySelector('b').textContent = ''; s.querySelector('span').textContent = t; s.classList.add('vu'); duree = 3; }
}
const majReglages = () => { salon.reglages = { salle: reglages.salle, buts: +reglages.buts }; };
function dessinerSalon() {
  const l = reglages.mode === 'ligne', o = l && enLigne(), inv = o && !salon.hote; $('#f-ligne').hidden = !l || o; $('#salon').hidden = !o; $('#f-mode').hidden = o; $('#f-salle').hidden = $('#f-duo').hidden = inv || (l && !o); $('#f-salle legend').textContent = o ? 'Niveau de l’ordinateur' : 'Adversaires';
  const b = $('#b-jouer'); b.hidden = l && !o; b.disabled = inv; b.textContent = inv ? 'L’hôte va lancer le match' : 'Monter sur scène'; if (!o) return;
  $('#s-code').textContent = salon.code; $('#b-copier').textContent = window.claude ? 'Copier le code' : 'Copier le lien';
  $('#s-places').replaceChildren(...[0, 1].map(eq => {
    const d = document.createElement('div'), h = document.createElement('h3'); h.textContent = NOMS[eq]; d.append(h); const ici = salon.places.filter(q => q.eq === eq);
    for (let i = 0; i < 2; i++) { const q = ici[i], s = document.createElement('span'); if (q) { const im = document.createElement('img'); im.alt = PERSOS[q.perso].nom; im.src = portraits[q.perso + eq]; s.append(im, q.nom + (q.moi || (salon.hote && q === salon.places[0]) ? ' (vous)' : '')); } else { s.className = 'vide'; s.textContent = 'Ordinateur'; } d.append(s); }
    return d;
  }));
}
async function entrer(code, hote) {
  reglages.nom = $('#nom').value.trim(); garder(); sons.reveiller(); const bs = [$('#b-creer'), $('#b-rejoindre')]; bs.forEach(b => { b.disabled = true; }); dit(hote ? 'Ouverture de la salle…' : 'Recherche de la salle…'); majReglages();
  try { if (await salon.ouvrir(code, hote, { nom: reglages.nom || (hote ? 'Hôte' : 'Invité'), perso: reglages.perso[0] })) dit(!hote ? 'Vous êtes dans la salle.' : window.claude ? 'Salle ouverte. Partagez cette page, puis donnez le code.' : 'Salle ouverte. Envoyez le lien à vos amis.'); }
  catch (e) { salon.fermer(); dit(e.message); }
  bs.forEach(b => { b.disabled = false; }); dessinerSalon();
}
function rejoindre() { const c = lireCode($('#code').value); if (c.length < 5) { dit('Le code compte cinq lettres.'); $('#code').focus(); return; } entrer(c, false); }
$('#b-creer').addEventListener('click', () => entrer(nouveauCode(), true)); $('#b-rejoindre').addEventListener('click', rejoindre); $('#code').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); rejoindre(); } });
$('#b-camp').addEventListener('click', () => salon.changerMoi()); $('#b-quitter').addEventListener('click', () => { salon.fermer(); dit(''); dessinerSalon(); });
$('#b-copier').addEventListener('click', () => { const t = window.claude ? salon.code.toUpperCase() : `${location.href.split('#')[0]}#salle-${salon.code}`, main = () => dit(`À copier à la main : ${t}`); navigator.clipboard ? navigator.clipboard.writeText(t).then(() => dit('Copié.'), main) : main(); });
// Onglet caché : l'image s'arrête, mais la liaison reste en vie.
setInterval(() => { if (document.hidden && salon.ouvert) { const j = invite() && salon.match?.joueurs[salon.rang]; if (j) j.ordre.mx = j.ordre.mz = 0; salon.publier(); } }, 1000);


// --- Match ---
function equipes() {
  const [a, b] = reglages.perso, tous = Object.keys(PERSOS).sort(() => Math.random() - 0.5), reste = x => tous.filter(k => !x.includes(k));
  if (reglages.mode === 'ensemble') return [[a, b], reste([a, b])];
  if (reglages.mode === 'face') { const [c, d] = reste([a, b]); return [[a, c], [b, d]]; }
  const [c, d, e] = reste([a]); return [[a, c], [d, e]];
}
function preparer(m, qui, occupes = qui) {
  match = m; humains = qui; cerveaux = m.joueurs.map((j, i) => (invite() && etat !== 'menu') || occupes.includes(i) ? null : new Cerveau(j, etat === 'menu' || (reglages.salle !== 'stade' && j.eq === 0 && reglages.mode !== 'face' && !enLigne()) ? 'club' : reglages.salle));
  salle.installer(m); salle.marquer(qui); compte = -1; paliers = 0; document.querySelectorAll('.equipe').forEach((el, eq) => { el.querySelector('.tetes').innerHTML = m.joueurs.filter(j => j.eq === eq).map(j => `<img alt="" src="${portraits[j.perso + eq]}">`).join(''); }); points();
}
function points(neuf = -1) { document.querySelectorAll('.points').forEach((el, eq) => { el.classList.toggle('long', match.objectif > 5); el.setAttribute('aria-label', match.score[eq] + ' buts'); el.innerHTML = Array.from({ length: match.objectif }, (_, i) => `<i class="${i < match.score[eq] ? 'on' : ''} ${eq === neuf && i === match.score[eq] - 1 ? 'neuf' : ''}"></i>`).join(''); }); }
function jouer() {
  const r = { objectif: +reglages.buts, bonus: reglages.bonus === 'oui' };
  if (enLigne()) { majReglages(); const eq = salon.composer(), rangs = salon.places.map(q => q.rang); lancer(new Match({ equipes: eq, ...r }), [rangs[0]], salon.places[0].eq, rangs); salon.suspendu = false; salon.demarrer(match, rangs[0]); salon.publier(); return; }
  lancer(new Match({ equipes: equipes(), ...r }), { seul: [0], ensemble: [0, 1], face: [0, 2] }[reglages.mode], 0);
}
function lancer(m, qui, cote, occupes) {
  etat = 'jeu'; document.body.className = ''; $('#carton').hidden = true; cmd.vider(); cmd.mode = solo() ? 'seul' : reglages.mode; cmd.actif = true; document.activeElement?.blur(); finDans = 0; camp = salle.cote = cote;
  sons.jouerMorceau(invite() ? salon.reglages.salle : reglages.salle); preparer(m, qui, occupes); mesurer(); commenter('debut');
}
function menu() { etat = 'menu'; salon.match = null; salon.suspendu = false; salle.cote = 0; finDans = 0; sons.jouerMorceau('accueil'); document.body.className = 'menu'; $('#carton').hidden = true; cmd.actif = false; cmd.vider(); sons.pause(false); accueil(); demo(); mesurer(); }
function demo() { const t = Object.keys(PERSOS).sort(() => Math.random() - 0.5); preparer(new Match({ equipes: [t.slice(0, 2), t.slice(2)], objectif: 5 }), []); }
function carton(titre, classe, corps, oui) { $('#c-titre').textContent = titre; $('#c-titre').className = classe; $('#c-corps').innerHTML = corps; $('#c-oui').textContent = oui; $('#c-oui').hidden = !oui; $('#c-non').textContent = invite() && etat !== 'fini' ? 'Quitter la salle' : enLigne() ? 'Retour au salon' : 'Changer les réglages'; $('#carton').hidden = false; cmd.actif = false; cmd.vider(); $(oui ? '#c-oui' : '#c-non').focus({ preventScroll: true }); }
function reprendre() { etat = 'jeu'; $('#carton').hidden = true; cmd.actif = true; sons.pause(false); if (salon.hote) salon.suspendu = false; }
function pause() {
  if (etat === 'pause') { reprendre(); return; }
  if (etat !== 'jeu') return; etat = 'pause'; if (!invite()) sons.pause(true); if (enLigne() && salon.hote) { salon.suspendu = true; salon.publier(); }
  carton('Entracte', '', `${invite() ? '<p>Le match continue pour les autres.</p>' : ''}<p>${aide(reglages.mode)}</p><p>Le palet file quand on le frappe en plein élan. S’il traverse un jeton doré au milieu, votre équipe gagne le bonus.</p>`, 'Reprendre');
}
$('#c-oui').addEventListener('click', () => etat === 'pause' ? pause() : (sons.pause(false), jouer())); $('#c-non').addEventListener('click', () => { if (invite() && etat !== 'fini') salon.fermer(); menu(); });
$('#b-pause').addEventListener('click', pause); cmd.surPause = pause; addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
function changerSon(m) {
  reglages.son = m; if (m !== 'muet') sonAvant = m; sons.regler(m); garder(); const b = $('#b-son'); b.textContent = m === 'muet' ? 'Remettre le son' : 'Couper le son'; const q = document.querySelector(`[name=son][value=${m}]`); if (q) q.checked = true;
}
const basculerSon = () => { changerSon(reglages.son === 'muet' ? sonAvant : 'muet'); sons.reveiller(); };
$('#b-son').addEventListener('click', e => { basculerSon(); e.currentTarget.blur(); }); addEventListener('keydown', e => { if (e.key?.toLowerCase() === 'm' && !e.repeat && !e.target.matches?.('input[type=text]')) basculerSon(); });
if (!document.documentElement.requestFullscreen) $('#b-plein').hidden = true;
$('#b-plein').addEventListener('click', e => { e.currentTarget.blur(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('#b-plein').hidden = true; }); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (etat === 'jeu') pause(); else sons.pause(true); } else if (etat !== 'pause' && etat !== 'gel') sons.pause(false); });

let duree = 0;
function commenter(type, v = {}, force = true) { if (etat === 'menu' || (!force && silence > 0)) return; const c = dire(type, v), el = $('#sous-titre'); el.querySelector('b').textContent = VOIX[c.qui] + ' :'; el.querySelector('span').textContent = c.texte; el.classList.add('vu'); duree = 3.6; silence = 5; }
function annoncer(t, classe = '', petit = '') { if (etat === 'menu') return; const a = $('#annonce'); a.className = ''; a.textContent = t; if (petit) { const s = document.createElement('small'); s.textContent = petit; a.append(s); } void a.offsetWidth; a.className = 'vu ' + classe; }
const vibrer = ms => { if (tactile && etat === 'jeu') try { navigator.vibrate?.(ms); } catch {} };

function evenement(e) {
  const jeu = etat !== 'menu', nous = eq => reglages.mode === 'face' || eq === camp;
  if (e.type === 'frappe') { if (jeu) sons.frappe(e.v, e.elan); if (e.elan && e.v > 15) { if (!calme) { arret = 0.035; salle.secousse = Math.max(salle.secousse, 0.45); } if (humains.includes(match.joueurs.indexOf(e.j))) vibrer(18); }
    const p = Math.floor(match.echange / 12); if (p > paliers) { paliers = p; commenter('echange', { n: match.echange }, false); if (jeu) sons.foule(1, 0.14); } }
  if (e.type === 'frappe') salle.jaillir(e.p.x, e.p.z, e.j.eq ? 0xf5871f : 0x2f7be8, Math.min(1, e.v / 26) * (e.elan ? 1 : 0.4));
  if (e.type === 'mur') { salle.choquer(e.p.x, e.p.z); if (jeu) sons.mur(e.v); }
  if (e.type === 'elan' && jeu && humains.includes(match.joueurs.indexOf(e.j))) sons.elan();
  if (e.type === 'larsen') { if (jeu) sons.larsen(); commenter('larsen', {}, false); }
  if (e.type === 'bonus') { if (jeu) sons.bonus(); annoncer(BONUS[e.genre].nom, CL[e.eq], BONUS[e.genre].effet); commenter(e.genre, { e: NOMS[e.eq], a: NOMS[1 - e.eq] }); }
  if (e.type === 'parade') { salle.secousse = calme ? 0 : 0.5; if (jeu) sons.foule(1.2, 0.25); commenter('parade'); }
  if (e.type === 'but') {
    const [x, y] = match.score, s = match.score[e.eq], a = match.score[1 - e.eq], v = { j: e.j ? PERSOS[e.j.perso].nom : 'Le palet', e: NOMS[e.eq], a: NOMS[1 - e.eq] };
    salle.fete[e.eq] = 2.4; if (!calme) { salle.secousse = 1; salle.jeter(e.p.x, e.p.z); } points(e.eq); paliers = 0; if (jeu) sons.but(nous(e.eq)); vibrer(60);
    if (match.phase !== 'fin') { annoncer(e.contre ? 'Fausse note !' : 'But !', CL[e.eq], e.contre ? `${v.j} marque contre son camp` : e.j ? `${v.j}, ${Math.round(e.v * 5)} km/h` : NOMS[e.eq]);
      commenter(e.contre ? 'contre' : s === match.objectif - 1 && Math.random() < 0.8 ? 'balle' : x === y ? 'egalite' : s - a >= 3 ? 'ecart' : e.v > 21 && Math.random() < 0.6 ? 'bolide' : 'but', v); }
  }
  if (e.type === 'fin') { salle.fete[e.eq] = 9; if (etat === 'menu') { finDans = 4; return; } annoncer(NOMS[e.eq], CL[e.eq], 'gagne le concert'); sons.fin(nous(e.eq)); commenter('fin', { e: NOMS[e.eq] }); finDans = 2.8; }
}
function resultat() {
  const [a, b] = match.score, g = a > b ? 0 : 1, s = match.stats; let mot = '';
  if (enLigne()) mot = `<p>${g === camp ? 'La salle est à vous.' : 'Il manquait une répétition.'}${invite() ? ' L’hôte peut lancer la revanche.' : ''}</p>`; else if (reglages.mode !== 'face') { if (g === 0) { const c = Object.keys(NIVEAUX), i = c.indexOf(reglages.salle); if (!reglages.gagnes[reglages.salle] && i < 2) mot = `<p>${NIVEAUX[reglages.salle].nom} conquis. ${NIVEAUX[c[i + 1]].nom} vous attend dans les réglages.</p>`; reglages.gagnes[reglages.salle] = (reglages.gagnes[reglages.salle] || 0) + 1; garder(); } else mot = '<p>Il manquait une répétition. La revanche est à un bouton d’ici.</p>'; }
  etat = 'fini'; carton(`${NOMS[g]} gagne ${Math.max(a, b)} à ${Math.min(a, b)}`, CL[g], `${mot}<dl><dt></dt><dd class="bleu">Basse-Cour</dd><dd class="orange">Haute-Tension</dd><dt>Palets renvoyés</dt><dd>${s.tirs[0]}</dd><dd>${s.tirs[1]}</dd></dl><p>Palet le plus rapide : ${Math.round(s.vitesse * 5)} km/h. Plus long échange : ${s.echange} touches.</p>`, invite() ? '' : 'Rejouer');
}

// --- Taille et boucle ---
function mesurer() { const h = $('#affichage').getBoundingClientRect(), portrait = innerWidth / innerHeight < 0.95; salle.marge = etat === 'menu' ? { haut: 0, bas: 0 } : portrait ? { haut: h.bottom + 8, bas: 74 } : { haut: innerHeight * (innerHeight < 520 ? 0.12 : 0.17), bas: innerHeight - h.top + 16 }; salle.taille(); }
addEventListener('resize', mesurer); document.fonts?.ready.then(mesurer);
let avant = performance.now(), cumul = 0, images = 0;
function image(t) {
  requestAnimationFrame(image); const reel = (t - avant) / 1000, dt = Math.min(Math.max(reel, 0), 0.05); avant = t; if (document.hidden) return; tourner(dt);
  // Téléphone modeste : on baisse la finesse de l'image avant de perdre en fluidité.
  if (reel < 0.25) { cumul += reel; if (++images === 90) { if (cumul / 90 > 1 / 48) { if (salle.densite > 1.4) { salle.densite = 1.4; salle.taille(); } else if (salle.rendu.beau) salle.rendu.beau = false; else if (salle.densite > 1) { salle.densite = Math.max(1, salle.densite - 0.35); salle.taille(); } else salle.R.shadowMap.autoUpdate = !(salle.R.shadowMap.needsUpdate = false); } cumul = images = 0; } }
}
function tourner(dt) {
  const fige = (etat === 'pause' && !invite()) || etat === 'gel';
  if (!fige) {
    sons.vise = etat === 'menu' ? 0.35 : match.phase === 'jeu' ? Math.min(1, 0.35 + match.echange / 22 + (Math.max(...match.score) === match.objectif - 1 ? 0.25 : 0)) : 0.8; sons.avancer(dt);
    humains.forEach((i, k) => cmd.lire(k, match.joueurs[i], match)); cerveaux.forEach(c => c?.avancer(match, dt)); if (!cmd.actif) for (const i of humains) Object.assign(match.joueurs[i].ordre, { mx: 0, mz: 0, elan: false }); salon.avancer(dt);
    if (match.phase === 'engagement' && etat === 'jeu') { const n = Math.ceil(match.attente / 0.45); if (n !== compte && n <= 3) { compte = n; sons.baguettes(n > 1); } } else compte = -1;
    if (arret > 0 && !enLigne()) arret -= dt; else for (const e of match.avancer(dt)) {
      if (invite() && etat !== 'menu') { if (['frappe', 'mur', 'elan'].includes(e.type)) evenement(e); continue; } // le reste vient de l'hôte
      if (enLigne() && etat !== 'menu') salon.noter(e); evenement(e);
    }
    silence -= dt; if ((duree -= dt) < 0) $('#sous-titre').classList.remove('vu');
    if (finDans > 0 && (finDans -= dt) <= 0) etat === 'menu' ? demo() : resultat();
  } else salon.avancer(dt);
  salle.dessiner(match, fige ? 0 : dt, sons);
}
{ const h = /^#salle-([a-z]{5})$/.exec(location.hash); if (h) { reglages.mode = 'ligne'; $('#code').value = h[1]; } }
menu(); changerSon(reglages.son); requestAnimationFrame(image);
window.larsen = { salle, salon, sons, cmd, tourner, get match() { return match; }, get etat() { return etat; }, piloter() { cerveaux = match.joueurs.map(j => new Cerveau(j, 'club')); humains = []; } }; // pour les essais

// Chef d'orchestre : accueil, déroulement du match, affichage. Les règles sont dans regles.js.
import { Match, PERSOS, BONUS } from './regles.js';
import { Cerveau, NIVEAUX } from './ia.js';
import { Salle } from './scene.js';
import { Sons } from './sons.js';
import { Commandes } from './commandes.js';
import { dire, VOIX } from './commentaires.js';

const $ = s => document.querySelector(s), NOMS = ['Basse-Cour', 'Haute-Tension'], CL = ['bleu', 'orange'], CLE = 'larsen-1';
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, tactile = matchMedia('(pointer: coarse)').matches;
const reglages = { perso: ['gaspard', 'igor'], mode: 'seul', salle: 'garage', buts: '5', bonus: 'oui', son: true, gagnes: {} };
try { Object.assign(reglages, JSON.parse(localStorage.getItem(CLE)) || {}); } catch {}
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch {} };

let salle; try { salle = new Salle($('#vue')); } catch (e) { $('#panne').hidden = false; throw e; }
const sons = new Sons(), cmd = new Commandes($('#vue'), salle, $('#manches')), portraits = salle.portraits();
sons.couper(!reglages.son);
let match, cerveaux = [], humains = [], etat = 'menu', arret = 0, finDans = 0, silence = 0, tourChoix = 0, compte = -1, paliers = 0;

// --- Accueil ---
const OPTIONS = {
  mode: [['seul', 'Seul'], ['ensemble', 'À deux,<br>même équipe'], ['face', 'À deux,<br>face à face']],
  salle: Object.entries(NIVEAUX).map(([k, n]) => [k, n.nom]), buts: [['3', '3'], ['5', '5'], ['9', '9']], bonus: [['oui', 'Avec'], ['non', 'Sans']],
};
function accueil() {
  for (const d of document.querySelectorAll('.rangee')) { const n = d.dataset.nom; d.innerHTML = OPTIONS[n].map(([v, t]) => `<label><input type="radio" name="${n}" value="${v}" ${reglages[n] === v ? 'checked' : ''}><span>${t}${n === 'salle' ? `<small>${reglages.gagnes[v] ? 'déjà gagné' : { garage: 'facile', club: 'corsé', stade: 'féroce' }[v]}</small>` : ''}</span></label>`).join(''); }
  dessinerPersos();
}
function dessinerPersos() {
  const deux = reglages.mode !== 'seul', eq2 = reglages.mode === 'face' ? 1 : 0; $('#f-perso legend').textContent = deux ? `Vos musiciens : au joueur ${tourChoix + 1} de choisir` : 'Votre musicien';
  $('.persos').innerHTML = Object.entries(PERSOS).map(([k, p]) => { const j = reglages.perso.indexOf(k), pris = deux && j >= 0; return `<label class="${pris ? 'pris' : ''}"><input type="${deux ? 'button' : 'radio'}" name="perso" value="${k}" aria-label="${p.nom}, ${p.trait}${pris ? ', joueur ' + (j + 1) : ''}" ${!deux && j === 0 ? 'checked' : ''}><span><img alt="" src="${portraits[k + (j === 1 && deux ? eq2 : 0)]}"><b>${p.nom}</b><small>${p.trait}</small></span>${pris ? `<em>J${j + 1}</em>` : ''}</label>`; }).join('');
  $('#aide').innerHTML = aide(reglages.mode);
}
function choisir(k) {
  const p = reglages.perso, i = reglages.mode === 'seul' ? 0 : tourChoix, autre = p.indexOf(k); if (autre === 1 - i) p[1 - i] = p[i]; p[i] = k; if (reglages.mode !== 'seul') tourChoix = 1 - tourChoix; garder(); dessinerPersos(); $(`.persos [value=${k}]`)?.focus({ preventScroll: true });
}
const aide = m => tactile
  ? { seul: 'Glissez un pouce n’importe où pour bouger. Touchez l’écran d’un autre doigt pour l’élan, qui frappe plus fort.', ensemble: 'Joueur 1 sur la moitié gauche de l’écran, joueur 2 sur la droite. Glissez pour bouger, un second doigt pour l’élan.', face: 'Téléphone debout, chacun de son côté de l’écran. Glissez pour bouger, un second doigt pour l’élan.' }[m]
  : { seul: 'Le disque suit la souris, un clic donne l’élan. Au clavier : ZQSD ou les flèches, et Espace. Une manette marche aussi.', ensemble: 'Joueur 1 : ZQSD et Espace. Joueur 2 : flèches et Entrée. Ou une manette chacun.', face: 'Joueur 1 : ZQSD et Espace. Joueur 2 : flèches et Entrée. Ou une manette chacun.' }[m];
$('#choix').addEventListener('change', e => { const { name, value } = e.target; if (name === 'perso') return choisir(value); reglages[name] = value; if (name === 'mode') { tourChoix = 0; dessinerPersos(); } garder(); });
$('#choix').addEventListener('click', e => { if (e.target.type === 'button' && e.target.name === 'perso') choisir(e.target.value); });
$('#choix').addEventListener('submit', e => { e.preventDefault(); sons.reveiller(); jouer(); });

// --- Match ---
function equipes() {
  const [a, b] = reglages.perso, tous = Object.keys(PERSOS).sort(() => Math.random() - 0.5), reste = x => tous.filter(k => !x.includes(k));
  if (reglages.mode === 'ensemble') return [[a, b], reste([a, b])];
  if (reglages.mode === 'face') { const [c, d] = reste([a, b]); return [[a, c], [b, d]]; }
  const [c, d, e] = reste([a]); return [[a, c], [d, e]];
}
function preparer(m, qui) {
  match = m; humains = qui; cerveaux = m.joueurs.map((j, i) => qui.includes(i) ? null : new Cerveau(j, etat === 'menu' || (reglages.salle !== 'stade' && j.eq === 0 && reglages.mode !== 'face') ? 'club' : reglages.salle));
  salle.installer(m); salle.marquer(qui); compte = -1; paliers = 0; document.querySelectorAll('.equipe').forEach((el, eq) => { el.querySelector('.tetes').innerHTML = m.joueurs.filter(j => j.eq === eq).map(j => `<img alt="" src="${portraits[j.perso + eq]}">`).join(''); }); points();
}
function points(neuf = -1) { document.querySelectorAll('.points').forEach((el, eq) => { el.classList.toggle('long', match.objectif > 5); el.setAttribute('aria-label', match.score[eq] + ' buts'); el.innerHTML = Array.from({ length: match.objectif }, (_, i) => `<i class="${i < match.score[eq] ? 'on' : ''} ${eq === neuf && i === match.score[eq] - 1 ? 'neuf' : ''}"></i>`).join(''); }); }
function jouer() {
  etat = 'jeu'; document.body.className = ''; $('#carton').hidden = true; cmd.vider(); cmd.mode = reglages.mode; cmd.actif = true; document.activeElement?.blur();
  preparer(new Match({ equipes: equipes(), objectif: +reglages.buts, bonus: reglages.bonus === 'oui' }), { seul: [0], ensemble: [0, 1], face: [0, 2] }[reglages.mode]); mesurer(); commenter('debut');
}
function menu() { etat = 'menu'; document.body.className = 'menu'; $('#carton').hidden = true; cmd.actif = false; cmd.vider(); sons.pause(false); accueil(); demo(); mesurer(); }
function demo() { const t = Object.keys(PERSOS).sort(() => Math.random() - 0.5); preparer(new Match({ equipes: [t.slice(0, 2), t.slice(2)], objectif: 5 }), []); }
function carton(titre, classe, corps, oui) { $('#c-titre').textContent = titre; $('#c-titre').className = classe; $('#c-corps').innerHTML = corps; $('#c-oui').textContent = oui; $('#carton').hidden = false; cmd.actif = false; cmd.vider(); $('#c-oui').focus({ preventScroll: true }); }
function pause() {
  if (etat === 'pause') { etat = 'jeu'; $('#carton').hidden = true; cmd.actif = true; sons.pause(false); return; }
  if (etat !== 'jeu') return; etat = 'pause'; sons.pause(true);
  carton('Entracte', '', `<p>${aide(reglages.mode)}</p><p>Le palet file quand on le frappe en plein élan. S’il traverse un jeton doré au milieu, votre équipe gagne le bonus.</p>`, 'Reprendre');
}
$('#c-oui').addEventListener('click', () => etat === 'pause' ? pause() : (sons.pause(false), jouer())); $('#c-non').addEventListener('click', menu);
$('#b-pause').addEventListener('click', pause); cmd.surPause = pause; addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
const majSon = () => { $('#b-son').setAttribute('aria-pressed', reglages.son); $('#b-son').setAttribute('aria-label', reglages.son ? 'Couper le son' : 'Remettre le son'); }; majSon();
$('#b-son').addEventListener('click', e => { reglages.son = !reglages.son; sons.couper(!reglages.son); majSon(); garder(); e.currentTarget.blur(); });
if (!document.documentElement.requestFullscreen) $('#b-plein').hidden = true;
$('#b-plein').addEventListener('click', e => { e.currentTarget.blur(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('#b-plein').hidden = true; }); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (etat === 'jeu') pause(); else sons.pause(true); } else if (etat !== 'pause') sons.pause(false); });

let duree = 0;
function commenter(type, v = {}, force = true) { if (etat === 'menu' || (!force && silence > 0)) return; const c = dire(type, v), el = $('#sous-titre'); el.querySelector('b').textContent = VOIX[c.qui] + ' :'; el.querySelector('span').textContent = c.texte; el.classList.add('vu'); duree = 3.6; silence = 5; }
function annoncer(t, classe = '', petit = '') { if (etat === 'menu') return; const a = $('#annonce'); a.className = ''; a.textContent = t; if (petit) { const s = document.createElement('small'); s.textContent = petit; a.append(s); } void a.offsetWidth; a.className = 'vu ' + classe; }
const vibrer = ms => { if (tactile && etat === 'jeu') try { navigator.vibrate?.(ms); } catch {} };

function evenement(e) {
  const jeu = etat !== 'menu', nous = eq => reglages.mode === 'face' || eq === 0;
  if (e.type === 'frappe') { if (jeu) sons.frappe(e.v, e.elan); if (e.elan && e.v > 15) { if (!calme) { arret = 0.035; salle.secousse = Math.max(salle.secousse, 0.45); } if (humains.includes(match.joueurs.indexOf(e.j))) vibrer(18); }
    const p = Math.floor(match.echange / 12); if (p > paliers) { paliers = p; commenter('echange', { n: match.echange }, false); if (jeu) sons.foule(1, 0.14); } }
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
  if (reglages.mode !== 'face') { if (g === 0) { const c = Object.keys(NIVEAUX), i = c.indexOf(reglages.salle); if (!reglages.gagnes[reglages.salle] && i < 2) mot = `<p>${NIVEAUX[reglages.salle].nom} conquis. ${NIVEAUX[c[i + 1]].nom} vous attend dans les réglages.</p>`; reglages.gagnes[reglages.salle] = (reglages.gagnes[reglages.salle] || 0) + 1; garder(); } else mot = '<p>Il manquait une répétition. La revanche est à un bouton d’ici.</p>'; }
  etat = 'fini'; carton(`${NOMS[g]} gagne ${Math.max(a, b)} à ${Math.min(a, b)}`, CL[g], `${mot}<dl><dt></dt><dd class="bleu">Basse-Cour</dd><dd class="orange">Haute-Tension</dd><dt>Palets renvoyés</dt><dd>${s.tirs[0]}</dd><dd>${s.tirs[1]}</dd></dl><p>Palet le plus rapide : ${Math.round(s.vitesse * 5)} km/h. Plus long échange : ${s.echange} touches.</p>`, 'Rejouer');
}

// --- Taille et boucle ---
function mesurer() { const h = $('#affichage').getBoundingClientRect(), portrait = innerWidth / innerHeight < 0.95; salle.marge = etat === 'menu' ? { haut: 0, bas: 0 } : portrait ? { haut: h.bottom + 8, bas: 74 } : { haut: innerHeight * (innerHeight < 520 ? 0.12 : 0.17), bas: innerHeight - h.top + 16 }; salle.taille(); }
addEventListener('resize', mesurer); document.fonts?.ready.then(mesurer);
let avant = performance.now(), cumul = 0, images = 0;
function image(t) {
  requestAnimationFrame(image); const reel = (t - avant) / 1000, dt = Math.min(Math.max(reel, 0), 0.05); avant = t; if (document.hidden) return; tourner(dt);
  // Téléphone modeste : on baisse la finesse de l'image avant de perdre en fluidité.
  if (reel < 0.25) { cumul += reel; if (++images === 90) { if (cumul / 90 > 1 / 48) { if (salle.densite > 1) { salle.densite = Math.max(1, salle.densite - 0.35); salle.taille(); } else salle.R.shadowMap.autoUpdate = !(salle.R.shadowMap.needsUpdate = false); } cumul = images = 0; } }
}
function tourner(dt) {
  if (etat !== 'pause') {
    sons.vise = etat === 'menu' ? 0.35 : match.phase === 'jeu' ? Math.min(1, 0.35 + match.echange / 22 + (Math.max(...match.score) === match.objectif - 1 ? 0.25 : 0)) : 0.8; sons.avancer(dt);
    humains.forEach((i, k) => cmd.lire(k, match.joueurs[i], match)); cerveaux.forEach(c => c?.avancer(match, dt));
    if (match.phase === 'engagement' && etat === 'jeu') { const n = Math.ceil(match.attente / 0.45); if (n !== compte && n <= 3) { compte = n; sons.baguettes(n > 1); } } else compte = -1;
    if (arret > 0) arret -= dt; else for (const e of match.avancer(dt)) evenement(e);
    silence -= dt; if ((duree -= dt) < 0) $('#sous-titre').classList.remove('vu');
    if (finDans > 0 && (finDans -= dt) <= 0) etat === 'menu' ? demo() : resultat();
  }
  salle.dessiner(match, etat === 'pause' ? 0 : dt, sons);
}
menu(); requestAnimationFrame(image);
window.larsen = { salle, sons, cmd, tourner, get match() { return match; }, get etat() { return etat; }, piloter() { cerveaux = match.joueurs.map(j => new Cerveau(j, 'club')); humains = []; } }; // pour les essais

// Joue le niveau du début à la fin, par les commandes du jeu, et vérifie les règles.
// Serveur : python3 -m http.server 8123 à la racine du dépôt. Usage : node partie.cjs [dossier de captures]
const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 1280, height: 720 } }), erreurs = [];
  p.on('pageerror', (e) => erreurs.push(e.message));
  await p.goto(process.env.URL_JEU || 'http://localhost:8123/chevalier/');
  await p.waitForSelector('#jouer:not([hidden])', { timeout: 30000 });
  const r = await p.evaluate(() => {
    const T = essai, notes = []; T.commencer(); const e = T.e, D = 1 / 60;
    const tic = () => {
      const j = T.j, o = T.etat.ombres.find((o) => !o.mort && o.eveil && Math.abs(o.x - j.x) < 150 && Math.abs(o.y - j.y) < 90);
      if (o && j.sol) { if (Math.sign(o.x - j.x) !== j.sens) { e.droite = o.x > j.x; e.gauche = !e.droite; T.avancer(D); e.droite = e.gauche = false; } T.appuyer('epee', true); }
      T.avancer(D);
    };
    const lacher = () => { for (const n in e) e[n] = false; };
    const aller = (x, sauts = [], max = 14) => {
      const d = Math.sign(x - T.j.x); let t = 0, tenu = 0; sauts = [...sauts];
      while ((x - T.j.x) * d > 0) {
        e.droite = d > 0; e.gauche = d < 0;
        if (sauts.length && (T.j.x - sauts[0]) * d >= 0 && T.j.sol) { sauts.shift(); T.appuyer('saut', true); tenu = .5; }
        if ((tenu -= D) < 0) e.saut = false;
        tic(); if ((t += D) > max) { lacher(); throw new Error(`bloqué en x=${T.j.x | 0} y=${T.j.y | 0}, but ${x}`); }
      }
      lacher(); for (let i = 0; i < 12; i++) tic();
    };
    const attendre = (f, m, max = 6) => { let t = 0; while (!f()) { tic(); if ((t += D) > max) throw new Error('attente : ' + m + ` x=${T.j.x | 0} y=${T.j.y | 0}`); } };
    const note = (m) => notes.push(`${m} : x=${T.j.x | 0} y=${T.j.y | 0} cœurs=${T.etat.vies} pièces=${T.etat.pieces} t=${T.etat.temps.toFixed(1)}`);
    try {
      aller(2290, [945]); if (!T.etat.cle) throw new Error('clé non ramassée'); note('clé');
      aller(1915); e.bas = true; attendre(() => T.j.sol && T.j.y > 880, 'bas de l’échelle'); lacher(); note('pilier');
      aller(2310, [2025]); if (!T.etat.cristaux.includes('bleu')) throw new Error('bleu manquant'); note('bleu');
      aller(2945, [2380]); attendre(() => T.etat.cristaux.includes('rouge'), 'rouge'); note('rouge');
      aller(2310, [2600]); aller(1915, [2235]); T.appuyer('saut', true); attendre(() => T.j.sol && T.j.y < 750, 'haut de l’échelle'); lacher(); note('remonté');
      aller(3880, [3625]); note('premier doigt');
      aller(4100, [3935]); e.saut = true; attendre(() => T.j.sol && T.j.y < 480, 'branche'); lacher(); note('branche');
      aller(4572, [4255]); if (!T.etat.cristaux.includes('vert')) throw new Error('vert manquant'); note('vert');
      aller(5425); e.droite = true; attendre(() => T.mode === 'enigme', 'énigme'); note('énigme');
    } catch (x) { return { notes, echec: x.message }; }
    return { notes, ordre: T.etat.ordre };
  });
  console.log(r.notes.join('\n')); if (r.echec) { console.log('ÉCHEC', r.echec); await p.screenshot({ path: '/tmp/echec.png' }); process.exit(1); }
  const cap = process.argv[2]; const clic = async (o) => { for (const k of o) await p.locator('#choix button').nth('bvr'.indexOf(k)).click(); };
  await clic([...r.ordre].reverse().join('')); await p.waitForTimeout(700);
  if (!(await p.textContent('#devinette')).includes('rejettent')) throw new Error('mauvais ordre accepté');
  if (cap) await p.screenshot({ path: cap + '/enigme.png' });
  await clic(r.ordre); await p.waitForTimeout(2600); if (cap) await p.screenshot({ path: cap + '/porte.png' });
  await p.waitForSelector('#fin:not([hidden])', { timeout: 10000 }); console.log(await p.textContent('#bilan')); if (cap) await p.screenshot({ path: cap + '/fin.png' });
  // chute dans les ronces, puis plus de cœurs
  const c = await p.evaluate(() => {
    essai.commencer(); const o = [];
    for (let i = 0; i < 3; i++) { essai.j.x = 1090; essai.j.y = 900; essai.j.sol = false; for (let k = 0; k < 60; k++) essai.avancer(1 / 60); o.push([essai.etat.vies, essai.j.x | 0]); } return o;
  });
  console.log('chutes', JSON.stringify(c)); if (c[0][0] !== 2 || c[2][0] !== 3) throw new Error('règle des chutes');
  console.log(erreurs.length ? 'ERREURS ' + erreurs : 'aucune erreur'); await nav.close(); process.exit(erreurs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

// Vérifie les règles communes et celles de la table : géant, bougeoirs, reprise, coffre, énigmes, fin.
// Serveur : python3 -m http.server 8123 à la racine du dépôt. Usage : node regles.cjs [dossier de captures]
const { chromium } = require('playwright');
const URL = process.env.URL_JEU || 'http://localhost:8123/chevalier/', cap = process.argv[2]; let rate = 0;
const ok = (n, v) => { console.log((v ? 'ok     ' : 'ÉCHEC  ') + n); if (!v) rate++; };
(async () => {
  const nav = await chromium.launch(), un = async (niveau) => {
    const p = await nav.newPage({ viewport: { width: 844, height: 390 } }); p.on('pageerror', (e) => ok('erreur ' + e.message, false));
    await p.goto(URL + '?niveau=' + niveau); await p.waitForSelector('#jouer:not([hidden])', { timeout: 30000 });
    await p.evaluate(() => { globalThis.aller = (x, y) => { const T = essai; T.etat.ombres = []; Object.assign(T.j, { x, y: y ?? T.surface(x, -50, 1300).y, vx: 0, vy: 0, sol: true, mobile: null, sauf: 0, mal: 0, air: 0 }); }; globalThis.durer = (s) => { for (let i = 0; i < s * 60; i++) essai.avancer(1 / 60); }; });
    if (niveau === 'table') {
      const g = await p.evaluate(() => {
        const T = essai; T.commencer(); aller(900); const r = {};
        T.bruit(200); durer(1.2); r.gronde = T.etat.geant; durer(3); r.immobile = [T.etat.vies, T.etat.geant];
        T.bruit(200); durer(1.4); T.e.droite = true; durer(1); T.e.droite = false; r.bouge = T.etat.vies; durer(4); r.apres = T.etat.geant; T.bruit(40); durer(2); r.calme = T.etat.bruit; return r;
      });
      ok('le bruit fait gronder le géant', g.gronde === 'gronde'); ok('immobile, on ne perd rien', g.immobile[0] === 3 && g.immobile[1] === 'dort'); ok('bouger sous son regard coûte un cœur', g.bouge === 2); ok('il se rendort et le bruit retombe', g.apres === 'dort' && g.calme < 30 && g.calme > 20);
      const s = await p.evaluate(() => { const T = essai; T.commencer(); aller(9150, 700); T.j.sol = false; durer(1.5); return [T.etat.vies, T.j.y]; }); ok('la soupe brûle et ramène au bord', s[0] === 2 && s[1] < 860);
    }
    const c = await p.evaluate(() => {
      const T = essai, r = {}; T.commencer(); const R = T.choses.relais, C = T.choses.coffre[0], cle = T.choses.cle[0];
      aller(R[1].x, R[1].y - 6); durer(.2); r.relais = T.etat.relais; r.garde = !!localStorage.getItem(`chevalier-${T.M.id}-partie`);
      aller(C.x - 60, C.y - 6); durer(.2); r.ferme = !C.ouvert; aller(cle.x, cle.y + 100); durer(.1); r.cle = T.etat.cle; aller(C.x - 60, C.y - 6); durer(.2); r.ouvert = C.ouvert; durer(.2); aller(C.x, C.y - 80); T.j.sol = false; T.j.vy = -200; durer(.6); r.cristal = T.etat.cristaux.includes(C.de);
      for (let i = 0; i < 3; i++) { aller(R[1].x, 1100); T.j.sol = false; durer(.4); } r.retour = [T.etat.vies, Math.abs(T.j.x - R[1].x) < 60]; return r;
    });
    ok(niveau + ' : bougeoir allumé et partie gardée', c.relais === 1 && c.garde); ok(niveau + ' : coffre fermé sans clé, ouvert avec', c.ferme && c.cle && c.ouvert && c.cristal); ok(niveau + ' : plus de cœurs, retour au bougeoir', c.retour[0] === 3 && c.retour[1]);
    await p.reload(); await p.waitForSelector('#jouer:not([hidden])', { timeout: 30000 }); ok(niveau + ' : reprise proposée après avoir quitté', (await p.textContent('#jouer')).startsWith('Reprendre'));
    if (cap) await p.screenshot({ path: `${cap}/${niveau}-reprise.png` });
    await p.click('#jouer'); ok(niveau + ' : reprise au bon endroit, avec le cristal', await p.evaluate(() => Math.abs(essai.j.x - essai.choses.relais[1].x) < 60 && essai.etat.cristaux.length === 1));
    await p.evaluate(async () => { const T = essai, P = T.choses.porte[0]; T.etat.ombres = []; await T.preparer(P.x); Object.assign(T.j, { x: P.approche + 60, y: T.surface(P.approche + 60, P.y - 120, 1300).y, sol: true, vx: 0, vy: 0 }); T.etat.cristaux = ['bleu']; T.e.droite = true; });
    await p.waitForFunction(() => !document.getElementById('parole').hidden && /Il manque/.test(document.getElementById('parole').textContent)); ok(niveau + ' : la porte réclame les cristaux manquants', true);
    await p.evaluate(() => { essai.etat.cristaux = ['bleu', 'vert', 'rouge']; }); await p.waitForSelector('#porte:not([hidden])', { timeout: 5000 });
    const rep = await p.evaluate(() => essai.etat.reponse), pierre = async (o) => { for (const k of o) await p.locator('#choix button').nth('bvr'.indexOf(k)).click(); };
    if (niveau === 'table') { if (await p.evaluate(() => essai.etat.heure === essai.etat.reponse)) await p.locator('#choix button').nth(0).click(); await p.locator('#choix button').last().click(); } else await pierre([...rep].reverse().join(''));
    await p.waitForTimeout(700); ok(niveau + ' : mauvaise réponse refusée', !(await p.isHidden('#porte')) && /muette|rejettent/.test(await p.textContent('#devinette'))); if (cap) await p.screenshot({ path: `${cap}/${niveau}-enigme.png` });
    if (niveau === 'table') { for (let i = 0; i < 12 && await p.evaluate(() => essai.etat.heure !== essai.etat.reponse); i++) await p.locator('#choix button').nth(1).click(); await p.locator('#choix button').last().click(); } else await pierre(rep);
    await p.waitForTimeout(1500); if (cap) await p.screenshot({ path: `${cap}/${niveau}-ouverte.png` });
    await p.waitForSelector('#fin:not([hidden])', { timeout: 12000 }); ok(niveau + ' : bonne réponse, fin du niveau', true); if (cap) await p.screenshot({ path: `${cap}/${niveau}-fin.png` });
    await p.click('#niveaux'); await p.waitForSelector('#jouer:not([hidden])', { timeout: 30000 }); ok(niveau + ' : retour au choix, plus rien à reprendre', await p.isHidden('#debut')); await p.close();
  };
  await Promise.all((process.env.NIVEAUX || 'table,foret').split(',').map(un)); await nav.close(); console.log(rate ? rate + ' échec(s)' : 'tout passe'); process.exit(rate ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

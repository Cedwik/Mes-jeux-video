// Vérifie clavier, souris, doigts, pause et modes à deux avec de vraies entrées.
const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ouvrir = async (o, mode) => { const p = await (await nav.newContext(o)).newPage(); p.on('pageerror', e => console.log('ERREUR', e.message)); await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await p.goto('http://localhost:8123/larsen/'); await p.waitForFunction(() => window.larsen); if (mode) await p.click(`.rangee label:has([value=${mode}])`); await p.click('#b-jouer');
    p.passer = s => p.evaluate(s => { const r = larsen.salle.R.render; larsen.salle.R.render = () => {}; for (let t = 0; t < s; t += 1 / 60) larsen.tourner(1 / 60); larsen.salle.R.render = r; }, s); p.pos = i => p.evaluate(i => { const j = larsen.match.joueurs[i]; return [j.x, j.z, j.recharge]; }, i); return p; };
  const dit = (n, ok, d = '') => console.log(ok ? 'ok   ' : 'ÉCHEC', n, d), ordi = { viewport: { width: 1280, height: 720 } }, tel = { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true };
  let p = await ouvrir(ordi), a = await p.pos(0); await p.keyboard.down('KeyA'); await p.passer(0.3); await p.keyboard.up('KeyA'); let b = await p.pos(0); dit('clavier : gauche', b[0] < a[0] - 1);
  await p.keyboard.press('Space'); await p.passer(0.05); dit('clavier : élan', (await p.pos(0))[2] > 0.5);
  const cible = await p.evaluate(() => larsen.salle.ecran(-7, 0, 3)); await p.mouse.move(...cible); await p.passer(1); b = await p.pos(0); dit('souris : le disque rejoint le curseur', Math.hypot(b[0] + 7, b[1] - 3) < 0.4, b.map(v => v.toFixed(2)).join());
  await p.passer(0.6); await p.mouse.down(); await p.mouse.up(); await p.passer(0.05); dit('souris : élan', (await p.pos(0))[2] > 0.5);
  await p.keyboard.press('Escape'); const t0 = await p.evaluate(() => larsen.match.temps); await p.passer(1); dit('pause', await p.evaluate(t => larsen.match.temps === t && larsen.etat === 'pause', t0)); await p.screenshot({ path: '/tmp/cap/pause.png' }); await p.click('#c-oui'); dit('reprise', await p.evaluate(() => larsen.etat) === 'jeu');
  await p.keyboard.press('Escape'); await p.click('#c-non'); dit('retour accueil', await p.evaluate(() => larsen.etat) === 'menu');
  p = await ouvrir(ordi, 'face'); a = [await p.pos(0), await p.pos(2)]; await p.keyboard.down('KeyS'); await p.keyboard.down('ArrowUp'); await p.passer(0.3); b = [await p.pos(0), await p.pos(2)]; dit('face à face clavier', b[0][1] > a[0][1] + 0.8 && b[1][1] < a[1][1] - 0.8);
  p = await ouvrir(tel); const c = await p.context().newCDPSession(p), doigts = (type, l) => c.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([id, x, y]) => ({ id, x, y })) });
  a = await p.pos(0); await doigts('touchStart', [[1, 200, 650]]); await doigts('touchMove', [[1, 250, 650]]); await p.passer(0.3); b = await p.pos(0); dit('pouce à droite, téléphone debout', b[1] > a[1] + 1, b.map(v => v.toFixed(2)).join()); await p.screenshot({ path: '/tmp/cap/pouce.png' });
  await doigts('touchStart', [[1, 250, 650], [2, 80, 600]]); await p.passer(0.05); dit('second doigt : élan', (await p.pos(0))[2] > 0.5); await doigts('touchEnd', []); dit('manche retiré', await p.locator('#manches i').count() === 0);
  p = await ouvrir(tel, 'face'); const c2 = await p.context().newCDPSession(p); a = [await p.pos(0), await p.pos(2)]; const env = (type, l) => c2.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([id, x, y]) => ({ id, x, y })) }); await env('touchStart', [[1, 200, 650], [2, 200, 200]]); await env('touchMove', [[1, 240, 650], [2, 160, 200]]); await p.passer(0.3); b = [await p.pos(0), await p.pos(2)]; dit('face à face tactile', b[0][1] > a[0][1] + 0.6 && b[1][1] < a[1][1] - 0.6);
  console.log('appels de dessin', await p.evaluate(() => { larsen.tourner(0.016); const i = larsen.salle.R.info.render; return i.calls + ', triangles ' + i.triangles; }));
  await nav.close();
})();

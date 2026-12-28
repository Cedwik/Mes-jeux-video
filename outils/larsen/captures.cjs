// Captures d'écran par format. Serveur lancé à la racine : python3 -m http.server 8123
// node captures.cjs [dossier]
const { chromium } = require('playwright'), dossier = process.argv[2] || '/tmp';
const formats = { ordi: { viewport: { width: 1280, height: 720 } }, debout: { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }, couche: { viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true } };
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [nom, f] of Object.entries(formats)) {
    const p = await (await nav.newContext(f)).newPage(); p.on('pageerror', e => console.log(nom, 'ERREUR', e.message)); p.on('console', m => m.type() === 'error' && console.log(nom, m.text()));
    // On fige la boucle de la page et on avance l'horloge à la main : quelques images suffisent.
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto('http://localhost:8123/larsen/'); await p.waitForFunction(() => window.larsen, null, { timeout: 60000 }); await p.evaluate(() => document.fonts.ready);
    const passer = (s, pas = 1 / 60) => p.evaluate(([s, pas]) => { const d = larsen.salle.R.render; for (let t = 0; t < s; t += pas) { larsen.salle.R.render = t + pas < s ? () => {} : d; larsen.tourner(pas); } larsen.salle.R.render = d; }, [s, pas]);
    await passer(4); await p.screenshot({ path: `${dossier}/${nom}-accueil.png` });
    const large = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#choix *')].some(e => e.getBoundingClientRect().right > innerWidth + 1)); if (large) console.log(nom, 'déborde');
    await p.click('#b-jouer'); await p.evaluate(() => larsen.piloter()); await passer(5.5); await p.screenshot({ path: `${dossier}/${nom}-jeu.png` });
    await p.evaluate(() => { for (let i = 0; i < 6000 && larsen.match.phase !== 'but'; i++) { const r = larsen.salle.R.render; larsen.salle.R.render = () => {}; larsen.tourner(1 / 60); larsen.salle.R.render = r; } }); await passer(0.45); await p.waitForTimeout(400); await p.screenshot({ path: `${dossier}/${nom}-but.png` });
    await p.evaluate(() => { const r = larsen.salle.R.render; larsen.salle.R.render = () => {}; for (let i = 0; i < 30000 && larsen.etat !== 'fini'; i++) larsen.tourner(1 / 60); larsen.salle.R.render = r; larsen.tourner(1 / 60); }); await p.screenshot({ path: `${dossier}/${nom}-fin.png` });
    console.log(nom, 'etat', await p.evaluate(() => larsen.etat + ' ' + larsen.match.score));
  }
  await nav.close();
})();

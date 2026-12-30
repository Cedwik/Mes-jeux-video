// Mesure le son qui sort vraiment du jeu pendant un match, dans chaque réglage. Serveur lancé à la racine.
const { chromium } = require('playwright');
(async () => {
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await nav.newPage({ viewport: { width: 480, height: 300 } }); p.on('pageerror', e => console.log('ERREUR', e.message));
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { if (d === this.context.destination && this.context instanceof AudioContext) { const n = this.context.createAnalyser(); n.fftSize = 32768; window.sonde = n; c.call(this, n); } return c.call(this, d, ...a); }; });
  await p.goto('http://localhost:8123/larsen/'); await p.waitForFunction(() => window.larsen, null, { timeout: 12000, polling: 50 });
  await p.evaluate(() => { larsen.salle.rendu.dessiner = () => {}; let a = performance.now(); setInterval(() => { const t = performance.now(); larsen.tourner(Math.min(0.05, (t - a) / 1000)); a = t; }, 16); });
  // Crête entendue sur environ 2 s ; on ajoute buts, chocs et foule. Un contexte arrêté ne produit rien.
  const crete = () => p.evaluate(async () => { const s = larsen.sons; let m = 0; const b = new Float32Array(32768); for (let k = 0; k < 4; k++) { s.frappe(20, true); s.mur(15); s.but(true); s.foule(1, 0.3); s.bonus(); await new Promise(r => setTimeout(r, 500)); if (window.sonde && s.ctx.state === 'running') { sonde.getFloatTimeDomainData(b); for (const v of b.subarray(-20000)) m = Math.max(m, Math.abs(v)); } } return +m.toFixed(4); });
  const dit = async (nom, muet) => { await p.waitForTimeout(250); const c = await crete(); console.log((c < 0.0005) === muet ? 'ok   ' : 'ÉCHEC', nom, 'crête', c); }, choisir = v => p.click(`.rangee label:has([name=son][value=${v}])`);
  await choisir('muet'); await dit('accueil, aucun son', true); await choisir('effets'); await dit('accueil, sans musique : les bruitages restent', false); await choisir('tout'); await dit('accueil, tout', false);
  await p.click('#b-jouer'); await dit('match, tout', false); await p.click('#b-son'); await dit('match, bouton Son', true); await p.keyboard.press('Escape'); await p.click('#c-oui'); await dit('après une pause', true);
  await p.keyboard.press('m'); await dit('touche M : tout revient', false); await p.keyboard.press('m'); await dit('touche M : tout se coupe', true);
  await p.keyboard.press('Escape'); await p.click('#c-non'); await dit('retour à l’accueil', true); await choisir('effets'); await p.click('#b-jouer'); await p.click('#b-son'); await dit('depuis « Sans musique », bouton Son', true); await nav.close();
})();

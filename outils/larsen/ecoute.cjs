// Joue chaque morceau hors ligne, écrit un WAV et mesure niveau, saturation et équilibre grave/médium/aigu.
// Serveur lancé à la racine. node ecoute.cjs [dossier]
const { chromium } = require('playwright'), fs = require('fs'), dossier = process.argv[2] || '/tmp';
(async () => {
  const nav = await chromium.launch(), p = await nav.newPage(); p.on('pageerror', e => console.log('ERREUR', e.message)); await p.goto('http://localhost:8123/larsen/morceaux.js');
  await Promise.all(['accueil', 'garage', 'club', 'stade'].map(async k => {
    const r = await p.evaluate(async k => {
      const { Sons } = await import('/larsen/sons.js'), { MORCEAUX } = await import('/larsen/morceaux.js'), m = MORCEAUX[k], d = 15 / m.tempo, mesures = 20, duree = mesures * 16 * d + 1, c = new OfflineAudioContext(2, 44100 * duree, 44100), s = new Sons(); s.morceau = m; s.monter(c);
      for (let i = 0; i < mesures * 16; i++) { s.energie = 0.35 + 0.5 * i / (mesures * 16); s.jouer(i, 0.08 + i * d + (i % 2 ? d * m.balancement * 2 : 0)); }
      const b = await c.startRendering(), g = b.getChannelData(0), h = b.getChannelData(1), n = g.length, w = new Int16Array(n * 2); let pic = 0, e = 0, sat = 0; for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(g[i]), Math.abs(h[i])); pic = Math.max(pic, a); if (a > 0.999) sat++; e += g[i] * g[i]; w[i * 2] = Math.max(-1, Math.min(1, g[i])) * 32767; w[i * 2 + 1] = Math.max(-1, Math.min(1, h[i])) * 32767; }
      const bandes = []; for (const [f0, f1] of [[20, 150], [150, 600], [600, 3000], [3000, 16000]]) { const o = new OfflineAudioContext(1, n, 44100), src = o.createBufferSource(); src.buffer = b; const hp = o.createBiquadFilter(), lp = o.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = f0; lp.type = 'lowpass'; lp.frequency.value = f1; src.connect(hp).connect(lp).connect(o.destination); src.start(); const x = (await o.startRendering()).getChannelData(0); let q = 0; for (const v of x) q += v * v; bandes.push(Math.round(10 * Math.log10(q / n))); }
      let t = ''; const u = new Uint8Array(w.buffer); for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return { pic, rms: 10 * Math.log10(e / n), sat, bandes, wav: btoa(t) };
    }, k);
    const data = Buffer.from(r.wav, 'base64'), h = Buffer.alloc(44); h.write('RIFF'); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40); fs.writeFileSync(`${dossier}/${k}.wav`, Buffer.concat([h, data]));
    console.log(k, `crête ${r.pic.toFixed(2)}, niveau moyen ${r.rms.toFixed(1)} dB, saturés ${r.sat}, grave/bas-médium/médium/aigu ${r.bandes.join(' / ')} dB`);
  })); await nav.close();
})();

// Deux façons de relier les appareils, même usage : chacun publie son dernier état, les autres reçoivent le plus récent.
// Sur claude.ai, le canal de la page ; ailleurs, une liaison directe entre navigateurs (PeerJS).
const LETTRES = 'abcdefghjkmnpqrstuvwxyz', attendre = ms => new Promise(r => setTimeout(r, ms));
export const nouveauCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => LETTRES[v % LETTRES.length]).join('');
export const lireCode = t => String(t).toLowerCase().replace(/[^a-z]/g, '').slice(0, 5);

async function parClaude(code, _hote, recu, parti) {
  const room = await Promise.race([window.claude.use('room'), attendre(12000)]); if (!room) throw Error('Le jeu en ligne n’est pas disponible dans cette fenêtre. Ouvrez le jeu sur sa propre page, connecté à Claude.');
  let r; try { r = await room.join('larsen-' + code); } catch { throw Error('La salle n’a pas pu s’ouvrir. Réessayez dans un instant.'); }
  const voir = p => { if (!p.sameTab && p.kind === 'viewer' && p.presence.d) recu(p.peer, p.presence.d); };
  r.onPeers(c => { c.joined.forEach(voir); c.updated.forEach(voir); c.left.forEach(p => { if (!p.sameTab) parti(p.peer); }); }, () => parti(null));
  return { envoyer: d => { r.presence({ d }).catch(() => {}); }, fermer: () => r.leave().catch(() => {}) };
}

function parPeer(code, hote, recu, parti) {
  return new Promise(async (bon, mauvais) => {
    if (!window.Peer) await new Promise((r, e) => { const s = document.createElement('script'); s.src = 'peerjs/peerjs.min.js'; s.onload = r; s.onerror = e; document.head.append(s); }).catch(() => {});
    if (!window.Peer) return mauvais(Error('Le module réseau n’a pas pu être chargé.'));
    const nom = 'mjv-larsen-' + code, opt = window.LARSEN_SERVEUR || {}, moi = hote ? new Peer(nom, opt) : new Peer(opt), liens = new Map(); let pret = false;
    const echec = t => { if (!pret) { moi.destroy(); mauvais(Error(t)); } }; setTimeout(() => echec('Pas de réponse. Vérifiez le code et la connexion ; certains réseaux mobiles bloquent les liaisons directes.'), 15000);
    const canal = { envoyer: d => { for (const c of liens.values()) if (c.open && (c.dataChannel?.bufferedAmount || 0) < 65536) c.send(d); }, fermer: () => moi.destroy() };
    const relier = c => { c.on('open', () => { liens.set(c.peer, c); if (!hote) { pret = true; bon(canal); } }); c.on('data', d => recu(c.peer, d)); c.on('close', () => { liens.delete(c.peer); parti(c.peer); }); };
    moi.on('open', () => { if (hote) { pret = true; bon(canal); } else relier(moi.connect(nom, { reliable: false, serialization: 'json' })); });
    if (hote) moi.on('connection', c => { if (liens.size >= 3) { c.on('open', () => c.close()); return; } relier(c); });
    moi.on('disconnected', () => { if (!moi.destroyed) moi.reconnect(); });
    moi.on('error', e => echec(e.type === 'peer-unavailable' ? 'Aucune salle ne porte ce code.' : e.type === 'unavailable-id' ? 'Ce code est déjà pris, réessayez.' : 'La connexion a échoué. Vérifiez votre accès à Internet.'));
  });
}
export const relier = (...a) => (typeof window.claude?.use === 'function' && !window.LARSEN_SERVEUR ? parClaude : parPeer)(...a);

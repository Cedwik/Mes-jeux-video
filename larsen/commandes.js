// Doigts, souris, clavier et manettes, ramenés à une direction et un élan par joueur.
const TOUCHES = [{ KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }, { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }];
const ELANS = [['Space', 'ShiftLeft', 'KeyE'], ['Enter', 'ShiftRight', 'NumpadEnter', 'Numpad0']];

export class Commandes {
  constructor(canvas, salle, manches) {
    Object.assign(this, { canvas, salle, manches }); this.mode = 'seul'; this.enfoncees = new Set(); this.doigts = new Map(); this.elan = [false, false]; this.souris = null; this.actif = false; this.boutons = [{}, {}];
    const zone = e => this.mode === 'seul' ? 0 : this.salle.portrait && this.mode === 'face' ? (e.clientY < innerHeight / 2 ? 1 : 0) : (e.clientX > innerWidth / 2 ? 1 : 0);
    canvas.addEventListener('pointerdown', e => {
      if (!this.actif) return; e.preventDefault(); window.focus(); try { canvas.setPointerCapture(e.pointerId); } catch {}
      if (e.pointerType === 'mouse') { if (this.mode === 'seul') { this.souris = [e.clientX, e.clientY]; this.elan[0] = true; } return; }
      const j = zone(e), pris = [...this.doigts.values()].some(d => d.j === j && d.manche);
      const d = { j, manche: !pris, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), loin: 0 }; if (pris) this.elan[j] = true; else { d.el = document.createElement('i'); this.manches.append(d.el); } this.doigts.set(e.pointerId, d); this.souris = null; this.montrer(d);
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { if (this.actif && this.mode === 'seul') this.souris = [e.clientX, e.clientY]; return; }
      const d = this.doigts.get(e.pointerId); if (!d) return; d.x = e.clientX; d.y = e.clientY; const n = Math.hypot(d.x - d.x0, d.y - d.y0); d.loin = Math.max(d.loin, n);
      if (n > 50) { d.x0 = d.x - (d.x - d.x0) / n * 50; d.y0 = d.y - (d.y - d.y0) / n * 50; } this.montrer(d); // le manche suit le pouce
    });
    const fin = e => { const d = this.doigts.get(e.pointerId); if (!d) return; if (e.type === 'pointerup' && d.manche && d.loin < 12 && performance.now() - d.t < 220) this.elan[d.j] = true; d.el?.remove(); this.doigts.delete(e.pointerId); };
    canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin); canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => {
      if (!this.actif || e.target.matches?.('input')) return; const j = ELANS.findIndex(l => l.includes(e.code)), dir = TOUCHES.some(t => t[e.code]); if (j < 0 && !dir) return; e.preventDefault(); this.souris = null; if (j >= 0 && !e.repeat) this.elan[this.mode === 'seul' ? 0 : j] = true; this.enfoncees.add(e.code);
    });
    addEventListener('keyup', e => this.enfoncees.delete(e.code)); addEventListener('blur', () => this.vider());
  }
  montrer(d) { if (!d.el) return; d.el.style.left = d.x0 + 'px'; d.el.style.top = d.y0 + 'px'; d.el.style.setProperty('--x', d.x - d.x0 + 'px'); d.el.style.setProperty('--y', d.y - d.y0 + 'px'); }
  vider() { this.enfoncees.clear(); for (const d of this.doigts.values()) d.el?.remove(); this.doigts.clear(); this.souris = null; this.elan = [false, false]; }
  // Remplit l'ordre du joueur k ; j est son musicien.
  lire(k, j, match) {
    let x = 0, y = 0; const o = j.ordre;
    TOUCHES.forEach((t, i) => { if (this.mode === 'seul' || i === k) for (const c in t) if (this.enfoncees.has(c)) { x += t[c][0]; y += t[c][1]; } });
    for (const d of this.doigts.values()) if (d.j === k && d.manche) { const a = (d.x - d.x0) / 42, b = (d.y - d.y0) / 42; if (Math.hypot(a, b) > 0.16) { x += a; y += b; } }
    const g = [...(navigator.getGamepads?.() || [])].filter(Boolean)[k];
    if (g) { if (Math.hypot(g.axes[0], g.axes[1]) > 0.2) { x += g.axes[0]; y += g.axes[1]; } const b = [0, 1, 2, 5, 7].some(i => g.buttons[i]?.pressed); if (b && !this.boutons[k].b) this.elan[k] = true; this.boutons[k].b = b; const s = g.buttons[9]?.pressed; if (s && !this.boutons[k].s) this.surPause?.(); this.boutons[k].s = s; }
    if (this.salle.portrait) { const s = this.salle.cote ? -1 : 1; o.mx = -y * s; o.mz = x * s; } else { o.mx = x; o.mz = y; }
    if (this.souris && k === 0 && !x && !y) { const v = this.salle.viser(...this.souris), dx = v.x - j.x, dz = v.z - j.z, d = Math.hypot(dx, dz); if (d > 0.08) { const q = Math.min(1, d / 0.8) / d; o.mx = dx * q; o.mz = dz * q; } }
    if (this.elan[k]) {
      this.elan[k] = false; o.elan = true; const s = j.eq ? -1 : 1;
      // Élan sans direction, ou clic : vers le palet s'il est à portée et devant nous.
      if (this.souris || Math.hypot(o.mx, o.mz) < 0.16) { const p = match.palets.map(p => [Math.hypot(p.x - j.x, p.z - j.z), p]).sort((a, b) => a[0] - b[0])[0]; if (p && p[0] < 5 && (p[1].x - j.x) * s > 0) { o.mx = (p[1].x - j.x) / p[0]; o.mz = (p[1].z - j.z) / p[0]; } }
    }
  }
}

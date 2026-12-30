// Voyager dans les landes : relais de caravane entre haltes et villages, galet du retour, et repos qui double un temps l'expérience des bêtes.
import { SITES, DEPART } from './landes.js';
import { LIEUX } from './lieux.js';
import { BATIS } from './sites.js';
const puits = id => BATIS.find(b => b.site === id && b.n === 'puits');
/** Les relais : chaque halte à son feu, chaque village à son puits. */
export const RELAIS = [...['drudar', 'halrouh'].map(id => { const p = puits(id); return { id, nom: SITES[id].nom, x: p.x, z: p.z, village: true, r: SITES[id].r }; }), ...LIEUX.filter(p => p.type === 'halte').map(p => ({ id: p.id, nom: p.nom, x: p.feu[0], z: p.feu[1], r: 14 }))];
const loin = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const prix = (a, b) => 1 + Math.ceil(loin(a, b) / 1500);
const ATTENTE = 10 * 60e3, REPOS_MAX = 0.5; // le galet sert toutes les dix minutes ; le repos couvre au plus un demi-niveau
/** c : { E(), J, U, son, objets, landes(), sousTerre(), sauver, aller(x, z, texte), geste(o), xpNiveau(), combat() } */
export function brancherVoyages(c) {
  const { J, U } = c, S = () => c.landes(); let ici = null, dit = null;
  const connu = r => S().relais.includes(r.id) || S().vus.includes(r.id), ou = () => c.sousTerre() ? null : RELAIS.find(r => loin(r, J) < r.r) || null;
  const attente = () => Math.max(0, (S().galet || 0) + ATTENTE - Date.now());
  const V = {
    RELAIS, connu, attente, get ici() { return ici; }, prix: r => prix(ici, r),
    /** Au chargement : le temps passé loin du jeu, si l'on dormait dans un relais, compte comme repos. */
    installer() {
      const s = S(); s.relais ??= []; s.repos ??= 0; if (s.dort && s.quitte) s.repos = Math.min(REPOS_MAX, s.repos + Math.max(0, Date.now() - s.quitte) / 3600e3 * 0.05);
      for (const r of RELAIS.filter(r => r.village)) c.objets.push({ x: () => r.x, z: () => r.z, r: 3.4, verbe: () => 'Prendre la caravane', quand: () => !c.sousTerre() && !J.combat, agir: () => V.choisir() });
      for (const r of RELAIS.filter(r => !r.village)) c.objets.push({ x: () => r.x + 0.01, z: () => r.z, r: 3, verbe: () => 'Prendre la caravane', quand: () => !c.sousTerre() && !J.combat && S().halte === r.id && J.pv >= c.pvMax(), agir: () => V.choisir() });
    },
    maj(dt) {
      ici = J.esprit ? null : ou(); const s = S(); s.dort = !!ici; s.quitte = Date.now(); if (!ici) { dit = null; return; }
      if (!s.relais.includes(ici.id)) { s.relais.push(ici.id); U.avis(`Relais de caravane découvert : ${ici.nom}`, true); c.sauver(); } if (dit !== ici.id) { dit = ici.id; if (s.repos < REPOS_MAX) U.avis(`${ici.nom} : vous vous reposez`); } if (!J.combat) s.repos = Math.min(REPOS_MAX, s.repos + dt * 0.0003 * (J.assis ? 2 : 1));
    },
    /** Double l'expérience d'une bête tant qu'il reste du repos. Rend le supplément. */
    repose(n) { const s = S(), b = Math.min(n, Math.round(s.repos * c.xpNiveau())); if (b < 1) return 0; s.repos = Math.max(0, s.repos - b / c.xpNiveau()); return b; },
    partir(r) {
      if (!ici || r.id === ici.id || !connu(r)) return false; if (J.esprit) return false; if (J.combat || J.mort) { c.son('refus'); U.avis('Pas en plein combat'); return false; } const p = prix(ici, r), E = c.E(); if (E.glands < p) { c.son('refus'); U.avis(`Il vous faut ${p} glands, vous en avez ${E.glands}`); return false; }
      E.glands -= p; c.son('objet'); c.aller(r.x + 2, r.z + 2, `La caravane vous dépose. ${p} glands.`); return true;
    },
    async choisir() {
      const E = c.E(), l = RELAIS.filter(r => r.id !== ici?.id && connu(r)).sort((a, b) => loin(a, J) - loin(b, J)); if (!ici) return;
      if (!l.length) { await U.dire('Caravane', 'On ne va que là où tu as déjà posé le sabot. Trouve d\'abord un autre relais : une halte, ou un village.', ['Je marcherai']); return; }
      for (let k = 0; ;) { const n = l.slice(k, k + 5), suite = l.length > k + 5, i = await U.dire('Caravane', `Où te dépose-t-on ? Tu as ${E.glands} gland${E.glands > 1 ? 's' : ''}.`, [...n.map(r => `${r.nom} (${prix(ici, r)} glands)`), ...(suite ? ['Plus loin'] : []), 'Rester ici']); if (n[i]) { V.partir(n[i]); return; } if (suite && i === n.length) { k += 5; continue; } return; }
    },
    /** Six secondes sans bouger, et le galet ramène à la dernière halte où l'on s'est reposé. */
    rentrer() {
      if (J.esprit) return; if (J.combat) { c.son('refus'); U.avis('Pas en plein combat'); return; } const a = attente(); if (a) { c.son('refus'); U.avis(`Le galet se repose encore ${Math.ceil(a / 60e3)} min`); return; }
      const h = RELAIS.find(r => r.id === S().halte), [x, z] = h ? [h.x + 2, h.z + 2] : DEPART;
      c.geste({ x: () => J.x + Math.sin(J.dir), z: () => J.z + Math.cos(J.dir), verbe: () => 'Le galet du retour', quand: () => true, agir: () => { S().galet = Date.now(); c.son('source'); c.aller(x, z, h ? 'Le galet vous ramène au feu.' : 'Le galet vous ramène au bout de la route.'); } }, 6);
    },
  };
  return V;
}

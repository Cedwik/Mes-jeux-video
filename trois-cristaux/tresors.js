// Ce qui donne envie de rejouer : reliques d'une partie, et trésor gardé d'une partie à l'autre.
const trait = 'stroke="#1d1218" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const dessin = corps => `<svg viewBox="0 0 32 32" aria-hidden="true"><g ${trait}>${corps}</g></svg>`;

// ------------------------------------------------------------------ reliques : un choix parmi trois après chaque boss
export const RELIQUES = {
  epee: { nom: 'Épée affûtée', effet: '+1 à toutes vos frappes.', icone: dessin('<path d="M23 3l6 6-15 15-6-6z" fill="#dfe8f1"/><path d="M5 17l10 10M8 24l-5 5" fill="none" stroke="#c98a1c" stroke-width="4"/>') },
  ecu: { nom: 'Écu ancien', effet: '+1 à toutes vos parades.', icone: dessin('<path d="M5 5h22v10c0 7-5 11-11 14C10 26 5 22 5 15z" fill="#7d8ea6"/><path d="M16 5v24M5 14h22" fill="none" stroke="#f2b632"/>') },
  bottes: { nom: 'Bottes ferrées', effet: 'Les pics ne vous blessent plus.', icone: dessin('<path d="M9 4h9v13l9 4v6H9z" fill="#8a5a33"/><path d="M9 27h18M9 9h9" fill="none" stroke="#dfe8f1"/>') },
  loupe: { nom: 'Loupe du sage', effet: 'Un indice gratuit à chaque énigme.', icone: dessin('<circle cx="13" cy="13" r="9" fill="#bfe9ff"/><path d="M20 20l8 8" fill="none" stroke="#7a4c2a" stroke-width="5"/>') },
  coeur: { nom: 'Cœur de lion', effet: '+2 cœurs, et deux places de plus.', icone: dessin('<path d="M16 28C6 20 3 15 3 10a6.5 6.5 0 0 1 13-2 6.5 6.5 0 0 1 13 2c0 5-3 10-13 18z" fill="#f2a032"/>') },
  bourse: { nom: 'Bourse enchantée', effet: 'Chaque pièce ramassée compte double.', icone: dessin('<path d="M11 9h10l5 12c1 5-2 7-10 7S5 26 6 21z" fill="#b5803f"/><path d="M11 9L9 4h14l-2 5z" fill="#d9a55c"/><circle cx="16" cy="19" r="4" fill="#f2b632"/>') },
  sablier: { nom: 'Sablier fêlé', effet: 'Une relance de plus à chaque combat.', icone: dessin('<path d="M8 4h16l-6 12 6 12H8l6-12z" fill="#bfe9ff"/><path d="M11 25h10l-5-6z" fill="#f2b632" stroke-width="1.5"/><path d="M6 4h20M6 28h20" fill="none" stroke="#7a4c2a" stroke-width="4"/>') },
  griffe: { nom: 'Griffe de cristal', effet: 'Trois éclats, tout de suite.', icone: dessin('<path d="M8 3l5 12-4 14-6-13zM18 5l5 11-5 13-5-12zM27 8l3 9-5 11-3-11z" fill="#b56cff"/>') },
  cape: { nom: 'Cape d’ombre', effet: 'Les monstres ne vous sentent qu’à deux cases.', icone: dessin('<path d="M16 3c5 0 7 4 7 8l5 17c-8-3-16-3-24 0L9 11c0-4 2-8 7-8z" fill="#4a4a66"/><path d="M12 11c1 4 7 4 8 0-1-5-7-5-8 0z" fill="#1d1218"/>') },
  fiole: { nom: 'Fiole vampire', effet: 'Chaque monstre vaincu rend un cœur.', icone: dessin('<path d="M12 3h8v8l6 12c1 4-1 6-4 6H10c-3 0-5-2-4-6l6-12z" fill="#eaf4fb"/><path d="M9 19h14l3 5c0 3-2 5-4 5H10c-3 0-5-2-4-5z" fill="#de3b32"/>') },
  rossignol: { nom: 'Rossignol', effet: 'Tous les coffres s’ouvrent, sans clé ni combinaison.', icone: dessin('<circle cx="10" cy="10" r="6" fill="#f2b632"/><path d="M14 14l14 14M23 23l4-4M19 19l3-3" fill="none" stroke="#f2b632" stroke-width="4"/>') },
  plume: { nom: 'Plume de vent', effet: 'Relancez vos dés de marche une fois par tour.', icone: dessin('<path d="M28 3C14 4 6 12 6 24l-3 5c14 0 23-10 25-26z" fill="#eaf4fb"/><path d="M5 27L20 11" fill="none"/>') },
};
export function tirerReliques(deja) {
  const t = Object.keys(RELIQUES).filter(k => !deja.includes(k)), r = [];
  while (r.length < 3 && t.length) r.push(t.splice(Math.floor(Math.random() * t.length), 1)[0]);
  return r;
}

// ------------------------------------------------------------------ boutique
export const PRIX_HEROS = { archere: 120, barde: 180 };
// Un talent accompagne la partie ; on en change librement entre deux parties.
export const TALENTS = {
  bourse: { nom: 'Bourse garnie', effet: 'Commencez avec 6 pièces.', prix: 60 },
  eclat: { nom: 'Éclat de poche', effet: 'Commencez avec un éclat.', prix: 80 },
  cle: { nom: 'Passe-partout', effet: 'Commencez avec une clé.', prix: 80 },
  phenix: { nom: 'Plume de phénix', effet: 'Une fois par partie, relevez-vous avec 2 cœurs.', prix: 200 },
  relique: { nom: 'Héritage', effet: 'Choisissez une relique dès le départ.', prix: 260 },
};
// Une tenue remplace des couleurs du modèle Blender : [couleur d'origine, nouvelle couleur].
const PRIX_TENUE = 60;
export const TENUES = {
  chevalier: [
    { id: 'or', nom: 'Armure d’or', teintes: [['#aebccd', '#f0bf45'], ['#7d8ea6', '#b9832a'], ['#c3cfdc', '#ffdc7a'], ['#c8372d', '#3b4fa8'], ['#d8382e', '#3b4fa8'], ['#e54b3c', '#5169cc'], ['#2f5f9e', '#8c2f3a']] },
    { id: 'nuit', nom: 'Chevalier noir', teintes: [['#aebccd', '#4a4d5e'], ['#7d8ea6', '#2f313d'], ['#c3cfdc', '#62667a'], ['#c8372d', '#6b38ad'], ['#d8382e', '#7d3fc9'], ['#e54b3c', '#9a5be0'], ['#2f5f9e', '#3a2350']] },
  ],
  mage: [
    { id: 'braise', nom: 'Robe de braise', teintes: [['#2c55b0', '#b8342a'], ['#3463c4', '#d2472f'], ['#1f3c82', '#7d1f22'], ['#8fc3ea', '#ffc861']] },
    { id: 'foret', nom: 'Robe des bois', teintes: [['#2c55b0', '#3d7a3a'], ['#3463c4', '#4c9444'], ['#1f3c82', '#285228'], ['#8fc3ea', '#e8d7a8']] },
  ],
  voleur: [
    { id: 'givre', nom: 'Rôdeur des neiges', teintes: [['#434553', '#dfe6ee'], ['#2f4a4d', '#8fa9bd'], ['#8c2f3a', '#2f78c4'], ['#3b3f50', '#6f8294']] },
    { id: 'sable', nom: 'Ombre du désert', teintes: [['#434553', '#c99b5a'], ['#2f4a4d', '#8a5a33'], ['#8c2f3a', '#1f8a86'], ['#3b3f50', '#a67c48']] },
  ],
  nain: [
    { id: 'glace', nom: 'Barbe de glace', teintes: [['#d9692a', '#cfe4f2'], ['#ec8238', '#eef8ff'], ['#b34f1c', '#9fc0d6'], ['#7b5a3c', '#3f6f96'], ['#b8a07a', '#a9c9de']] },
    { id: 'charbon', nom: 'Maître de forge', teintes: [['#d9692a', '#35302f'], ['#ec8238', '#4a4342'], ['#b34f1c', '#231f1f'], ['#7b5a3c', '#a02c28'], ['#b8a07a', '#d8a06a']] },
  ],
  archere: [
    { id: 'automne', nom: 'Chasse d’automne', teintes: [['#3f7d4a', '#c2612a'], ['#2f6138', '#8a3b1d'], ['#e8d7a8', '#f2dfb8'], ['#b5432a', '#3a2a24']] },
    { id: 'lune', nom: 'Garde de lune', teintes: [['#3f7d4a', '#4a5f9e'], ['#2f6138', '#2d3a6b'], ['#e8d7a8', '#d5dcec'], ['#b5432a', '#e9e4d8']] },
  ],
  barde: [
    { id: 'royal', nom: 'Barde du roi', teintes: [['#c23a78', '#2f5fb8'], ['#7a2a86', '#1f3c82'], ['#f5c542', '#f2f2f2']] },
    { id: 'bouffon', nom: 'Fou du village', teintes: [['#c23a78', '#3f9a45'], ['#7a2a86', '#de3b32'], ['#f5c542', '#ffe26a']] },
  ],
};
for (const l of Object.values(TENUES)) for (const t of l) t.prix = PRIX_TENUE;

// ------------------------------------------------------------------ profil enregistré dans le navigateur
const CLE = 'trois-cristaux-profil';
const VIDE = { or: 0, heros: ['chevalier', 'mage', 'voleur', 'nain'], tenues: [], portees: {}, talents: [], talent: '' };
export const profil = { ...structuredClone(VIDE) };
try { Object.assign(profil, JSON.parse(localStorage.getItem(CLE)) || {}); } catch { /* stockage indisponible */ }
export const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(profil)); } catch { /* stockage indisponible */ } };
export function payer(prix) { if (profil.or < prix) return false; profil.or -= prix; return true; }

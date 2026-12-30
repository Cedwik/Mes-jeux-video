// La page marche sans ce script : il met le dernier jeu lancé en grand et repère les jeux pas encore en ligne.
{
  const CLE = 'accueil-dernier-jeu', jeux = document.getElementById('jeux');
  const lien = (a) => a.querySelector('a');
  const mettreEnTete = () => {
    let id = null;
    try { id = localStorage.getItem(CLE); } catch { /* stockage refusé */ }
    const jeu = [...jeux.children].find((a) => a.id === id);
    if (jeu && lien(jeu).hasAttribute('href') && jeu !== jeux.firstElementChild) jeux.prepend(jeu);
  };
  mettreEnTete();
  // Retour depuis un jeu : le navigateur peut rendre la page telle qu'on l'avait quittée.
  addEventListener('pageshow', (e) => e.persisted && mettreEnTete());

  for (const jeu of jeux.children) {
    const a = lien(jeu);
    a.addEventListener('click', () => { try { localStorage.setItem(CLE, jeu.id); } catch { /* stockage refusé */ } });
    if (new URL(a.href).origin !== location.origin) continue;
    fetch(a.href, { method: 'HEAD' }).then((r) => {
      if (r.status !== 404) return;
      a.removeAttribute('href'); a.removeAttribute('aria-label'); a.textContent = 'Bientôt en ligne';
      jeux.append(jeu); // un jeu absent ne prend pas la grande place
    }).catch(() => { /* hors ligne : on laisse le lien */ });
  }
}

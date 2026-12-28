# Les Trois Cristaux

Jeu de plateau en 3D cel shading avec des énigmes, jouable seul dans le navigateur, sur téléphone ou ordinateur. « Les Trois Cristaux » est un titre provisoire.

## Jouer en ligne

https://cedwik.github.io/Mon-jeux-video/trois-cristaux/

Le site est servi par GitHub Pages depuis la branche `main`, dossier racine. Chaque jeu a son propre dossier à la racine, donc sa propre adresse.

## Lancer le jeu sur un ordinateur

```
python3 -m http.server 8123
```

puis ouvrir http://localhost:8123/trois-cristaux/. Three.js 0.186.1 est fourni dans `trois-cristaux/three/` ; seules les polices viennent du réseau.

## Où se trouve quoi

- `trois-cristaux/plateau.js` : tirage du plateau de chaque partie (boucle, raccourcis, contenu des cases).
- `trois-cristaux/jeu.js` : héros (`HEROS`), tours, caméra, interface.
- `trois-cristaux/mondes.js` : monstres (force, vie, déplacement), mondes (couleurs, décor) et niveaux de difficulté. `node equilibre.cjs` (dossier des tests) estime l'effet sur les chances de gagner.
- `trois-cristaux/tresors.js` : reliques, prix des héros, tenues, talents, et profil enregistré dans le navigateur.
- `trois-cristaux/carnet.js` : défi du jour (tirage selon la date) et succès. `portraits/` : images du bestiaire.
- `trois-cristaux/enigmes.js` : les énigmes. Pour ajouter une devinette, ajouter une ligne à `DEVINETTES` (la première réponse est la bonne).
- `trois-cristaux/rendu.js` : rendu cel shading, trois tons et contour noir.
- `trois-cristaux/sons.js` : sons synthétisés.
- `trois-cristaux/modeles.js` : modèles 3D encodés, **générés** par Blender. Ne pas modifier à la main.
- `outils/trois-cristaux/blender/modeles.py` : construction des modèles ; `outils/trois-cristaux/blender/modeles.blend` s'ouvre dans Blender.
- `outils/trois-cristaux/tests/` : parties jouées automatiquement et captures d'écran.

## Refaire les modèles

```
pip install bpy==5.3.1      # Blender sous forme de module Python 3.13
cd outils/trois-cristaux/blender && python3 modeles.py .
```

## Tests

```
cd outils/trois-cristaux/tests && npm install && npx playwright install chromium
node parties.cjs 0 0.1 2 1  # héros 0 à 5, taux d'erreur, nombre de parties, niveau (ou defi)
node formats.cjs            # captures dans /tmp
```

Le serveur ci-dessus doit tourner depuis la racine du dépôt.

# Larsen

Air hockey de concert en 3D, deux contre deux, seul, à deux sur le même écran, ou en ligne jusqu'à quatre avec un code de salle. « Larsen » est un titre provisoire. Dossier `larsen/`, sans étape de construction. En local : http://localhost:8123/larsen/.

Musiciens, décor, musique et bruitages sont faits en code ; seules les polices viennent du réseau.

- `regles.js` : terrain, palet, élans, bonus, score, et réglages des musiciens (`PERSOS`). Aucun affichage.
- `ia.js` : musiciens joués par l'ordinateur et niveaux de difficulté (`NIVEAUX`).
- `scene.js` : salle, lumières, caméra. `rendu.js` : reflets du parquet et rayonnement des lumières, coupés seuls si l'appareil peine. `personnages.js` : jouets en bois tourné.
- `commandes.js` : doigts, souris, clavier, manettes. `morceaux.js` : partitions, une par salle. `sons.js` : instruments, arrangement et bruitages. `commentaires.js` : répliques des commentateurs.
- `salon.js` : salle en ligne. L'hôte calcule le match, ses invités le suivent. `synchro.js` : photos du match et recalage malgré le retard. `reseau.js` : le canal de claude.ai quand la page y est ouverte, sinon une liaison directe entre navigateurs avec PeerJS 1.5.5 (`peerjs/`), dont le serveur public 0.peerjs.com met les joueurs en relation.
- `jeu.js` : accueil, déroulement du match, tableau d'affichage.

Essais, dans `outils/larsen/` (`commandes`, `captures`, `ecoute` et `enligne` demandent Playwright et le serveur lancé à la racine) :

```
node matchs.mjs 60          # matchs entre ordinateurs : durée, équilibre, palet bloqué
node joueur.mjs             # chances de gagner en solo selon le niveau
node commandes.cjs          # clavier, souris, doigts, pause, deux joueurs
node distance.mjs           # match à distance simulé, avec retard et pertes
node captures.cjs /tmp      # captures ordinateur et téléphone
node ecoute.cjs /tmp        # écrit chaque morceau en WAV et mesure les niveaux
node silence.cjs            # mesure le son émis dans chaque réglage
node enligne.cjs /tmp       # partie entre trois navigateurs (demande un serveur du paquet npm « peer », voir le fichier) ; ajouter « claude » pour imiter le canal de claude.ai
```

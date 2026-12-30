# Mes jeux vidéo

Page d'accueil, d'où l'on lance chaque jeu : https://cedwik.github.io/Mes-jeux-video/

- `index.html` : un `<article>` par jeu. Pour ajouter un jeu, copier un article et changer le dossier, l'image, le titre et le texte ; donner sa police au titre dans `accueil/style.css`.
- `accueil/accueil.js` : le dernier jeu lancé passe en grand ; un jeu dont le dossier n'est pas encore en ligne affiche « Bientôt en ligne ».
- `outils/accueil/peindre.py` : peint le fond et les bords au pinceau, recadre les images des jeux.

# Les Trois Cristaux

Jeu de plateau en 3D cel shading avec des énigmes, jouable seul dans le navigateur, sur téléphone ou ordinateur. « Les Trois Cristaux » est un titre provisoire.

## Jouer en ligne

https://cedwik.github.io/Mes-jeux-video/trois-cristaux/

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

# La forêt des géants

Jeu de plateforme peint à la gouache, dans `chevalier/`. Le chevalier et les objets viennent de la planche fournie par Ced ; le décor est peint par programme. Aucune bibliothèque : canevas 2D et modules JavaScript. Deux niveaux d'environ 31 000 unités (cinq fois la première forêt) : « La table du géant » et « La forêt des géants ».

- `chevalier/niveaux.js` : textes, énigmes et réglages de chaque niveau. À modifier à la main.
- `chevalier/jeu.js` : physique, commandes, monstres, sommeil du géant, énigmes, dessin, écrans. `monde.js` : images chargées par morceaux, terrain et collisions. `sons.js` : sons synthétisés.
- `chevalier/sprites.js`, `chevalier/niveaux/` et `chevalier/images/` : **générés**, ne pas modifier à la main.
- `outils/chevalier/niveau_table.py`, `niveau_foret.py` : peignent un niveau et y posent tout le reste (monstres, pièces, plateformes, bougeoirs, paroles). `atelier.py` : la mécanique commune (tronçons peints en parallèle, collisions). `gouache.py` : les pinceaux. `chevalier.py` : anime le chevalier et repeint les objets de `planche/`. `decouper.py` : le script qui a détouré la planche d'origine (chemins à adapter).
- `outils/chevalier/essais/faisable.cjs table|foret` : cherche avec la vraie physique tout ce que le chevalier peut atteindre et liste ce qui est hors de portée. À relancer après tout changement de terrain. `regles.cjs` : vérifie le géant, les bougeoirs, la reprise, le coffre, les énigmes et la fin.

```
pip install numpy opencv-python-headless pillow
cd outils/chevalier && python3 chevalier.py && python3 niveau_table.py && python3 niveau_foret.py
node essais/faisable.cjs table && node essais/faisable.cjs foret && node essais/regles.cjs   # serveur lancé à la racine, Playwright installé
```

# Grandcorne

Exemple de jeu de rôle solo en voxels : un druide du peuple des Grandcornes, qui se change en ours et en lynx. Dossier `grandcorne/`, sans étape de construction. En local : http://localhost:8123/grandcorne/.

Tout est sculpté en code, sans fichier d'image ni de son. Les personnages, les noms et l'univers sont originaux.

- `voxels.js` : l'atelier (cubes vers maillage) et la matière commune, dont l'onde de couleur des sources libérées.
- `modeles.js` : les sculptures et leurs animations.
- `monde.js` : relief, chemins, règles de passage. Aucun affichage.
- `scene.js` : terrain affiché, plantes, lumière, caméra, particules, marques au sol.
- `donnees.js` : sorts, bêtes, objets, talents, énigmes, prologue et lexique de l'ohram (la langue du jeu). C'est ici que se règle la difficulté.
- `jeu.js` : héros, combats, quêtes, commandes, sauvegarde. `interface.js` : tout l'affichage à plat. `sons.js` : sons et musique synthétisés.

Une nouvelle partie commence au niveau 1 dans les grandes landes, à la halte de Fougère (`commencerNeuve`, `jeu.js`) ; « Continuer » y ramène toujours. La vallée, première histoire du jeu, est un lieu facultatif : on y entre par l'arche, tout à l'ouest des landes, et l'arche au sud de son village (`PASSAGE` dans `monde.js`) en fait sortir. Les grandes landes : une carte de 9 600 cases de côté, 30 minutes à pied d'ouest en est, avec deux villages (Drudar et Halrouh) et deux donjons (Tholnar, `donjon.js`, et Oumhal, `oumhal.js`). Leurs emplacements sont dans `SITES` (`landes.js`), leurs bâtiments, habitants et répliques dans `sites.js`, le plan du donjon dans `donjon.js`, les bêtes sauvages dans `faune.js` (jamais à moins de 48 cases d'une route), les cinq embuscades de bord de route dans `EMBUSCADES` (`landes.js`) et `sites.js` ; `sites-vue.js` affiche le tout. Les onze pays et leurs niveaux sont dans `REGIONS` (`landes.js`) ; les grands repères et petits lieux (haltes, camps gardés, perchoirs, autels, pierres à lire) sont placés par le calcul dans `lieux.js`. Les soixante quêtes (qui les donne, textes, étapes, récompenses) et le moteur qui les fait avancer sont dans `quetes.js` ; les trois métiers (récoltes par pays, pêche, recettes) dans `metiers.js`. Les trois arbres de talents (données, règles d'ouverture, page du carnet) sont dans `talents.js`. Dans les landes, l'expérience gagnée est divisée par deux à partir du niveau 4 (`rythme`, `jeu.js`). Le druide garde son niveau et son sac entre la vallée et les landes. `landes.js` calcule le pays (le tracé du lac, du ruisseau et des routes est en tête de fichier), `landes-vue.js` l'affiche par morceaux, `carte-landes-2.webp` est la carte vue du ciel, à refaire après tout changement de tracé : `node outils/grandcorne/carte-landes.mjs carte.ppm 1600`, puis `python3 -c "from PIL import Image; Image.open('carte.ppm').save('grandcorne/carte-landes-2.webp', quality=82)"`.

Butin, effets et talents : `butin.js` (qualités, noms, valeurs ; un objet trouvé tient dans un code qui commence par `~`), `effets.js` (tous les bons et mauvais effets), `BETES` et `TALENTS` dans `donnees.js` (une attaque pose un effet avec `e: [effet, chance]`).

Essais, dans `outils/grandcorne/` :

- `node traversee.mjs` : marche par chaque route des grandes landes et donne la durée.
- `node saut.mjs` : vérifie que le saut n'ouvre aucun lieu de la vallée avant son heure.
- `node faune.mjs` : vérifie qu'aucune bête sauvage ne vit près d'une route ou d'un village.
- `node pieges.mjs` : parcourt toutes les cases des grandes landes et compte celles dont on ne revient pas.


```
node acces.mjs --carte      # chaque lieu s'ouvre au bon moment, aucun piège
node embuscades.cjs 4       # joue chaque embuscade et vérifie que les routes sont sûres (niveau du héros)
node effets.cjs 5           # butin, effets, talents, un duel contre chaque bête, marchands (niveau du héros)
node combat.cjs              # esquive, coups finaux, incantations coupées, bêtes qui bougent et se relaient
node depart.cjs              # nouvelle partie dans les landes, reprise des anciennes parties, vallée facultative (pc ou tel, neuf ou reprises)
node debut.cjs               # joue pour de bon les huit premières quêtes, du niveau 1 au niveau 4
node quetes.cjs              # les 60 quêtes, les récoltes, la pêche et les 15 recettes, jouées de bout en bout
node solitude.cjs            # une bête à la fois : écarts, combats sans renfort, retour chez elle
node narthol.cjs 0.6 20 0    # combat final et ses deux choix (adresse, niveau, choix)
node passage.cjs             # accueil, arche entre la vallée et les landes, partie gardée dans les deux sens, cartes
node oumhal.cjs 0.6 12       # joue le donjon de la cloche noyée de bout en bout
node plans.cjs               # faces confondues (textures qui scintillent) sur les êtres et les lieux
node talents.cjs             # arbres de talents, vieilles parties, sorts de niveau 10, vie et sève qui remontent, rythme des niveaux
node assis.cjs               # s'asseoir, se reposer, se relever
node caravane.cjs            # forme de cerf, caravane, galet du retour, repos
node commerce.cjs             # tomber et marcher en esprit, usure, étals, coffre
node renom.cjs                # tâches du jour, renom, jour et nuit, temps
node gestes.cjs              # ouvrir, cueillir, fouiller : la barre, et ce qui l'interrompt
node parler.cjs              # cliquer ou toucher chaque personnage, de près et de loin, ouvre son dialogue
node voyage.cjs              # lieux des landes : repos, camps, perchoirs, niveau fixe par pays, retour à la halte
node lieux.mjs               # rythme des routes, accès à pied de chaque lieu
node donjon.cjs 0.6 4       # joue la quête de Tholnar (adresse, niveau du héros)
node partie.cjs 0.6 0       # joue toute l'histoire (adresse de 0 à 1, étape de départ 0 ou 3 à 6)
```

`galerie.html` montre toutes les sculptures (`?decor` pour les plantes et les bâtisses). `partie.cjs`, `donjon.cjs` et `embuscades.cjs` demandent Playwright et le serveur lancé à la racine.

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

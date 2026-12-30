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

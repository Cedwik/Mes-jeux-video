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

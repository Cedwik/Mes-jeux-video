# Les Trois Cristaux

Jeu de plateau en 3D cel shading avec des énigmes, jouable seul dans le navigateur, sur téléphone ou ordinateur. « Les Trois Cristaux » est un titre provisoire.

## Lancer le jeu

```
python3 -m http.server 8123
```

puis ouvrir http://localhost:8123/jeu/. Three.js 0.186.1 est fourni dans `jeu/three/` ; seules les polices viennent du réseau.

## Où se trouve quoi

- `jeu/jeu.js` : plateau (tableau `CASES`), héros (`HEROS`), tours, caméra, interface.
- `jeu/enigmes.js` : les énigmes. Pour ajouter une devinette, ajouter une ligne à `DEVINETTES` (la première réponse est la bonne).
- `jeu/rendu.js` : rendu cel shading, trois tons et contour noir.
- `jeu/sons.js` : sons synthétisés.
- `jeu/modeles.js` : modèles 3D encodés, **générés** par Blender. Ne pas modifier à la main.
- `blender/modeles.py` : construction des modèles ; `blender/modeles.blend` s'ouvre dans Blender.
- `tests/` : parties jouées automatiquement et captures d'écran.

## Refaire les modèles

```
pip install bpy==5.3.1      # Blender sous forme de module Python 3.13
python3 blender/modeles.py blender
```

## Tests

```
cd tests && npm install && npx playwright install chromium
node parties.cjs 0 0.1 2    # héros 0 à 3, taux d'erreur, nombre de parties
node formats.cjs            # captures dans /tmp
```

Le serveur ci-dessus doit tourner depuis la racine du dépôt.

"""Peint le fond et les bords au pinceau de la page d'accueil, et recadre les images des jeux.

python3 peindre.py             # fond et bords
python3 peindre.py images D    # images : D contient grandcorne.png, chevalier.png, larsen.png, trois-cristaux.png
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ICI = Path(__file__).resolve().parents[2] / 'accueil'


def bruit(h, w, ly, lx, graine):
    """Bruit doux qui se raccorde sur ses bords ; ly et lx : longueur des taches en pixels."""
    b = np.fft.rfft2(np.random.default_rng(graine).standard_normal((h, w)))
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    b = np.fft.irfft2(b * np.exp(-2 * np.pi ** 2 * ((fy * ly) ** 2 + (fx * lx) ** 2)), (h, w))
    return b / b.std()


def fond():
    h, w = 900, 1400
    t = bruit(h, w, 40, 110, 1) * .8 + bruit(h, w, 5, 70, 2) * .8 + bruit(h, w, 1.2, 45, 3) * .5
    c = np.array([146, 192, 175]) + t[..., None] * np.array([3.4, 3, 2.8])
    Image.fromarray(c.clip(0, 255).astype(np.uint8)).save(ICI / 'fond.webp', quality=78)


def bord(n, traits):
    """Une image posée en larges coups de pinceau horizontaux : bouts inégaux, poils visibles."""
    h, w = 800, 1200
    r = np.random.default_rng(n)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    y += bruit(h, w, 30, 160, n + 10) * 5
    ligne = np.clip(((y - 14) / (h - 28) * traits), 0, traits - .001).astype(int)
    gauche, droite = r.uniform(8, 62, traits), w - r.uniform(8, 62, traits)
    poils = bruit(h, w, 3, 70, n + 20) * 7 + bruit(h, w, 7, 90, n + 30) * 8
    d = np.minimum(x - gauche[ligne], droite[ligne] - x) + poils
    d = np.minimum(d, np.minimum(y - 14, h - 14 - y) * 1.5 + bruit(h, w, 2, 50, n + 40) * 3)
    a = np.zeros((h, w, 4), np.uint8)
    a[..., 3] = (d * 90).clip(0, 255)
    Image.fromarray(a).save(ICI / f'bord-{n}.webp', quality=60, alpha_quality=70)


def images(d):
    # (gauche, haut, droite, bas) en fractions de la capture
    cadres = {'grandcorne': (.11, 0, .81, 1), 'chevalier': (.06, .06, .94, .94), 'larsen': (.03, 0, .97, .94), 'trois-cristaux': (.3, .1, 1, .95)}
    for nom, (g, ha, dr, b) in cadres.items():
        m = Image.open(Path(d) / f'{nom}.png').convert('RGB')
        m = m.crop((int(g * m.width), int(ha * m.height), int(dr * m.width), int(b * m.height)))
        m.thumbnail((1500, 1500), Image.LANCZOS)
        m.save(ICI / f'{nom}.webp', quality=80)


if sys.argv[1:2] == ['images']:
    images(sys.argv[2])
else:
    fond()
    for n, t in ((1, 7), (2, 5), (3, 4), (4, 5)):
        bord(n, t)

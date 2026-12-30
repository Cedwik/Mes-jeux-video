"""Atelier des longs niveaux : on peint par tronçons, en parallèle, et chaque forme
peinte donne aussi ses collisions. Un tronçon est une fonction qui reçoit un `Troncon`.

    T.dur(m)            la forme m devient solide
    T.pont(m, x0, x1)   le dessus de m se traverse par-dessous
    T.obj('piece', x, y, …)   pose une chose que le jeu animera (y absent : au sol)
"""
import json, os
from multiprocessing import Pool
import cv2
import numpy as np
from gouache import *

ICI = os.path.dirname(os.path.abspath(__file__))
JEU = os.path.join(ICI, '..', '..', 'chevalier')
MORCEAU = 1240
DEVANT = 920                                        # la bande de devant commence à cette hauteur
BOIS = ['#2a2430', '#453438', '#6b4b3e', '#936a49', '#bf925f']


# ---------- aides de peinture
def aplat(T, m, col, seed, var=30, cell=60, ang=None, L=40, w=8, n=30000, jit=7, op=1., sx=1, sy=1):
    a = np.full((T.H, T.W), ang, np.float32) if ang is not None else T.noise(90, seed + 2, 2) * 4
    c = (hx(col) if isinstance(col, str) else col) + (T.noise(cell, seed, 4, sx, sy) * var)[..., None]
    T.comp(T.strokes(c, m, a, n, L, w, jit, seed), m, op)


def lueur(T, x, y, r, col, op, masque=None):
    d = np.hypot((T.XX + T.ox) / T.s - x, ((T.YY + T.oy) / T.s - y) * 1.1) / r
    a = np.clip(1 - d, 0, 1) ** 1.7 * (1 + T.noise(30, int(x), 3) * .9); a = np.clip(a, 0, 1) * 255
    T.comp(col, a if masque is None else a * (masque / 255.), op)


def voile(T, col, y0, y1, op, seed=33, masque=None):
    a = np.clip(((T.YY + T.oy) / T.s - y0) / (y1 - y0), 0, 1) * op + T.noise(200, seed) * .14 * op; a = np.clip(a, 0, 1) * 255
    T.comp(col, a if masque is None else a * (masque / 255.))


def poly(T, p, k=.25): m = T.new(); T.fill(m, p); return T.warp(m, k)
def trait(T, pts, w0, w1, col, op=1., k=.2, dans=None):
    m = T.new(); T.limb(m, pts, w0, w1); m = T.warp(m, k); T.comp(col, m if dans is None else cv2.min(m, dans), op); return m
def grille(T, pts, w, pal, seed, ang=0): m = T.new(); T.limb(m, pts, w, w * .85); m = T.warp(m, .3); T.solid(m, pal, seed, ang=ang, grain=(4, .5), bev=w * .5, L=40, w=5); return m
def poutre(T, a, b, w, seed, pal=BOIS): return grille(T, [a, ((a[0] + b[0]) / 2 + 1, (a[1] + b[1]) / 2), b], w, pal, seed, math.atan2(b[1] - a[1], b[0] - a[0]))
def disque(T, x, y, r, k=.4, ry=None): return T.blob([(x + math.cos(a) * r, y + math.sin(a) * (ry or r)) for a in np.arange(0, 6.28, .5)], k)
def points_y(f, x0, x1, pas=30): return [(x, f(x)) for x in np.arange(x0, x1 + 1, pas)]
def tons(col): k = hx(col); return ['#%02x%02x%02x' % tuple(int(v) for v in np.clip(k * q + z, 0, 255)) for q, z in ((.45, 6), (.72, 4), (1, 0), (1.22, 14))]


def yeux(T, x, y, s=8, col='#e2c65c', fond='#191823'):
    for q in (-1, 1):
        for rx, ry, c, a in ((s, s * .78, col, q * 14), (s * .24, s * .62, fond, 0)):
            m = T.new(); cv2.ellipse(m, tuple(int(v) for v in T.px((x + q * s * 1.7, y))), (max(1, int(rx * T.s)), max(1, int(ry * T.s))), a, 0, 360, 255, -1, cv2.LINE_AA); T.comp(c, m)


# ---------- un tronçon de niveau
class Troncon(Toile):
    def __init__(self, x0, x1):
        super().__init__(x1 - x0, x0=x0)
        self.a, self.b = x0, x1
        self.S = np.zeros((self.TH, self.TW), np.uint8); self.ponts = []; self.objets = []; self.devant = None

    def dur(self, m): self.S[self.z] = np.maximum(self.S[self.z], m)
    def vide(self, m): self.S[self.z] = np.minimum(self.S[self.z], 255 - m)

    def pont(self, m, x0, x1, lisse=True):
        """Plateforme traversable par-dessous : on garde sa ligne supérieure."""
        x0 = int(x0); x1 = int(x1); b = {}
        for x in range(x0, x1 + 1, 4):
            i = int(x - self.ox)
            if 0 <= i < self.W and m[:, i].max() > 127: b[x] = np.argmax(m[:, i] > 127) + self.oy
        xs = np.arange(x0, x1 + 1, 8); k = sorted(b); ys = np.interp(xs, k, [b[i] for i in k])
        if lisse and len(ys) > 7: ys = np.convolve(np.pad(ys, 3, 'edge'), np.ones(7) / 7, 'valid')
        self.ponts.append(dict(x=x0, y=[round(float(y) + 7, 1) for y in ys]))

    def obj(self, quoi, x, y=None, **k):
        o = dict(q=quoi, x=round(x)); o.update({} if y is None else dict(y=round(y))); o.update(k); self.objets.append(o)

    def pieces(self, *pts):
        for x, y in pts: self.obj('piece', x, y)

    def arc(self, x0, x1, y, h=70, n=5):
        """Une volée de pièces en cloche, comme un saut."""
        for i in range(n): u = i / (n - 1); self.obj('piece', x0 + (x1 - x0) * u, y - h * 4 * u * (1 - u))

    def teinte(self, pts):
        """Couleur de la lumière le long du tronçon : [(x, (r, v, b)), …], multipliée sur la peinture."""
        X = np.arange(self.TW) + self.x0; k = np.dstack([np.interp(X, [p[0] for p in pts], [p[1][i] for p in pts]) for i in range(3)]).astype(np.float32)
        self.couleur *= k

    def ronces(self, x0, x1, seed=8, cols=('#2b3f3f', '#35343f', '#24343a', '#4a3a40')):
        """Ronces au fond d'un ravin, peintes devant le chevalier."""
        B = self.devant = self.devant or Toile(self.b - self.a, x0=self.a); rr = np.random.default_rng(seed + int(x0)); x = max(x0, self.a - 40); x1 = min(x1, self.b + 60)
        while x < x1 - 60:
            B.fenetre(x - 80, x + 260, 900); p = [(x, 1110), (x + rr.uniform(-50, 30), 1040), (x + rr.uniform(0, 90), 992 + rr.uniform(-22, 26)), (min(x1 + 30, x + rr.uniform(90, 170)), 1060)]
            m = B.new(); q = B.limb(m, p, 13, 4)
            for i in range(3, len(q) - 2, 4):
                t = q[i + 1] - q[i]; t = t / (np.linalg.norm(t) + 1e-6); n = np.array([-t[1], t[0]]) * (1 if i % 8 < 4 else -1); B.fill(m, [q[i] - t * 4, q[i] + n * 16 + t * 5, q[i] + t * 4])
            B.comp(cols[rr.integers(0, len(cols))], B.warp(m, .25)); x += rr.uniform(34, 60)

    def rendu(self):
        g = cv2.resize(self.S, (self.TW // 4, 270), interpolation=cv2.INTER_AREA) > 127
        g = np.vstack([np.zeros((2, g.shape[1]), bool), g[:-2]])        # on marche dans la matière, pas dessus
        cols = []
        for x in range(g.shape[1]):
            c = g[:, x]; k = np.flatnonzero(np.diff(c.astype(int))) + 1; cols.append(([0] if c[0] else []) + k.tolist())
        return self.image(), cols, self.ponts, self.objets, self.devant and self.devant.image()[DEVANT:]


def _peindre(a):
    f, x0, x1 = a; cv2.setNumThreads(1); T = Troncon(x0, x1); f(T); return (x0, *T.rendu())


def _morceau(a): sauver(*a)


def niveau(nom, troncons, garder=()):
    """Peint les tronçons [(fonction, x0, x1)…], découpe les images et écrit niveaux/<nom>-sol.js."""
    from PIL import Image
    L = troncons[-1][2]
    with Pool(4) as p:
        r = sorted(p.imap_unordered(_peindre, troncons), key=lambda t: t[0])
        img = np.zeros((1080, L, 4), np.uint8); cols = [[] for _ in range(L // 4)]; ponts, objets = [], []; dev = np.zeros((1080 - DEVANT, L, 4), np.uint8)
        for x0, im, c, po, ob, d in r:
            if d is not None: dev[:, x0:x0 + d.shape[1]] = d
            img[:, x0:x0 + im.shape[1]] = im; cols[x0 // 4:x0 // 4 + len(c)] = c; ponts += po; objets += ob
        os.makedirs(f'{JEU}/images/{nom}', exist_ok=True)
        p.map(_morceau, [(img[:, i:i + MORCEAU].copy(), f'{JEU}/images/{nom}/sol-{i // MORCEAU}.webp', 80) for i in range(0, L, MORCEAU)])
        avec = [i for i in range(0, L, MORCEAU) if dev[:, i:i + MORCEAU, 3].any()]; p.map(_morceau, [(dev[:, i:i + MORCEAU].copy(), f'{JEU}/images/{nom}/avant-{i // MORCEAU}.webp', 78) for i in avec])
    suite, avant = [], None                                             # colonnes identiques voisines regroupées
    for c in cols:
        if c == avant: suite[-1][0] += 1
        else: suite.append([1, *c]); avant = c
    os.makedirs(f'{JEU}/niveaux', exist_ok=True)
    open(f'{JEU}/niveaux/{nom}-sol.js', 'w').write(f'// Généré par outils/chevalier/niveau_{nom}.py. Ne pas modifier à la main.\n'
        '// cols : [nombre de colonnes de 4 unités, puis lignes où l\'on passe de vide à plein, de plein à vide…]\n'
        'export default ' + json.dumps(dict(largeur=L, pas=4, morceau=MORCEAU, cols=suite, ponts=ponts, objets=objets, avant=[i // MORCEAU for i in avec]), separators=(',', ':')) + ';\n')
    Image.fromarray(img).resize((L // 5, 216)).save(f'/tmp/{nom}-apercu.png')
    print(nom, L, len(ponts), 'ponts', len(objets), 'objets')

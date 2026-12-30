"""Peinture à la gouache : formes irrégulières, tons par paliers, coups de pinceau.

On peint dans une grande toile (premultipliée, avec transparence) par fenêtres :
`fenetre(x0, x1)` limite le travail à une bande de la toile, pour rester rapide.
Toutes les coordonnées sont en unités du monde (1080 de haut).
"""
import math
import cv2
import numpy as np

EARTH = ['#231f2c', '#372c33', '#573f38', '#7a5641', '#9b7049']
MOSS = ['#28452f', '#3f6335', '#66853a', '#94a744', '#c3c764']
BARK = ['#2a2430', '#453438', '#6b4b3e', '#936a49', '#bf925f']
ROCK = ['#27323a', '#3f5054', '#61726b', '#8b9780', '#b8bd9a']


def hx(s):
    s = s.lstrip('#')
    return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def _bruit(w, h, cell, seed, octv, sx, sy):
    r = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    a, t = 1, 0
    for _ in range(octv):
        g = r.random((int(h / (cell * sy)) + 3, int(w / (cell * sx)) + 3)).astype(np.float32)
        out += a * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        t += a
        a *= .5
        cell = max(cell / 2, 2)
    return out / t - .5


class Toile:
    def __init__(self, largeur, hauteur=1080, s=1.0, x0=0):
        """x0 : abscisse du bord gauche dans le monde, pour peindre un long niveau par tronçons."""
        self.s = s; self.x0 = int(x0 * s)
        self.TW, self.TH = int(largeur * s), int(hauteur * s)
        self.couleur = np.zeros((self.TH, self.TW, 3), np.float32)
        self.alpha = np.zeros((self.TH, self.TW), np.float32)
        self.wx = (_bruit(self.TW, self.TH, 70 * s, 1, 4, 1, 1) * 30 + _bruit(self.TW, self.TH, 9 * s, 2, 2, 1, 1) * 7) * s
        self.wy = (_bruit(self.TW, self.TH, 70 * s, 3, 4, 1, 1) * 26 + _bruit(self.TW, self.TH, 9 * s, 4, 2, 1, 1) * 7) * s
        self.fenetre(x0, x0 + largeur)

    def fenetre(self, x0, x1, y0=0, y1=None):
        a = max(0, int(x0 * self.s) - self.x0); b = min(self.TW, int(x1 * self.s) - self.x0)
        c = max(0, int(y0 * self.s)); d = min(self.TH, int((y1 or 1e9) * self.s))
        self.z = (slice(c, d), slice(a, b))
        self.ox, self.oy = a + self.x0, c
        self.W, self.H = b - a, d - c
        self.YY, self.XX = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        return self

    # --- formes
    def noise(self, cell, seed, octv=3, sx=1, sy=1):
        return _bruit(self.W, self.H, cell * self.s, seed, octv, sx, sy)

    def new(self):
        return np.zeros((self.H, self.W), np.uint8)

    def px(self, p):
        return np.array(p, float) * self.s - [self.ox, self.oy]

    def fill(self, m, p, v=255):
        cv2.fillPoly(m, [np.round(self.px(p) * 16).astype(np.int32)], v, cv2.LINE_AA, 4)

    def warp(self, m, k=1.):
        return cv2.remap(m, self.XX + self.wx[self.z] * k, self.YY + self.wy[self.z] * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

    def blob(self, p, k=1.):
        m = self.new()
        self.fill(m, spline(p))
        return self.warp(m, k)

    def limb(self, m, pts, w0, w1, v=255):
        q = spline(pts, 16, False)
        n = len(q)
        t = np.gradient(q, axis=0)
        t /= np.linalg.norm(t, axis=1)[:, None] + 1e-6
        N = np.c_[-t[:, 1], t[:, 0]]
        w = np.linspace(w0, w1, n)[:, None] / 2 * (1 + .1 * np.sin(np.arange(n) * .6 + pts[0][0])[:, None])
        self.fill(m, np.r_[q + N * w, (q - N * w)[::-1]], v)
        return q

    def leaves(self, m, cx, cy, rx, ry, n, s, r):
        for _ in range(n):
            a = r.uniform(0, 6.28); q = math.sqrt(r.random()); z = s * r.uniform(.6, 1.4) * self.s
            x, y = self.px((cx + math.cos(a) * q * rx, cy + math.sin(a) * q * ry))
            cv2.ellipse(m, (int(x), int(y)), (max(1, int(z)), max(1, int(z * .48))), r.uniform(0, 180), 0, 360, 255, -1, cv2.LINE_AA)

    def blades(self, m, pts, hgt, r, dens=1.6, lean=.25):
        for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
            for _ in range(int(abs(x1 - x0) / 6 * dens + r.random())):
                t = r.random(); x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t + 3
                h = hgt * r.uniform(.3, 1.25); l = r.normal(lean, .45) * h; w = r.uniform(1.5, 3.6)
                self.fill(m, [(x - w, y), (x + l * .35 - w * .5, y - h * .6), (x + l, y - h), (x + l * .45 + w * .6, y - h * .55), (x + w, y)])

    # --- matière
    def shade(self, m, pal, bev=46, light=(.55, -.83), nz=.55, seed=5, grain=(1, 1), bias=0):
        s = self.s
        d = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5)
        h = cv2.GaussianBlur(np.sqrt(np.clip(d / (bev * s), 0, 1)), (0, 0), 5 * s)
        gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=5); gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=5)
        u = m > 127
        k = (gx[u].std() + gy[u].std() if u.any() else 0) * .55 + 1e-6
        v = np.tanh(-(gx * light[0] + gy * light[1]) / k * .42) * .42 + .5 + bias + self.noise(40, seed, 4, *grain) * nz
        v = np.clip(v, 0, .999) * len(pal)
        P = np.array([hx(c) for c in pal], np.float32)
        i = v.astype(int); f = np.clip((v - i - .72) / .28, 0, 1)[..., None]
        return P[i] * (1 - f) + P[np.minimum(i + 1, len(pal) - 1)] * f, np.arctan2(gx, -gy)

    def strokes(self, c, m, ang, n, L, w, jit=9, seed=0):
        s = self.s; r = np.random.default_rng(seed)
        im = np.clip(np.broadcast_to(c, (self.H, self.W, 3)), 0, 255).astype(np.uint8).copy(); src = im.copy()
        ys, xs = np.nonzero(m > 40)
        if not len(ys):
            return im
        for j in r.integers(0, len(ys), int(n * len(ys) / (3.24e6 * (s / 1.25) ** 2)) + 1):
            x, y = float(xs[j]), float(ys[j])
            col = src[ys[j], xs[j]].astype(float) + r.normal(0, jit) + r.normal(0, jit * .35, 3)
            l = L * s * r.uniform(.5, 1.3); ww = max(1, int(w * s * r.uniform(.5, 1.3))); p = [(x, y)]
            for _ in range(4):
                a = ang[int(min(max(y, 0), self.H - 1)), int(min(max(x, 0), self.W - 1))] + r.normal(0, .12)
                x += math.cos(a) * l / 4; y += math.sin(a) * l / 4; p.append((x, y))
            q = np.round(np.array(p) * 8).astype(np.int32)
            cv2.polylines(im, [q], False, tuple(np.clip(col, 0, 255)), ww, cv2.LINE_AA, 3)
            if ww > 3:
                for _ in range(2):
                    o = r.uniform(-ww / 2, ww / 2)
                    cv2.polylines(im, [q + np.int32([o * 3, o * 8])], False, tuple(np.clip(col + r.normal(0, jit * 1.3), 0, 255)), 1, cv2.LINE_AA, 3)
        return im

    # --- pose sur la toile
    def comp(self, c, m, op=1.):
        a = m.astype(np.float32) / 255 * op
        if isinstance(c, str):
            c = hx(c)
        z = self.z
        self.couleur[z] = self.couleur[z] * (1 - a[..., None]) + np.asarray(c, np.float32) * a[..., None]
        self.alpha[z] = self.alpha[z] * (1 - a) + a

    def ink(self, m, col='#1b1a26', w=2.6, op=.85, seed=9):
        e = cv2.morphologyEx(cv2.GaussianBlur(m, (0, 0), 1.2), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
        t = np.clip(self.noise(46, seed) * 2.2 + .62, 0, 1)
        e = cv2.dilate(e, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(w * self.s) | 1,) * 2))
        self.comp(col, np.clip(cv2.GaussianBlur(e, (0, 0), .8).astype(np.float32) * t * 1.5, 0, 255), op)

    def profondeur(self, m):
        """Distance sous le premier bord supérieur de la forme, colonne par colonne."""
        b = m > 127
        fin = (~b) & np.vstack([np.zeros((1, self.W), bool), b[:-1]])
        b = b & (np.cumsum(fin, 0) == 0)
        return np.cumsum(b, 0).astype(np.float32) * b

    def mousse(self, m, ep, seed, trous=0):
        s = self.s; d = self.profondeur(m)
        lim = ep * s * (1 + self.noise(34, seed + 9, 3, 1, 3) * 2.6 + self.noise(9, seed + 8, 2, 1, 4) * 1.2)
        if trous:
            lim = lim + self.noise(130, seed + 5, 2) * trous * s
        mm = cv2.GaussianBlur(((d > 0) & (d < lim)).astype(np.uint8) * 255, (0, 0), 1.1)
        self.comp('#201d29', np.minimum(np.roll(mm, int(7 * s), 0), m), .5)
        v = np.clip(.86 - d / (max(ep, 26) * s * 1.7) + self.noise(26, seed + 6) * .7, 0, .999) * 5
        c = np.array([hx(q) for q in MOSS])[v.astype(int)]
        p = self.bord(m)
        if p:                                       # pas de mousse sous le rebord des falaises
            mm[:, :max(0, int(p[0][0] * s - self.ox - 10 * s))] = 0; mm[:, int(p[-1][0] * s - self.ox + 10 * s):] = 0
        self.comp(self.strokes(c, mm, 1.35 + self.noise(40, seed, 2) * 1.6, 90000, 13, 5, 9, seed + 4), mm)

    def tufts(self, p, h, seed, dens=.9):
        r = np.random.default_rng(seed)
        for k, cn in enumerate(['#3f6335', '#66853a', '#94a744', '#b9c05c']):
            t = self.new()
            self.blades(t, p, h * (1.15 - .16 * k), r, dens * (1 - .18 * k))
            self.comp(cn, t)

    def solid(self, m, pal, seed, ang=None, moss=0, bev=46, grain=(1, 1), bias=0, L=34, w=8, trous=0, touffes=16):
        c, a = self.shade(m, pal, bev, seed=seed, grain=grain, bias=bias)
        if ang is not None:
            a = np.full((self.H, self.W), ang, np.float32)
        self.comp(self.strokes(c, m, a, 42000, L, w, 7, seed), m)
        self.ink(m, seed=seed)
        if moss:
            self.mousse(m, moss, seed, trous)
            if touffes:
                self.tufts(self.bord(m), touffes, seed + 70)

    def root(self, p, w0, w1, seed, pal=BARK, fade=0):
        m = self.new(); self.limb(m, p, w0, w1); m = self.warp(m, .35)
        if fade:
            m = (m * np.clip(((self.YY + self.oy) / self.s - p[0][1] - 6) / fade, 0, 1)).astype(np.uint8)
        c, a = self.shade(m, pal, max(3, w0 * .32), seed=seed, nz=.5, bias=-.14 if fade else 0)
        self.comp(self.strokes(c, m, a, 60000, 22, 4, 6, seed), m)
        if not fade:
            self.ink(m, w=2, op=.8, seed=seed)
        return m

    def bord(self, m, pas=8):
        """Ligne supérieure d'une forme, en unités du monde."""
        o = []
        for x in range(0, self.W, int(pas * self.s)):
            i = int(np.argmax(m[:, x] > 127))
            o.append(((x + self.ox) / self.s, (i + self.oy) / self.s) if m[i, x] > 127 else None)
        ok = [k for k, p in enumerate(o) if p]
        if not ok:
            return []
        d = f = ok[len(ok) // 2]                    # du milieu vers les bords, jusqu'à la première falaise
        while d > 0 and o[d - 1] and abs(o[d - 1][1] - o[d][1]) < 14: d -= 1
        while f < len(o) - 1 and o[f + 1] and abs(o[f + 1][1] - o[f][1]) < 14: f += 1
        return o[d:f + 1]

    def tronc(self, x, w, base, haut=-60, pied=1.5, pente=0):
        """Fût d'arbre d'un seul tenant, évasé au pied."""
        g, d = [], []
        for y in np.linspace(haut, base + 60, 26):
            e = w * (.40 + .06 * (y - haut) / (base - haut)) + w * pied * .5 * math.exp(min(0, (y - base)) / (w * .55 + 20)); c = x + pente * (base - y) / base
            g.append((c - e, y)); d.append((c + e, y))
        m = self.new(); self.fill(m, g + d[::-1]); return m

    # --- sortie
    def image(self, grain=True):
        c = self.couleur
        if grain:
            g = np.random.default_rng(1).normal(0, 1, (self.TH, self.TW)).astype(np.float32)
            p = (cv2.GaussianBlur(g, (0, 0), 1.3 * self.s) * 2.4 + cv2.GaussianBlur(g, (0, 0), 4 * self.s) * 4) * 3.2 * self.s
            c = c + (p * self.alpha)[..., None]
        a = np.maximum(self.alpha, 1e-3)[..., None]
        rgb = np.clip(c / a, 0, 255) * .965 + np.array([8, 7, 9])
        return np.dstack([rgb, self.alpha * 255]).clip(0, 255).astype(np.uint8)


def spline(p, n=14, closed=True):
    p = np.array(p, float); N = len(p); o = []
    for i in range(N if closed else N - 1):
        g = (lambda k: p[k % N]) if closed else (lambda k: p[min(max(k, 0), N - 1)])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.linspace(0, 1, n, endpoint=False):
            o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        o.append(p[-1])
    return np.array(o)


def repeindre(im, seed=3, tint='#c9cfa0', k=.2, dark=1., sat=.9, calme=None):
    """Accorde un objet de la planche à la peinture : reflets éteints, teinte commune, petites touches.
    `calme` = (x0, y0, x1, y1) en pixels : zone laissée nette (le visage)."""
    rgb, al = im[..., :3].copy(), im[..., 3]
    for _ in range(3):
        rgb = cv2.bilateralFilter(rgb, 7, 38, 5)
    c = rgb.astype(np.float32); l = c.mean(2, keepdims=True)
    c = l + (c - l) * sat
    c = np.where(l > 190, 190 + (c - 190) * .45, c)
    c = c * (1 - k) + c * hx(tint) / 255 * k * 1.15
    c = np.maximum(c * dark, hx('#262230') * np.clip(1 - l / 110, 0, 1))
    out = np.clip(c, 0, 255).astype(np.uint8); src = out.copy()
    g = cv2.GaussianBlur(l[..., 0], (0, 0), 2)
    gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)
    r = np.random.default_rng(seed); ys, xs = np.nonzero(al > 128)
    for j in r.integers(0, len(ys), len(ys) // 34):
        y, x = ys[j], xs[j]
        if calme and calme[0] < x < calme[2] and calme[1] < y < calme[3]:
            continue
        a = math.atan2(gx[y, x], -gy[y, x]); z = r.uniform(3, 7); dx, dy = math.cos(a) * z / 2, math.sin(a) * z / 2
        cv2.line(out, (int(x - dx), int(y - dy)), (int(x + dx), int(y + dy)), tuple(float(v) for v in np.clip(src[y, x] + r.normal(0, 6), 0, 255)), int(r.integers(1, 3)), cv2.LINE_AA)
    return np.dstack([out, al])


def lire(chemin):
    im = cv2.imread(chemin, -1)
    return im[..., [2, 1, 0, 3]]


def sauver(im, chemin, q=84):
    from PIL import Image
    Image.fromarray(im, 'RGBA').save(chemin, quality=q, method=5)

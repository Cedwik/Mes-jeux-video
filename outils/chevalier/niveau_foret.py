"""Niveau « La forêt des géants ». Usage : python3 niveau_foret.py [terrain] [decor]"""
import sys
from atelier import *

FEUILLE = '#4c7446'


# ---------- la forêt, pièce par pièce
def brume(T, col, y0, y1, op, seed=33, masque=None):
    a = np.clip(((T.YY + T.oy) / T.s - y0) / (y1 - y0), 0, 1) * op + T.noise(200, seed) * .14 * op
    a = np.clip(a, 0, 1) * 255
    T.comp(col, a if masque is None else a * (masque / 255.))


def rocher(T, x, y, w, seed):
    q = np.random.default_rng(seed)
    T.solid(T.blob([(x + w * q.uniform(.8, 1.15) * math.cos(t), y + w * .62 * q.uniform(.8, 1.15) * math.sin(t)) for t in np.arange(0, 6.28, .9)], .25), ['#2b2a33', '#47474a', '#66645a', '#857f6c'], seed, bev=22, L=16, w=5)


def terre(T, p, seed, x0, x1, pal=EARTH):
    T.fenetre(x0, x1); m = T.blob(p, .8); T.dur(m)
    T.solid(m, pal, seed, grain=(2.2, .7), bev=70, moss=32, touffes=17); return T.bord(m)


def rive(T, haut, seed, pierres=4):
    """Terre moussue dont on donne la ligne du dessus ; falaises et pierres viennent toutes seules."""
    r = np.random.default_rng(seed); a, b = haut[0], haut[-1]; g = lambda: r.uniform(-24, 24)
    p = [(a[0] - 4, a[1] + 34)] + haut + [(b[0] + 6, b[1] + 36), (b[0] - 26 + g(), b[1] + 110), (b[0] - 44 + g(), 910), (b[0] - 20 + g(), 1000), (b[0] - 40, 1140), (a[0] + 40, 1140), (a[0] + 24 + g(), 1000), (a[0] + 46 + g(), 900), (a[0] + 26 + g(), a[1] + 110)]
    bord = terre(T, p, seed, a[0] - 90, b[0] + 90)
    for k in range(pierres):
        x = r.uniform(a[0] + 110, b[0] - 110); y = np.interp(x, [q[0] for q in haut], [q[1] for q in haut]); w = r.uniform(22, 42); T.fenetre(x - 90, x + 90); rocher(T, x, min(1010, y + r.uniform(130, 300)), w, seed + k)
    return bord


def geant(T, x, w, seed, base=1100, pal=BARK, pied=1.5):
    T.fenetre(x - w * 1.9, x + w * 1.9); m = T.tronc(x, w, base, pied=pied)
    m = T.warp(m, 1.1); T.solid(m, pal, seed, ang=1.52, grain=(.4, 3.2), bev=w * .5, L=70, w=6, bias=-.10)
    r = np.random.default_rng(seed); l = T.new()
    for _ in range(int(w * .7)):
        u = r.uniform(-.42, .42) * w; y = r.uniform(-20, base - 60); T.limb(l, [(x + u, y), (x + u + r.normal(0, 7), y + 50), (x + u + r.normal(0, 9), y + r.uniform(80, 190))], r.uniform(2, 6), 1)
    T.comp('#231f2c', cv2.min(T.warp(l, .6), m), .55)
    voile = m.astype(np.float32); T.comp('#7fa596', voile, .20)          # recule un peu dans la brume
    return m



def pilier(T, x, y, w, seed, pal=ROCK):
    T.fenetre(x - w * 1.8, x + w * 1.8)
    m = T.blob([(x - w * .9, y + 8), (x - w * .4, y - 7), (x + w * .35, y - 3), (x + w * .9, y + 10), (x + w * .74, y + 80), (x + w * .85, 1010), (x + w * 1.1, 1140), (x - w * 1.2, 1140), (x - w * .72, 1000), (x - w * .8, y + 70)], .5); T.dur(m)
    T.solid(m, pal, seed, moss=20, grain=(1.4, .7), bev=60); brume(T, '#7fae9e', 900, 1120, .75, masque=m)


def doigt(T, x, y, w, pen, seed):
    T.fenetre(x - w * 2.2, x + w * 2.4); m = T.new()
    m = T.blob([(x - w * .82, y + 22), (x - w * .45, y - 4), (x + w * .4, y - 6), (x + w * .84, y + 20), (x + w * .80, y + 90), (x + w * .98, y + 170), (x + w * .84 + pen * .5, y + 260), (x + w * 1.1 + pen, 1140), (x - w * 1.05 + pen, 1140), (x - w * .78 + pen * .5, y + 250), (x - w * .95, y + 165), (x - w * .76, y + 90)], .4); T.dur(m)
    T.solid(m, ROCK, seed, moss=17, grain=(1.6, .8), bev=w * .8)
    l = T.new()
    for yy, amp in ((y + 128, 12), (y + 150, 8), (y + 292, 11), (y + 312, 7)):      # plis des phalanges
        o = pen * .5 * max(0, (yy - y - 100) / 160); T.limb(l, [(x - w * .8 + o, yy - amp), (x + o, yy + amp * .7), (x + w * .8 + o, yy - amp)], 5, 3)
    T.comp('#1f2a31', cv2.min(T.warp(l, .5), m), .8)
    ong = T.blob([(x + w * .30, y + 30), (x + w * .72, y + 34), (x + w * .70, y + 84), (x + w * .48, y + 98), (x + w * .28, y + 80)], .3); T.solid(cv2.min(ong, m), ['#61726b', '#8b9780', '#b8bd9a', '#d2d4b4'], seed + 1, bev=16, L=14, w=4)
    brume(T, '#7fae9e', 880, 1120, .8, masque=m)


def branche(T, p, w0, w1, x0, x1, seed, feuilles):
    T.fenetre(min(a[0] for a in p) - 160, max(a[0] for a in p) + 160); m = T.new(); T.limb(m, p, w0, w1); m = T.warp(m, .45)
    T.solid(m, BARK, seed, ang=0, grain=(4, .5), bev=w0 * .45, L=46, w=5); T.pont(m, x0, x1); T.mousse(m, 11, seed + 1, trous=60); T.tufts(T.bord(m)[6:-6], 12, seed + 2, .4)
    f = T.new(); r = np.random.default_rng(seed)
    for x, y, a, b, n in feuilles: T.leaves(f, x, y, a, b, n, 13, r)
    T.comp(T.strokes(hx('#4c7446') + T.noise(40, seed)[..., None] * 70, f, T.noise(70, seed + 3, 2) * 5, 60000, 16, 7, 9, seed), f)


def champignon(T, x, y, w, pied, seed, pal=('#4a3230', '#7d5540', '#ad7f55', '#d4ae7c'), solide=True):
    """Grand champignon brun : on marche sur le chapeau."""
    T.fenetre(x - w * .75, x + w * .75, y - 90); h = pied - y
    m = T.blob([(x - w * .09, y + 20), (x + w * .09, y + 20), (x + w * .08, y + h * .5), (x + w * .14, pied + 6), (x - w * .14, pied + 6), (x - w * .07, y + h * .5)], .4); T.solid(m, ['#5a4a44', '#8c7a66', '#bcab8a', '#ddd0a8'], seed, ang=1.5, grain=(.4, 3), bev=w * .08, L=34, w=6)
    m = T.blob([(x - w * .5, y + w * .16), (x - w * .47, y + w * .07), (x - w * .3, y - 2), (x, y - 12), (x + w * .3, y - 2), (x + w * .47, y + w * .07), (x + w * .5, y + w * .16), (x + w * .3, y + w * .21), (x, y + w * .19), (x - w * .3, y + w * .21)], .3)
    T.solid(m, list(pal), seed + 1, bev=w * .16, L=30, w=8, bias=.03); r = np.random.default_rng(seed)
    for _ in range(4): u = r.uniform(-.36, .36); q = T.blob([(x + u * w + math.cos(a) * w * .045, y + w * .07 + math.sin(a) * w * .025) for a in np.arange(0, 6.28, .8)], .2); T.comp('#ece0b6', cv2.min(q, m), .8)
    if solide: T.pont(m, x - w * .46, x + w * .46)


def maison(T, x, y, w, seed):
    """Maison-champignon du village : seulement pour l'œil."""
    T.fenetre(x - w, x + w, y - w * 1.5); h = w * .9
    m = T.blob([(x - w * .3, y + 14), (x - w * .34, y - h * .4), (x - w * .22, y - h * .8), (x + w * .22, y - h * .8), (x + w * .34, y - h * .4), (x + w * .3, y + 14)], .3); T.solid(m, ['#5a4a44', '#8c7a66', '#c0ae8a', '#e2d5ad'], seed, bev=w * .2, L=34, w=7)
    d = T.blob([(x - w * .11, y + 12), (x - w * .12, y - h * .28), (x, y - h * .42), (x + w * .12, y - h * .28), (x + w * .11, y + 12)], .2); T.solid(d, BARK, seed + 1, ang=1.5, bev=10, L=24, w=5)
    for u in (-.2, .2): q = T.blob([(x + u * w + math.cos(a) * w * .055, y - h * .56 + math.sin(a) * w * .06) for a in np.arange(0, 6.28, .8)], .2); T.comp('#f0c060', q); T.ink(q, '#4a3230', 4)
    c = T.blob([(x - w * .62, y - h * .66), (x - w * .5, y - h * 1.02), (x - w * .16, y - h * 1.34), (x + w * .2, y - h * 1.34), (x + w * .52, y - h * 1.0), (x + w * .62, y - h * .66), (x, y - h * .78)], .4); T.solid(c, ['#5e2430', '#963b3a', '#c0564a', '#dc8468'], seed + 2, bev=w * .25, L=34, w=9)
    r = np.random.default_rng(seed)
    for _ in range(7): X, Y = x + r.uniform(-.42, .42) * w, y - h * r.uniform(.84, 1.24); T.comp('#ece0b6', cv2.min(T.blob([(X + math.cos(a) * w * .055, Y + math.sin(a) * w * .04) for a in np.arange(0, 6.28, .8)], .2), c), .9)


def arche(T, x0, x1, y, base, w, seed):
    """Racine géante en arche : on passe dessous, on marche dessus."""
    T.fenetre(x0 - 160, x1 + 160); m = T.new(); l = x1 - x0; pts = [(x0 - 70, base + 60), (x0 - 10, base - 90), (x0 + l * .2, y + 26), (x0 + l * .5, y), (x0 + l * .8, y + 22), (x1 + 10, base - 90), (x1 + 80, base + 60)]
    q = T.limb(m, pts, w, w * .8); m = T.warp(m, .45); T.solid(m, BARK, seed, grain=(2, .6), bev=w * .5, L=50, w=6); T.pont(m, x0 + 26, x1 - 20); T.mousse(m, 12, seed + 1, trous=70)
    r = np.random.default_rng(seed)
    for _ in range(5): X = r.uniform(x0 + l * .2, x1 - l * .2); T.root([(X, y + w * .4), (X + 8, y + w * .4 + 40), (X - 4, y + w * .4 + r.uniform(60, 130))], 11, 3, seed + int(X), fade=60)


def branche_feuillue(T, pts, w0, w1, seed, x0=None, x1=None):
    xs = [p[0] for p in pts]; a, b = min(xs) + 14, max(xs) - 14; r = np.random.default_rng(seed); fe = []
    for _ in range(int((b - a) / 170) + 1): u = r.uniform(.05, .95); x = a + (b - a) * u; y = float(np.interp(x, sorted(xs), [p[1] for p in sorted(pts)])); fe.append((x, y + w0 * .5 + 26, r.uniform(44, 84), r.uniform(18, 32), int(r.uniform(40, 80))))
    branche(T, pts, w0, w1, x0 or a, x1 or b, seed, fe)


def mare(T, x0, x1, y, seed):
    """Empreinte de géant pleine d'eau verte."""
    T.fenetre(x0 - 40, x1 + 40, y - 40); m = T.blob([(x0, y + 2), (x0 + 60, y - 6), (x1 - 60, y - 6), (x1, y + 2), (x1 - 34, y + 66), ((x0 + x1) / 2, y + 96), (x0 + 34, y + 66)], .3); T.solid(m, ['#1f3f42', '#2f5f58', '#4c8470', '#8fb692'], seed, ang=0, bev=36, L=56, w=7)
    r = np.random.default_rng(seed)
    for _ in range(9): x = r.uniform(x0 + 50, x1 - 90); yy = y + r.uniform(4, 34); trait(T, [(x, yy), (x + 22, yy - 2), (x + 50, yy)], 4, 2, '#cfdcae', .6, dans=m)
    T.obj('liquide', x0 + 14, y + 6, x1=x1 - 14, coul='#4c8470')


def lampions(T, pts, seed):
    """Champignons qui luisent dans le noir."""
    for i, (x, y, s) in enumerate(pts):
        T.fenetre(x - 90, x + 90, y - 110, y + 40)
        for u, k in ((-30, .7), (24, .85), (0, 1.15)): z = s * k; trait(T, [(x + u, y + 6), (x + u + 2, y - 20 * z), (x + u, y - 34 * z)], 9 * z, 7 * z, '#b8c9a0'); m = T.blob([(x + u - 25 * z, y - 28 * z), (x + u - 16 * z, y - 46 * z), (x + u, y - 54 * z), (x + u + 16 * z, y - 46 * z), (x + u + 25 * z, y - 28 * z), (x + u, y - 32 * z)], .15); T.solid(m, ['#4f8a78', '#86c49a', '#cbe8a8', '#f2f6c8'], seed + i, bev=12, L=12, w=4, bias=.08)
        T.obj('lumiere', x, y - 40, r=round(190 * s))


# ================= 1. LA CLAIRIÈRE ET LA MAIN
def F1(T):
    geant(T, 300, 250, 401, 760); geant(T, 3230, 270, 402, 620, pied=1.); geant(T, 5060, 280, 404, 740)

    # ---- 1. clairière de départ
    terre(T, [(-80, 690), (60, 702), (280, 690), (520, 652), (740, 640), (900, 668), (982, 696), (1000, 740), (962, 800), (940, 900), (966, 990), (940, 1140), (-80, 1140)], 501, 0, 1060)
    for k, a in enumerate([(180, 840, 40), (240, 890, 24), (620, 800, 34), (820, 930, 38), (480, 980, 28)]): rocher(T, *a, 600 + k)
    # ---- 2. deuxième rive, puis le grand tronc couché
    terre(T, [(1212, 700), (1240, 662), (1330, 650), (1480, 690), (1600, 672), (1690, 690), (1752, 716), (1770, 760), (1724, 800), (1700, 880), (1730, 970), (1700, 1140), (1250, 1140), (1262, 980), (1236, 880), (1252, 780)], 502, 1130, 1850)
    for k, a in enumerate([(1330, 820, 32), (1560, 930, 40), (1440, 1010, 24)]): rocher(T, *a, 620 + k)
    pilier(T, 1955, 905, 104, 503); pilier(T, 2310, 868, 98, 504)
    # ---- 3. masse creuse
    T.fenetre(2470, 3800)
    R = T.blob([(2562, 560), (2630, 528), (2800, 520), (3000, 510), (3200, 536), (3420, 566), (3590, 602), (3660, 640), (3640, 740), (3600, 860), (3634, 980), (3600, 1140), (2590, 1140), (2606, 1050), (2530, 1010), (2500, 966), (2550, 938), (2640, 930), (2670, 800), (2630, 730), (2590, 670), (2540, 610)], .8)
    hol = T.blob([(2540, 742), (2700, 714), (2860, 702), (3030, 730), (3108, 810), (3100, 900), (3060, 946), (2900, 956), (2720, 952), (2540, 960)], .7)
    plein = cv2.subtract(R, hol); T.dur(plein); T.solid(plein, EARTH, 505, grain=(2.2, .7), bev=70, moss=30, touffes=17)
    inn = cv2.min(hol, R); c = hx('#191823') + (np.clip(1 - (T.XX + T.ox - 2590) / 420, 0, 1) * 46)[..., None] * np.array([.75, .95, .8]) + T.noise(50, 72)[..., None] * 16
    T.comp(T.strokes(c, inn, T.noise(90, 73, 2) * 3, 30000, 40, 12, 4, 3), inn)
    sol = cv2.min(T.blob([(2490, 948), (2560, 938), (2720, 930), (2900, 934), (3070, 920), (3100, 960), (3000, 1000), (2520, 1004)], .4), R); T.dur(sol)
    c, a = T.shade(sol, EARTH[1:], 20, seed=77); T.comp(T.strokes(c, sol, a * 0, 40000, 40, 6, 6, 8), sol)
    for k, a in enumerate([(3180, 660, 38), (3500, 780, 40), (3440, 960, 28), (2790, 1050, 34), (2740, 640, 20), (3240, 880, 26)]): rocher(T, *a, 640 + k)
    for k, (p, a, b) in enumerate([([(2686, 640), (2672, 700), (2696, 780), (2676, 860), (2690, 945)], 30, 9), ([(2748, 650), (2762, 720), (2740, 790), (2766, 850)], 22, 4), ([(2992, 640), (2974, 710), (3004, 780), (2990, 850)], 24, 4), ([(2860, 650), (2845, 715), (2862, 790)], 16, 3), ([(2910, 660), (2922, 730), (2906, 770)], 12, 3)]): T.root(p, a, b, 80 + k, fade=80)
    # le tronc
    T.fenetre(1540, 2740); TR = [(1600, 742), (1740, 705), (1940, 668), (2160, 640), (2380, 590), (2550, 560), (2670, 548)]
    m = T.new(); q = T.limb(m, TR, 128, 84); T.limb(m, [(2180, 610), (2205, 540), (2260, 480), (2300, 392)], 40, 7); T.limb(m, [(2245, 500), (2225, 440), (2235, 380)], 16, 4); T.limb(m, [(2430, 580), (2450, 520), (2440, 480)], 30, 17)
    m = T.warp(m, .45); T.solid(m, BARK, 506, ang=-.17, grain=(4, .45), bev=52, L=60, w=5)
    r = np.random.default_rng(5); l = T.new()
    for _ in range(150):
        i = r.integers(4, len(q) - 12); o = r.uniform(-46, 50); pp = [(q[i + j][0], q[i + j][1] + o + r.normal(0, 1.6)) for j in range(r.integers(3, 9))]
        cv2.polylines(l, [np.int32(T.px(pp))], False, int(r.uniform(90, 255)), int(r.integers(1, 4)), cv2.LINE_AA)
    T.comp('#2a2430', cv2.min(l, m), .6)
    corps = T.new(); T.limb(corps, TR, 128, 84); corps = T.warp(corps, .45); T.pont(corps, 1596, 2664)
    corps[:, :100] = 0; corps[:, 1060:] = 0; T.mousse(corps, 14, 508, trous=95)
    # ---- 4. la main du géant : quatre doigts de pierre
    branche(T, [(4330, 470), (4200, 420), (4060, 408), (3920, 392)], 74, 26, 3930, 4270, 540, [(3890, 440, 60, 30, 60), (3960, 452, 50, 22, 40)])
    branche(T, [(4330, 380), (4420, 318), (4520, 306), (4640, 290)], 66, 24, 4390, 4630, 545, [(4670, 330, 62, 34, 70), (4590, 352, 50, 20, 36)])
    geant(T, 4330, 210, 403, 1080)
    doigt(T, 3880, 648, 78, 60, 510); doigt(T, 4120, 712, 84, 20, 520); doigt(T, 4400, 640, 78, -40, 530)
    # ---- 5. l'autre rive
    rive(T, [(4586, 672), (4640, 630), (4760, 618), (4940, 640), (5080, 632), (5260, 600), (5460, 610), (5640, 640), (5800, 650), (5960, 640), (6090, 656)], 550, 7)
    for a, b in ((930, 1260), (1690, 2650), (3580, 4650), (6060, 6200)): T.ronces(a, b)
    T.obj('relais', 130); T.obj('relais', 2700, 500); T.obj('relais', 3480); T.obj('relais', 4720)
    T.obj('dit', 1880, 640, t='Une échelle, juste en dessous. La flèche du bas pour descendre.', l=90); T.obj('dit', 2300, 820, t='Pour remonter à l’échelle, gardez Saut appuyé.', l=140)
    T.obj('echelle', 1912, haut=674, bas=905); T.obj('coffre', 2960, 800, de='bleu', indice='Fermé à clé. Quelque chose brille à une branche, sur le tronc couché.'); T.obj('cle', 2303, 452, fil=396)
    T.obj('rebond', 4122, 600)
    for x, y, k in ((1500, None, dict(de=1400, a=1620)), (2830, 800, dict(de=2730, a=3010, dort=1)), (3050, 800, dict(de=2760, a=3050, dort=1)), (3120, None, dict(de=2900, a=3320)), (4860, None, dict(de=4740, a=5040)), (5330, None, dict(de=5270, a=5460)), (5760, None, dict(de=5600, a=5900, genre='saute'))): T.obj('ombre', x, y, **k)
    for x, s, k in ((470, 'tonneau', {}), (575, 'caisse', {}), (1690, 'caisse2', dict(coeur=1)), (3400, 'caisse', {}), (3570, 'tonneau', dict(coeur=1)), (4980, 'caisse2', dict(coeur=1)), (5560, 'caisse', {})): T.obj('casse', x, sorte=s, **k)
    T.obj('coeur', 4572, 230); T.pieces(*PIECES1); T.arc(6060, 6340, 540, 60, 5)


PIECES1 = [(700, 560), (770, 552), (840, 560), (1040, 470), (1100, 440), (1160, 462), (1820, 560), (2010, 520), (2090, 508), (2500, 440), (2560, 430), (2080, 790), (2140, 760), (2200, 780), (2310, 790), (2450, 800), (2510, 790), (3000, 420), (3070, 412), (3620, 500), (3740, 470), (3990, 500), (4120, 440), (4120, 370), (4120, 300), (3985, 330), (4060, 340), (4260, 520), (4510, 490), (4820, 530), (5090, 540), (5420, 500), (5480, 490), (5540, 500)]


# ================= 2. LE VILLAGE DES CHAMPIGNONS
def F2(T):
    for x, w, s, b in ((6860, 260, 1401, 740), (8200, 270, 1402, 1400), (9400, 230, 1403, 740), (11240, 300, 1404, 760)): geant(T, x, w, s, b, pied=1.5 if b < 1000 else .8)
    rive(T, [(6330, 670), (6440, 640), (6640, 620), (6860, 640), (7060, 630), (7280, 610), (7480, 640), (7560, 664)], 1500, 6)
    T.obj('relais', 6430); T.obj('dit', 6620, t='Les géants sont passés par ici. Regardez où vous mettez les pieds.', l=110)
    champignon(T, 6900, 480, 230, 650, 1510); champignon(T, 7130, 350, 210, 630, 1512); T.obj('ombre', 6760, de=6620, a=7000); T.obj('ombre', 7300, de=7180, a=7480, genre='saute')
    T.pieces((6830, 420), (6900, 410), (6970, 420), (7080, 290), (7130, 280), (7180, 290)); T.obj('casse', 7400, sorte='tonneau')
    # des chapeaux au-dessus du ravin
    for x, y, w, s in ((7760, 620, 190, 1520), (8010, 540, 180, 1522), (8250, 620, 190, 1524)): champignon(T, x, y, w, 1110, s, ('#3f3a4a', '#665a68', '#94828a', '#c4b0a8'))
    T.arc(7570, 7760, 540, 60, 4); T.arc(7780, 8010, 480, 50, 4); T.arc(8030, 8250, 480, 50, 4); T.obj('mite', 8130, 400, r=130); T.ronces(7540, 8480)
    # les empreintes
    b = rive(T, [(8450, 680), (8560, 650), (8740, 640), (8800, 664), (8850, 740), (9020, 770), (9200, 742), (9250, 664), (9340, 640), (9500, 640), (9560, 664), (9610, 740), (9770, 772), (9930, 744), (9980, 664), (10060, 640), (10200, 650)], 1530, 8)
    T.fenetre(8420, 10240, 560, 860); T.tufts([(x, float(np.interp(x, [8480, 8560, 8740, 8790], [676, 656, 646, 664])) + 6) for x in range(8480, 8792, 8)], 20, 1531, 1.6); T.tufts([(x, float(np.interp(x, [9990, 10060, 10190], [662, 646, 656])) + 6) for x in range(9990, 10192, 8)], 20, 1532, 1.6)
    mare(T, 8816, 9232, 684, 1540); mare(T, 9576, 9962, 684, 1541)
    for x in (8950, 9104, 9700, 9846): T.obj('mobile', x, 676, sorte='nenuphar', w=112, cede=1)
    T.obj('dit', 8640, t='Une empreinte de géant, pleine d’eau. Les feuilles ne portent pas longtemps.', l=110); T.obj('relais', 8570); T.arc(8840, 9220, 600, 40, 5); T.arc(9600, 9940, 600, 40, 5); T.obj('ombre', 9420, de=9330, a=9520); T.obj('mite', 9770, 480, r=120)
    # le village
    b = rive(T, [(10400, 690), (10500, 650), (10700, 640), (11000, 646), (11300, 636), (11560, 650), (11700, 640), (11800, 668)], 1550, 7)
    for x, y, w, s in ((10640, 642, 190, 1560), (10890, 646, 240, 1564), (11620, 648, 180, 1568)): maison(T, x, y, w, s)
    T.fenetre(10360, 11820); T.tufts([(x, y + 9) for x, y in b if 10480 < x < 11760], 22, 1570, 1.1)
    arche(T, 11060, 11520, 452, 640, 66, 1575); T.obj('relais', 10480); T.obj('dit', 10640, t='Un village. Les volets sont clos, mais il y a de la lumière.', l=120)
    T.arc(10200, 10400, 560, 60, 4); T.obj('casse', 10760, sorte='caisse'); T.obj('casse', 10960, sorte='tonneau', coeur=1); T.obj('ombre', 11280, de=11120, a=11480); T.obj('ombre', 11300, 420, de=11180, a=11420, pont=1); T.obj('ombre', 11640, de=11520, a=11760, genre='saute')
    T.pieces((11140, 600), (11220, 600), (11360, 600), (11200, 380), (11290, 370), (11380, 380)); T.ronces(10160, 10440); T.ronces(11760, 12400)
    # tremplin vers la canopée
    pilier(T, 12010, 800, 104, 1580); T.obj('rebond', 12010, 700); T.pieces((12010, 620), (12010, 540), (12010, 460)); T.teinte([(6200, (1.0, 1.0, .98)), (12400, (1.0, 1.02, .95))])


# ================= 3. LA CANOPÉE
def F3(T):
    for x, w, s in ((12700, 300, 2401), (14760, 320, 2402), (16280, 260, 2403), (17960, 340, 2404)): geant(T, x, w, s, 1400, pied=.8)
    branche_feuillue(T, [(12172, 470), (12330, 486), (12600, 474), (12900, 452), (13240, 440)], 58, 14, 2500)
    T.obj('relais', 12460, 400); T.obj('dit', 12560, 430, t='La canopée. En bas, il n’y a plus rien.', l=120); T.obj('ombre', 12880, 400, de=12700, a=13140, pont=1)
    branche_feuillue(T, [(13880, 360), (13700, 342), (13440, 330), (13320, 340)], 46, 12, 2510); T.pieces((12760, 380), (12860, 370), (12960, 364), (13440, 250), (13540, 246), (13640, 250)); T.obj('mite', 13280, 250, r=130)
    T.obj('mobile', 14040, 370, sorte='planche', w=130, dy=170, t=5, fil=1); T.obj('mobile', 14230, 540, sorte='planche', w=130, dx=130, t=5.4, fil=1); T.pieces((14040, 300), (14040, 440), (14290, 450))
    branche_feuillue(T, [(14500, 590), (14760, 570), (15000, 562), (15180, 566)], 70, 54, 2520); T.obj('relais', 14640, 500); T.obj('ombre', 14960, 520, de=14780, a=15120, pont=1); T.obj('casse', 14800, 500, sorte='caisse', coeur=1)
    # le pont de lianes
    T.fenetre(15080, 16060, 380, 760); q = [(15120, 560), (15300, 612), (15560, 640), (15820, 606), (16010, 540)]; m = T.new(); T.limb(m, q, 11, 11); s = spline(q, 16, False); P = T.new()
    for i in range(1, len(s) - 1, 2): p = s[i]; T.fill(P, [(p[0] - 15, p[1] - 11), (p[0] + 14, p[1] - 11), (p[0] + 13, p[1] + 9), (p[0] - 14, p[1] + 9)])
    T.solid(T.warp(m, .3), BARK[1:], 2530, bev=5, L=20, w=4); P = T.warp(P, .3); T.solid(P, BARK, 2531, ang=1.4, bev=8, L=18, w=5); T.pont(cv2.max(m, P), 15132, 16000)
    for dy, w in ((-96, 9),): trait(T, [(x, y + dy) for x, y in q], w, w, '#453438'); [trait(T, [(s[i][0], s[i][1]), (s[i][0] + 3, s[i][1] - 48), (s[i][0], s[i][1] - 94)], 4, 4, '#453438', .9) for i in range(4, len(s) - 2, 7)]
    T.obj('ombre', 15560, 600, de=15300, a=15820, pont=1); T.obj('mite', 15600, 420, r=170); T.pieces(*[(x, y - 90) for x, y in ((15300, 612), (15430, 630), (15560, 640), (15690, 628), (15820, 606))])
    # premier nid
    def nid(x, y, w, seed):
        T.fenetre(x - w * .8, x + w * .8, y - 90, y + 170); r = np.random.default_rng(seed); m = T.blob([(x - w * .5, y - 6), (x - w * .3, y + 8), (x + w * .3, y + 8), (x + w * .5, y - 6), (x + w * .42, y + 66), (x + w * .2, y + 104), (x - w * .2, y + 104), (x - w * .42, y + 66)], .5); T.dur(m); T.solid(m, BARK, seed, ang=.15, grain=(3, .6), bev=40, L=44, w=5)
        l = T.new()
        for _ in range(int(w * .55)): u = r.uniform(-.48, .4); X = x + u * w; Y = y + r.uniform(4, 90) * (1 - (u * 1.7) ** 2); T.limb(l, [(X, Y), (X + 26, Y + r.normal(4, 6)), (X + r.uniform(50, 90), Y + r.normal(0, 9))], 6, 2)
        T.comp('#bf925f', cv2.min(l, cv2.dilate(m, np.ones((15, 15), np.uint8))), .75)
    branche_feuillue(T, [(16480, 600), (16280, 580), (16100, 566)], 60, 16, 2535, 16140, 16460); nid(16280, 474, 330, 2540); T.obj('relais', 16230, 440)
    for x, y in ((16580, 430), (16790, 370), (17000, 312)): T.obj('mobile', x, y, sorte='branchette', w=128, cede=1)
    T.pieces((16580, 340), (16790, 280), (17000, 222)); T.obj('dit', 16280, 460, t='Les petites branches cassent vite.', l=100)
    # le nid du haut, et le cristal vert
    branche_feuillue(T, [(17620, 420), (17420, 400), (17160, 380)], 60, 14, 2545); nid(17330, 286, 360, 2550); T.obj('cristal', 17330, 230, nom='vert'); T.obj('mite', 17330, 130, r=150)
    branche_feuillue(T, [(17560, 520), (17800, 528), (18100, 560), (18420, 620), (18560, 640)], 66, 14, 2560); T.obj('relais', 17740, 470); T.obj('ombre', 18060, 500, de=17880, a=18320, pont=1, genre='saute'); T.obj('casse', 17900, 470, sorte='tonneau'); T.pieces((18100, 470), (18220, 490), (18340, 510))
    T.teinte([(12400, (1.0, 1.02, .95)), (15500, (1.06, 1.03, .88)), (18600, (1.0, .98, .92))])


# ================= 4. L'ARBRE CREUX
def F4(T):
    geant(T, 24300, 280, 3404, 740); rive(T, [(18720, 700), (18800, 672), (18960, 676), (19160, 712), (19360, 760), (19500, 790), (19620, 800)], 3500, 4); T.obj('relais', 18880); T.obj('dit', 19020, t='Un arbre si vieux qu’il est devenu une grotte.', l=110); T.ronces(18560, 18760)
    T.fenetre(19100, 24000); BO = ['#231f2c', '#3a2c33', '#5a4038', '#7d5a42', '#a27a52']
    R = T.blob([(19240, 300), (19330, 200), (19560, 120), (19900, 60), (20500, 30), (21200, 20), (22000, 40), (22700, 70), (23200, 130), (23560, 230), (23700, 380), (23760, 560), (23800, 760), (23860, 1140), (19420, 1140), (19400, 900), (19380, 560), (19270, 440)], .9)
    creux = T.blob([(19180, 800), (19160, 520), (19400, 500), (19700, 560), (20000, 590), (20400, 560), (20800, 580), (21240, 600), (21420, 560), (21460, 430), (21100, 400), (20960, 330), (21060, 250), (21500, 220), (22000, 236), (22400, 260), (22540, 350), (22460, 450), (22100, 470), (21780, 470), (21740, 560), (21900, 600), (22400, 580), (22900, 560), (23300, 520), (23700, 470), (23960, 460), (23960, 720), (23700, 760), (23300, 860), (22900, 866), (22300, 860), (21900, 858), (21300, 864), (20900, 856), (20300, 862), (19900, 850), (19620, 806)], .8)
    plein = cv2.subtract(R, creux); inn = cv2.min(creux, R); c = hx('#1d1924') + T.noise(60, 72)[..., None] * 26; T.comp(T.strokes(c, inn, T.noise(90, 73, 2) * 1.2 + 1.5, 30000, 60, 12, 4, 3), inn)
    r = np.random.default_rng(6); l = T.new()                          # veines du bois, au fond
    for _ in range(170): x = r.uniform(19300, 23700); y = r.uniform(240, 860); T.limb(l, [(x, y), (x + r.normal(0, 14), y + 70), (x + r.normal(0, 22), y + r.uniform(100, 220))], 8, 2)
    T.comp('#4a3a3c', cv2.min(T.warp(l, .6), inn), .5)
    for a, b in ((20560, 20790), (22960, 23170)):                      # deux trous dans le plancher
        t = T.blob([(a - 6, 820), (b + 6, 820), (b - 12, 980), (b - 2, 1160), (a + 4, 1160), (a + 14, 980)], .5); plein = cv2.subtract(plein, t); T.comp('#14111b', cv2.min(t, R)); T.ronces(a - 20, b + 30)
    T.dur(plein); T.solid(plein, BO, 3510, ang=1.52, grain=(.5, 3), bev=80, L=70, w=8, bias=-.06); T.ink(plein, w=4); T.mousse(plein, 24, 3511, trous=40)
    l = T.new()
    for _ in range(260): x = r.uniform(19260, 23800); y = r.uniform(40, 1000); T.limb(l, [(x, y), (x + r.normal(0, 9), y + 60), (x + r.normal(0, 12), y + r.uniform(100, 240))], 6, 1.5)
    T.comp('#231f2c', cv2.min(T.warp(l, .6), plein), .5)
    T.obj('sombre', 19500, x1=23560); T.obj('nu', 19240, x1=23820)
    T.obj('relais', 19900, 700); lampions(T, [(20180, 862, 1), (20460, 866, 1.2), (20960, 864, 1.1), (21620, 868, .9), (22040, 866, 1.2), (22700, 868, 1), (23320, 866, 1.1), (21240, 408, 1), (22330, 462, 1.2)], 3520)
    T.obj('ombre', 20320, 700, de=20120, a=20500, dort=1); T.obj('ombre', 21100, 700, de=20860, a=21350, dort=1); T.obj('ombre', 21220, 700, de=20860, a=21400, genre='saute'); T.arc(20500, 20850, 740, 60, 5)
    # l'échelle, la galerie et la clé ; plus loin, le coffre rouge
    T.obj('echelle', 21600, haut=470, bas=868); T.obj('dit', 21480, 860, t='Une échelle monte dans le tronc.', l=100); T.obj('relais', 21900, 700)
    T.fenetre(21420, 21800, 420, 540); m = T.new(); T.limb(m, [(21420, 482), (21600, 478), (21800, 482)], 30, 30); m = T.warp(m, .3); T.solid(m, BO[1:], 3530, ang=0, grain=(4, .5), bev=14, L=40, w=5); T.pont(m, 21430, 21790)
    T.obj('cle', 22240, 320); T.pieces((21140, 340), (21060, 330), (21900, 390), (22000, 390), (22100, 390)); T.obj('coeur', 21060, 350); T.obj('mite', 22050, 340, r=70); T.obj('ombre', 21300, 380, de=21180, a=21420, dort=1)
    for i, x in enumerate((22260, 22440, 22600)): T.obj('goutte', x, 600, p=2.6, ph=i * .85)
    T.obj('dit', 22160, 860, t='La sève goutte. Attendez, puis passez.', l=70); T.arc(22900, 23230, 740, 60, 5); T.obj('coffre', 23420, 700, de='rouge'); T.obj('ombre', 22820, 700, de=22680, a=22930, genre='grosse', coeur=1); T.pieces((22260, 830), (22440, 830), (22600, 830))
    rive(T, [(23830, 742), (23900, 700), (24040, 676), (24260, 664), (24480, 672), (24640, 660), (24720, 690)], 3540, 4); T.obj('relais', 24060); T.obj('ombre', 24400, de=24240, a=24600); T.obj('casse', 24220, sorte='caisse2', coeur=1); T.pieces((24320, 570), (24400, 560), (24480, 570)); T.arc(24720, 24960, 560, 60, 4); T.ronces(24690, 24800)
    T.teinte([(18600, (1.0, .98, .92)), (20000, (.90, .94, 1.02)), (23400, (.90, .94, 1.02)), (24000, (1.08, .98, .84)), (24800, (1.10, .97, .80))])


# ================= 5. LE DORMEUR DE PIERRE, ET LA PORTE
def F5(T):
    dx = 24800; geant(T, 26900, 260, 4404, 1400, pied=.8); geant(T, 5060 + dx, 280, 404, 740)
    def pierre(p, seed, x0, x1, moss=26, bev=90): T.fenetre(x0, x1); m = T.blob(p, .7); T.dur(m); T.solid(m, ROCK, seed, moss=moss, grain=(1.6, .8), bev=bev, L=40, w=9); return m
    def joint(m, l, w=8): q = T.new(); [T.limb(q, p, w, w * .6) for p in l]; T.comp('#1f2a31', cv2.min(T.warp(q, .5), m), .75)
    T.ronces(24800, 25000)
    # les pieds : cinq orteils, puis la jambe
    m = pierre([(25010, 1140), (24990, 900), (24980, 740), (25010, 640), (25080, 590), (25180, 580), (25260, 610), (25420, 650), (25700, 640), (25960, 610), (26200, 560), (26360, 540), (26520, 560), (26660, 640), (26720, 760), (26700, 940), (26740, 1140)], 4500, 24900, 26820)
    joint(m, [[(25060, 700), (25130, 690), (25180, 720)], [(25050, 780), (25130, 770), (25190, 800)], [(25060, 860), (25140, 850), (25200, 880)], [(25330, 640), (25320, 760), (25350, 900)], [(26260, 620), (26380, 640), (26480, 620)], [(26300, 680), (26380, 694), (26450, 680)]])
    T.obj('relais', 25120, 500); T.obj('dit', 25260, 600, t='Ce n’est pas une colline. Il dort depuis mille ans.', l=120); T.obj('ombre', 25640, de=25440, a=25900); T.obj('ombre', 26080, de=25900, a=26300, genre='saute'); T.obj('casse', 25500, sorte='tonneau'); T.pieces((25600, 540), (25700, 536), (25800, 530), (26200, 460), (26360, 440), (26500, 460))
    T.obj('mobile', 26850, 690, sorte='planche', w=130, dy=-130, t=5, fil=1); T.pieces((26850, 500)); T.ronces(26680, 27080)
    # le ventre, la main posée dessus
    m = pierre([(27010, 1140), (27030, 900), (27000, 740), (27060, 640), (27180, 560), (27400, 490), (27660, 450), (27900, 460), (28120, 520), (28240, 600), (28290, 720), (28260, 900), (28290, 1140)], 4510, 26920, 28380)
    joint(m, [[(27160, 700), (27420, 640), (27700, 620)], [(27620, 540), (27660, 640), (27640, 760)], [(27900, 620), (28060, 660), (28180, 740)]]); T.obj('relais', 27160, 480)
    for i, x in enumerate((27440, 27560, 27680, 27800)):                 # doigts posés sur le ventre
        T.fenetre(x - 110, x + 110, 330, 640); y = 392 + abs(i - 1.4) * 16; m = T.blob([(x - 48, 520), (x - 52, y + 30), (x - 30, y), (x + 30, y - 2), (x + 52, y + 28), (x + 50, 520)], .3); T.dur(m); T.solid(m, ROCK[1:], 4520 + i, moss=13, bev=30, L=24, w=7); joint(m, [[(x - 44, y + 62), (x, y + 72), (x + 44, y + 62)]], 5)
    T.pieces((27440, 330), (27560, 310), (27680, 310), (27800, 330)); T.obj('ombre', 27280, de=27200, a=27360); T.obj('ombre', 28020, de=27930, a=28110); T.obj('mite', 27620, 220, r=170); T.obj('coeur', 27620, 270)
    T.obj('mobile', 28400, 640, sorte='branchette', w=128, cede=1); T.obj('mobile', 28580, 660, sorte='branchette', w=128, cede=1); T.arc(28290, 28700, 540, 60, 5); T.ronces(28240, 28780)
    # la tête, couchée sur le côté du ciel : menton, lèvres, nez, front
    m = pierre([(28710, 1140), (28730, 900), (28700, 740), (28730, 640), (28800, 604), (28880, 620), (28916, 640), (28950, 606), (29000, 600), (29030, 630), (29060, 610), (29100, 604), (29130, 560), (29170, 486), (29230, 470), (29260, 520), (29270, 590), (29330, 610), (29390, 560), (29480, 540), (29600, 560), (29700, 620), (29740, 720), (29730, 900), (29760, 1140)], 4530, 28620, 29860, 16, 70)
    joint(m, [[(29300, 660), (29350, 684), (29410, 664)], [(29316, 640), (29352, 650), (29396, 640)], [(29020, 640), (29010, 680), (29030, 720)], [(28800, 760), (28960, 800), (29120, 780)]]); q = T.blob([(29540, 700), (29590, 660), (29640, 690), (29640, 770), (29590, 800), (29550, 770)], .3); T.solid(cv2.min(q, m), ROCK[1:], 4540, bev=20, L=16, w=6)
    T.fenetre(28620, 29860, 440, 700); T.obj('relais', 28800, 540); T.obj('dit', 28960, 560, t='Doucement sur le nez.', l=100); T.pieces((29180, 400), (29230, 390), (29480, 460), (29560, 470)); T.obj('ombre', 29540, 480, de=29440, a=29640)
    # la rive de la porte
    sol = terre(T, [(x + dx, y) for x, y in [(4960, 760), (4990, 690), (5080, 640), (5240, 580), (5420, 536), (5600, 530), (5800, 526), (6000, 512), (6330, 500), (6330, 1140), (4990, 1140), (4980, 1000), (5000, 880)]], 550, 29680, 31000)
    for k, a in enumerate([(5250, 800, 40), (5140, 960, 32), (5600, 720, 36), (5480, 940, 30), (5900, 760, 42), (5840, 830, 22)]): T.fenetre(a[0] + dx - 100, a[0] + dx + 100); rocher(T, a[0] + dx, *a[1:], 660 + k)
    T.obj('stele', 5218 + dx); T.obj('relais', 5110 + dx); T.obj('casse', 5330 + dx, sorte='caisse')
    T.obj('porte', 5642 + dx, 526, bloque=5520 + dx, approche=5360 + dx, pose=[[5560 + dx, 292], [5642 + dx, 284], [5724 + dx, 288]], t=.66); porte(T, sol, dx)
    T.teinte([(24800, (1.10, .97, .80)), (28000, (1.12, .96, .80)), (31000, (1.12, .95, .80))])


def porte(T, rive, dx):
    # stèle gravée
    T.fenetre(5080 + dx, 5340 + dx); m = T.blob([(5164 + dx, 634), (5172 + dx, 500), (5190 + dx, 440), (5230 + dx, 428), (5262 + dx, 452), (5270 + dx, 520), (5268 + dx, 620), (5216 + dx, 640)], .35); T.solid(m, ROCK, 560, moss=15, bev=32, L=20, w=6, touffes=11)
    l = T.new(); r = np.random.default_rng(12)
    for y in range(492, 580, 21):
        x = 5190 + dx + r.uniform(0, 5)
        while x < 5246 + dx: w = r.uniform(6, 15); T.limb(l, [(x, y + r.normal(0, 2)), (x + w * .5, y + r.normal(0, 4)), (x + w, y + r.normal(0, 2))], 3.4, 2); x += w + 5
    T.comp('#27323a', cv2.min(l, m), .85); T.tufts([(x, y + 9) for x, y in rive if 5130 + dx < x < 5310 + dx], 24, 561, 1.5)
    # porte de pierres
    T.fenetre(5380 + dx, 5900 + dx); o = 3990 + dx
    def pierre(p, seed, moss=14): m = T.blob([(x + o, y + 10) for x, y in p], .35); T.solid(m, ROCK, seed, moss=moss, bev=34, L=20, w=6, touffes=10)
    dk = T.blob([(5550 + dx, 310), (5735 + dx, 306), (5742 + dx, 512), (5542 + dx, 514)], .2); T.comp(T.strokes(hx('#1f2c33'), dk, T.noise(200, 1) * 0 + 1.5, 40000, 50, 7, 7, 4), dk)
    pierre([(1488, 528), (1500, 430), (1492, 345), (1512, 286), (1560, 282), (1576, 350), (1566, 440), (1578, 526), (1530, 538)], 141)
    pierre([(1726, 526), (1738, 430), (1726, 340), (1744, 284), (1798, 290), (1812, 370), (1802, 450), (1818, 524), (1770, 534)], 143)
    pierre([(1452, 284), (1470, 226), (1560, 204), (1680, 196), (1800, 214), (1852, 246), (1846, 290), (1740, 306), (1600, 300), (1490, 310)], 145, 20)
    for x, y in ((5560 + dx, 268), (5642 + dx, 260), (5724 + dx, 264)):
        for z, cn, op in ((1, '#1d232b', .92), (.68, '#3a444c', .7)):
            m = T.new(); T.fill(m, spline([(x, y - 26 * z), (x + 17 * z, y - 8 * z), (x + 14 * z, y + 13 * z), (x, y + 26 * z), (x - 15 * z, y + 12 * z), (x - 14 * z, y - 10 * z)], 10)); T.comp(cn, T.warp(m, .12), op)
    T.tufts([(x, y + 9) for x, y in rive if 5440 + dx < x < 5850 + dx], 26, 150, 1.7)


TRONCONS = [(F1, 0, 6200), (F2, 6200, 12136), (F3, 12136, 18600), (F4, 18600, 24800), (F5, 24800, 31000)]


# ================= PLANS LOINTAINS
def foret(T, xs, w, col, leafc, base, seed, crown, und, n=1.):
    r = np.random.default_rng(seed); L = T.TW / T.s
    for x in xs:
        ww = w * r.uniform(.65, 1.4); T.fenetre(x - ww * 2 - 230, x + ww * 2 + 230); l = r.uniform(-50, 50); b = base + r.uniform(-15, 25); m = T.tronc(x, ww * 1.15, b, pente=l)
        q = T.limb(m, [(x, b + 40), (x + l * .15, b - 90), (x + l * .6, b - 380), (x + l * .5, -60)], ww * .5, ww * .5)
        for _ in range(3):
            p = q[r.integers(26, 44)]; sg = r.choice([-1, 1]); z = r.uniform(90, 200); T.limb(m, [tuple(p), (p[0] + sg * z * .5, p[1] - z * .15), (p[0] + sg * z, p[1] - z * r.uniform(.4, .7))], min(ww * .3, 34), 2)
        m = T.warp(m, .7); c = hx(col) + (T.noise(60, seed, 4, .35, 2.4) * 34)[..., None]
        T.comp(T.strokes(c, m, T.noise(90, 1) * 0 + 1.52, 26000 * n, 60, 7, 6, seed), m)
    T.fenetre(0, L); f = T.new()
    for _ in range(int(crown * L / 1920)):
        x = r.uniform(-40, L + 40); y = abs(r.normal(0, 62)) - 6; T.leaves(f, x, y, r.uniform(60, 130), r.uniform(22, 55), 75, 10, r)
    gy = [(x, base + 10 + 18 * math.sin(x * .011 + seed)) for x in range(-30, int(L) + 60, 30)]
    T.fill(f, gy + [(L + 60, 1100), (-30, 1100)]); T.blades(f, gy, und, r, 1.3)
    c = hx(leafc) + (T.noise(50, seed + 1, 4) * 36)[..., None]; T.comp(T.strokes(c, f, T.noise(90, seed + 2, 2) * 5, 22000 * n, 22, 9, 8, seed + 3), f)


def colosse(T, x, base, col, seed, k=1.):
    """Géant de pierre assis, endormi : silhouette de rochers, des arbres sur les épaules."""
    T.fenetre(x - 560 * k, x + 560 * k); m = T.new(); P = lambda q: [(x + a * k, base + b * k) for a, b in q]
    for q in ([(-210, 40), (-250, -160), (-215, -330), (-110, -420), (60, -430), (190, -370), (240, -200), (215, 40)],          # torse
              [(-118, -400), (-140, -500), (-96, -590), (-6, -618), (84, -590), (112, -505), (84, -410), (-10, -372)],           # tête penchée
              [(112, -520), (150, -492), (142, -462), (104, -458)],                                                              # nez
              [(-300, 50), (-330, -60), (-280, -180), (-160, -220), (-60, -160), (-40, 50)], [(60, 50), (70, -150), (180, -230), (310, -180), (360, -50), (330, 50)]):   # genoux
        T.fill(m, spline(P(q)))
    T.limb(m, P([(-215, -330), (-330, -220), (-300, -80), (-190, -30)]), 118 * k, 84 * k); T.limb(m, P([(200, -330), (330, -240), (330, -110), (230, -60)]), 118 * k, 84 * k)
    r = np.random.default_rng(seed)
    for a, b, h in ((-190, -350, 150), (-120, -410, 105), (180, -370, 170), (238, -300, 110), (-30, -604, 120)):
        T.limb(m, P([(a, b + 20), (a + 6, b - h * .5), (a - 4, b - h)]), 13 * k, 5 * k); T.leaves(m, x + (a - 4) * k, base + (b - h) * k, 52 * k, 36 * k, 60, 10, r)
    m = T.warp(m, .8); c, _ = T.shade(m, col, 60 * k, seed=seed, nz=.30); T.comp(T.strokes(c, m, T.noise(200, seed, 2) * 1.2 + .5, 26000, 26, 8, 4, seed), m); T.ink(m, '#5d8078', 3, .7, seed)
    l = T.new()                                                     # yeux clos, bouche, joints des pierres
    for q in ([(10, -512), (34, -500), (62, -508)], [(84, -510), (98, -502), (108, -508)], [(40, -436), (74, -430), (100, -438)], [(-130, -405), (0, -372), (120, -402)], [(-215, -200), (-120, -150), (-50, -170)], [(70, -160), (170, -140), (300, -170)], [(-100, -300), (0, -270), (120, -300)]): T.limb(l, P(q), 11 * k, 5 * k)
    T.comp('#486b66', cv2.min(T.warp(l, .5), m), .85)



HEURES = [(0, (1.0, 1.0, 1.0)), (.40, (1.02, 1.03, .95)), (.60, (.96, 1.0, .98)), (.78, (1.10, .97, .80)), (1, (1.20, .90, .74))]     # du matin au couchant


def decor():
    dos = f'{JEU}/images/foret'; os.makedirs(dos, exist_ok=True); plans = []; LG = 31000
    def sortir(nom, T, par, q=76, heures=True, **k):
        if heures: X = np.arange(T.TW) / T.TW; T.couleur *= np.dstack([np.interp(X, [h[0] for h in HEURES], [h[1][i] for h in HEURES]) for i in range(3)]).astype(np.float32)
        im = T.image(); n = math.ceil(im.shape[1] / 2000)
        for i in range(n): sauver(im[:, i * 2000:(i + 1) * 2000], f'{dos}/{nom}-{i}.webp', q)
        plans.append(dict(nom=nom, n=n, s=T.s, par=par, w=2000, **k))
    r = np.random.default_rng(31)
    def rang(b, pas):
        x, o = r.uniform(0, pas), []
        while x < b: o.append(x); x += pas * r.uniform(.6, 1.45)
        return o
    L = int(LG * .03 + 2500); T = Toile(L, s=.5); g = (T.YY / T.H)[..., None]; X, Y = T.XX / T.s, T.YY / T.s; c = hx('#e6e3ae') * (1 - g) + hx('#b9d0b4') * g
    u = np.exp(-(((X - 1500) / 760) ** 2 + ((Y - 300) / 420) ** 2))[..., None]; c = c * (1 - u * .75) + hx('#f6ecb9') * u * .75 + T.noise(160, 20, 4)[..., None] * 26; p = np.full((T.H, T.W), 255, np.uint8)
    T.comp(T.strokes(c, p, T.noise(300, 21, 2) * 2.4 + .35, 9000, 95, 20, 5, 1), p); s = disque(T, L - 760, 560, 88, .3); aplat(T, s, '#f8e2ae', 12, 10); sortir('ciel', T, .03)
    L = int(LG * .2 + 2500); T = Toile(L, s=.5); foret(T, [x for x in rang(L, 210) if abs(x - 1650) > 330 and abs(x - 5900) > 330], 44, '#a9c3a4', '#a5c19c', 660, 31, 15, 30); [colosse(T, x, 790, ['#64887f', '#76998d', '#8aac9b', '#a2bfa7'], 61 + i, .95) for i, x in enumerate((1650, 5900))]; T.fenetre(0, L); brume(T, '#dbe3bd', 380, 760, .55); sortir('loin', T, .2)
    L = int(LG * .4 + 2500); T = Toile(L, s=.5); foret(T, rang(L, 520), 118, '#7fa596', '#7ea78c', 750, 37, 13, 36); T.fenetre(0, L); brume(T, '#c5d8b8', 480, 900, .5); sortir('moyen', T, .4)
    L = int(LG * .62 + 2500); T = Toile(L, s=.5); foret(T, rang(L, 1150), 230, '#55857f', '#568674', 880, 47, 10, 44); T.fenetre(0, L); brume(T, '#a9c9b0', 640, 1060, .62); sortir('pres', T, .62)
    # premier plan sombre : feuillage en haut, herbes en bas ; se répète
    T = Toile(8000, s=.5); m = T.new(); r = np.random.default_rng(77); x = 150
    while x < 7750:
        for _ in range(4): T.leaves(m, min(7780, max(220, x + r.uniform(-160, 160))), r.uniform(-30, 34), r.uniform(110, 220), r.uniform(26, 62), 120, 17, r)
        if r.random() < .5 and x < 7500: T.limb(m, [(x, -30), (x + r.uniform(60, 160), 50), (x + r.uniform(220, 360), r.uniform(70, 130))], 30, 5)
        x += r.uniform(420, 900)
    x = 100
    while x < 7400: l = r.uniform(300, 520); T.blades(m, [(x, 1095), (x + l, 1095)], r.uniform(70, 105), r, .9, .2); x += l + r.uniform(200, 700)
    m = T.warp(m, .35); c = hx('#1c3036') + (T.noise(40, 201, 4, .6, 1.6) * 30)[..., None]; T.comp(T.strokes(c, m, T.noise(80, 202, 2) * 4 + 1.4, 40000, 20, 6, 6, 12), m); sortir('devant', T, 1.3, 72, False, tour=8000)
    # racines qui ferment la porte (image à part, elles se retirent)
    G = Toile(260, 280); G.fenetre(0, 260); 
    for k, p in enumerate([[(40, 270), (62, 160), (40, 80), (70, 8)], [(90, 270), (72, 170), (110, 90), (92, 8)], [(120, 270), (146, 170), (122, 100), (160, 8)], [(205, 270), (170, 180), (192, 100), (170, 8)], [(24, 200), (100, 170), (160, 188), (226, 150)], [(24, 110), (100, 130), (170, 96), (226, 116)]]): G.root(p, 22, 12, 130 + k, BARK[:4])
    sauver(G.image(), f'{dos}/racines.webp', 84)
    open(f'{JEU}/niveaux/foret-plans.js', 'w').write('// Généré par outils/chevalier/niveau_foret.py. Ne pas modifier à la main.\nexport default ' + json.dumps(plans) + ';\n')


if __name__ == '__main__':
    quoi = sys.argv[1:] or ['terrain', 'decor']
    if 'terrain' in quoi: niveau('foret', TRONCONS)
    if 'decor' in quoi: decor()

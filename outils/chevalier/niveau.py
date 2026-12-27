"""Niveau 1, « La forêt des géants » : peint le terrain et les plans de décor,
et en tire les collisions. Sortie : images/foret-*.webp et niveau1.js.
Usage : python3 niveau.py [terrain] [decor]   (les deux par défaut)"""
import json, os, sys
import cv2
import numpy as np
from gouache import *

JEU = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'chevalier')
LARGEUR = 6200
quoi = sys.argv[1:] or ['terrain', 'decor']


def brume(T, col, y0, y1, op, seed=33, masque=None):
    a = np.clip((T.YY / T.s - y0) / (y1 - y0), 0, 1) * op + T.noise(200, seed) * .14 * op
    a = np.clip(a, 0, 1) * 255
    T.comp(col, a if masque is None else a * (masque / 255.))


def terrain():
    T = Toile(LARGEUR); S = np.zeros((T.TH, T.TW), np.uint8); ponts = []

    def dur(m): S[T.z] = np.maximum(S[T.z], m)

    def pont(m, x0, x1):
        """Plateforme traversable par-dessous : on garde sa ligne supérieure."""
        b = dict(T_bord(m, x0, x1)); xs = np.arange(x0, x1 + 1, 8)
        k = sorted(b); ys = np.interp(xs, k, [b[i] for i in k]); ys = np.convolve(np.pad(ys, 3, 'edge'), np.ones(7) / 7, 'valid')
        ponts.append(dict(x=x0, y=[round(float(y) + 7, 1) for y in ys]))

    def T_bord(m, x0, x1):
        return [(x, np.argmax(m[:, int(x - T.ox)] > 127) + T.oy) for x in range(x0, x1 + 1, 4) if m[:, int(x - T.ox)].max() > 127]

    def rocher(x, y, w, seed):
        q = np.random.default_rng(seed)
        T.solid(T.blob([(x + w * q.uniform(.8, 1.15) * math.cos(t), y + w * .62 * q.uniform(.8, 1.15) * math.sin(t)) for t in np.arange(0, 6.28, .9)], .25), ['#2b2a33', '#47474a', '#66645a', '#857f6c'], seed, bev=22, L=16, w=5)

    def terre(p, seed, x0, x1):
        T.fenetre(x0, x1); m = T.blob(p, .8); dur(m)
        T.solid(m, EARTH, seed, grain=(2.2, .7), bev=70, moss=32, touffes=17); return T.bord(m)

    # ---- arbres géants du plan de jeu (derrière le chevalier)
    def geant(x, w, seed, base=1100, pal=BARK, pied=1.5):
        T.fenetre(x - w * 1.9, x + w * 1.9); m = T.tronc(x, w, base, pied=pied)
        m = T.warp(m, 1.1); T.solid(m, pal, seed, ang=1.52, grain=(.4, 3.2), bev=w * .5, L=70, w=6, bias=-.10)
        r = np.random.default_rng(seed); l = T.new()
        for _ in range(int(w * .7)):
            u = r.uniform(-.42, .42) * w; y = r.uniform(-20, base - 60); T.limb(l, [(x + u, y), (x + u + r.normal(0, 7), y + 50), (x + u + r.normal(0, 9), y + r.uniform(80, 190))], r.uniform(2, 6), 1)
        T.comp('#231f2c', cv2.min(T.warp(l, .6), m), .55)
        voile = m.astype(np.float32); T.comp('#7fa596', voile, .20)          # recule un peu dans la brume
        return m

    geant(300, 250, 401, 760); geant(3230, 270, 402, 620, pied=1.); geant(5060, 280, 404, 740)

    # ---- 1. clairière de départ
    terre([(-80, 690), (60, 702), (280, 690), (520, 652), (740, 640), (900, 668), (982, 696), (1000, 740), (962, 800), (940, 900), (966, 990), (940, 1140), (-80, 1140)], 501, 0, 1060)
    for k, a in enumerate([(180, 840, 40), (240, 890, 24), (620, 800, 34), (820, 930, 38), (480, 980, 28)]): rocher(*a, 600 + k)
    # ---- 2. deuxième rive, puis le grand tronc couché
    terre([(1212, 700), (1240, 662), (1330, 650), (1480, 690), (1600, 672), (1690, 690), (1752, 716), (1770, 760), (1724, 800), (1700, 880), (1730, 970), (1700, 1140), (1250, 1140), (1262, 980), (1236, 880), (1252, 780)], 502, 1130, 1850)
    for k, a in enumerate([(1330, 820, 32), (1560, 930, 40), (1440, 1010, 24)]): rocher(*a, 620 + k)
    # doigts de pierre dans le ravin
    def pilier(x, y, w, seed, pal=ROCK):
        T.fenetre(x - w * 1.8, x + w * 1.8)
        m = T.blob([(x - w * .9, y + 8), (x - w * .4, y - 7), (x + w * .35, y - 3), (x + w * .9, y + 10), (x + w * .74, y + 80), (x + w * .85, 1010), (x + w * 1.1, 1140), (x - w * 1.2, 1140), (x - w * .72, 1000), (x - w * .8, y + 70)], .5); dur(m)
        T.solid(m, pal, seed, moss=20, grain=(1.4, .7), bev=60); brume(T, '#7fae9e', 900, 1120, .75, masque=m)
    pilier(1955, 905, 104, 503); pilier(2310, 868, 98, 504)
    # ---- 3. masse creuse
    T.fenetre(2470, 3800)
    R = T.blob([(2562, 560), (2630, 528), (2800, 520), (3000, 510), (3200, 536), (3420, 566), (3590, 602), (3660, 640), (3640, 740), (3600, 860), (3634, 980), (3600, 1140), (2590, 1140), (2606, 1050), (2530, 1010), (2500, 966), (2550, 938), (2640, 930), (2670, 800), (2630, 730), (2590, 670), (2540, 610)], .8)
    hol = T.blob([(2540, 742), (2700, 714), (2860, 702), (3030, 730), (3108, 810), (3100, 900), (3060, 946), (2900, 956), (2720, 952), (2540, 960)], .7)
    plein = cv2.subtract(R, hol); dur(plein); T.solid(plein, EARTH, 505, grain=(2.2, .7), bev=70, moss=30, touffes=17)
    inn = cv2.min(hol, R); c = hx('#191823') + (np.clip(1 - (T.XX + T.ox - 2590) / 420, 0, 1) * 46)[..., None] * np.array([.75, .95, .8]) + T.noise(50, 72)[..., None] * 16
    T.comp(T.strokes(c, inn, T.noise(90, 73, 2) * 3, 30000, 40, 12, 4, 3), inn)
    sol = cv2.min(T.blob([(2490, 948), (2560, 938), (2720, 930), (2900, 934), (3070, 920), (3100, 960), (3000, 1000), (2520, 1004)], .4), R); dur(sol)
    c, a = T.shade(sol, EARTH[1:], 20, seed=77); T.comp(T.strokes(c, sol, a * 0, 40000, 40, 6, 6, 8), sol)
    for k, a in enumerate([(3180, 660, 38), (3500, 780, 40), (3440, 960, 28), (2790, 1050, 34), (2740, 640, 20), (3240, 880, 26)]): rocher(*a, 640 + k)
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
    corps = T.new(); T.limb(corps, TR, 128, 84); corps = T.warp(corps, .45); pont(corps, 1596, 2664)
    corps[:, :100] = 0; corps[:, 1060:] = 0; T.mousse(corps, 14, 508, trous=95)
    # ---- 4. la main du géant : quatre doigts de pierre
    def doigt(x, y, w, pen, seed):
        T.fenetre(x - w * 2.2, x + w * 2.4); m = T.new()
        m = T.blob([(x - w * .82, y + 22), (x - w * .45, y - 4), (x + w * .4, y - 6), (x + w * .84, y + 20), (x + w * .80, y + 90), (x + w * .98, y + 170), (x + w * .84 + pen * .5, y + 260), (x + w * 1.1 + pen, 1140), (x - w * 1.05 + pen, 1140), (x - w * .78 + pen * .5, y + 250), (x - w * .95, y + 165), (x - w * .76, y + 90)], .4); dur(m)
        T.solid(m, ROCK, seed, moss=17, grain=(1.6, .8), bev=w * .8)
        l = T.new()
        for yy, amp in ((y + 128, 12), (y + 150, 8), (y + 292, 11), (y + 312, 7)):      # plis des phalanges
            o = pen * .5 * max(0, (yy - y - 100) / 160); T.limb(l, [(x - w * .8 + o, yy - amp), (x + o, yy + amp * .7), (x + w * .8 + o, yy - amp)], 5, 3)
        T.comp('#1f2a31', cv2.min(T.warp(l, .5), m), .8)
        ong = T.blob([(x + w * .30, y + 30), (x + w * .72, y + 34), (x + w * .70, y + 84), (x + w * .48, y + 98), (x + w * .28, y + 80)], .3); T.solid(cv2.min(ong, m), ['#61726b', '#8b9780', '#b8bd9a', '#d2d4b4'], seed + 1, bev=16, L=14, w=4)
        brume(T, '#7fae9e', 880, 1120, .8, masque=m)
    # branches du géant central
    def branche(p, w0, w1, x0, x1, seed, feuilles):
        T.fenetre(min(a[0] for a in p) - 160, max(a[0] for a in p) + 160); m = T.new(); T.limb(m, p, w0, w1); m = T.warp(m, .45)
        T.solid(m, BARK, seed, ang=0, grain=(4, .5), bev=w0 * .45, L=46, w=5); pont(m, x0, x1); T.mousse(m, 11, seed + 1, trous=60); T.tufts(T.bord(m)[6:-6], 12, seed + 2, .4)
        f = T.new(); r = np.random.default_rng(seed)
        for x, y, a, b, n in feuilles: T.leaves(f, x, y, a, b, n, 13, r)
        T.comp(T.strokes(hx('#4c7446') + T.noise(40, seed)[..., None] * 70, f, T.noise(70, seed + 3, 2) * 5, 60000, 16, 7, 9, seed), f)
    branche([(4330, 470), (4200, 420), (4060, 408), (3920, 392)], 74, 26, 3930, 4270, 540, [(3890, 440, 60, 30, 60), (3960, 452, 50, 22, 40)])
    branche([(4330, 380), (4420, 318), (4520, 306), (4640, 290)], 66, 24, 4390, 4630, 545, [(4670, 330, 62, 34, 70), (4590, 352, 50, 20, 36)])
    geant(4330, 210, 403, 1080)
    doigt(3880, 648, 78, 60, 510); doigt(4120, 712, 84, 20, 520); doigt(4400, 640, 78, -40, 530)
    # ---- 5. rive de la porte
    rive = terre([(4580, 700), (4620, 640), (4760, 618), (4940, 640), (5080, 632), (5240, 580), (5420, 536), (5600, 530), (5800, 526), (6000, 512), (6280, 500), (6280, 1140), (4620, 1140), (4640, 1000), (4604, 880), (4630, 780)], 550, 4500, 6200)
    for k, a in enumerate([(4760, 800, 38), (4840, 860, 24), (5250, 800, 40), (5000, 960, 32), (5600, 720, 36), (5480, 940, 30), (5900, 760, 42), (5840, 830, 22)]): rocher(*a, 660 + k)
    # stèle gravée
    T.fenetre(5080, 5340); m = T.blob([(5164, 634), (5172, 500), (5190, 440), (5230, 428), (5262, 452), (5270, 520), (5268, 620), (5216, 640)], .35); T.solid(m, ROCK, 560, moss=15, bev=32, L=20, w=6, touffes=11)
    l = T.new(); r = np.random.default_rng(12)
    for y in range(492, 580, 21):
        x = 5190 + r.uniform(0, 5)
        while x < 5246: w = r.uniform(6, 15); T.limb(l, [(x, y + r.normal(0, 2)), (x + w * .5, y + r.normal(0, 4)), (x + w, y + r.normal(0, 2))], 3.4, 2); x += w + 5
    T.comp('#27323a', cv2.min(l, m), .85); T.tufts([(x, y + 9) for x, y in rive if 5130 < x < 5310], 24, 561, 1.5)
    # porte de pierres
    T.fenetre(5380, 5900); o = 3990
    def pierre(p, seed, moss=14): m = T.blob([(x + o, y + 10) for x, y in p], .35); T.solid(m, ROCK, seed, moss=moss, bev=34, L=20, w=6, touffes=10)
    dk = T.blob([(5550, 310), (5735, 306), (5742, 512), (5542, 514)], .2); T.comp(T.strokes(hx('#1f2c33'), dk, T.noise(200, 1) * 0 + 1.5, 40000, 50, 7, 7, 4), dk)
    pierre([(1488, 528), (1500, 430), (1492, 345), (1512, 286), (1560, 282), (1576, 350), (1566, 440), (1578, 526), (1530, 538)], 141)
    pierre([(1726, 526), (1738, 430), (1726, 340), (1744, 284), (1798, 290), (1812, 370), (1802, 450), (1818, 524), (1770, 534)], 143)
    pierre([(1452, 284), (1470, 226), (1560, 204), (1680, 196), (1800, 214), (1852, 246), (1846, 290), (1740, 306), (1600, 300), (1490, 310)], 145, 20)
    for x, y in ((5560, 268), (5642, 260), (5724, 264)):
        for z, cn, op in ((1, '#1d232b', .92), (.68, '#3a444c', .7)):
            m = T.new(); T.fill(m, spline([(x, y - 26 * z), (x + 17 * z, y - 8 * z), (x + 14 * z, y + 13 * z), (x, y + 26 * z), (x - 15 * z, y + 12 * z), (x - 14 * z, y - 10 * z)], 10)); T.comp(cn, T.warp(m, .12), op)
    T.tufts([(x, y + 9) for x, y in rive if 5440 < x < 5850], 26, 150, 1.7)
    img = T.image()
    for i in range(0, LARGEUR, 1240): sauver(img[:, i:i + 1240], f'{JEU}/images/foret-sol-{i // 1240}.webp', 82)

    # ---- racines qui ferment la porte (image à part, elles se retirent)
    G = Toile(260, 280); G.fenetre(0, 260); 
    for k, p in enumerate([[(40, 270), (62, 160), (40, 80), (70, 8)], [(90, 270), (72, 170), (110, 90), (92, 8)], [(120, 270), (146, 170), (122, 100), (160, 8)], [(205, 270), (170, 180), (192, 100), (170, 8)], [(24, 200), (100, 170), (160, 188), (226, 150)], [(24, 110), (100, 130), (170, 96), (226, 116)]]): G.root(p, 22, 12, 130 + k, BARK[:4])
    sauver(G.image(), f'{JEU}/images/foret-racines.webp', 84)

    # ---- ronces au fond des ravins (devant le chevalier)
    B = Toile(LARGEUR); rr = np.random.default_rng(8)
    for x0, x1 in ((930, 1260), (1690, 2650), (3580, 4650)):
        x = x0
        while x < x1 - 60:
            B.fenetre(x - 80, x + 260, 900); p = [(x, 1110), (x + rr.uniform(-50, 30), 1040), (x + rr.uniform(0, 90), 992 + rr.uniform(-22, 26)), (min(x1 + 30, x + rr.uniform(90, 170)), 1060)]
            m = B.new(); q = B.limb(m, p, 13, 4)
            for i in range(3, len(q) - 2, 4):
                t = q[i + 1] - q[i]; t = t / (np.linalg.norm(t) + 1e-6); n = np.array([-t[1], t[0]]) * (1 if i % 8 < 4 else -1); B.fill(m, [q[i] - t * 4, q[i] + n * 16 + t * 5, q[i] + t * 4])
            B.comp(['#2b3f3f', '#35343f', '#24343a', '#4a3a40'][rr.integers(0, 4)], B.warp(m, .25)); x += rr.uniform(34, 60)
    im = B.image()[920:]
    for i in range(0, LARGEUR, 3100): sauver(im[:, i:i + 3100], f'{JEU}/images/foret-ronces-{i // 3100}.webp', 80)

    # ---- collisions : grille de 4 unités, codée en longueurs alternées vide/plein par colonne
    g = cv2.resize(S, (LARGEUR // 4, 270), interpolation=cv2.INTER_AREA) > 127
    g = np.vstack([np.zeros((2, g.shape[1]), bool), g[:-2]])            # on marche dans la mousse, pas dessus
    cols = []
    for x in range(g.shape[1]):
        c = g[:, x]; k = np.flatnonzero(np.diff(c.astype(int))) + 1; cols.append(([0] if c[0] else []) + k.tolist())
    open(f'{JEU}/niveau1-sol.js', 'w').write('// Généré par outils/chevalier/niveau.py. Ne pas modifier à la main.\n// cols : pour chaque colonne de 4 unités, lignes où l\'on passe de vide à plein puis de plein à vide.\n'
        + 'export const SOL = ' + json.dumps(dict(largeur=LARGEUR, pas=4, cols=cols, ponts=ponts), separators=(',', ':')) + ';\n')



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


def decor():
    # ciel, immobile
    T = Toile(2600, s=.6); g = (T.YY / T.H)[..., None]; c = hx('#e6e3ae') * (1 - g) + hx('#b9d0b4') * g
    X, Y = T.XX / T.s, T.YY / T.s; u = np.exp(-(((X - 1500) / 760) ** 2 + ((Y - 300) / 420) ** 2))[..., None]
    c = c * (1 - u * .75) + hx('#f6ecb9') * u * .75 + T.noise(160, 20, 4)[..., None] * 26; p = np.full((T.H, T.W), 255, np.uint8)
    T.comp(T.strokes(c, p, T.noise(300, 21, 2) * 2.4 + .35, 9000, 95, 20, 5, 1), p); sauver(T.image(), f'{JEU}/images/foret-ciel.webp', 80)
    plans = []

    def sortir(nom, T, par):
        im = T.image(); W = im.shape[1]; n = math.ceil(W / 2000)
        for i in range(n): sauver(im[:, i * 2000:(i + 1) * 2000], f'{JEU}/images/foret-{nom}-{i}.webp', 78)
        plans.append(dict(nom=nom, n=n, s=T.s, par=par, w=2000))
    r = np.random.default_rng(31)
    def rang(b, pas):
        x, o = r.uniform(0, pas), []
        while x < b: o.append(x); x += pas * r.uniform(.6, 1.45)
        return o
    T = Toile(3500, s=.6); foret(T, [x for x in rang(3500, 210) if abs(x - 1650) > 330], 44, '#a9c3a4', '#a5c19c', 660, 31, 15, 30); colosse(T, 1650, 790, ['#64887f', '#76998d', '#8aac9b', '#a2bfa7'], 61, .95); T.fenetre(0, 3500); brume(T, '#dbe3bd', 380, 760, .55)
    sortir('loin', T, .2)
    T = Toile(4300, s=.7); foret(T, rang(4300, 520), 118, '#7fa596', '#7ea78c', 750, 37, 13, 36); T.fenetre(0, 4300); brume(T, '#c5d8b8', 480, 900, .5)
    sortir('moyen', T, .4)
    T = Toile(5100, s=.7); foret(T, rang(5100, 1150), 230, '#55857f', '#568674', 880, 47, 10, 44); T.fenetre(0, 5100); brume(T, '#a9c9b0', 640, 1060, .62)
    sortir('pres', T, .62)
    # premier plan sombre : feuillage en haut, herbes en bas
    T = Toile(8000, s=.5); m = T.new(); r = np.random.default_rng(77); x = -100
    while x < 8000:
        for _ in range(4): T.leaves(m, x + r.uniform(-160, 160), r.uniform(-30, 34), r.uniform(110, 220), r.uniform(26, 62), 120, 17, r)
        if r.random() < .5: T.limb(m, [(x, -30), (x + r.uniform(60, 160), 50), (x + r.uniform(220, 360), r.uniform(70, 130))], 30, 5)
        x += r.uniform(420, 900)
    x = 0
    while x < 8000: l = r.uniform(300, 620); T.blades(m, [(x, 1095), (x + l, 1095)], r.uniform(70, 105), r, .9, .2); x += l + r.uniform(200, 700)
    m = T.warp(m, .35); c = hx('#1c3036') + (T.noise(40, 201, 4, .6, 1.6) * 30)[..., None]; T.comp(T.strokes(c, m, T.noise(80, 202, 2) * 4 + 1.4, 40000, 20, 6, 6, 12), m)
    sortir('devant', T, 1.3)
    open(f'{JEU}/niveau1-plans.js', 'w').write('// Généré par outils/chevalier/niveau.py. Ne pas modifier à la main.\nexport const PLANS = ' + json.dumps(plans) + ';\n')


if __name__ == '__main__':
    if 'terrain' in quoi: terrain()
    if 'decor' in quoi: decor()

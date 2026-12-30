"""Niveau « La table du géant ». Usage : python3 niveau_table.py [terrain] [decor]"""
import sys
from atelier import *

HAUT = 850                                          # dessus de la table
CHENE = ['#2a1d26', '#4c302c', '#7a4c34', '#a87044', '#d4a062']
FER = ['#3c3a48', '#63616a', '#928c86', '#c4b79e']
PAPIER = ['#8d7358', '#c2a67a', '#e4cfa0', '#f3e6c2']
CIRE = ['#a8794f', '#d2a56a', '#efcf94', '#faeac0']
PEAU = ['#5a3a42', '#7d4f4a', '#a06a56', '#c18a68']
POIL = ['#3b2129', '#5c3431', '#7f4a35', '#a5673f']


# ---------- mobilier de la table
def plateau(T, x0, x1, seed, drap=None):
    """La table, bord à bord. `drap` : (couleur, couleur des bandes) pour une nappe qui pend."""
    T.fenetre(x0 - 60, x1 + 60, 790); r = np.random.default_rng(seed)
    m = T.warp(cv2.max(T.new(), poly(T, [(x0, HAUT - 8), (x1, HAUT - 10), (x1 + 6, 900), (x1 - 16, 960), (x1 + 2, 1020), (x1 - 14, 1100), (x0 + 12, 1100), (x0 - 6, 1010), (x0 + 14, 940), (x0 - 4, 890)], .3)), .1)
    T.dur(m); T.solid(m, CHENE, seed, ang=0, grain=(5, .5), bev=60, L=80, w=9)
    for yy in (948, 1030): trait(T, points_y(lambda x: yy + 4 * math.sin(x * .01), x0 + 14, x1 - 14, 80), 7, 7, '#2a1d26', dans=m)
    v = T.new()
    for _ in range(int((x1 - x0) / 24)): x, yy = r.uniform(x0 + 20, x1 - 200), r.uniform(880, 1070); l = r.uniform(40, 180); T.limb(v, [(x, yy), (x + l / 2, yy + r.normal(0, 3)), (x + l, yy)], 3, 1)
    T.comp('#3a2529', cv2.min(v, m), .55)
    if drap:
        f = lambda x: 968 + 22 * math.sin(x * .011 + seed) + 9 * math.sin(x * .037)
        n = T.warp(poly(T, [(x0 + 6, HAUT - 12), (x1 - 6, HAUT - 13)] + points_y(f, x0 + 4, x1 - 4, 26)[::-1], .3), .1)
        o = np.roll(n, 12, 0); T.comp('#1f1620', cv2.min(o, m), .5)
        c, _ = T.shade(n, tons(drap[0]), 30, seed=seed + 1, nz=.35, bias=.08); pli = np.sin((T.XX + T.ox) * .045 + T.noise(160, seed, 2) * 5) * np.clip((T.YY + T.oy - 880) / 60, 0, 1)
        c = c * (1 + .10 * pli[..., None]); T.comp(T.strokes(c, n, T.noise(90, seed) + 1.5, 30000, 34, 8, 6, seed), n); T.ink(n, '#2a1d26', 2.4, .7)
        for dy, w in ((-26, 11), (-46, 4)): trait(T, points_y(lambda x: f(x) + dy, x0 + 2, x1 - 2, 26), w, w, drap[1], .85, .3, n)
    return m


def ombre_sol(T, x, w, yy=HAUT + 4):
    T.fenetre(x - w * 1.3, x + w * 1.3, 780, 920); m = T.new(); cv2.ellipse(m, tuple(int(a) for a in T.px((x, yy))), (int(w), int(max(8, w * .07))), 0, 0, 360, 255, -1); T.comp('#1f1620', cv2.GaussianBlur(m, (0, 0), 5), .55 * 1.)


def livre(T, x, y, w, h, a, col, seed, solide=True, pages=PAPIER):
    """Livre couché : centre x, dessous y, incliné de a degrés."""
    T.fenetre(x - w / 2 - 80, x + w / 2 + 80, y - h - 70, y + 50); a = math.radians(a); R = np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]]); P = lambda q: [tuple(R @ np.array(z) + [x, y]) for z in q]; pal = tons(col)
    pg = poly(T, P([(-w / 2 + 16, -h + 9), (w / 2 - 6, -h + 9), (w / 2 - 6, -9), (-w / 2 + 16, -9)]), .2); T.solid(pg, pages, seed, ang=a, grain=(5, .3), bev=20, L=50, w=3)
    tout = pg
    for yy in (-h, -12): q = poly(T, P([(-w / 2, yy), (w / 2, yy), (w / 2, yy + 13), (-w / 2, yy + 13)]), .2); T.solid(q, pal, seed + 1, ang=a, bev=8, L=40, w=5); tout = cv2.max(tout, q)
    dos = T.blob(P([(-w / 2 - 12, -h / 2), (-w / 2 - 4, -h), (-w / 2 + 26, -h), (-w / 2 + 26, 0), (-w / 2 - 4, 0)]), .15); T.solid(dos, pal, seed + 2, bev=18, L=20, w=6)
    for u in (.3, .7): trait(T, P([(-w / 2 - 8, -h * u), (-w / 2 + 8, -h * u + 1), (-w / 2 + 26, -h * u)]), 6, 6, '#d3a85c')
    if solide: T.dur(cv2.morphologyEx(cv2.max(tout, dos), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)))


def livre_debout(T, x0, x1, h, col, seed, pente=0, solide=True, base=HAUT):
    T.fenetre(x0 - 60 - abs(pente), x1 + 60 + abs(pente), base - h - 60, base + 30); pal = tons(col); w = x1 - x0
    m = poly(T, [(x0 + pente, base - h + 5), (x0 + w * .3 + pente, base - h - 5), (x0 + w * .7 + pente, base - h - 5), (x1 + pente, base - h + 5), (x1, base), (x0, base)], .25); T.solid(m, pal, seed, ang=1.5, grain=(.5, 3), bev=w * .35, L=44, w=7)
    r = np.random.default_rng(seed)
    for u in (.12, .17, .80, .85): c = pente * (1 - u); trait(T, [(x0 + c * 1. + 3, base - h * (1 - u)), (x0 + w / 2 + c, base - h * (1 - u) + 6), (x1 + c - 3, base - h * (1 - u))], 5, 5, '#d3a85c', .9)
    if w > 60:                                       # titre doré illisible
        yy = base - h * .66
        while yy < base - h * .38: l = w * r.uniform(.2, .32); X = x0 + w / 2 + pente * (base - yy) / h; trait(T, [(X - l, yy), (X, yy + r.normal(0, 2)), (X + l, yy)], 5, 4, '#d3a85c', .8); yy += 17
    if solide: T.dur(m)


def baguette_bois(T, pts, w, seed, pal=CHENE, solide=None):
    """Tige horizontale ou inclinée : règle, crayon, allumette. solide='pont' ou 'dur'."""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; T.fenetre(min(xs) - 60, max(xs) + 60, min(ys) - 80, max(ys) + 80)
    m = grille(T, pts, w, pal, seed, math.atan2(pts[-1][1] - pts[0][1], pts[-1][0] - pts[0][0]))
    if solide == 'pont': T.pont(m, min(xs) + 6, max(xs) - 6)
    if solide == 'dur': T.dur(m)
    return m


def bougie(T, x, w, y, seed, feu=False, solide=True, base=HAUT, pal=CIRE):
    """Bougie de largeur w, dessus en y. Allumée : la flamme est animée par le jeu et brûle."""
    T.fenetre(x - w - 40, x + w + 40, y - 60, base + 30); h = base - y; r = np.random.default_rng(seed); d = w / 2
    m = T.blob([(x - d + 3, base + 2), (x - d - 3, y + h * .6), (x - d + 2, y + h * .3), (x - d - 2, y + 14), (x - d * .6, y), (x, y + 2), (x + d * .6, y - 2), (x + d + 2, y + 12), (x + d - 2, y + h * .35), (x + d + 4, y + h * .7), (x + d - 3, base + 2)], .25)
    for _ in range(int(3 + w / 40)): u = r.uniform(-.92, .92) * d; l = min(h * .8, r.uniform(40, 170)); T.limb(m, [(x + u, y + 14), (x + u * 1.05, y + 14 + l * .5), (x + u * 1.04, y + 14 + l)], w * .10, w * .18)
    if solide: T.dur(m)
    T.solid(m, pal, seed, ang=1.5, grain=(.6, 2.5), bev=w * .36, L=40, w=8, bias=.04)
    trait(T, [(x, y + 6), (x + 2, y - 12), (x - 2, y - 28)], 7, 5, '#2a1d26')
    if feu: T.obj('flamme', x, y - 14, t=round(w / 120, 2))


def assiette(T, x, y, w, seed, col='#b9b8ac'):
    T.fenetre(x - w / 2 - 60, x + w / 2 + 60, y - 60, y + 60)
    m = T.blob([(x - w / 2, y - 26), (x - w * .3, y - 20), (x, y - 18), (x + w * .3, y - 20), (x + w / 2, y - 26), (x + w * .36, y + 2), (x + w * .2, y + 10), (x - w * .2, y + 10), (x - w * .36, y + 2)], .15); T.solid(m, tons(col), seed, ang=0, bev=18, L=40, w=6)
    trait(T, [(x - w * .42, y - 14), (x, y - 5), (x + w * .42, y - 14)], 4, 4, '#4f6d86', .8, dans=m); T.dur(m); return m


def miettes(T, x0, x1, n, seed, y0=884, y1=930):
    r = np.random.default_rng(seed)
    for i in range(n): x, yy = r.uniform(x0, x1), r.uniform(y0, y1); T.fenetre(x - 40, x + 40, yy - 40, yy + 40); T.solid(disque(T, x, yy, r.uniform(5, 13), .3), ['#7a4c34', '#b98a55', '#e0b87c'], seed + i, bev=8, L=9, w=4)


def flaque(T, x0, x1, pal, seed, y=HAUT - 6):
    T.fenetre(x0 - 90, x1 + 90, 790, 1080); r = np.random.default_rng(seed)
    p = [(x0, y + 4), (x0 + 60, y - 5)] + [(x, y - 7 + r.normal(0, 2)) for x in np.arange(x0 + 140, x1 - 120, 90)] + [(x1 - 60, y - 5), (x1, y + 4), (x1 - 40, y + 36)]
    x = x1 - 90
    while x > x0 + 60: l = r.uniform(24, 150) if r.random() < .4 else r.uniform(16, 44); p.append((x, y + l)); x -= r.uniform(46, 90)
    m = T.blob(p + [(x0 + 30, y + 30)], .5); T.comp('#1f1620', np.roll(m, 7, 0), .4); T.solid(m, pal, seed, ang=.05, bev=16, L=50, w=7)


def verre_encre(T, x0, x1, y, seed):
    T.fenetre(x0 - 60, x1 + 60, y - 60, 880); w = x1 - x0; c = (x0 + x1) / 2
    m = T.blob([(x0 + 6, HAUT + 4), (x0 - 4, y + 90), (x0 + 24, y + 56), (c - w * .26, y + 44), (c - w * .28, y + 14), (c - w * .32, y), (c + w * .32, y), (c + w * .28, y + 14), (c + w * .26, y + 44), (x1 - 24, y + 56), (x1 + 4, y + 90), (x1 - 6, HAUT + 4)], .2)
    T.dur(m); T.solid(m, ['#1d2136', '#2d3a56', '#4a6276', '#86a19b'], seed, bev=44, L=34, w=8, bias=-.06); trait(T, [(x0 + 26, y + 96), (x0 + 22, 790), (x0 + 28, 826)], 12, 7, '#a9beb0', .7); et = poly(T, [(c - 52, y + 84), (c + 54, y + 82), (c + 52, y + 140), (c - 50, y + 142)], .3); T.solid(et, PAPIER, seed + 1, bev=10, L=20, w=4)


# ================= A. LA BIBLIOTHÈQUE
def A(T):
    # derrière : grands livres dans l'ombre, contre lesquels tout le reste ressort
    r = np.random.default_rng(3)
    for a, b in ((60, 760), (4160, 4560)):
        x = a
        while x < b: w = r.uniform(60, 120); h = r.uniform(300, 520); livre_debout(T, x, x + w - 6, h, r.choice(['#4a3440', '#3c4450', '#54452f', '#3f4636']), int(x), r.uniform(-8, 8), False); x += w
    T.fenetre(0, 5880); voile(T, '#33253a', 0, 1, .42, masque=(T.alpha[T.z] * 255))
    plateau(T, -30, 2680, 1); plateau(T, 2930, 5870, 2)
    T.obj('relais', 130); T.obj('dit', 330, t='Trois cristaux remontent la grande horloge, tout au bout de la table.', l=200)
    T.obj('casse', 620, sorte='caisse'); T.obj('casse', 730, sorte='tonneau')
    T.obj('dit', 560, t='Le géant dort. Casser, cogner, tomber de haut : tout bruit le réveille.', l=130)
    # livres couchés en escalier
    ombre_sol(T, 1350, 470); livre(T, 1350, HAUT + 4, 880, 92, 0, '#6b3a3f', 10); livre(T, 1400, 764, 620, 92, -.6, '#3e5a63', 20); livre(T, 1450, 676, 370, 86, .8, '#8a6a35', 30)
    T.pieces((1010, 690), (1180, 596), (1390, 520), (1450, 510), (1510, 520)); T.obj('ombre', 1440, 540, de=1310, a=1590)
    # livres debout
    ombre_sol(T, 2130, 230); livre_debout(T, 1950, 2036, 128, '#55603c', 40, -4); livre_debout(T, 2036, 2126, 250, '#7a3f3a', 41); livre_debout(T, 2126, 2226, 352, '#3e4f6b', 42, 3); livre_debout(T, 2226, 2316, 226, '#8a6a35', 43, 5); livre_debout(T, 2318, 2398, 110, '#5c4660', 44, 9)
    T.pieces((2080, 540), (2176, 440), (2270, 560)); T.obj('ombre', 2560, de=2440, a=2650); T.arc(2660, 2940, 730)
    # la tache d'encre et la plume
    T.obj('relais', 3010)
    flaque(T, 3190, 3700, ['#15182a', '#232a45', '#33405f', '#5d7288'], 50); T.obj('liquide', 3200, HAUT, x1=3690)
    verre_encre(T, 3780, 3990, 668, 51); ombre_sol(T, 3885, 120)
    T.fenetre(3020, 3960, 560, 880); q = [(3070, 836), (3220, 782), (3400, 742), (3600, 712), (3800, 672)]; m = T.new(); T.limb(m, q, 9, 15)
    b = T.new(); s = spline(q, 16, False)
    for i in range(3, len(s) - 14): t = min(1, i / 14) * min(1, (len(s) - 14 - i) / 10 + .3); T.limb(b, [tuple(s[i]), (s[i][0] - 34, s[i][1] - 16 * t), (s[i][0] - 66, s[i][1] - 20 * t)], 14, 3); T.limb(b, [tuple(s[i]), (s[i][0] - 30, s[i][1] + 30 * t), (s[i][0] - 58, s[i][1] + 52 * t)], 14, 3)
    b = T.warp(b, .3); T.solid(b, ['#4d5a66', '#7f8f92', '#b9c1b4', '#e6e3cd'], 52, ang=.5, bev=22, L=30, w=4); T.solid(m, PAPIER, 53, ang=-.2, bev=8, L=30, w=4); T.pont(cv2.max(m, b), 3075, 3790)
    T.pieces((3300, 690), (3440, 660), (3580, 640), (3885, 590))
    # la règle en pente
    baguette_bois(T, [(4060, 846), (4340, 744), (4630, 640)], 34, 60, ['#6b4b3e', '#a87044', '#d9ab68', '#edcf94'], 'pont'); T.fenetre(4000, 4700, 580, 900)
    for i in range(1, 27): x = 4066 + i * 21; y = 846 - (x - 4060) * .361; trait(T, [(x, y - 14), (x + 3, y - (2 if i % 5 else -6))], 3, 3, '#3a2529', .8, 0)
    T.pieces((4240, 830), (4310, 830), (4380, 830), (4220, 700), (4400, 640)); T.obj('ombre', 4500, 870, de=4200, a=4560)
    ombre_sol(T, 4870, 280); livre(T, 4870, HAUT + 4, 540, 106, 0, '#4f5b3a', 61); livre(T, 4850, 752, 450, 104, 0, '#7a3f3a', 62)
    T.obj('mobile', 5180, 600, sorte='bouton', w=120, dy=-250, t=5.5, fil=1); T.obj('dit', 4900, 650, t='Le bouton monte jusqu’à l’étagère.', l=130)
    # l'étagère au mur
    baguette_bois(T, [(5262, 330), (5520, 326), (5800, 332)], 34, 70, CHENE, 'pont')
    for x in (5330, 5720): T.fenetre(x - 60, x + 60, 300, 460); T.solid(T.blob([(x - 12, 344), (x + 14, 344), (x + 10, 400), (x - 6, 430)], .2), CHENE, int(x), bev=12, L=16, w=5)
    T.obj('cristal', 5660, 270, nom='bleu'); T.pieces((5330, 280), (5400, 270), (5470, 280)); T.obj('ombre', 5520, 330, de=5430, a=5580, pont=1)
    # le livre ouvert, posé comme une tente
    ombre_sol(T, 5470, 260); T.fenetre(5180, 5800, 600, 900); d = poly(T, [(5260, 850), (5480, 664), (5700, 850)], .2); T.comp('#231a26', d)
    m = T.new(); T.limb(m, [(5236, 850), (5360, 752), (5482, 652)], 15, 15); T.limb(m, [(5482, 652), (5604, 752), (5728, 850)], 15, 15); pg = T.new()
    for o in (18, 30, 42): T.limb(pg, [(5250 + o, 852), (5364 + o * .6, 760 + o * .3), (5482, 660 + o)], 6, 6); T.limb(pg, [(5482, 660 + o), (5600 - o * .6, 760 + o * .3), (5714 - o, 852)], 6, 6)
    T.solid(T.warp(pg, .2), PAPIER, 71, bev=5, L=20, w=3); m = T.warp(m, .2); T.solid(m, tons('#3e5a63'), 72, bev=8, L=24, w=6); T.pont(m, 5250, 5716)
    T.obj('ombre', 5480, 870, de=5400, a=5560, dort=1); T.pieces((5430, 830), (5480, 826), (5530, 830)); T.obj('casse', 5790, sorte='caisse2', coeur=1)
    T.teinte([(0, (.80, .88, 1.10)), (2600, (.90, .92, 1.02)), (5880, (1.02, .98, .94))])


# ================= B. LE REPAS
def B(T):
    N = ('#d9cdb0', '#a8493c')
    plateau(T, 6010, 8010, 101, N); plateau(T, 8270, 12400, 102, N)
    T.obj('relais', 6090); miettes(T, 6200, 7000, 14, 110); T.arc(5870, 6030, 740, 40, 3)
    # la miche
    ombre_sol(T, 6600, 330); T.fenetre(6220, 6980, 600, 900)
    m = T.blob([(6290, 852), (6272, 800), (6300, 752), (6380, 712), (6500, 688), (6640, 682), (6780, 700), (6880, 744), (6916, 800), (6900, 852)], .35); T.dur(m); T.solid(m, ['#6b3f2a', '#a3643a', '#cf9250', '#ecc583'], 111, bev=70, L=40, w=9)
    for x in (6410, 6530, 6650, 6770): q = T.new(); T.limb(q, [(x - 26, 712), (x + 6, 740), (x + 22, 786)], 20, 9); q = cv2.min(T.warp(q, .3), m); T.comp(T.strokes(hx('#ecd3a0') + T.noise(20, 5)[..., None] * 40, q, T.noise(40, 3) * 3, 60000, 14, 5, 7, 5), q, .9)
    T.obj('ombre', 6600, 660, de=6480, a=6780, genre='saute'); T.pieces((6460, 620), (6560, 604), (6660, 604), (6760, 620))
    # assiettes empilées
    ombre_sol(T, 7270, 260)
    for i, (dx, w) in enumerate(((0, 520), (10, 480), (-8, 440), (4, 400))): assiette(T, 7270 + dx, 842 - i * 32, w, 120 + i, ['#b9b8ac', '#a9b3ad'][i % 2])
    T.pieces((7180, 660), (7270, 650), (7360, 660)); T.obj('casse', 7000, sorte='tonneau')
    # la chope, et la fourchette pour y grimper
    ombre_sol(T, 7780, 180); T.fenetre(7560, 8060, 500, 900)
    an = T.blob([(7880, 650), (7950, 646), (7976, 700), (7960, 780), (7880, 800), (7880, 768), (7926, 752), (7936, 700), (7922, 678), (7880, 682)], .2); T.solid(an, FER, 130, bev=16, L=18, w=6)
    m = poly(T, [(7676, 596), (7886, 596), (7896, HAUT + 4), (7666, HAUT + 4)], .3); T.solid(m, CHENE, 131, ang=1.5, grain=(.4, 4), bev=80, L=50, w=7); T.dur(m)
    for x in (7718, 7760, 7802, 7842): trait(T, [(x, 604), (x + 1, 720), (x, 846)], 4, 4, '#2a1d26', .8)
    for yy in (632, 800): T.solid(poly(T, [(7664, yy), (7898, yy), (7899, yy + 26), (7663, yy + 26)], .2), FER, 132 + yy, bev=14, L=30, w=6)
    r = np.random.default_rng(5); mo = T.new(); T.leaves(mo, 7780, 588, 118, 24, 90, 26, r); mo = T.warp(mo, .4); T.solid(mo, ['#b9a07e', '#dcc9a2', '#f1e5c6', '#fbf5e2'], 135, bev=24, L=20, w=8)
    T.fenetre(7520, 7720, 480, 900); m = T.new(); X = 7612; T.limb(m, [(X + 2, 854), (X - 1, 780), (X, 700)], 28, 20); T.fill(m, spline([(X - 11, 716), (X - 44, 676), (X - 46, 650), (X + 46, 650), (X + 44, 676), (X + 11, 716)]))
    for q in (-39, -13, 13, 39): T.limb(m, [(X + q, 662), (X + q, 600), (X + q * .97, 540)], 14, 8)
    T.solid(T.warp(m, .2), FER, 136, ang=1.5, bev=13, L=26, w=6); T.obj('echelle', X, haut=596, bas=HAUT + 8, peinte=1)
    T.obj('dit', 7560, t='Une fourchette. Gardez Saut appuyé pour grimper.', l=70); T.obj('cle', 7790, 500); T.pieces((7720, 520), (7860, 520))
    # la baguette de pain au-dessus du vide
    T.fenetre(7900, 8380, 760, 930); m = T.blob([(7956, 846), (7976, 822), (8060, 812), (8140, 810), (8230, 812), (8300, 822), (8326, 848), (8290, 876), (8140, 890), (7990, 876)], .3); T.solid(m, ['#6b3f2a', '#a3643a', '#cf9250', '#ecc583'], 140, bev=36, L=36, w=8); T.pont(m, 7964, 8318)
    for x in range(8020, 8290, 52): trait(T, [(x - 14, 820), (x + 4, 840), (x + 14, 862)], 11, 5, '#ecd3a0', .8, .3, m)
    T.obj('ombre', 8140, 818, de=8040, a=8260, pont=1); T.pieces((8060, 740), (8140, 730), (8220, 740))
    # la soupe
    ombre_sol(T, 9400, 560); T.fenetre(8620, 10200, 640, 900)
    ar = T.blob([(8700, 700), (8760, 676), (9400, 664), (10040, 676), (10100, 700), (10040, 740), (9400, 760), (8760, 740)], .15); T.solid(ar, tons('#6f8791'), 150, ang=0, bev=20, L=50, w=6, bias=-.12)
    so = T.blob([(8752, 742), (8900, 730), (9400, 724), (9900, 730), (10048, 742), (10000, 800), (9400, 830), (8800, 800)], .15); aplat(T, so, '#c0703a', 151, 60, 70, ang=0, L=44, w=8); gr = np.random.default_rng(8); g = T.new()
    for _ in range(46): x = gr.uniform(8790, 10010); yy = gr.uniform(738, 762); cv2.ellipse(g, tuple(int(v) for v in T.px((x, yy))), (int(gr.uniform(5, 24)), int(gr.uniform(2, 5))), 0, 0, 360, 255, -1, cv2.LINE_AA)
    T.comp('#ecb05c', g, .7)
    m = T.blob([(8696, 690), (8740, 692), (8776, 748), (9000, 770), (9400, 776), (9800, 770), (10024, 748), (10060, 692), (10104, 690), (10080, 770), (9960, 836), (9820, 856), (8980, 856), (8840, 836), (8720, 770)], .15); T.dur(m); T.solid(m, tons('#8fa3a3'), 152, bev=70, L=60, w=9)
    for dy, w in ((22, 8), (38, 4)): trait(T, [(8740, 760 + dy), (9000, 786 + dy), (9400, 792 + dy), (9800, 786 + dy), (10060, 760 + dy)], w, w, '#3e5a78', .85, .2, m)
    T.obj('liquide', 8762, 752, x1=10038, fumee=1); T.obj('dit', 8460, t='La soupe brûle encore. Les croûtons flottent.', l=110)
    # la cuillère : rampe vers le bord du bol
    T.fenetre(8320, 8820, 620, 900); m = T.new(); T.limb(m, [(8470, 806), (8590, 742), (8730, 672)], 20, 16); T.fill(m, spline([(8330, 842), (8370, 812), (8440, 796), (8492, 794), (8500, 816), (8450, 844), (8380, 858)])); m = T.warp(m, .2); T.solid(m, FER + ['#e6dec6'], 153, ang=-.45, bev=12, L=30, w=6); T.pont(m, 8344, 8730)
    for x, dx, t, ph in ((8950, 100, 5, 0), (9330, 0, 3, 1), (9600, 110, 5.6, 2), (9890, 0, 3.4, 0)): T.obj('mobile', x, 742, sorte='crouton', w=124, dx=dx, dy=0 if dx else 12, t=t, ph=ph)
    T.arc(8800, 9100, 660, 40, 4); T.arc(9240, 9420, 640, 30, 3); T.arc(9520, 9860, 650, 50, 5); T.obj('ombre', 10380, de=10200, a=10480)
    # la gelée, puis le grand fromage
    T.obj('relais', 10200); T.obj('rebond', 10520, sorte='gelee')
    ombre_sol(T, 11180, 560); T.fenetre(10600, 11780, 440, 900)
    F = poly(T, [(10664, 858), (10654, 700), (10662, 548), (10760, 520), (10960, 532), (11240, 580), (11500, 640), (11680, 690), (11694, 858)], .4)
    trou = T.blob([(10640, 868), (10640, 700), (10700, 664), (10820, 650), (10980, 662), (11140, 648), (11310, 662), (11404, 720), (11410, 800), (11360, 868)], .35); trou[int(HAUT + 2 - T.oy):] = 0
    T.dur(cv2.subtract(F, trou)); T.solid(F, ['#a8692e', '#d29a40', '#ecc45e', '#f8e092'], 160, bev=60, L=40, w=9)
    inn = cv2.min(trou, F); c = hx('#5c3524') + (np.clip(1 - (T.XX + T.ox - 10660) / 300, 0, 1) * 70)[..., None] * np.array([1., .75, .4]) + T.noise(50, 72)[..., None] * 24; T.comp(T.strokes(c, inn, T.noise(90, 73, 2) * 3, 30000, 40, 12, 4, 3), inn); T.ink(inn, '#5c3a22', 4)
    for x, yy, z in ((10740, 600, 26), (10900, 590, 17), (11080, 610, 20), (11520, 730, 40), (11620, 800, 24), (11470, 820, 18), (11580, 690, 12)): q = disque(T, x, yy, z, .2); T.comp('#9c6330', q); T.ink(q, '#5c3a22', 3)
    T.obj('coffre', 11290, 800, de='rouge'); T.obj('ombre', 11000, 840, de=10900, a=11180, dort=1); T.obj('ombre', 11100, 840, de=10900, a=11200, dort=1); T.pieces((10800, 800), (10860, 800), (10920, 800))
    T.obj('ombre', 10980, 500, de=10780, a=11150, genre='saute'); T.pieces((10520, 560), (10520, 490), (10520, 420), (10760, 450), (10860, 440), (11300, 530), (11400, 550), (11500, 570))
    # le raisin
    ombre_sol(T, 12060, 250); r = np.random.default_rng(9); T.fenetre(11740, 12400, 520, 900); tot = T.new()
    trait(T, [(12030, 640), (12060, 590), (12120, 560)], 14, 10, '#6b4b3e')
    for i, (x, yy) in enumerate(((11950, 728), (12070, 720), (12190, 732), (12010, 668), (12130, 664), (11890, 794), (12010, 796), (12130, 798), (12250, 794))): m = disque(T, x, yy, 66, .2); T.solid(m, ['#2f2138', '#54345a', '#7f4f78', '#b98aa0'], 170 + i, bev=44, L=26, w=8); tot = cv2.max(tot, m)
    T.dur(tot); T.obj('coeur', 12070, 540); T.pieces((11950, 610), (12200, 610)); T.obj('casse', 12340, sorte='caisse')
    T.arc(12410, 12640, 740, 60, 4); T.teinte([(6000, (1.02, .98, .94)), (9400, (1.06, .98, .88)), (12500, (1.03, .97, .92))])


# ================= C. LES JEUX
def des(T, x, y, w, n, seed, col='#d8c9a4', a=0):
    """Dé dont le dessous est en y."""
    T.fenetre(x - w, x + w, y - w - 60, y + 50); q = w / 2; R = lambda u, v: (x + u * math.cos(a) - v * math.sin(a), y - q + u * math.sin(a) + v * math.cos(a)); z = q * .84
    m = T.blob([R(*p) for p in ((-q, -z), (-z, -q), (z, -q), (q, -z), (q, z), (z, q), (-z, q), (-q, z))], .1); T.dur(m); T.solid(m, tons(col), seed, bev=24, L=30, w=8)
    e = q * .52; pts = {1: [(0, 0)], 2: [(-e, -e), (e, e)], 3: [(-e, -e), (0, 0), (e, e)], 4: [(-e, -e), (e, e), (-e, e), (e, -e)], 5: [(-e, -e), (e, e), (-e, e), (e, -e), (0, 0)], 6: [(-e, -e), (e, e), (-e, e), (e, -e), (-e, 0), (e, 0)]}[n]
    for p in pts: X, Y = R(*p); T.comp('#7a2f35' if n == 1 else '#2a1d26', disque(T, X, Y, w * (.12 if n == 1 else .085), .15))


def piece_echecs(T, x, base, h, sorte, noir, seed, solide=True):
    """Pion, tour, fou ou dame : profil tourné. Le dessus est assez plat pour s'y poser."""
    k = h / 100; T.fenetre(x - 80 * k * .7 - 30, x + 80 * k * .7 + 30, base - h - 70, base + 30)
    prof = dict(pion=[(30, 0), (31, 9), (22, 15), (14, 26), (11, 46), (12, 60), (22, 65), (21, 70), (15, 73), (24, 80), (26, 90), (20, 98), (0, 100)],
                tour=[(30, 0), (31, 8), (24, 13), (18, 24), (16, 50), (17, 72), (26, 78), (28, 84), (28, 99), (0, 99)],
                fou=[(24, 0), (25, 6), (18, 10), (11, 20), (8, 46), (9, 60), (17, 64), (10, 68), (15, 78), (12, 88), (5, 95), (0, 100)],
                dame=[(24, 0), (25, 6), (18, 10), (11, 22), (8, 50), (9, 66), (17, 70), (12, 74), (19, 90), (10, 88), (4, 94), (0, 100)])[sorte]
    m = T.new(); g = [(x - a * k, base - b * k) for a, b in prof]; T.fill(m, g + [(2 * x - a, b) for a, b in g[::-1]])
    if sorte == 'tour':
        for u in (-11, 11): T.fill(m, [(x + (u - 5) * k, base - 105 * k), (x + (u + 5) * k, base - 105 * k), (x + (u + 5) * k, base - 93 * k), (x + (u - 5) * k, base - 93 * k)], 0) if not solide else None
    m = T.warp(m, .2); T.solid(m, ['#1f1a26', '#352a36', '#54424a', '#8a7068'] if noir else ['#8a6a48', '#bf9a68', '#e2c891', '#f6e9c0'], seed, bev=16 * k, L=26, w=7)
    if solide: T.dur(m)


def carte(T, a, b, w, seed, dos=True):
    """Tranche de carte à jouer, de a vers b, vue presque de profil."""
    a = np.array(a, float); b = np.array(b, float); u = (b - a) / np.linalg.norm(b - a); T.fenetre(min(a[0], b[0]) - 60, max(a[0], b[0]) + 60, min(a[1], b[1]) - 40, max(a[1], b[1]) + 40); o = np.array([w, -w * .12])
    m = poly(T, [a, b, b + o, a + o], .12); T.solid(m, ['#7f4a44', '#a8594d', '#c57f68'] if dos else ['#b9a07e', '#e4cfa0', '#f3e6c2', '#faf2da'], seed, ang=math.atan2(u[1], u[0]), bev=8, L=24, w=6)
    if dos: trait(T, [tuple(a + o * .5 + u * 14), tuple((a + b) / 2 + o * .5), tuple(b + o * .5 - u * 14)], 5, 5, '#ecd3a0', .7, .1)


def C(T):
    N = ('#4e6250', '#b59a55'); plateau(T, 12650, 16990, 201, N); plateau(T, 17510, 18800, 202, N)
    T.obj('relais', 12730); T.obj('dit', 12900, t='Quelqu’un a laissé une partie en cours.', l=100)
    for x, w in ((13030, 90), (13300, 95), (13580, 90)): ombre_sol(T, x, w)
    des(T, 13030, HAUT + 4, 146, 3, 210); des(T, 13300, HAUT + 4, 156, 5, 211, '#a8594d'); des(T, 13306, 700, 146, 1, 212, a=.05); des(T, 13580, HAUT + 4, 150, 6, 213, '#cdbf98', -.03)
    T.pieces((13030, 640), (13240, 480), (13306, 470), (13372, 480), (13580, 630)); T.obj('ombre', 13440, de=13400, a=13500); T.obj('ombre', 13740, de=13680, a=13790)
    # l'échiquier
    ombre_sol(T, 14620, 860); T.fenetre(13760, 15480, 740, 900); m = poly(T, [(13800, 792), (15440, 790), (15448, 858), (13792, 858)], .25); T.dur(m); T.solid(m, CHENE, 220, ang=0, grain=(5, .5), bev=30, L=60, w=8)
    for i in range(20): x = 13806 + i * 81.6; q = poly(T, [(x, 798), (x + 80, 798), (x + 78, 830), (x + 1, 830)], .15); T.comp(T.strokes(hx('#e2c891' if i % 2 else '#3a2a34') + T.noise(30, i)[..., None] * 30, q, T.noise(50, 2), 40000, 26, 7, 6, i), q)
    for x, h, s, n in ((14060, 330, 'dame', 1), (14560, 300, 'fou', 0), (15000, 350, 'dame', 0), (15300, 300, 'fou', 1)): piece_echecs(T, x, 800, h, s, n, int(x), False)
    T.fenetre(13760, 15480, 380, 800); voile(T, '#33253a', 0, 1, .45, masque=(T.alpha[T.z] * 255))
    piece_echecs(T, 13930, 802, 138, 'pion', 0, 230); piece_echecs(T, 14200, 802, 280, 'tour', 1, 231); piece_echecs(T, 14440, 802, 144, 'pion', 1, 232); piece_echecs(T, 15390, 802, 138, 'pion', 0, 233)
    T.pieces((13930, 600), (14070, 540), (14160, 440), (14200, 430), (14240, 440), (14440, 590)); T.obj('ombre', 14310, 760, de=14290, a=14360)
    T.obj('dit', 14600, t='Le roi des ombres ne tombe pas au premier coup.', l=110); T.obj('ombre', 14980, 760, de=14640, a=15260, genre='grosse', coeur=1)
    # le château de cartes
    T.obj('relais', 15620); E = 150
    for n, (a, b) in enumerate(((15800, 16840), (15970, 16670), (16140, 16500))):
        y = HAUT + 2 - n * E; k = round((b - a) / 170)
        for i in range(k): x = a + (b - a) * (i + .5) / k; carte(T, (x - 62, y - 2), (x - 2, y - E + 12), 22, 240 + i + n * 9); carte(T, (x + 44, y - 2), (x - 16, y - E + 12), 22, 260 + i + n * 9, False)
        T.fenetre(a - 60, b + 60, y - E - 40, y - E + 50); m = poly(T, [(a - 10, y - E), (b + 10, y - E), (b + 16, y - E + 13), (a - 16, y - E + 13)], .2); T.solid(m, ['#b9a07e', '#e4cfa0', '#f3e6c2', '#faf2da'], 280 + n, ang=0, bev=6, L=60, w=5); T.pont(m, a - 8, b + 8)
    T.obj('ombre', 16300, 680, de=15900, a=16760, pont=1); T.obj('ombre', 16320, 530, de=16020, a=16620, pont=1); T.obj('coeur', 16320, 330)
    T.pieces((15900, 830), (16060, 830), (16230, 830), (16400, 830), (15900, 650), (16740, 650), (16040, 500), (16600, 500), (16200, 350), (16440, 350)); T.obj('ombre', 16600, de=16300, a=16900, genre='saute')
    # les boutons suspendus
    T.obj('mobile', 17130, 790, sorte='bouton', w=120, dy=-150, t=4.6, fil=1); T.obj('mobile', 17370, 640, sorte='bouton', w=120, dy=150, t=4.6, fil=1); T.pieces((17130, 540), (17250, 500), (17370, 540))
    # les dominos au milieu du vin
    T.obj('relais', 17580); flaque(T, 17690, 18560, ['#3b1626', '#5e2234', '#863847', '#b8656a'], 290); T.obj('liquide', 17700, HAUT, x1=18550); T.obj('dit', 17640, t='Les dominos basculent dès qu’on s’arrête dessus.', l=80)
    for i, x in enumerate((17790, 17975, 18160, 18345, 18500)): T.obj('mobile', x, 736 - (i % 3) * 34, sorte='domino', w=84, cede=1)
    T.pieces(*[(x, 620 - (i % 3) * 34) for i, x in enumerate((17790, 17975, 18160, 18345))]); T.obj('casse', 18680, sorte='tonneau', coeur=1)
    T.arc(18800, 19000, 740, 50, 3); T.teinte([(12600, (1.03, .97, .92)), (16000, (.98, .94, .94)), (18900, (.86, .82, .90))])


# ================= D. LES CHANDELLES
def allumette(T, x0, x1, y, seed, brulee=False, solide='dur'):
    m = baguette_bois(T, [(x0, y), ((x0 + x1) / 2, y + 2), (x1, y)], 30, seed, ['#6b4b3e', '#a87044', '#d9ab68', '#edcf94'], solide); q = disque(T, x1 + 6, y, 25, .3, 21); T.solid(q, ['#1f1a26', '#352a36', '#54424a'] if brulee else ['#5e2230', '#963b3a', '#c5604a'], seed + 1, bev=14, L=14, w=5)
    if solide == 'dur': T.dur(q)


def D(T):
    plateau(T, 19000, 20890, 301); plateau(T, 21140, 22790, 302); plateau(T, 23060, 24960, 303)
    T.obj('sombre', 19260, x1=24150); T.obj('relais', 19070); T.obj('dit', 19280, t='Ici, seules les bougies éclairent. Les ombres aiment ça.', l=110)
    # derrière : grands cierges allumés
    for x, w, y in ((19980, 120, 420), (21480, 130, 380), (22640, 120, 460), (23230, 120, 430), (24330, 130, 400)): bougie(T, x, w, y, int(x), False, False); T.obj('flamme', x, y - 14, t=1.3, fond=1)
    # tas d'allumettes
    ombre_sol(T, 19640, 280)
    for x0, x1, y, s in ((19400, 19780, 836, 0), (19520, 19880, 835, 2), (19450, 19800, 806, 4), (19560, 19740, 778, 6)): allumette(T, x0, x1, y, 310 + s, s == 4)
    T.pieces((19600, 700), (19660, 690), (19720, 700)); T.obj('ombre', 19860, de=19780, a=20060, dort=1); T.obj('mite', 19700, 560, r=150)
    # bouts de bougies et cire qui tombe
    ombre_sol(T, 20320, 160); bougie(T, 20230, 130, 730, 320); bougie(T, 20390, 140, 640, 321); T.pieces((20230, 660), (20390, 560)); T.obj('lumiere', 20390, 640, r=150)
    baguette_bois(T, [(20420, 236), (20660, 224), (20900, 240)], 30, 325, FER)
    for i, x in enumerate((20540, 20680, 20820)): T.fenetre(x - 60, x + 60, 100, 330); bougie(T, x, 74, 110, 326 + i, False, False, 234); T.obj('flamme', x, 98, t=.7, fond=1); T.obj('goutte', x + 10, 250, p=2.4, ph=i * .8)
    T.obj('dit', 20470, t='La cire goutte. Attendez, puis passez.', l=70); T.arc(20880, 21150, 740, 60, 4)
    # la flaque de cire
    T.obj('relais', 21220); flaque(T, 21480, 22130, CIRE, 330); T.obj('liquide', 21490, HAUT, x1=22120, fumee=1)
    for x, w, y, s in ((21600, 110, 762, 331), (21800, 104, 700, 332), (22000, 110, 744, 333)): bougie(T, x, w, y, s)
    T.pieces((21600, 680), (21800, 610), (22000, 660)); T.obj('mite', 21900, 600, r=120)
    # la bobine
    ombre_sol(T, 22460, 180); T.fenetre(22240, 22680, 600, 900); fil = poly(T, [(22366, 690), (22554, 690), (22562, 820), (22358, 820)], .3); T.solid(fil, tons('#7a3f4a'), 340, ang=.08, grain=(4, .4), bev=30, L=50, w=4)
    for y0, y1 in ((656, 694), (816, 856)): m = T.blob([(22320, y0 + 10), (22340, y0), (22580, y0), (22600, y0 + 10), (22600, y1 - 8), (22580, y1), (22340, y1), (22320, y1 - 8)], .2); T.solid(m, CHENE, 341 + y0, ang=0, bev=16, L=40, w=6); fil = cv2.max(fil, m)
    T.dur(fil); T.fenetre(22180, 22340, 740, 880)
    for i, (x, y) in enumerate(((22258, 836), (22264, 806), (22256, 776))): m = disque(T, x, y, 52, .15, 18); T.solid(m, tons(['#6a7c86', '#a8493c', '#c9b070'][i]), 345 + i, bev=12, L=20, w=5); T.dur(m)
    T.obj('casse', 22460, 600, sorte='caisse2', coeur=1); T.pieces((22400, 570), (22520, 570)); T.obj('ombre', 22700, de=22640, a=22760, dort=1); T.arc(22790, 23060, 740, 70, 5)
    # l'escalier de cire et le cristal vert
    T.obj('relais', 23140); ombre_sol(T, 23720, 420)
    for x, w, y, s in ((23900, 150, 350, 354), (23740, 140, 470, 353), (23590, 140, 600, 352), (23440, 150, 726, 351), (24070, 150, 620, 355)): bougie(T, x, w, y, s)
    T.obj('lumiere', 23900, 330, r=170); T.obj('cristal', 23900, 290, nom='vert'); T.pieces((23440, 660), (23590, 530), (23740, 400), (24070, 540)); T.obj('mite', 23640, 330, r=130)
    T.obj('ombre', 23330, de=23240, a=23360, dort=1); T.obj('ombre', 24400, de=24220, a=24640, genre='saute'); T.obj('ombre', 24560, de=24300, a=24800); T.obj('casse', 24780, sorte='tonneau')
    miettes(T, 24300, 24900, 6, 360); T.arc(24960, 25190, 740, 60, 4)
    T.teinte([(19000, (.86, .82, .90)), (20000, (.94, .84, .80)), (23800, (.94, .84, .82)), (24960, (1.0, .92, .94))])


# ================= E. LE DORMEUR
def masse(T, p, pal, seed, bev, ang=None, k=.5, encre=.7):
    m = T.blob(p, k); c, a = T.shade(m, pal, bev, seed=seed, nz=.45, light=(-.7, -.5), grain=(.6, 1.6)); T.comp(T.strokes(c, m, a if ang is None else np.full((T.H, T.W), ang, np.float32) + T.noise(120, seed, 2) * 1.6, 34000, 44, 10, 7, seed), m); T.ink(m, '#2f1f2a', 3, encre, seed); return m


def E(T):
    plateau(T, 25200, 31260, 401); T.obj('relais', 25290); T.obj('calme', 25300, x1=30200)
    T.obj('dit', 25420, t='C’est sa main. Ici, le moindre bruit compte double.', l=110)
    # la main : doigts, dos, manchette
    ombre_sol(T, 26150, 640); T.fenetre(25500, 26900, 560, 900); M = PEAU + ['#d9a882']
    for i, (x, y, l) in enumerate(((25640, 756, 420), (25586, 788, 470), (25610, 818, 440), (25680, 842, 380))):    # les doigts, du plus loin au plus proche
        m = T.new(); T.limb(m, [(x + 18, y + 4), (x + l * .3, y - 12), (x + l * .6, y - 10), (x + l, y - 40 + i * 8)], 50, 74); cv2.circle(m, tuple(int(v) for v in T.px((x + 20, y + 4))), 25, 255, -1, cv2.LINE_AA); m = T.warp(m, .25)
        m[int(866 - T.oy):] = 0; T.dur(m); c, a = T.shade(m, M, 26, seed=410 + i, nz=.4, light=(-.3, -.95)); T.comp(T.strokes(c, m, a, 34000, 34, 8, 7, 410 + i), m); T.ink(m, '#2f1f2a', 3.4, .9, 410 + i)
        for u in (.40, .45, .72): trait(T, [(x + l * u, y - 28), (x + l * u + 7, y - 6), (x + l * u + 2, y + 10)], 5, 2, '#6b3f45', .7, dans=m)
        o = T.blob([(x - 4, y - 2), (x + 10, y - 15), (x + 44, y - 16), (x + 50, y - 2), (x + 26, y + 6)], .1); T.solid(cv2.min(o, m), ['#a06a56', '#d9a882', '#f0d2ae'], 415 + i, bev=12, L=14, w=5)
    m = masse(T, [(25930, 858), (25900, 770), (25960, 700), (26080, 668), (26240, 650), (26420, 628), (26640, 600), (26760, 600), (26760, 858)], M, 420, 90, .1, .4); T.dur(m)
    for p in ([(25990, 742), (26050, 716), (26110, 712)], [(26120, 712), (26180, 690), (26240, 690)], [(26280, 690), (26400, 664), (26560, 650)]): trait(T, p, 7, 3, '#6b3f45', .6, dans=m)
    T.pieces((25760, 660), (25860, 640), (26080, 590), (26220, 570), (26360, 555)); T.obj('ombre', 26300, 600, de=26150, a=26560); T.obj('dit', 25800, 760, t='S’il ouvre les yeux, ne bougez plus.', l=100)
    # la manche, longue colline de laine
    ombre_sol(T, 27560, 900); T.fenetre(26580, 28560, 500, 900); LAINE = ['#2f3350', '#454b69', '#666b80', '#98998f']
    m = T.blob([(26740, 860), (26730, 640), (26760, 572), (26900, 566), (27060, 610), (27240, 560), (27420, 590), (27600, 640), (27800, 600), (27980, 650), (28160, 700), (28330, 760), (28440, 846), (28420, 866)], .6); T.dur(m); T.solid(m, LAINE, 430, ang=.5, bev=110, L=40, w=9)
    l = T.new()
    for x, a in ((26960, 60), (27130, -70), (27330, 50), (27520, 70), (27700, -60), (27900, 60), (28080, 40)): T.limb(l, [(x, 600), (x + a * .6, 700), (x + a, 830)], 13, 4)
    T.comp('#22253c', cv2.min(T.warp(l, .8), m), .55); man = T.blob([(26660, 862), (26640, 640), (26670, 560), (26760, 556), (26790, 640), (26780, 862)], .3); T.dur(man); T.solid(man, tons('#a8493c'), 431, bev=40, L=30, w=9)
    bt = disque(T, 26724, 760, 24, .1); T.solid(bt, ['#8a5f2e', '#c4934a', '#ecca7c'], 432, bev=12, L=12, w=5)
    T.obj('ombre', 27080, 560, de=26950, a=27240, genre='saute'); T.obj('ombre', 27620, 580, de=27440, a=27860); T.obj('mite', 27500, 420, r=170)
    T.pieces((26900, 480), (27000, 500), (27240, 470), (27420, 500), (27600, 550), (27800, 510), (28000, 560)); T.obj('casse', 27800, 560, sorte='caisse', coeur=1)
    # le visage endormi, derrière
    T.fenetre(28380, 30240, 60, 900)
    masse(T, [(28560, 860), (28500, 640), (28600, 330), (28900, 150), (29250, 110), (29620, 170), (29900, 360), (30060, 620), (30080, 860)], POIL, 440, 160, 1.0)
    masse(T, [(28700, 860), (28640, 640), (28700, 420), (28900, 290), (29160, 250), (29430, 280), (29640, 400), (29740, 600), (29720, 860)], ['#6b4348', '#96604f', '#bd8061', '#dba47c'], 441, 170, k=.4)
    masse(T, [(29720, 600), (29770, 540), (29840, 560), (29860, 660), (29800, 730), (29736, 700)], PEAU, 442, 40, k=.3)
    masse(T, [(29090, 640), (29050, 570), (29080, 480), (29160, 430), (29250, 470), (29290, 570), (29250, 650), (29170, 672)], ['#7d4f4a', '#a8705a', '#cb9470', '#e6b88a'], 443, 80, k=.3)
    for x in (28900, 29440):
        trait(T, [(x - 100, 470), (x, 512), (x + 100, 474)], 17, 10, '#38242e'); trait(T, [(x - 70, 500), (x, 540), (x + 70, 504)], 6, 4, '#38242e', .5)
        masse(T, [(x - 130, 410), (x - 60, 360), (x + 60, 352), (x + 130, 396), (x + 50, 404), (x - 50, 416)], POIL + ['#c08650'], int(x), 26, .1, k=.4)
    for p in ([(28640, 860), (28630, 640), (28680, 520), (28740, 560), (28790, 680), (28900, 740), (29170, 720), (29170, 860)], [(29170, 860), (29170, 720), (29450, 740), (29600, 680), (29660, 560), (29730, 510), (29760, 640), (29750, 860)]): masse(T, p, POIL + ['#b8784a'], int(p[1][0]), 70, 1.3, .7, .5)
    m = T.blob([(29060, 712), (29170, 704), (29280, 712), (29240, 744), (29170, 752), (29100, 744)], .2); T.comp('#38202a', m)
    T.obj('visage', 29170, 500, ecart=270); T.fenetre(28380, 30240, 60, 846)
    voile(T, '#5a3a4e', 0, 1, .22, masque=T.alpha[T.z] * 255); T.fenetre(28380, 30240, 560, 900)
    # la barbe : des boucles où l'on marche ; la moustache : un pont
    T.obj('relais', 28500); BARBE = POIL + ['#c08650']
    m = masse(T, [(28640, 860), (28660, 800), (28780, 752), (28900, 770), (29010, 730), (29150, 750), (29290, 716), (29420, 752), (29540, 730), (29660, 770), (29760, 800), (29800, 860)], BARBE, 450, 60, 1.3, .7); T.dur(m)
    l = T.new(); r = np.random.default_rng(4)
    for _ in range(60): x = r.uniform(28700, 29740); y = r.uniform(760, 840); T.limb(l, [(x, y), (x + r.normal(0, 14), y + 26), (x + r.normal(14, 20), y + 56)], 5, 2)
    T.comp('#3b2129', cv2.min(l, m), .6)
    m = masse(T, [(28830, 660), (28900, 622), (29040, 628), (29160, 646), (29290, 628), (29430, 620), (29510, 656), (29400, 700), (29260, 690), (29170, 706), (29060, 692), (28930, 700)], BARBE, 451, 34, .1, .4); T.pont(m, 28850, 29490)
    T.obj('souffle', 28640, 420, x1=29720, y1=HAUT, t=5.2); T.obj('dit', 28640, t='Son souffle vous tire, puis vous repousse.', l=90)
    T.pieces((28900, 560), (29000, 560), (29330, 560), (29430, 560), (28780, 690), (29010, 680), (29540, 680)); T.obj('ombre', 29150, 700, de=28950, a=29420); T.obj('ombre', 29330, 600, de=29000, a=29450, pont=1); T.obj('coeur', 29170, 380)
    # l'horloge
    T.obj('relais', 30060); ombre_sol(T, 30600, 330); T.fenetre(30240, 30960, 60, 900)
    m = T.blob([(30330, 858), (30334, 640), (30322, 400), (30380, 230), (30480, 150), (30600, 122), (30720, 150), (30820, 230), (30878, 400), (30866, 640), (30870, 858)], .15); T.solid(m, CHENE, 460, ang=1.5, grain=(.5, 3), bev=70, L=50, w=8)
    for y, w in ((596, 620), (846, 640)): q = poly(T, [(30600 - w / 2, y - 18), (30600 + w / 2, y - 18), (30600 + w / 2 + 12, y + 14), (30600 - w / 2 - 12, y + 14)], .2); T.solid(q, CHENE[1:], 461 + y, ang=0, bev=14, L=50, w=6)
    q = disque(T, 30600, 380, 186, .15); T.solid(q, ['#8a5f2e', '#c4934a', '#ecca7c'], 470, bev=22, L=26, w=6); q = disque(T, 30600, 380, 158, .1); T.solid(q, ['#d2bd8e', '#eadcb0', '#f5ecca'], 471, bev=60, L=30, w=8)
    for i in range(12): a = i * math.pi / 6; u = np.array([math.sin(a), -math.cos(a)]); p = np.array([30600, 380]); g = i % 3 == 0; trait(T, [tuple(p + u * 138), tuple(p + u * 126), tuple(p + u * (104 if g else 116))], 13 if g else 7, 11 if g else 6, '#2a1d26', 1, .1)
    q = T.blob([(30524, 858), (30522, 700), (30560, 650), (30600, 638), (30640, 650), (30678, 700), (30676, 858)], .15); T.comp(T.strokes(hx('#1f1620') + T.noise(40, 3)[..., None] * 12, q, T.noise(50, 2) + 1.5, 30000, 40, 8, 4, 3), q); T.ink(q, '#6b4b3e', 9, .9)
    for x in (30420, 30600, 30780):
        y = 612 if x == 30600 else 690
        for z, cn in ((1, '#1d1620'), (.7, '#352a36')): q = T.new(); T.fill(q, spline([(x, y - 34 * z), (x + 20 * z, y - 10 * z), (x + 17 * z, y + 18 * z), (x, y + 34 * z), (x - 17 * z, y + 18 * z), (x - 20 * z, y - 10 * z)], 10)); T.comp(cn, T.warp(q, .1), .95)
    T.obj('porte', 30600, 850, bloque=30462, approche=30290, pose=[[30420, 722], [30600, 645], [30780, 722]], t=.72)
    T.teinte([(25200, (1.0, .92, .94)), (28000, (1.08, .97, .90)), (31200, (1.14, 1.02, .88))])


# ================= LE DÉCOR : la pièce, le bout de la table, l'avant-plan
def fenetre_piece(T, x, y, w, h, nuit, seed):
    T.fenetre(x - 80, x + w + 80, y - 60, y + h + 80); f = poly(T, [(x, y), (x + w, y - 6), (x + w + 4, y + h), (x - 4, y + h + 4)], .5); g = np.clip(((T.YY + T.oy) / T.s - y) / h, 0, 1)[..., None]
    a, b, c, d = (('#26375c', '#5f7a94', '#2f4763', '#efe3b8') if nuit else ('#7f8fae', '#f0b98a', '#6d6684', '#fbe6b0')); aplat(T, f, hx(a) * (1 - g) + hx(b) * g, seed, 26, ang=.1, L=60, w=14)
    aplat(T, cv2.min(disque(T, x + w * .3, y + h * (.26 if nuit else .70), 52, .2), f), d, seed + 1, 14, L=20, w=8)
    m = T.new(); T.fill(m, [(x - 20, y + h * .82), (x + w * .2, y + h * .68), (x + w * .42, y + h * .80), (x + w * .68, y + h * .62), (x + w + 20, y + h * .82), (x + w + 20, y + h + 10), (x - 20, y + h + 10)]); aplat(T, cv2.min(T.warp(m, .7), f), c, seed + 2, 20)
    if nuit:
        st = T.new(); r = np.random.default_rng(6)
        for _ in range(24): X, Y = r.uniform(x + 20, x + w - 20), r.uniform(y + 20, y + h * .6); T.fill(st, [(X, Y - 5), (X + 3, Y), (X, Y + 5), (X - 3, Y)])
        T.comp('#efe3b8', cv2.min(st, f), .8)
    for a, b, e in (((x - 10, y), (x + w + 10, y - 8), 34), ((x - 14, y + h + 6), (x + w + 14, y + h + 2), 42), ((x, y - 10), (x - 4, y + h + 12), 34), ((x + w, y - 10), (x + w + 4, y + h + 8), 34), ((x + w / 2, y), (x + w / 2 + 2, y + h), 20), ((x, y + h * .48), (x + w, y + h * .47), 20)): poutre(T, a, b, e, seed + int(a[0]), CHENE)


def bouteille(T, x, base, h, w, col, seed):
    T.fenetre(x - w, x + w, base - h - 40, base + 30); m = T.blob([(x - w / 2, base), (x - w / 2 - 3, base - h * .5), (x - w * .36, base - h * .66), (x - w * .15, base - h * .74), (x - w * .14, base - h), (x + w * .14, base - h), (x + w * .15, base - h * .74), (x + w * .36, base - h * .66), (x + w / 2 + 3, base - h * .5), (x + w / 2, base)], .3); T.solid(m, tons(col), seed, bev=w * .4, L=36, w=8, bias=-.05)


def decor():
    dos = f'{JEU}/images/table'; os.makedirs(dos, exist_ok=True); plans = []
    def sortir(nom, T, par, q=76, **k):
        im = T.image(); n = math.ceil(im.shape[1] / 2000)
        for i in range(n): sauver(im[:, i * 2000:(i + 1) * 2000], f'{dos}/{nom}-{i}.webp', q)
        plans.append(dict(nom=nom, n=n, s=T.s, par=par, w=2000, **k))
    # --- le mur du fond, de la nuit à l'aube
    L = 6500; T = Toile(L, s=.5); p = np.full((T.H, T.W), 255, np.uint8); X, Y = T.XX / T.s, T.YY / T.s
    X0 = [0, 900, 2500, 3300, 4400, 5400, 6500]; ton = [('#5d4350', '#2c2236'), ('#7d4b40', '#2f2233'), ('#9a5a3c', '#33232e'), ('#7d4b40', '#2f2233'), ('#5f4152', '#2b2138'), ('#a8705c', '#4a3246'), ('#b98468', '#553a4a')]
    clair, fonce = (np.dstack([np.interp(X, X0, [hx(t[i])[k] for t in ton]) for k in range(3)]) for i in (0, 1))
    d = np.clip(np.hypot(((X + 480) % 1500 - 750) / 900, (Y - 420) / 640), 0, 1)[..., None]; c = clair * (1 - d) + fonce * d + (T.noise(140, 901, 4) * 30)[..., None]; T.comp(T.strokes(c, p, T.noise(90, 903, 2) * 4, 12000, 80, 17, 7, 901), p)
    fenetre_piece(T, 250, 70, 470, 500, True, 910)
    poutre(T, (1200, 330), (2000, 326), 30, 920, CHENE); poutre(T, (1240, 600), (1960, 604), 30, 921, CHENE); r = np.random.default_rng(3)      # rayonnages
    for y0, x1 in ((318, 1980), (590, 1940)):
        x = 1230
        while x < x1 - 60:
            w = r.uniform(34, 70); h = r.uniform(130, 220)
            if r.random() < .2: bouteille(T, x + 40, y0, h, 70, r.choice(['#4a5a4e', '#6a4a4a', '#4a5468']), int(x)); x += 92
            else: livre_debout(T, x, x + w - 4, h, r.choice(['#5a3a40', '#46505a', '#66532f', '#4a5238', '#54405a']), int(x), r.uniform(-4, 4), False, y0); x += w
    # l'âtre
    T.fenetre(2150, 3150, 0, 1080); m = poly(T, [(2260, 1090), (2270, 420), (2200, 400), (2210, 330), (3010, 326), (3020, 396), (2950, 420), (2960, 1090)], .6); T.solid(m, ['#33272f', '#54424a', '#76605c', '#94806f'], 930, bev=80, L=44, w=12)
    q = T.blob([(2370, 1090), (2380, 620), (2460, 520), (2610, 490), (2760, 520), (2840, 620), (2850, 1090)], .4); T.comp(T.strokes(hx('#1f1620') + T.noise(40, 3)[..., None] * 18, q, T.noise(60, 4) * 3, 30000, 40, 10, 5, 5), q); T.ink(q, '#231a26', 6)
    lueur(T, 2610, 830, 520, '#d9743a', .62); 
    for x, h, e in ((2470, 130, -14), (2750, 150, 16), (2540, 230, -10), (2690, 210, 12), (2612, 300, 4)):
        for z, cn in ((1., '#c9562c'), (.66, '#e58a3c'), (.36, '#f3c469')): T.comp(cn, cv2.min(T.blob([(x + u * z * h / 150, 884 + v * z * h / 150) for u, v in ((0, 0), (-44, -20), (-46, -60), (-16 + e, -104), (e, -150), (18 + e, -96), (48, -56), (40, -18))], .5), q), .9)
    for i, (a, b2) in enumerate((((2440, 892), (2700, 872)), ((2530, 876), (2790, 896)))): poutre(T, a, b2, 34, 935 + i, ['#1f1620', '#352a36', '#5c3a34'])
    for i, (x, w) in enumerate(((2310, 80), (2520, 60), (2700, 90), (2890, 70))): bouteille(T, x, 326, 150 + 30 * (i % 3), w, ['#5a6a5e', '#7a4a4a', '#66532f', '#4a5468'][i], 940 + i)
    # casseroles, ail et portrait
    T.fenetre(3200, 4000, 60, 520); poutre(T, (3260, 120), (3900, 116), 22, 950, FER)
    for i, x in enumerate((3330, 3500, 3680, 3840)):
        T.fenetre(x - 120, x + 120, 100, 480); trait(T, [(x, 120), (x + 2, 190), (x, 250)], 14, 16, '#54424a')
        if i % 2: m = T.new(); [cv2.circle(m, tuple(int(v) for v in T.px((x + dx, 230 + k * 34))), int(20 * T.s), 255, -1) for k in range(6) for dx in (-16, 16)]; T.solid(T.warp(m, .3), ['#8d7a68', '#b9a88c', '#d8cba8'], 951 + i, bev=14, L=16, w=5)
        else: m = T.blob([(x - 80, 250), (x + 80, 250), (x + 74, 330), (x + 40, 360), (x - 40, 360), (x - 74, 330)], .3); T.solid(m, ['#4a2f30', '#7a4a38', '#a86c48', '#cf9a68'], 951 + i, bev=40, L=30, w=9)
    T.fenetre(4080, 4620, 60, 660); m = T.blob([(4350, 120), (4500, 190), (4540, 360), (4490, 540), (4350, 610), (4210, 540), (4160, 360), (4200, 190)], .3); T.solid(m, ['#6b4a2c', '#96703c', '#c49a54'], 960, bev=26, L=30, w=8); q = T.blob([(4350, 165), (4465, 225), (4495, 360), (4455, 505), (4350, 560), (4245, 505), (4205, 360), (4235, 225)], .3); aplat(T, q, '#4a4a56', 961, 30)
    for pt, col, k in (([(4270, 560), (4290, 400), (4350, 360), (4410, 400), (4430, 560)], '#6a5468', 962), ([(4300, 400), (4300, 290), (4350, 250), (4400, 290), (4400, 400), (4350, 430)], '#b08064', 963), ([(4290, 290), (4310, 220), (4390, 220), (4412, 290), (4350, 262)], '#c9c0ae', 964)): aplat(T, cv2.min(T.blob(pt, .4), q), col, k, 30, L=20, w=7)
    for x in (4326, 4376): trait(T, [(x - 11, 326), (x, 332), (x + 11, 326)], 5, 4, '#38242e')
    trait(T, [(4322, 384), (4350, 394), (4380, 382)], 5, 3, '#7a4a44'); trait(T, [(4350, 336), (4358, 358), (4348, 362)], 5, 3, '#8a5a4c')
    fenetre_piece(T, 5080, 60, 520, 540, False, 970); T.fenetre(4700, 6100, 0, 1080); lueur(T, 5250, 420, 700, '#f6cf94', .4)
    T.fenetre(0, L); voile(T, '#231a2c', 640, 1080, .8); sortir('fond', T, .12)
    # --- le bout de la table : vaisselle et flacons dans la pénombre
    L = 13700; T = Toile(L, s=.5); r = np.random.default_rng(12); x = 60; B = 846
    while x < L - 200:
        k = r.integers(0, 6); col = r.choice(['#4d3a4a', '#463c52', '#55403f', '#43434f'])
        if k < 2: h = r.uniform(300, 520); w = r.uniform(100, 160); bouteille(T, x + 90, B, h, w, col, int(x)); x += 210
        elif k == 2: w = r.uniform(220, 330); T.fenetre(x - 40, x + w + 60, 560, 880); m = T.blob([(x, 690), (x + w, 690), (x + w * .92, 790), (x + w * .72, B), (x + w * .28, B), (x + w * .08, 790)], .4); T.solid(m, tons(col), int(x), bev=70, L=40, w=10); x += w + 70
        elif k == 3: h = r.uniform(220, 380); bougie(T, x + 60, 90, B - h, int(x), False, False, B, tons('#6a5058')); x += 170
        elif k == 4:
            y = B
            for i in range(r.integers(2, 5)): h = r.uniform(50, 74); w = r.uniform(300, 380) - i * 26; livre(T, x + 190, y, w, h, 0, r.choice(['#4a3440', '#3f4452', '#544536', '#404a3e']), int(x) + i, False, ['#4a3a44', '#6a5454', '#7d6660']); y -= h
            x += 440
        else: w = r.uniform(170, 210); T.fenetre(x - 60, x + w + 90, 520, 880); m = T.new(); T.limb(m, [(x + w * .8, 640), (x + w + 60, 650), (x + w + 60, 760), (x + w * .8, 780)], 22, 22); T.fill(m, [(x + 6, 590), (x + w - 6, 590), (x + w, B), (x, B)]); T.solid(T.warp(m, .4), tons(col), int(x), bev=60, L=40, w=10); x += w + 130
        x += r.uniform(30, 420)
    T.fenetre(0, L); a = T.alpha.copy(); voile(T, '#4a3140', 0, 1, .42, masque=a * 255); m = T.new(); T.fill(m, [(-10, B - 6), (L + 10, B - 6), (L + 10, 1100), (-10, 1100)]); m = T.warp(m, .5); g = np.clip((T.YY / T.s - 850) / 130, 0, 1)[..., None]
    c = hx('#4a3038') * (1 - g) + hx('#1b1420') * g; T.comp(T.strokes(c + T.noise(60, 5, 3, 5, .5)[..., None] * 26, m, T.noise(200, 7) * .3, 20000, 80, 10, 5, 7), m); sortir('moyen', T, .35, 72)
    # --- tout devant, à contre-jour : des choses restées au bord
    L = 8000; T = Toile(L, s=.5); m = T.new(); r = np.random.default_rng(21)
    for x, k in ((500, 0), (1500, 1), (2350, 2), (3300, 3), (4300, 0), (5200, 2), (6200, 1), (7200, 3)):
        if k == 0: T.fill(m, spline([(x - 90, 1100), (x - 110, 1020), (x - 60, 965), (x, 976), (x + 60, 962), (x + 112, 1020), (x + 90, 1100)])); T.limb(m, [(x, 980), (x + 10, 950), (x + 30, 930)], 9, 6)
        if k == 1: T.limb(m, [(x - 340, 1096), (x, 1052), (x + 230, 1030)], 24, 20); T.fill(m, spline([(x + 210, 1026), (x + 290, 996), (x + 390, 1004), (x + 420, 1034), (x + 380, 1062), (x + 280, 1052)]))
        if k == 2: [cv2.circle(m, tuple(int(v) for v in T.px((x + dx, 1068 - dy))), int(46 * T.s), 255, -1, cv2.LINE_AA) for dx, dy in ((-80, 0), (0, 0), (80, 0), (-40, 60), (42, 58))]
        if k == 3: T.fill(m, [(x - 200, 1100), (x - 196, 1006), (x + 190, 996), (x + 196, 1100)])
    m = T.warp(m, .3); c = hx('#221826') + (T.noise(40, 201, 4, .6, 1.6) * 26)[..., None]; T.comp(T.strokes(c, m, T.noise(80, 202, 2) * 4, 40000, 24, 7, 6, 12), m); sortir('devant', T, 1.3, 70, tour=8000)
    # --- la tête du géant qui se lève derrière la table
    T = Toile(1100, 860, .8); T.fenetre(0, 1100)
    masse(T, [(110, 870), (70, 620), (130, 320), (300, 130), (550, 60), (800, 130), (970, 320), (1030, 620), (990, 870)], POIL, 980, 130, 1.4)
    masse(T, [(250, 870), (210, 620), (250, 380), (380, 260), (550, 230), (720, 260), (850, 380), (890, 620), (850, 870)], ['#6b4348', '#96604f', '#bd8061', '#dba47c'], 981, 150, k=.4)
    for p in ([(180, 520), (120, 470), (90, 540), (110, 640), (180, 650)], [(920, 520), (980, 470), (1010, 540), (990, 640), (920, 650)]): masse(T, p, PEAU, int(p[0][0]), 36, k=.3)
    masse(T, [(240, 870), (220, 700), (300, 660), (420, 700), (550, 690), (680, 700), (800, 660), (880, 700), (860, 870)], POIL + ['#b8784a'], 983, 70, 1.3, .7)
    masse(T, [(470, 640), (440, 580), (480, 480), (550, 440), (620, 480), (660, 580), (630, 640), (550, 664)], ['#7d4f4a', '#a8705a', '#cb9470', '#e6b88a'], 984, 80, k=.3)
    masse(T, [(270, 700), (330, 656), (450, 652), (550, 672), (650, 652), (770, 656), (830, 700), (740, 736), (550, 716), (360, 736)], POIL + ['#c08650'], 985, 34, .1, .4)
    for x in (375, 725): trait(T, [(x - 84, 490), (x, 520), (x + 84, 490)], 15, 10, '#38242e'); masse(T, [(x - 120, 420), (x - 60, 372), (x + 60, 366), (x + 120, 404), (x + 50, 414), (x - 50, 426)], POIL + ['#c08650'], int(x), 26, .1, k=.4)
    sauver(T.image(), f'{dos}/geant.webp', 80)
    open(f'{JEU}/niveaux/table-plans.js', 'w').write('// Généré par outils/chevalier/niveau_table.py. Ne pas modifier à la main.\nexport default ' + json.dumps(plans) + ';\n')


TRONCONS = [(A, 0, 5890), (B, 5890, 12500), (C, 12500, 18900), (D, 18900, 25080), (E, 25080, 31240)]
TRONCONS = [(f, a // 4 * 4, b // 4 * 4) for f, a, b in TRONCONS]

if __name__ == '__main__':
    quoi = sys.argv[1:] or ['terrain', 'decor']
    if 'terrain' in quoi: niveau('table', TRONCONS)
    if 'decor' in quoi: decor()

"""Images animées et objets : découpe la planche en pièces, compose les poses, repeint.
Sortie : images/chevalier.webp, images/objets.webp et sprites.js (positions)."""
import json, math, os
import cv2
import numpy as np
from gouache import Toile, hx, lire, repeindre, sauver, spline

ICI = os.path.dirname(os.path.abspath(__file__))
JEU = os.path.join(ICI, '..', '..', 'chevalier')
P = lambda n: lire(os.path.join(ICI, 'planche', n + '.png'))
D = 1.25                      # densité des images par rapport aux unités du monde
F = 196 / 773 * D             # échelle du chevalier (196 unités de haut debout)
CW, CH, AX, AY = 330, 330, 165, 306   # cellule et point d'appui, en pixels


def rot(cx, cy, deg, tx=0, ty=0, s=1.):
    """Matrice : tourne autour de (cx, cy) puis amène ce point en (tx, ty)."""
    a = math.radians(deg); c, n = math.cos(a) * s, math.sin(a) * s
    return np.float32([[c, -n, tx - c * cx + n * cy], [n, c, ty - n * cx - c * cy]])


def poser(dst, im, M):
    p = im.astype(np.float32); p[..., :3] *= p[..., 3:] / 255
    w = cv2.warpAffine(p, M, (dst.shape[1], dst.shape[0]), flags=cv2.INTER_LINEAR)
    a = w[..., 3:] / 255
    dst[:] = dst * (1 - a) + w


def fini(t):
    a = np.maximum(t[..., 3:], 1) / 255
    return np.dstack([np.clip(t[..., :3] / a, 0, 255), t[..., 3]]).astype(np.uint8)


def cellule(t, appui, calme, seed, angle=0):
    """Réduit la composition de travail vers la cellule, puis la repeint."""
    M = rot(appui[0], appui[1], angle, AX, AY, F)
    im = cv2.warpAffine(cv2.GaussianBlur(t, (0, 0), 1.1), M, (CW, CH), flags=cv2.INTER_AREA)
    a = np.array([[calme[0], calme[1], 1], [calme[2], calme[3], 1]]) @ M.T
    return repeindre(fini(im), seed, k=.2, sat=.95, calme=(a[0, 0], a[0, 1], a[1, 0], a[1, 1]))


def toile():
    return np.zeros((1000, 1000, 4), np.float32)


def onde(im, x1, y0, y1, amp, ph):
    """Fait flotter la cape : décalage vertical croissant vers l'arrière."""
    h, w = im.shape[:2]; Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    k = np.clip((x1 - X) / x1, 0, 1) * np.clip((Y - y0) / 40, 0, 1) * np.clip((y1 - Y) / 40 + 1, 0, 1)
    p = im.astype(np.float32); p[..., :3] *= p[..., 3:] / 255
    return fini(cv2.remap(p, X, Y + np.sin(X * .02 + ph) * amp * k, cv2.INTER_LINEAR))


poses, noms = [], []
def ajoute(nom, im):
    noms.append(nom); poses.append(im)

# --- repos : respiration
idle = P('idle'); VI = (262, 215, 478, 390)
for i in range(4):
    t = toile(); k = 1 + .010 * math.sin(i * math.pi / 2)
    M = np.float32([[1, 0, 200], [0, k, 100 + 770 * (1 - k)]]); poser(t, idle, M)
    ajoute('repos', cellule(t, (200 + 340, 868), (VI[0] + 200, VI[1] + 100, VI[2] + 200, VI[3] + 100), 3 + i))

# --- course : le buste de la planche, deux jambes articulées
run = P('run'); VR = (318, 215, 520, 385)
buste = run.copy(); m = np.zeros(buste.shape[:2], np.uint8)
cv2.fillPoly(m, [np.int32([(90, 547), (195, 534), (235, 567), (272, 585), (300, 560), (312, 540), (385, 549), (398, 572), (412, 586), (440, 556), (596, 556), (596, 736), (90, 736)])], 255)
buste[m > 0] = 0
tibia = run.copy(); m = np.zeros(tibia.shape[:2], np.uint8)
cv2.fillPoly(m, [np.int32([(362, 632), (372, 580), (398, 572), (424, 590), (426, 640), (432, 664), (490, 650), (490, 735), (385, 735), (340, 650)])], 255)
tibia[m == 0] = 0


def jambe(t, hx0, hy0, th, fl, ombre):
    a = math.radians(th); K = (hx0 + math.sin(a) * 66, hy0 + math.cos(a) * 66)
    q = np.zeros_like(t).astype(np.uint8)
    n = np.array([math.cos(a), -math.sin(a)])
    A, B = np.array([hx0, hy0]), np.array(K)
    for g, c in ((41, (30, 26, 36)), (34, (61, 94, 134)), (15, (86, 121, 160))):
        o = n * (9 if g == 15 else 0)
        cv2.line(q, tuple(np.int32(A + o)), tuple(np.int32(B + o)), (*c, 255), g * 2 if g > 20 else g, cv2.LINE_AA)
    poser(t, q, np.float32([[1, 0, 0], [0, 1, 0]]))
    s = tibia.copy(); poser(t, s, rot(394, 606, -(th - fl), *K))
    b = math.radians(th - fl)
    bas = max(K[1] + math.cos(b) * 124 - math.sin(b) * (-10), K[1] + math.cos(b) * 100 - math.sin(b) * 85)
    if ombre:
        t[..., :3] *= .72
    return bas


N = 10
for i in range(N):
    p = i / N * 2 * math.pi; ang = []
    for q in (p + math.pi, p):
        ang.append((46 * math.sin(q) + 6, 12 + 78 * max(0, math.cos(q - .35))))
    t = toile(); bas = jambe(t, 200 + 285, 100 + 568, *ang[0], True)
    bas = max(bas, jambe(t, 200 + 345, 100 + 566, *ang[1], False))
    b = onde(buste, 260, 370, 545, 26, -p * 2)
    poser(t, b, rot(330, 560, 2.2 * math.sin(2 * p), 200 + 330, 100 + 560))
    leve = 16 * abs(math.sin(p + .5))
    ajoute('course', cellule(t, (200 + 335, bas + leve), (VR[0] + 200, VR[1] + 100, VR[2] + 200, VR[3] + 100), 20 + i))

# --- poses uniques de la planche
def unique(nom, n, ax, ay, calme, ang=0, seed=40, cape=None):
    im = P(n)
    if cape: im = onde(im, *cape)
    t = toile(); poser(t, im, np.float32([[1, 0, 180], [0, 1, 80]]))
    if nom == 'coup':          # traînée de l'épée, quatre traits de pinceau secs
        r = np.random.default_rng(4)
        for k in range(9):
            R = 330 + k * 9 + r.uniform(-4, 4); a0, a1 = -78 + r.uniform(0, 26), 2 - r.uniform(0, 14)
            q = np.zeros_like(t).astype(np.uint8)
            cv2.ellipse(q, (180 + 440, 80 + 470), (int(R * .92), int(R)), 0, a0, a1, (240, 236, 205, int(r.uniform(110, 215))), int(r.integers(3, 9)), cv2.LINE_AA)
            poser(t, q, np.float32([[1, 0, -60], [0, 1, 20]]))
    ajoute(nom, cellule(t, (180 + ax, 80 + ay), [c + d for c, d in zip(calme, (180, 80, 180, 80))], seed, ang))


VJ = (222, 210, 425, 410)
unique('saut', 'jump', 300, 838, VJ, -3, 41)
unique('saut', 'jump', 300, 838, VJ, -3, 42, (250, 440, 660, 22, 2.))
unique('chute', 'jump', 300, 838, VJ, 9, 43, (250, 440, 660, 30, 4.))
unique('arme', 'jump', 300, 838, VJ, -14, 44)
unique('coup', 'slash', 340, 738, (305, 235, 475, 400), 0, 45)
unique('coup', 'slash', 340, 738, (305, 235, 475, 400), 5, 46)
unique('touche', 'hurt', 270, 722, (180, 175, 345, 365), 0, 47)
unique('victoire', 'win', 320, 778, (228, 210, 400, 400), 0, 48)
unique('victoire', 'win', 320, 778, (228, 210, 400, 400), 3, 49)

COL = 7
lig = math.ceil(len(poses) / COL); pl = np.zeros((lig * CH, COL * CW, 4), np.uint8); anim = {}
for i, (n, im) in enumerate(zip(noms, poses)):
    pl[i // COL * CH:(i // COL + 1) * CH, i % COL * CW:(i % COL + 1) * CW] = im; anim.setdefault(n, []).append(i)
sauver(pl, JEU + '/images/chevalier.webp', 88)

# ================= OBJETS
objs = {}
def objet(nom, im, ax=.5, ay=1.):
    ys, xs = np.nonzero(im[..., 3] > 8); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    objs[nom] = (im, ax, ay)


def taille(im, h):
    hh = int(h * D); ww = int(im.shape[1] * hh / im.shape[0])
    p = im.astype(np.float32); p[..., :3] *= p[..., 3:] / 255
    return cv2.copyMakeBorder(fini(cv2.resize(p, (ww, hh), interpolation=cv2.INTER_AREA)), 6, 6, 6, 6, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))


def rouge(im): o = im.copy(); o[..., 0] = im[..., 2]; o[..., 1] = np.clip(im[..., 0] * .9, 0, 255); o[..., 2] = np.clip(im[..., 0] * .85, 0, 255); return o
def vert(im): o = im.copy(); o[..., 1] = im[..., 2]; o[..., 2] = np.clip(im[..., 0] * .8, 0, 255); return o


gem = P('gem')
for n, im in (('bleu', gem), ('rouge', rouge(gem)), ('vert', vert(gem))):
    objet(n, repeindre(taille(im, 72), sat=1.0, k=.12))
objet('cle', repeindre(taille(P('key'), 72), k=.25), .5, .5)
for n, f, h, d in (('caisse', 'crate', 96, .86), ('caisse2', 'crate2', 100, .84), ('tonneau', 'barrel', 94, .82), ('debris', 'broken', 74, .85), ('echelle', 'ladder', 240, .8)):
    objet(n, repeindre(taille(P(f), h), k=.33, dark=d, sat=.82))
for i, n in enumerate(('coin', 'coin2', 'coin3', 'coin4')):
    objet('piece%d' % i, repeindre(taille(P(n), 38), 5 + i, k=.25, dark=.92, sat=.85), .5, .5)
for n, f in (('coeur', 'heart'), ('coeur0', 'heart0')):
    objet(n, repeindre(taille(P(f), 54), k=.22, sat=.88), .5, .5)
coffre = taille(P('chest'), 98)
objet('coffre', repeindre(coffre, k=.3, dark=.8, sat=.85))
h = coffre.shape[0]; Y, X = np.mgrid[0:h, 0:coffre.shape[1]]
sep = h * .47 + X * .10                                  # ligne du couvercle sur la planche
haut = coffre.copy(); haut[Y > sep] = 0; bas = coffre.copy(); bas[Y <= sep] = 0
t = np.zeros((h + 60, coffre.shape[1] + 40, 4), np.float32)
poser(t, haut, rot(12, h * .46, -20, 26, h * .46 + 38))
q = np.zeros(t.shape, np.uint8); cv2.fillPoly(q, [np.int32([(24, 60 + h * .45), (28, 44 + h * .40), (coffre.shape[1] - 2, 46 + h * .46), (coffre.shape[1] + 6, 62 + h * .56)])], (30, 25, 33, 255), cv2.LINE_AA); poser(t, q, np.float32([[1, 0, 0], [0, 1, 0]]))
poser(t, bas, np.float32([[1, 0, 16], [0, 1, 54]]))
objet('coffreO', repeindre(fini(t), k=.3, dark=.8, sat=.85))

# --- peints : ombres, champignon, touffes, feuilles, ronces, boutons
def peint(w, h, f):
    T = Toile(w, h, D); f(T); return T.image(True)


def ombre(i):
    def f(T):
        r = np.random.default_rng(50 + i); sq = [0, .09, .02, -.08][i]; cx, cy, rx, ry = 90, 100 + sq * 40, 46 * (1 + sq), 44 * (1 - sq)
        for c, k, n in (('#1b1c2a', 1.0, 130), ('#2c3340', .8, 60), ('#40505a', .55, 26)):
            m = T.new(); T.fill(m, spline([(cx + math.cos(a) * rx * k * .84, cy + math.sin(a) * ry * k * .84) for a in np.arange(0, 6.28, .7)]))
            for _ in range(n):
                a = r.uniform(0, 6.28) if k == 1 else r.uniform(-2.2, -.2); x, y = cx + math.cos(a) * rx * k * .8, cy + math.sin(a) * ry * k * .8; l = r.uniform(12, 27) * k; b = a + r.normal(.25, .3)
                nn = np.array([-math.sin(b), math.cos(b)]) * 3.6; v = np.array([math.cos(b), math.sin(b)]) * l
                T.fill(m, [np.array([x, y]) + nn, np.array([x, y]) + v, np.array([x, y]) - nn])
            if k < 1: m = (m * np.clip((cy - T.YY / D) / 26, 0, 1)).astype(np.uint8)
            T.comp(T.strokes(hx(c), m, T.noise(30, 6 + i, 2) * 4 + 1.4, 60000, 12, 4, 6, i), m)
    return f


for i in range(4): objet('ombre%d' % i, peint(180, 160, ombre(i)))
def yeux(T):
    for q in (-1, 1):
        x, y = 40 + q * 17, 20
        for rx, ry, c, a in ((10.5, 8.6, '#1b1c2a', q * 14), (9, 7, '#e2c65c', q * 14), (2.4, 5.8, '#191823', 0)):
            m = T.new(); cv2.ellipse(m, (int(x * D), int(y * D)), (int(rx * D), int(ry * D)), a, 0, 360, 255, -1, cv2.LINE_AA); T.comp(c, m)
objet('yeux', peint(80, 40, yeux), .5, .5)


def champi(T):
    m = T.blob([(62, 96), (72, 62), (98, 62), (108, 96), (112, 120), (58, 120)], .15); T.solid(m, ['#4a3a3c', '#7d6650', '#b59b74', '#d8c79c'], 5, bev=18, L=14, w=4)
    m = T.blob([(12, 66), (30, 28), (84, 10), (142, 28), (160, 66), (120, 78), (50, 78)], .2); T.solid(m, ['#4d2430', '#7e3236', '#a8493c', '#c96e4b'], 7, bev=26, L=18, w=5)
    for x, y, r in ((52, 40, 9), (88, 26, 7), (112, 48, 11), (74, 56, 6), (138, 56, 6)):
        q = T.blob([(x + math.cos(a) * r * 1.2, y + math.sin(a) * r * .8) for a in np.arange(0, 6.28, .9)], .1); T.comp('#e6d9b0', q, .92)
objet('champignon', peint(172, 124, champi))

for i in range(5):
    def f(T, i=i):
        r = np.random.default_rng(90 + i)
        for k, cn in enumerate(['#3f6335', '#66853a', '#94a744', '#b9c05c']):
            m = T.new(); T.blades(m, [(30, 74), (90, 74)], 44 - 6 * k, r, 1.5 - .25 * k, .12); T.comp(cn, m)
    objet('touffe%d' % i, peint(120, 78, f))
for i, c in enumerate(('#94a744', '#c08a45', '#a8583c')):
    def f(T, c=c):
        m = T.blob([(3, 10), (12, 3), (25, 8), (14, 15)], .1); T.comp(c, m)
    objet('feuille%d' % i, peint(28, 18, f), .5, .5)


def bouton(ic, R=72):
    def f(T):
        r = np.random.default_rng(len(ic) * 7 + ord(ic[0]))
        m = T.blob([(R + 8 + math.cos(a) * R * r.uniform(.93, 1.04), R + 8 + math.sin(a) * R * r.uniform(.93, 1.04)) for a in np.linspace(0, 2 * math.pi, 13)[:-1]], .25)
        T.comp(T.strokes(hx('#1c3036') + T.noise(40, 3)[..., None] * 30, m, T.noise(120, 5, 2) * 3 + .4, 30000, 40, 10, 6, 5), m)
        c = R + 8; q = T.new(); g = lambda p: T.fill(q, [(c + x * R / 72, c + y * R / 72) for x, y in p])
        if ic == 'gauche': g([(-36, 2), (18, -34), (12, 0), (20, 35)])
        if ic == 'droite': g([(36, 2), (-18, -35), (-12, 0), (-20, 34)])
        if ic == 'saut': g([(0, -38), (32, 2), (12, -2), (14, 36), (-13, 35), (-11, -2), (-33, 3)])
        if ic == 'bas': g([(0, 38), (32, -2), (12, 2), (14, -36), (-13, -35), (-11, 2), (-33, -3)])
        if ic == 'epee': g([(38, -40), (30, -14), (-8, 20), (-20, 8), (14, -30)]); g([(-28, -2), (-20, -9), (10, 21), (3, 29)]); g([(-16, 12), (-10, 18), (-32, 40), (-40, 33)])
        T.comp('#e6e0b8', T.warp(q, .15))
    return peint(R * 2 + 16, R * 2 + 16, f)
for n in ('gauche', 'droite', 'saut', 'epee', 'bas'): objet('b_' + n, bouton(n), .5, .5)

# --- rangement en planche
W = 1400; x = y = hl = 0; pos = {}
for n, (im, ax, ay) in sorted(objs.items(), key=lambda t: -t[1][0].shape[0]):
    h, w = im.shape[:2]
    if x + w > W: x = 0; y += hl + 4; hl = 0
    pos[n] = [x, y, w, h, ax, ay]; x += w + 4; hl = max(hl, h)
pl = np.zeros((y + hl, W, 4), np.uint8)
for n, (x, y, w, h, *_) in pos.items(): pl[y:y + h, x:x + w] = objs[n][0]
sauver(pl, JEU + '/images/objets.webp', 88)
open(JEU + '/sprites.js', 'w').write('// Généré par outils/chevalier/chevalier.py. Ne pas modifier à la main.\n'
    + f'export const DENSITE = {D};\nexport const CHEVALIER = {json.dumps(dict(w=CW, h=CH, ax=AX, ay=AY, col=COL, anim=anim))};\nexport const OBJETS = {json.dumps(pos)};\n')
print(len(poses), pl.shape)

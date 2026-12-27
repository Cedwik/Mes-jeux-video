"""Modèles du jeu de plateau, construits dans Blender puis exportés en GLB.

Usage : python3 modeles.py <dossier de sortie>
Produit modeles.glb, modeles.blend et ../../../trois-cristaux/modeles.js (le GLB en base64).
Repère : Z vers le haut, les personnages regardent vers -Y. Une case mesure 2 unités.
Trois matières : « main » (contour noir), « detail » (sans contour), « glow » (lumineux).
"""
import base64, math, os, random, sys
import bpy, bmesh
from mathutils import Vector, Matrix

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
MATS = {n: bpy.data.materials.new(n) for n in ("main", "detail", "glow")}
for m in MATS.values():
    m.use_nodes = True
    nt = m.node_tree
    vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Col"
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


PARTS = []  # objets de la pièce en cours


def finish(ob, color, mat="main", loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True, bevel=0,
           seg=2, grad=.16, subsurf=0):
    """Applique transformation, modificateurs, couleur par sommet (plus sombre vers le bas)."""
    me = ob.data
    S = Matrix.Diagonal((*scale, 1))
    if bevel:
        me.transform(S)
        b = ob.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"
        S = Matrix()
    if subsurf:
        s = ob.modifiers.new("s", "SUBSURF"); s.levels = subsurf
    if ob.modifiers:
        dg = bpy.context.evaluated_depsgraph_get(); dg.update()
        new = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        ob.modifiers.clear(); ob.data = me = new
    from mathutils import Euler
    me.transform(Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ S)
    for p in me.polygons:
        p.use_smooth = smooth
    if smooth and bevel:
        me.set_sharp_from_angle(angle=math.radians(38))
    elif smooth:
        me.set_sharp_from_angle(angle=math.radians(55))
    for a in list(me.color_attributes):
        me.color_attributes.remove(a)
    col = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    zs = [v.co.z for v in me.vertices]; lo, hi = min(zs), max(zs)
    c = lin(color)
    for l in me.loops:
        t = (me.vertices[l.vertex_index].co.z - lo) / (hi - lo + 1e-6)
        k = 1 - grad + grad * 1.4 * t
        col.data[l.index].color = (*[min(1, x * k) for x in c], 1)
    me.materials.clear(); me.materials.append(MATS[mat])
    PARTS.append(ob)
    return ob


def raw(bm):
    me = bpy.data.meshes.new("m"); bm.normal_update(); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("o", me); scene.collection.objects.link(ob)
    return ob


def box(size, color, loc=(0, 0, 0), bevel=.04, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    return finish(raw(bm), color, loc=loc, scale=size, bevel=bevel, **k)


def ball(r, color, loc=(0, 0, 0), u=20, v=14, **k):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1)
    s = r if isinstance(r, (tuple, list)) else (r, r, r)
    return finish(raw(bm), color, loc=loc, scale=s, **k)


def cyl(r1, r2, h, color, loc=(0, 0, 0), n=20, **k):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h)
    return finish(raw(bm), color, loc=loc, **k)


def limb(a, b, r1, r2, color, n=12, **k):
    """Cylindre entre deux points."""
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=d.length)
    bm.transform(Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4())
    return finish(raw(bm), color, **k)


def lathe(profile, color, n=20, offs=None, recalc=True, **k):
    """Révolution d'un profil [(rayon, z)], avec décalage horizontal facultatif par anneau."""
    bm = bmesh.new(); rings = []
    for i, (r, z) in enumerate(profile):
        ox, oy = offs[i] if offs else (0, 0)
        rings.append([bm.verts.new((ox + r * math.cos(2 * math.pi * j / n), oy + r * math.sin(2 * math.pi * j / n), z)) for j in range(n)])
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if recalc: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(raw(bm), color, **k)


def plate(pts, depth, color, bevel=.02, **k):
    """Contour [(x, z)] extrudé selon Y, centré."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, -depth / 2, z)) for x, z in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[e for e in r["geom"] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(raw(bm), color, bevel=bevel, **k)


def shell(r, keep, color, thick=.05, u=32, v=24, loc=(0, 0, 0), warp=None, **k):
    """Coque sphérique : on garde les faces dont le centre (unitaire) vérifie keep, puis on épaissit."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(*f.calc_center_median().normalized())], context="FACES")
    for vert in bm.verts:
        x, y, z = vert.co
        if warp: x, y, z = warp(x, y, z)
        s = r if isinstance(r, (tuple, list)) else (r, r, r)
        vert.co = (x * s[0], y * s[1], z * s[2])
    ob = raw(bm)
    m = ob.modifiers.new("e", "SOLIDIFY"); m.thickness = thick; m.offset = 1
    return finish(ob, color, loc=loc, **k)


def ring(R, r, color, arc=(0, 360), n=24, m=8, **k):
    """Tore, entier ou partiel, dans le plan XZ."""
    bm = bmesh.new(); full = arc[1] - arc[0] >= 360; rs = []
    for i in range(n if full else n + 1):
        a = math.radians(arc[0] + (arc[1] - arc[0]) * i / n)
        rs.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), r * math.sin(b), (R + r * math.cos(b)) * math.sin(a)))
                   for b in [2 * math.pi * j / m for j in range(m)]])
    for i in range(n):
        a, b = rs[i], rs[(i + 1) % len(rs)]
        for j in range(m):
            bm.faces.new((a[j], b[j], b[(j + 1) % m], a[(j + 1) % m]))
    if not full: bm.faces.new(rs[0]); bm.faces.new(rs[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(raw(bm), color, **k)


def text(s, size, color, depth=.02, **k):
    """Texte dans le plan XZ, face vers -Y."""
    cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.size = size; cu.extrude = depth; cu.resolution_u = 3
    cu.align_x = "CENTER"; cu.align_y = "CENTER"
    ob = bpy.data.objects.new("t", cu); scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob)
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    me.transform(Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Translation((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, 0)))
    ob = bpy.data.objects.new("t", me); scene.collection.objects.link(ob)
    return finish(ob, color, grad=0, **k)


def part(name, pivot=(0, 0, 0), parent=None):
    """Fusionne les pièces en cours en un seul objet dont l'origine est le pivot."""
    global PARTS
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    mats = []
    for o in PARTS:
        m = o.data.materials[0]
        if m not in mats: mats.append(m)
    for o in PARTS:
        idx = mats.index(o.data.materials[0])
        for p in o.data.polygons: p.material_index = idx
    # join par l'opérateur : conserve arêtes vives et couleurs
    bpy.ops.object.select_all(action="DESELECT")
    for m in mats:
        for o in PARTS:
            if m.name not in [x.name for x in o.data.materials]: o.data.materials.append(m)
    base = PARTS[0]
    for o in PARTS:
        cur = o.data.materials[0]
        order = [cur] + [m for m in mats if m is not cur]
        o.data.materials.clear()
        for m in order: o.data.materials.append(m)
        for p in o.data.polygons: p.material_index = 0
        o.select_set(True)
    bpy.context.view_layer.objects.active = base
    if len(PARTS) > 1: bpy.ops.object.join()
    bm.free(); bpy.data.meshes.remove(me)
    base.name = name; base.data.name = name
    base.data.transform(Matrix.Translation(-Vector(pivot)))
    pp = Vector(parent["pivot"]) if parent else Vector((0, 0, 0))
    base["pivot"] = list(pivot)
    if parent: base.parent = parent
    base.location = Vector(pivot) - pp
    PARTS = []
    return base


# ------------------------------------------------------------------ héros
SKIN, STEEL, STEEL2, GOLD, LEATHER, DARK = "#f6c9a0", "#aebccd", "#7d8ea6", "#e2aa3e", "#6b4226", "#2b2430"


def face(z=1.62, eye="#3a2417", brow="#5b3216", mouth="smile", y=-.44, brows=12):
    for s in (-1, 1):
        ball((.065, .03, .1), "#fff8ee", (s * .17, y - .005, z), 12, 8, mat="detail", grad=0)
        ball((.048, .03, .08), eye, (s * .165, y - .018, z - .005), 12, 8, mat="detail", grad=0)
        ball((.018, .015, .026), "#ffffff", (s * .165 + .018, y - .045, z + .03), 8, 6, mat="detail", grad=0)
        box((.17, .04, .04), brow, (s * .18, y - .02, z + .16), .012, rot=(0, -s * brows, 0), mat="detail", grad=0)
    if mouth == "smile":
        ring(.1, .016, "#7c2f28", (205, 335), 10, 6, loc=(0, y - .025, z - .13), mat="detail", grad=0)
    if mouth == "open":
        plate([(-.1, 0), (.1, 0), (.07, -.07), (0, -.1), (-.07, -.07)], .03, "#7c2f28", 0, loc=(0, y - .02, z - .16), mat="detail", grad=0)
        box((.15, .02, .025), "#ffffff", (0, y - .035, z - .172), 0, mat="detail", grad=0)


def head_base(skin=SKIN, nose=.045):
    ball((.47, .44, .45), skin, (0, 0, 1.6), 24, 18)
    ball((nose, nose, nose * .9), skin, (0, -.455, 1.53), 10, 8, grad=0)


def base_disc(color):
    lathe([(.8, 0), (.84, .03), (.84, .14), (.78, .19), (.0, .19)], color, 32)
    ring(.72, .02, "#ffffff", loc=(0, 0, .19), rot=(90, 0, 0), n=32, m=6, mat="detail")


def leg(s, pants, boot, knee=None):
    limb((s * .17, 0, .62), (s * .2, 0, .26), .15, .13, pants)
    box((.27, .42, .2), boot, (s * .21, -.06, .1), .07, seg=3)
    lathe([(.13, .16), (.165, .2), (.16, .36), (.14, .38)], boot, 14, loc=(s * .2, 0, 0))
    if knee: ball((.12, .1, .12), knee, (s * .2, -.1, .43), 12, 8)


def arm(s, sleeve, hand, shoulder=None, cuff=None):
    a, b = (s * .42, 0, 1.1), (s * .62, -.08, .72)
    limb(a, b, .12, .11, sleeve)
    ball(.12, sleeve, a, 12, 8)
    if cuff: limb((s * .55, -.05, .86), b, .15, .155, cuff)
    if shoulder:
        ball((.22, .22, .17), shoulder, (s * .45, 0, 1.17), 16, 10)
        ring(.2, .025, GOLD, loc=(s * .47, 0, 1.12), rot=(90, 0, 0), n=16, m=6)
    ball(.135, hand, (s * .64, -.1, .64), 14, 10)


def sword(x, y, z):
    k = dict(rot=(20, 0, 0), loc=(x, y, z))
    plate([(-.085, .2), (.085, .2), (.095, 1.05), (0, 1.27), (-.095, 1.05)], .05, "#e6eef6", .018, **k)
    plate([(-.012, .22), (.012, .22), (.012, 1.0), (-.012, 1.0)], .062, "#8fa2b8", 0, mat="detail", **k)
    plate([(-.24, .12), (.24, .12), (.21, .21), (-.21, .21)], .1, GOLD, .025, **k)
    plate([(-.045, -.17), (.045, -.17), (.045, .13), (-.045, .13)], .08, LEATHER, .02, **k)
    plate([(-.07, -.27), (.07, -.27), (.07, -.16), (-.07, -.16)], .1, GOLD, .03, **k)


def cape(color, w=.42, low=.3, y=.2):
    bm = bmesh.new(); rows = []
    for i in range(7):
        t = i / 6; z = 1.2 - (1.2 - low) * t; ww = w * (.62 + .75 * t)
        rows.append([bm.verts.new((ww * (j / 8 * 2 - 1), y + .06 + .3 * t ** 1.4 - .16 * (j / 4 - 1) ** 2 + .035 * t * math.cos(j * math.pi), z)) for j in range(9)])
    for a, b in zip(rows, rows[1:]):
        for j in range(8): bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    ob = raw(bm); m = ob.modifiers.new("e", "SOLIDIFY"); m.thickness = .04
    finish(ob, color, grad=.3)


def root(name, color):
    base_disc(color)
    return part(name)


def up(ob_pivot): return tuple(ob_pivot)


def hero(name, disc, torso_fn, head_fn, armR_fn, armL_fn, legs, cape_color=None):
    r = root(name, disc)
    g = bpy.data.objects.new(name + "_corps", None); scene.collection.objects.link(g)
    g.parent = r; g.location = (0, 0, .19); g["pivot"] = [0, 0, 0]
    for s, n in ((-1, "jambeD"), (1, "jambeG")):
        leg(s, *legs); part(f"{name}_{n}", (s * .18, 0, .6), g)
    torso_fn(); t = part(f"{name}_torse", (0, 0, .6), g)
    head_fn(); part(f"{name}_tete", (0, 0, 1.2), t)
    armR_fn(); part(f"{name}_brasD", (-.42, 0, 1.1), t)
    armL_fn(); part(f"{name}_brasG", (.42, 0, 1.1), t)
    if cape_color:
        cape(cape_color); part(f"{name}_cape", (0, .2, 1.2), t)


# --- chevalier
def k_torso():
    lathe([(.26, .52), (.34, .6), (.33, .74), (.4, .95), (.38, 1.12), (.2, 1.24)], STEEL, 20, scale=(1, .8, 1))
    plate([(-.02, .72), (.02, .72), (.02, 1.12), (-.02, 1.12)], .04, STEEL2, 0, loc=(0, -.315, 0), mat="detail")
    lathe([(.36, .66), (.375, .68), (.375, .76), (.36, .78)], LEATHER, 20, scale=(1, .82, 1))
    box((.16, .06, .14), GOLD, (0, -.31, .72), .025)
    box((.09, .07, .07), DARK, (0, -.312, .72), .01, mat="detail")
    plate([(-.15, .68), (.15, .68), (.15, .42), (0, .3), (-.15, .42)], .05, "#c8372d", .015, loc=(0, -.31, 0))
    for s in (-1, 1): box((.24, .3, .22), STEEL2, (s * .27, -.02, .57), .05, rot=(0, -s * 14, 0))
    lathe([(.3, 1.1), (.34, 1.16), (.3, 1.24), (.2, 1.27)], "#2f5f9e", 18, scale=(1, .9, 1))


def k_head():
    head_base(); face(1.55)
    for x, a in ((-.2, 20), (-.06, -8), (.1, 12), (.22, -20)):
        plate([(-.08, .1), (.08, .1), (.02, -.09)], .06, "#7a4722", .015, loc=(x, -.44, 1.75), rot=(-8, a, 0), mat="detail")
    shell((.54, .53, .54), lambda x, y, z: not (y < -.35 and z < .3 and abs(x) < .72) and z > -.72, STEEL, .05, loc=(0, 0, 1.62))
    shell((.6, .61, .58), lambda x, y, z: y < .12 and .24 < z < .78, "#c3cfdc", .05, 36, 30, loc=(0, 0, 1.62))
    for i in range(-3, 4):
        a = i * .27
        limb((math.sin(a) * .6, -math.cos(a) * .6, 1.82), (math.sin(a) * .5, -math.cos(a) * .5, 2.0), .03, .03, DARK, 8, mat="detail", grad=0)
    for s in (-1, 1): cyl(.12, .12, .08, STEEL2, (s * .61, .02, 1.68), 14, rot=(0, 90, 0), bevel=.02)
    limb((0, .02, 2.12), (0, .06, 2.3), .06, .045, GOLD)
    for i, (y, z, r) in enumerate([(.05, 2.36, .13), (.17, 2.47, .17), (.34, 2.48, .18), (.5, 2.38, .17), (.6, 2.22, .14), (.64, 2.06, .09)]):
        ball((r * .85, r, r), "#d8382e" if i % 2 else "#e54b3c", (0, y, z), 12, 9)


def k_armR(): arm(-1, "#34537f", LEATHER, STEEL, STEEL2); sword(-.64, -.1, .64)


def k_armL():
    arm(1, "#34537f", LEATHER, STEEL, STEEL2)
    pts = [(-.32, .36), (0, .43), (.32, .36), (.31, -.06), (.18, -.32), (0, -.46), (-.18, -.32), (-.31, -.06)]
    k = dict(loc=(.7, -.27, .72), rot=(0, 0, 18))
    plate(pts, .09, STEEL2, .03, **k)
    plate([(x * .8, z * .82) for x, z in pts], .13, "#9a6232", .02, **k)
    ball((.11, .08, .11), STEEL, (.68, -.35, .74), 14, 8)


hero("chevalier", "#2f78c4", k_torso, k_head, k_armR, k_armL, ("#34537f", STEEL2, STEEL), "#c8372d")


# --- mage
BLUE = "#2c55b0"
def m_torso():
    lathe([(.42, .28), (.44, .32), (.33, .7), (.33, .95), (.35, 1.1), (.18, 1.24)], BLUE, 20, scale=(1, .85, 1))
    plate([(-.1, .3), (.1, .3), (.07, 1.12), (-.07, 1.12)], .04, "#8fc3ea", .01, loc=(0, -.33, 0), rot=(5, 0, 0))
    ring(.43, .025, GOLD, loc=(0, 0, .31), rot=(90, 0, 0), scale=(1, .85, 1), m=6)
    lathe([(.345, .68), (.36, .7), (.36, .77), (.345, .79)], LEATHER, 20, scale=(1, .87, 1))
    box((.13, .05, .12), GOLD, (0, -.33, .735), .02)
    box((.16, .1, .16), LEATHER, (.27, -.24, .63), .04)
    lathe([(.36, 1.05), (.39, 1.09), (.3, 1.22), (.2, 1.27)], "#1f3c82", 18, scale=(1, .9, 1))
    ball((.06, .04, .06), GOLD, (0, -.35, 1.12), 10, 8)


def m_head():
    head_base(); face(1.56, "#2a6fc0", "#c98f2e", "open", brows=3)
    HAIR = "#f0c04c"
    shell((.51, .5, .5), lambda x, y, z: not (y < -.3 and z < .42 and abs(x) < .78) and z > -.55, HAIR, .05, loc=(0, .02, 1.63))
    for s in (-1, 1):
        lathe([(.03, 1.02), (.12, 1.16), (.14, 1.4), (.1, 1.66)], HAIR, 12, offs=[(s * .5, -.12), (s * .44, -.15), (s * .47, -.16), (s * .44, -.14)])
        limb((s * .42, .0, 1.58), (s * .78, .1, 1.72), .1, .01, SKIN, 10, scale=(1, 1, 1))
    ball((.42, .2, .42), HAIR, (0, .36, 1.35), 16, 10)
    for x, a in ((-.24, 32), (.0, 5), (.22, -28)):
        plate([(-.12, .1), (.12, .1), (.03, -.1)], .06, HAIR, .015, loc=(x, -.45, 1.78), rot=(-10, a, 0))
    H = "#3463c4"
    lathe([(.88, 1.86), (.9, 1.89), (.86, 1.92), (.5, 1.98), (.45, 2.0)], H, 28, rot=(0, 0, 0))
    lathe([(.47, 1.94), (.42, 2.12), (.3, 2.36), (.19, 2.58), (.12, 2.72), (.07, 2.76), (.015, 2.72)], H, 20,
          offs=[(0, 0), (0, .01), (.02, .04), (.07, .09), (.16, .12), (.27, .13), (.38, .13)], recalc=False)
    lathe([(.475, 1.96), (.49, 1.98), (.465, 2.1), (.45, 2.11)], LEATHER, 20)
    box((.2, .06, .17), GOLD, (0, -.48, 2.04), .03); box((.11, .07, .08), LEATHER, (0, -.483, 2.04), .01, mat="detail")


def m_armR():
    arm(-1, BLUE, SKIN, None, "#8fc3ea")
    limb((-.66, -.14, .02), (-.7, -.14, 1.62), .045, .05, "#7a5230")
    ring(.2, .05, "#6e7f96", (-50, 220), 16, 8, loc=(-.7, -.14, 1.86))
    lathe([(0, 1.7), (.1, 1.84), (.1, 1.9), (0, 2.06)], "#7deaff", 6, loc=(-.7, -.14, 0), mat="glow", smooth=False)


def m_armL(): arm(1, BLUE, SKIN, None, "#8fc3ea")
hero("mage", "#c43d3a", m_torso, m_head, m_armR, m_armL, ("#e9ddc8", "#7a4c2a"), BLUE)


# --- voleur
HOOD = "#434553"
def v_torso():
    lathe([(.3, .48), (.36, .56), (.31, .74), (.36, .98), (.34, 1.1), (.18, 1.22)], "#2f4a4d", 20, scale=(1, .8, 1))
    lathe([(.335, .66), (.35, .68), (.35, .76), (.335, .78)], LEATHER, 20, scale=(1, .83, 1))
    box((.14, .06, .13), GOLD, (0, -.29, .72), .025)
    plate([(-.33, 1.1), (-.22, 1.1), (.33, .76), (.22, .76)][::-1], .04, LEATHER, .012, loc=(0, -.31, 0))
    for s in (-1, 1): box((.14, .1, .17), "#8a5a33", (s * .24, -.24, .62), .035)
    lathe([(.28, 1.06), (.37, 1.13), (.36, 1.23), (.24, 1.3)], "#8c2f3a", 18, scale=(1, .95, 1))


def v_head():
    head_base("#d99a6c"); face(1.62, "#3a2417", "#20161a", None, brows=22)
    shell((.485, .47, .46), lambda x, y, z: z < -.08 and y < .5, "#8c2f3a", .035, loc=(0, 0, 1.6))
    shell((.55, .54, .54), lambda x, y, z: not (y < -.3 and z < .46 and abs(x) < .72) and z > -.75, HOOD, .06, loc=(0, .02, 1.62),
          warp=lambda x, y, z: (x * (1 - .25 * max(0, z) ** 2), y + .22 * max(0, z) ** 2 * (y > -.2), z * (1 + .16 * max(0, z))))
    shell((.57, .575, .55), lambda x, y, z: y < -.28 and .36 < z < .58, GOLD, .035, loc=(0, .01, 1.62), u=36, v=36)


def dagger(x):
    s = 1 if x > 0 else -1
    k = dict(loc=(x, -.12, .64), rot=(78, 0, s * 22))
    plate([(-.07, .14), (.07, .14), (.09, .42), (.02, .74), (-.05, .5)], .04, "#8cecff", .012, mat="glow", **k)
    plate([(-.13, .08), (.13, .08), (.13, .15), (-.13, .15)], .08, GOLD, .02, **k)
    plate([(-.04, -.2), (.04, -.2), (.04, .1), (-.04, .1)], .08, LEATHER, .02, **k)


def v_armR(): arm(-1, "#2f4a4d", LEATHER, None, HOOD); dagger(-.64)
def v_armL(): arm(1, "#2f4a4d", LEATHER, None, HOOD); dagger(.64)
hero("voleur", "#3f9a45", v_torso, v_head, v_armR, v_armL, ("#3b3f50", "#5a3a26"), "#8c2f3a")


# --- nain
def n_torso():
    lathe([(.36, .46), (.46, .58), (.5, .78), (.48, 1.0), (.4, 1.14), (.2, 1.24)], "#7b5a3c", 20, scale=(1, .85, 1))
    lathe([(.49, .62), (.51, .64), (.52, .76), (.505, .78)], "#4b2e1c", 20, scale=(1, .87, 1))
    box((.22, .07, .18), GOLD, (0, -.45, .7), .03); box((.11, .08, .08), DARK, (0, -.455, .7), .01, mat="detail")
    box((.6, .34, .62), "#8a5a33", (0, .5, .98), .09, seg=3); box((.62, .12, .22), "#6b4226", (0, .66, 1.16), .04)
    limb((-.42, .52, 1.4), (.42, .52, 1.4), .15, .15, "#c7a878", 14); 
    for s in (-1, 1): limb((s * .3, .52, 1.4), (s * .24, .52, 1.4), .165, .165, "#4b2e1c", 14)


def n_head():
    B = "#d9692a"
    head_base("#eeb48c", .1); face(1.66, "#3a5a8a", "#b34f1c", None, brows=16)
    shell((.5, .48, .48), lambda x, y, z: not (y < -.1 and z < .55) and z > -.4, B, .05, loc=(0, .02, 1.63))
    lathe([(.02, .82), (.16, .92), (.33, 1.12), (.44, 1.34), (.44, 1.5), (.3, 1.56)], B, 16, scale=(1, .62, 1), loc=(0, -.26, 0))
    for s in (-1, 1):
        limb((s * .03, -.52, 1.46), (s * .32, -.5, 1.38), .09, .03, "#ec8238", 10)
        limb((s * .2, -.5, 1.24), (s * .16, -.54, .92), .07, .05, "#ec8238", 10)
        ring(.06, .025, GOLD, loc=(s * .165, -.54, .98), rot=(90, 0, 0), n=12, m=6)
        ball((.07, .06, .1), "#eeb48c", (s * .5, .0, 1.58), 10, 8)


def n_armR():
    arm(-1, "#b8a07a", "#eeb48c", STEEL2, LEATHER)
    limb((-.64, -.14, .3), (-.72, -.14, 1.55), .05, .05, "#5a3422")
    box((.72, .38, .38), STEEL2, (-.72, -.14, 1.6), .06)
    for s in (-1, 1): box((.12, .43, .43), GOLD, (-.72 + s * .27, -.14, 1.6), .04)
    box((.2, .42, .2), GOLD, (-.72, -.14, 1.6), .03, rot=(0, 45, 0))


def n_armL(): arm(1, "#b8a07a", "#eeb48c", STEEL2, LEATHER)
hero("nain", "#dba52f", n_torso, n_head, n_armR, n_armL, ("#5d4630", "#4b2e1c"))


# --- archère (à débloquer)
def a_torso():
    lathe([(.34, .46), (.4, .54), (.31, .74), (.34, .96), (.33, 1.1), (.18, 1.22)], "#3f7d4a", 20, scale=(1, .8, 1))
    lathe([(.325, .68), (.34, .7), (.34, .77), (.325, .79)], LEATHER, 20, scale=(1, .83, 1)); box((.13, .06, .12), GOLD, (0, -.28, .735), .025)
    plate([(-.3, 1.12), (-.2, 1.12), (.3, .78), (.2, .78)][::-1], .04, LEATHER, .012, loc=(0, -.3, 0))
    lathe([(.3, 1.06), (.36, 1.12), (.3, 1.22), (.19, 1.26)], "#e8d7a8", 18, scale=(1, .92, 1))
    limb((.18, .36, .7), (-.2, .4, 1.4), .13, .15, "#8a5a33", 14)
    for x, y in ((-.26, .36), (-.18, .46), (-.12, .36)): limb((x + .06, y, 1.3), (x - .05, y, 1.62), .018, .018, "#d8bd8a", 6); plate([(-.06, -.08), (.06, -.08), (.06, .06), (0, .1), (-.06, .06)], .03, "#de3b32", 0, loc=(x - .05, y, 1.62), rot=(0, -18, 0))


def a_head():
    head_base("#c98a5e"); face(1.57, "#3f7d2a", "#6b2413", "smile", brows=8)
    C = "#b5432a"
    shell((.51, .5, .5), lambda x, y, z: not (y < -.28 and z < .44 and abs(x) < .8) and z > -.5, C, .05, loc=(0, .02, 1.63))
    for x, a in ((-.25, 30), (-.05, 8), (.18, -24)): plate([(-.13, .1), (.13, .1), (.03, -.1)], .06, C, .015, loc=(x, -.45, 1.8), rot=(-10, a, 0))
    limb((0, .42, 1.8), (0, .68, 1.72), .15, .2, C, 14); limb((0, .66, 1.74), (.05, .72, 1.05), .19, .03, C, 14); ring(.15, .035, GOLD, loc=(0, .5, 1.78), rot=(0, 0, 0), n=16, m=6)
    lathe([(.5, 1.84), (.53, 1.87), (.5, 2.02), (.36, 2.13), (.02, 2.16)], "#3f7d4a", 22, scale=(1, 1, 1)); plate([(-.5, 0), (.5, 0), (.3, .06), (-.3, .06)], .5, "#2f6138", .015, loc=(0, -.5, 1.86), rot=(10, 0, 0))
    plate([(0, 0), (.1, .14), (.08, .42), (-.02, .56), (-.07, .3)], .04, "#f5d14a", .01, loc=(.42, .06, 1.98), rot=(0, 24, 0))


def a_armR(): arm(-1, "#e8d7a8", "#c98a5e", None, LEATHER)
def a_armL():
    arm(1, "#e8d7a8", "#c98a5e", None, LEATHER)
    ring(.62, .04, "#9a5f2e", (-68, 68), 18, 8, loc=(.36, -.2, .72)); limb((.36 + .62 * math.cos(math.radians(68)), -.2, .72 + .62 * math.sin(math.radians(68))), (.36 + .62 * math.cos(math.radians(68)), -.2, .72 - .62 * math.sin(math.radians(68))), .012, .012, "#fff8ee", 6)
    lathe([(.05, -.12), (.06, 0), (.05, .12)], LEATHER, 10, loc=(.98, -.2, .72))
hero("archere", "#1f9a94", a_torso, a_head, a_armR, a_armL, ("#6b5a3a", "#5a3a26"), "#2f6138")


# --- barde (à débloquer)
def b_torso():
    lathe([(.4, .44), (.44, .52), (.33, .74), (.36, .98), (.34, 1.1), (.18, 1.22)], "#c23a78", 20, scale=(1, .82, 1))
    for i in range(5): box((.05, .03, .5), "#f5c542", (-.2 + i * .1, -.31 + abs(i - 2) * .02, .92), .01, mat="detail")
    lathe([(.345, .68), (.36, .7), (.36, .77), (.345, .79)], "#4b2e1c", 20, scale=(1, .85, 1)); box((.14, .06, .12), GOLD, (0, -.31, .735), .025)
    for i in range(12):
        a = i * math.pi / 6; ball((.12, .1, .06), "#fff8ee", (.3 * math.sin(a), -.27 * math.cos(a), 1.18), 8, 6)


def b_head():
    head_base("#f1bf94"); face(1.57, "#5a3a86", "#4a2d18", "open", brows=0)
    C = "#5a3620"
    shell((.51, .5, .5), lambda x, y, z: not (y < -.28 and z < .5 and abs(x) < .78) and z > -.35, C, .05, loc=(0, .02, 1.62))
    for s in (-1, 1): ball((.12, .16, .2), C, (s * .47, -.06, 1.42), 10, 8)
    limb((.02, -.5, 1.47), (.2, -.49, 1.5), .035, .01, C, 8); limb((-.02, -.5, 1.47), (-.2, -.49, 1.5), .035, .01, C, 8); limb((0, -.42, 1.2), (0, -.46, 1.08), .06, .01, C, 8)
    lathe([(.6, 1.94), (.66, 1.98), (.64, 2.1), (.45, 2.2), (.05, 2.24)], "#7a2a86", 24, rot=(0, -10, 0), loc=(.26, 0, .04)); lathe([(.48, 1.9), (.5, 1.92), (.49, 2.0), (.46, 2.02)], "#f5c542", 22)
    plate([(0, 0), (.12, .16), (.12, .5), (0, .72), (-.09, .4)], .04, "#fff8ee", .01, loc=(-.02, .1, 2.12), rot=(0, -50, 0))


def b_armR(): arm(-1, "#7a2a86", "#f1bf94", None, "#f5c542")
def b_armL():
    arm(1, "#7a2a86", "#f1bf94", None, "#f5c542")
    k = dict(rot=(0, 38, 0))
    ball((.27, .13, .34), "#c47a35", (.42, -.42, .64), 18, 12, rot=(0, 38, 0)); cyl(.09, .09, .02, DARK, (.42, -.555, .66), 14, rot=(90, 0, 0), mat="detail")
    limb((.56, -.44, .84), (.95, -.44, 1.34), .055, .045, "#5a3422", 8); box((.14, .1, .24), "#5a3422", (1.01, -.42, 1.43), .03, rot=(-20, 38, 0))
    for d_ in (-.03, 0, .03): limb((.34 + d_, -.565, .53 - d_), (.93 + d_, -.5, 1.33 - d_), .007, .007, "#fff8ee", 5, mat="detail", grad=0)
hero("barde", "#8a3fb0", b_torso, b_head, b_armR, b_armL, ("#f5c542", "#7a2a86"), "#7a2a86")


# ------------------------------------------------------------------ monstres (socle violet, même gabarit que les héros)
SOCLE_M = "#5a2f73"


def monstre(nom):
    r = root(nom, SOCLE_M)
    g = bpy.data.objects.new(nom + "_corps", None); scene.collection.objects.link(g)
    g.parent = r; g.location = (0, 0, .19); g["pivot"] = [0, 0, 0]
    return g


def oeil(x, y, z, r, iris="#2b1a12", blanc="#fff8ee"):
    ball((r, r * .45, r * 1.1), blanc, (x, y, z), 14, 10, mat="detail", grad=0)
    ball((r * .5, r * .3, r * .62), iris, (x * .88, y - r * .34, z - r * .08), 10, 8, mat="detail", grad=0)
    ball((r * .18, r * .15, r * .2), "#ffffff", (x * .88 + r * .2, y - r * .58, z + r * .22), 8, 6, mat="detail", grad=0)


# gluant
g = monstre("gluant")
lathe([(.66, .0), (.74, .06), (.72, .2), (.64, .45), (.55, .75), (.4, 1.02), (.2, 1.18), (.03, 1.24)], "#58c24a", 26, grad=.3)
for a, r_, d in ((20, .2, .68), (95, .16, .72), (160, .2, .66), (215, .15, .74), (330, .17, .72)):
    ball((r_, r_, r_ * .5), "#4cae40", (d * math.cos(math.radians(a)), d * math.sin(math.radians(a)), .07), 12, 8)
ball((.1, .05, .15), "#c9f5a8", (-.3, -.42, .88), 10, 8, mat="detail", grad=0, rot=(0, 20, 0))
ball((.05, .03, .06), "#c9f5a8", (-.4, -.47, .66), 8, 6, mat="detail", grad=0)
for s in (-1, 1):
    oeil(s * .22, -.57, .62, .15)
    box((.26, .05, .06), "#2f7a2a", (s * .23, -.6, .83), .015, rot=(0, -s * 20, 0), mat="detail", grad=0)
plate([(-.24, .05), (.24, .05), (.17, -.1), (0, -.15), (-.17, -.1)], .06, "#5b1f2a", 0, loc=(0, -.68, .34), mat="detail", grad=0)
for s in (-1, 1): plate([(-.05, .05), (.05, .05), (0, -.07)], .08, "#fff8ee", 0, loc=(s * .13, -.69, .34), mat="detail", grad=0)
part("gluant_masse", (0, 0, 0), g)

# chauve-souris
g = monstre("chauvesouris")
ball((.46, .42, .45), "#7a4bb0", (0, 0, 1.15), 22, 16, grad=.3)
ball((.27, .12, .24), "#b48add", (0, -.34, 1.0), 14, 10, mat="detail")
for s in (-1, 1):
    limb((s * .24, 0, 1.45), (s * .42, .02, 1.98), .2, .02, "#7a4bb0", 12); limb((s * .25, -.09, 1.5), (s * .385, -.1, 1.82), .11, .01, "#e79ac0", 10, mat="detail")
    oeil(s * .17, -.37, 1.24, .135, "#a3231f", "#ffe9a3")
    box((.22, .05, .055), "#3d2160", (s * .18, -.4, 1.42), .015, rot=(0, -s * 22, 0), mat="detail", grad=0)
    limb((s * .15, -.05, .75), (s * .17, -.12, .58), .06, .03, "#3d2160", 8)
    plate([(-.045, 0), (.045, 0), (0, -.15)], .05, "#fff8ee", 0, loc=(s * .1, -.43, 1.02), mat="detail", grad=0)
ball((.06, .05, .045), "#3d2160", (0, -.43, 1.13), 10, 8, mat="detail", grad=0)
plate([(-.15, .03), (.15, .03), (.1, -.03), (-.1, -.03)], .04, "#5b1f2a", 0, loc=(0, -.42, 1.02), mat="detail", grad=0)
part("chauvesouris_buste", (0, 0, 1.1), g)
AILE = [(.0, .1), (.3, .42), (.62, .5), (1.12, .3), (.98, .02), (.86, -.22), (.7, -.06), (.55, -.32), (.38, -.12), (.2, -.3), (.0, -.12)]
for s, n in ((-1, "D"), (1, "G")):
    pts = [(s * x, z) for x, z in AILE]
    plate(pts if s < 0 else pts[::-1], .05, "#55307f", .012, loc=(s * .38, .06, 1.18))
    for a, b in (((0, .1), (.6, .48)), ((.6, .48), (1.1, .29)), ((.6, .48), (.84, -.18)), ((.6, .48), (.54, -.27))):
        limb((s * (.38 + a[0]), .03, 1.18 + a[1]), (s * (.38 + b[0]), .03, 1.18 + b[1]), .035, .022, "#7a4bb0", 8)
    part(f"chauvesouris_aile{n}", (s * .4, .05, 1.18), g)

# squelette
OS, OS2 = "#efe6cf", "#cdbf9f"
g = monstre("squelette")
for s, n in ((-1, "jambeD"), (1, "jambeG")):
    limb((s * .16, 0, .6), (s * .18, 0, .36), .055, .05, OS); ball(.08, OS, (s * .18, -.01, .35), 10, 8)
    limb((s * .18, 0, .33), (s * .19, 0, .1), .05, .055, OS); box((.19, .36, .12), OS2, (s * .2, -.07, .06), .045)
    part(f"squelette_{n}", (s * .17, 0, .6), g)
ball((.25, .17, .12), OS2, (0, 0, .62), 16, 10); limb((0, .02, .6), (0, .02, 1.2), .065, .06, OS2)
for z, w in ((.82, .25), (.95, .31), (1.08, .31)): ring(w, .045, OS, loc=(0, -.01, z), rot=(90, 0, 0), scale=(1, .72, 1), n=18, m=6)
box((.09, .07, .36), OS, (0, -.225, .96), .025)
plate([(-.3, 0), (.3, 0), (.24, -.3), (.1, -.2), (0, -.36), (-.12, -.22), (-.25, -.32)], .05, "#8c2f3a", .01, loc=(0, -.16, .64))
part("squelette_torse", (0, 0, .6), g); T = bpy.data.objects["squelette_torse"]
ball((.45, .42, .4), OS, (0, 0, 1.66), 24, 18); box((.46, .4, .22), OS, (0, -.1, 1.33), .07, seg=3)
for s in (-1, 1):
    ball((.13, .06, .14), DARK, (s * .175, -.375, 1.62), 14, 10, mat="detail", grad=0); ball((.05, .04, .055), "#ff8a2a", (s * .165, -.43, 1.61), 10, 8, mat="detail", grad=0)
    box((.24, .06, .06), OS2, (s * .18, -.4, 1.8), .02, rot=(0, -s * 18, 0))
plate([(-.05, -.04), (.05, -.04), (0, .07)], .05, DARK, 0, loc=(0, -.42, 1.46), mat="detail", grad=0)
box((.36, .03, .025), DARK, (0, -.3, 1.33), 0, mat="detail", grad=0)
for x in (-.12, -.04, .04, .12): box((.02, .03, .12), DARK, (x, -.3, 1.33), 0, mat="detail", grad=0)
shell((.5, .48, .46), lambda x, y, z: z > .3, "#7d6a58", .05, loc=(0, .01, 1.66)); ring(.485, .045, "#5d4a3c", loc=(0, .01, 1.81), rot=(90, 0, 0), n=24, m=6)
for s in (-1, 1): limb((s * .42, .02, 1.9), (s * .68, .0, 2.02), .1, .07, "#e6d9b8", 10); limb((s * .67, 0, 2.0), (s * .74, -.02, 2.3), .072, .01, "#e6d9b8", 10)
part("squelette_tete", (0, 0, 1.25), T)
for s, n in ((-1, "brasD"), (1, "brasG")):
    ball(.09, OS, (s * .38, 0, 1.12), 10, 8); limb((s * .38, 0, 1.12), (s * .52, -.02, .9), .05, .045, OS); limb((s * .52, -.02, .9), (s * .62, -.1, .68), .045, .05, OS); ball(.1, OS2, (s * .63, -.11, .65), 10, 8)
    if s < 0:
        k = dict(rot=(20, 0, 0), loc=(-.63, -.11, .65))
        plate([(-.08, .16), (.08, .16), (.1, .5), (.06, .56), (.1, .64), (.09, .92), (-.02, 1.12), (-.1, .9)], .05, "#a89a86", .015, **k)
        plate([(-.2, .08), (.2, .08), (.18, .17), (-.18, .17)], .1, "#7a4c2a", .02, **k); plate([(-.04, -.2), (.04, -.2), (.04, .1), (-.04, .1)], .08, LEATHER, .02, **k)
    else:
        cyl(.34, .34, .08, "#8a5a33", (.68, -.24, .72), 18, rot=(90, 0, 12), bevel=.02); ring(.33, .035, "#7d6a58", loc=(.68, -.25, .72), rot=(0, 0, 12), n=20, m=6); ball((.1, .08, .1), "#7d6a58", (.67, -.3, .72), 12, 8)
    part(f"squelette_{n}", (s * .38, 0, 1.12), T)


# araignée (forêt)
g = monstre("araignee")
ball((.5, .56, .44), "#4a3a66", (0, .32, .72), 20, 14, grad=.3); ball((.34, .32, .3), "#5d4a80", (0, -.3, .6), 18, 12, grad=.25)
for y, z, r_ in ((.12, 1.13, .1), (.36, 1.16, .13), (.62, 1.04, .09)): ball((r_, r_, .04), "#7be0a8", (0, y, z), 10, 6, mat="detail", grad=0)
for s in (-1, 1):
    for k, (y0, x1, y1, x2, y2) in enumerate(((-.42, .6, -.62, .72, -.88), (-.28, .74, -.3, .98, -.4), (-.12, .74, .1, .98, .2), (.04, .62, .42, .76, .72))):
        limb((s * .2, y0, .6), (s * x1, y1, 1.0), .055, .05, "#4a3a66", 8); limb((s * x1, y1, 1.0), (s * x2, y2, .02), .055, .02, "#7be0a8", 8); ball(.065, "#4a3a66", (s * x1, y1, 1.0), 8, 6)
    oeil(s * .13, -.58, .7, .11, "#2b1a12", "#ffe9a3"); ball((.045, .03, .045), "#ffe9a3", (s * .27, -.5, .82), 8, 6, mat="detail", grad=0)
    limb((s * .08, -.58, .45), (s * .05, -.66, .3), .04, .01, "#fff8ee", 8)
part("araignee_masse", (0, 0, 0), g)

# fantôme (crypte)
g = monstre("fantome")
lathe([(.62, .32), (.6, .5), (.5, .85), (.46, 1.2), (.4, 1.48), (.24, 1.68), (.03, 1.75)], "#dfe9ff", 24, grad=.35)
for i in range(8):
    a = i * math.pi / 4; ball((.2, .2, .2), "#b9c8f0", (.44 * math.cos(a), .44 * math.sin(a), .3), 10, 8)
for s in (-1, 1):
    ball((.1, .05, .14), "#2a2348", (s * .17, -.41, 1.24), 12, 8, mat="detail", grad=0); ball((.035, .03, .05), "#7deaff", (s * .165, -.46, 1.25), 8, 6, mat="detail", grad=0)
    limb((s * .42, -.05, 1.05), (s * .72, -.3, 1.12), .13, .09, "#dfe9ff", 12); ball(.11, "#dfe9ff", (s * .74, -.32, 1.13), 10, 8)
ball((.1, .05, .13), "#2a2348", (0, -.44, .98), 12, 8, mat="detail", grad=0)
ring(.3, .045, "#e2aa3e", loc=(0, 0, 1.64), rot=(90, 0, 0), n=20, m=6)
for i in range(5):
    a = i * 2 * math.pi / 5 - math.pi / 2; limb((.3 * math.cos(a), .3 * math.sin(a), 1.64), (.33 * math.cos(a), .33 * math.sin(a), 1.86), .06, .01, "#e2aa3e", 6)
part("fantome_masse", (0, 0, .3), g)

# diablotin (volcan)
R1, R2 = "#d8452c", "#8f2320"
g = monstre("diablotin")
for s, n in ((-1, "jambeD"), (1, "jambeG")):
    limb((s * .15, 0, .55), (s * .19, 0, .2), .12, .09, R1); box((.22, .32, .14), "#33222a", (s * .2, -.05, .07), .05, seg=3); part(f"diablotin_{n}", (s * .16, 0, .55), g)
ball((.32, .27, .34), R1, (0, 0, .78), 18, 12, grad=.3); ball((.2, .08, .22), "#ffb347", (0, -.22, .76), 12, 8, mat="detail", grad=0)
limb((0, .2, .62), (.12, .52, .5), .05, .04, R1, 8); limb((.12, .52, .5), (.2, .66, .82), .04, .03, R1, 8); plate([(-.12, 0), (0, .2), (.12, 0)], .05, R2, .01, loc=(.2, .67, .8))
part("diablotin_torse", (0, 0, .55), g); T = bpy.data.objects["diablotin_torse"]
ball((.44, .4, .38), R1, (0, 0, 1.38), 22, 16)
for s in (-1, 1):
    oeil(s * .17, -.36, 1.42, .12, "#8f2320", "#ffe9a3"); box((.22, .05, .06), R2, (s * .18, -.4, 1.58), .015, rot=(0, -s * 24, 0), mat="detail", grad=0)
    limb((s * .24, 0, 1.68), (s * .36, -.04, 1.92), .1, .06, "#f0dcae", 10); limb((s * .36, -.04, 1.92), (s * .28, -.08, 2.12), .06, .01, "#f0dcae", 10)
    limb((s * .4, 0, 1.4), (s * .66, .04, 1.52), .1, .01, R1, 8); plate([(-.035, 0), (.035, 0), (0, -.1)], .04, "#fff8ee", 0, loc=(s * .1, -.4, 1.23), mat="detail", grad=0)
ring(.13, .02, "#5b1f2a", (200, 340), 10, 6, loc=(0, -.385, 1.3), mat="detail", grad=0)
lathe([(.12, 0), (.15, .1), (.08, .26), (.01, .42)], "#ffb02e", 8, loc=(0, .02, 1.72), mat="detail", grad=.2)
part("diablotin_tete", (0, 0, 1.02), T)
for s, n in ((-1, "brasD"), (1, "brasG")):
    limb((s * .28, 0, .95), (s * .52, -.12, .7), .09, .07, R1); ball(.1, R1, (s * .53, -.13, .68), 10, 8)
    if s < 0:
        limb((-.53, -.14, .15), (-.53, -.14, 1.35), .035, .035, "#33222a", 8)
        for dx, h_ in ((-.16, 1.62), (0, 1.75), (.16, 1.62)): limb((-.53 + dx, -.14, 1.35), (-.53 + dx, -.14, h_), .035, .008, "#ffb347", 8)
        box((.38, .06, .06), "#ffb347", (-.53, -.14, 1.36), .015)
    part(f"diablotin_{n}", (s * .28, 0, .95), T)
    pts = [(s * x, z) for x, z in ((0, .1), (.35, .42), (.6, .3), (.5, .08), (.34, .12), (.26, -.08), (.12, .02), (0, -.1))]
    plate(pts if s < 0 else pts[::-1], .05, R2, .012, loc=(s * .16, .24, 1.0)); part(f"diablotin_aile{'D' if s < 0 else 'G'}", (s * .16, .24, 1.0), T)


# ------------------------------------------------------------------ boss (socle rouge sombre)
SOCLE_M = "#7d1f2c"


def socle_boss(nom):
    lathe([(.98, 0), (1.03, .04), (1.03, .2), (.95, .27), (0, .27)], SOCLE_M, 36)
    ring(.88, .025, GOLD, loc=(0, 0, .27), rot=(90, 0, 0), n=36, m=6, mat="detail")
    r = part(nom)
    g = bpy.data.objects.new(nom + "_corps", None); scene.collection.objects.link(g)
    g.parent = r; g.location = (0, 0, .27); g["pivot"] = [0, 0, 0]
    return g


# golem : blocs de pierre moussus, cœur de cristal
P1, P2, P3, MOUSSE = "#9aa1ab", "#828a96", "#6d7480", "#6fb23b"
g = socle_boss("golem")
for s, n in ((-1, "jambeD"), (1, "jambeG")):
    box((.44, .5, .3), P3, (s * .34, -.04, .15), .08, seg=3); box((.36, .38, .4), P2, (s * .32, 0, .45), .08, seg=3)
    part(f"golem_{n}", (s * .32, 0, .62), g)
box((.8, .56, .36), P3, (0, 0, .78), .1, seg=3); box((1.24, .8, .78), P1, (0, 0, 1.28), .16, seg=3)
box((.42, .1, .34), P2, (-.36, -.4, 1.45), .05); box((.36, .1, .28), P2, (.4, -.4, 1.12), .05); box((.3, .1, .22), P3, (-.36, -.4, 1.06), .05)
lathe([(0, 1.02), (.15, 1.2), (.15, 1.34), (0, 1.54)], "#7deaff", 6, loc=(.08, -.42, 0), mat="glow", smooth=False)
for x, y, z, r_ in ((-.5, .1, 1.68, .26), (-.3, .22, 1.7, .2), (.5, .15, 1.66, .24)): ball((r_, r_, r_ * .4), MOUSSE, (x, y, z), 12, 8)
part("golem_torse", (0, 0, .7), g); T = bpy.data.objects["golem_torse"]
box((.66, .58, .5), P1, (0, -.12, 1.92), .1, seg=3); box((.72, .2, .16), P2, (0, -.36, 2.08), .05, rot=(8, 0, 0)); box((.44, .2, .16), P3, (0, -.36, 1.72), .05)
for s in (-1, 1): ball((.085, .05, .06), "#ffd34d", (s * .16, -.42, 1.95), 12, 8, mat="detail", grad=0)
ball((.3, .26, .1), MOUSSE, (.06, -.02, 2.18), 14, 8); limb((.12, 0, 2.2), (.2, .02, 2.48), .02, .015, "#4c8a2c", 6)
for a in (-40, 40): ball((.11, .04, .06), "#8acb4a", (.2 + a / 400, .02, 2.5), 10, 6, rot=(0, a, 0))
part("golem_tete", (0, -.05, 1.68), T)
for s, n in ((-1, "brasD"), (1, "brasG")):
    ball((.32, .32, .3), P2, (s * .78, 0, 1.52), 10, 8, smooth=False); box((.32, .34, .46), P3, (s * .92, -.04, 1.12), .08, seg=3)
    box((.5, .52, .46), P1, (s * .96, -.1, .72), .11, seg=3)
    for k in (-1, 0, 1): box((.12, .1, .2), P2, (s * .96 + k * .15, -.37, .66), .035)
    ball((.2, .2, .09), MOUSSE, (s * .78, .04, 1.8), 12, 8)
    part(f"golem_{n}", (s * .74, 0, 1.5), T)

# sorcière : robe prune, long nez, chaudron
g = socle_boss("sorciere")
ROBE, PEAU = "#5b2a78", "#a9c46a"
lathe([(.66, .0), (.69, .05), (.56, .35), (.42, .8), (.4, 1.0), (.36, 1.14), (.2, 1.26)], ROBE, 24, scale=(1, .88, 1), grad=.3)
for i in range(12):
    a = i * math.pi / 6; plate([(-.16, .06), (.16, .06), (.06, -.1), (-.02, -.02)], .05, "#432059", 0, loc=(.62 * math.sin(a), -.55 * math.cos(a), .1), rot=(0, 0, math.degrees(a)))
lathe([(.44, .74), (.455, .77), (.45, .85), (.43, .87)], "#2b2430", 22, scale=(1, .9, 1)); box((.17, .06, .15), GOLD, (0, -.41, .81), .025)
lathe([(.38, 1.04), (.44, 1.1), (.36, 1.24), (.2, 1.32)], "#3f8a4c", 20, scale=(1, .92, 1))
part("sorciere_torse", (0, 0, .1), g); T = bpy.data.objects["sorciere_torse"]
ball((.45, .42, .44), PEAU, (0, 0, 1.64), 24, 18); limb((0, -.36, 1.62), (.03, -.78, 1.46), .1, .025, PEAU, 12); ball(.035, "#6b4a2a", (.05, -.62, 1.58), 8, 6, mat="detail")
ball((.16, .14, .13), PEAU, (0, -.3, 1.28), 12, 8)
for s in (-1, 1):
    oeil(s * .18, -.37, 1.73, .115, "#6b1f8a", "#fff3a8"); box((.24, .05, .06), "#4a4a55", (s * .19, -.4, 1.88), .015, rot=(0, -s * 24, 0), mat="detail", grad=0)
    lathe([(.02, .92), (.13, 1.08), (.16, 1.4), (.12, 1.72)], "#8d8d9c", 10, offs=[(s * .56, -.05), (s * .5, -.08), (s * .47, -.05), (s * .4, -.02)])
ring(.13, .02, "#4a1f2a", (200, 340), 10, 6, loc=(0, -.42, 1.47), mat="detail", grad=0); plate([(-.03, .03), (.03, .03), (0, -.05)], .04, "#fff8ee", 0, loc=(.05, -.44, 1.37), mat="detail", grad=0)
ball((.42, .2, .42), "#8d8d9c", (0, .32, 1.42), 14, 10)
H = "#3a2350"
lathe([(.86, 1.9), (.88, 1.93), (.84, 1.96), (.5, 2.02), (.45, 2.04)], H, 28); lathe([(.47, 1.98), (.4, 2.2), (.28, 2.46), (.17, 2.66), (.1, 2.76), (.05, 2.74), (.015, 2.64)], H, 20, offs=[(0, 0), (0, .02), (-.03, .06), (-.12, .1), (-.25, .13), (-.36, .13), (-.44, .13)], recalc=False)
lathe([(.475, 2.0), (.49, 2.02), (.46, 2.14), (.445, 2.15)], "#3f8a4c", 20); box((.18, .06, .16), GOLD, (0, -.48, 2.08), .03)
part("sorciere_tete", (0, 0, 1.25), T)
arm(-1, ROBE, PEAU, None, "#432059"); limb((-.66, -.16, .1), (-.74, -.16, 1.75), .045, .04, "#4b2e1c")
ball(.15, "#b56cff", (-.745, -.16, 1.9), 16, 12, mat="glow"); 
for a in (0, 120, 240): limb((-.74 + .1 * math.cos(math.radians(a)), -.16 + .1 * math.sin(math.radians(a)), 1.7), (-.745 + .15 * math.cos(math.radians(a)), -.16 + .15 * math.sin(math.radians(a)), 1.92), .035, .012, "#4b2e1c", 8)
part("sorciere_brasD", (-.42, 0, 1.1), T)
arm(1, ROBE, PEAU, None, "#432059"); lathe([(.05, .5), (.15, .54), (.18, .64), (.12, .74), (.07, .78), (.075, .88), (.0, .88)], "#69d84f", 14, loc=(.66, -.2, .06)); part("sorciere_brasG", (.42, 0, 1.1), T)

# dragon : assis, ailes déployées
g = socle_boss("dragon")
R1, R2, VENTRE = "#cf3a2c", "#8f2230", "#f3c66a"
lathe([(.44, .02), (.58, .14), (.6, .4), (.5, .78), (.36, 1.1), (.25, 1.3)], R1, 24, scale=(1, .92, 1), grad=.3)
for i, (z, w, y) in enumerate(((.2, .36, -.48), (.4, .37, -.5), (.6, .33, -.47), (.8, .28, -.41), (.99, .22, -.33))): box((w * 1.7, .16, .17), VENTRE, (0, y, z), .06, seg=3)
for s in (-1, 1):
    ball((.26, .34, .3), R1, (s * .46, -.06, .28), 14, 10); box((.3, .46, .16), R1, (s * .5, -.3, .08), .07, seg=3)
    for k in (-1, 0, 1): limb((s * .5 + k * .09, -.5, .07), (s * .5 + k * .1, -.63, .03), .04, .008, "#fff1d0", 8)
for i in range(5): 
    a = math.radians(70 + i * 27); b = math.radians(70 + (i + 1) * 27)
    limb((.62 * math.cos(a) , .1 + .6 * math.sin(a), .13), (.62 * math.cos(b), .1 + .6 * math.sin(b), .13 + .02 * i), .17 - .025 * i, .15 - .025 * i, R1, 12)
plate([(0, .2), (.15, 0), (0, -.12), (-.15, 0)], .06, R2, .01, loc=(-.72, -.02, .3), rot=(0, 20, 60))
for y, z, h in ((.48, .5, .22), (.44, .78, .22), (.33, 1.04, .2)): plate([(-.1, -.08), (.12, -.08), (.06, h)], .06, VENTRE, .01, loc=(0, y, z), rot=(0, 0, 90))
part("dragon_torse", (0, 0, .1), g); T = bpy.data.objects["dragon_torse"]
limb((0, .02, 1.15), (0, -.08, 1.6), .27, .23, R1, 16); ball((.4, .4, .36), R1, (0, -.12, 1.78), 22, 16); box((.46, .5, .26), R1, (0, -.52, 1.7), .11, seg=4); box((.4, .42, .13), VENTRE, (0, -.48, 1.53), .055, seg=3)
for s in (-1, 1):
    ball((.05, .03, .04), "#4a1420", (s * .12, -.775, 1.75), 8, 6, mat="detail", grad=0); oeil(s * .2, -.42, 1.93, .125, "#2b1a12", "#fff3a8")
    box((.27, .1, .08), R2, (s * .2, -.46, 2.08), .025, rot=(0, -s * 22, 0)); limb((s * .22, .02, 2.02), (s * .36, .26, 2.3), .1, .06, "#fff1d0", 10); limb((s * .36, .25, 2.29), (s * .38, .3, 2.56), .062, .01, "#fff1d0", 10)
    plate([(0, .08), (s * .3, .14), (s * .22, -.02), (s * .28, -.14), (0, -.1)][::s], .05, R2, .01, loc=(s * .34, .06, 1.72))
    plate([(-.035, .03), (.035, .03), (0, -.09)], .05, "#fff8ee", 0, loc=(s * .15, -.77, 1.59), mat="detail", grad=0)
for y, z in ((.02, 2.12), (.2, 1.98), (.28, 1.78)): plate([(-.09, -.06), (.1, -.06), (.05, .18)], .06, VENTRE, .01, loc=(0, y, z), rot=(0, 0, 90))
part("dragon_tete", (0, 0, 1.4), T)
AILE = [(0, .06), (.22, .5), (.5, .95), (.95, .86), (1.16, .46), (.98, .4), (.92, .1), (.74, .22), (.6, -.14), (.42, .06), (.2, -.2), (0, -.16)]
for s, n in ((-1, "D"), (1, "G")):
    pts = [(s * x, z) for x, z in AILE]; plate(pts if s < 0 else pts[::-1], .05, "#f08a3c", .012, loc=(s * .3, .32, 1.0))
    for a, b in (((0, 0), (.5, .95)), ((.5, .95), (1.16, .47)), ((.5, .95), (.9, .13)), ((.5, .95), (.59, -.08))): limb((s * (.3 + a[0]), .3, 1.0 + a[1]), (s * (.3 + b[0]), .3, 1.0 + b[1]), .05, .03, R2, 8)
    part(f"dragon_aile{n}", (s * .32, .3, 1.0), T)
    limb((s * .34, -.18, 1.0), (s * .46, -.46, .84), .09, .075, R1, 10); ball(.09, R1, (s * .46, -.48, .83), 10, 8)
    for k in (-1, 0, 1): limb((s * .46 + k * .05, -.54, .82), (s * .46 + k * .06, -.63, .77), .028, .006, "#fff1d0", 6)
    part(f"dragon_bras{n}", (s * .34, -.18, 1.0), T)

# ------------------------------------------------------------------ terrain (dessus à z = 0)
def soil(rng, h=1.5):
    box((1.86, 1.86, h), "#94643c", (0, 0, -h / 2 - .1), .07, grad=.3)
    for z, c in ((-.62, "#ad7d4f"), (-1.02, "#7f5433")):
        box((1.9, 1.9, .16), c, (0, 0, z), .05, rot=(0, 0, 0))
    for _ in range(7):
        s = rng.choice((0, 1, 2, 3)); a = s * math.pi / 2; u = rng.uniform(-.75, .75); z = rng.uniform(-1.4, -.5)
        ball((.09, .09, .07), rng.choice(("#c3a27c", "#6d4528", "#b08a62")), (math.cos(a) * .93 - math.sin(a) * u, math.sin(a) * .93 + math.cos(a) * u, z), 8, 6)


def grass(rng, cap="#6fb23b", drip="#5a9a30"):
    box((1.98, 1.98, .24), cap, (0, 0, -.12), .08, seg=3, grad=.1)
    for s in range(4):
        x = -.88
        while x < .9:
            w = rng.uniform(.15, .26); d = rng.uniform(.16, .38)
            plate([(-w * .7, .12), (w * .7, .12), (w * .5, -d * .5), (0, -d), (-w * .5, -d * .5)], .07, drip, .015,
                  loc=[(x, -.96, -.2), (.96, x, -.2), (x, .96, -.2), (-.96, x, -.2)][s], rot=(0, 0, s * 90))
            x += w * 1.25


def blades(rng, n=7, edge=True):
    for _ in range(n):
        a = rng.choice((0, 1, 2, 3)) * math.pi / 2; u = rng.uniform(-.85, .85)
        x, y = math.cos(a) * .82 - math.sin(a) * u, math.sin(a) * .82 + math.cos(a) * u
        for k in (-1, 0, 1):
            limb((x + k * .04, y, -.02), (x + k * .12, y, rng.uniform(.12, .22)), .035, .004, "#8acb4a", 5, mat="detail", grad=0)


def flower(x, y, c):
    limb((x, y, 0), (x, y, .24), .018, .015, "#4c8a2c", 6, mat="detail")
    for i in range(5):
        a = i * 2 * math.pi / 5; ball((.06, .06, .03), c, (x + .07 * math.cos(a), y + .07 * math.sin(a), .25), 8, 6, mat="detail", grad=0)
    ball((.045, .045, .04), "#ffd34d", (x, y, .27), 8, 6, mat="detail", grad=0)


for i, fl in enumerate(([], [(-.7, .68, "#ff7a6b")], [(.7, .7, "#ffffff"), (.72, -.66, "#ffcf4a")])):
    r = random.Random(10 + i); soil(r); grass(r); blades(r)
    for f in fl: flower(*f)
    part(f"case_herbe{i + 1}")
r = random.Random(3); soil(r); grass(r); blades(r, 4)
lathe([(.72, -.02), (.74, .015), (.0, .03)], "#d9b27c", 9, scale=(1, .92, 1)); 
for x, y in ((.3, .2), (-.35, -.25), (.1, -.45)): ball((.09, .07, .04), "#b88f5e", (x, y, .03), 8, 6)
part("case_chemin")
# pierre
r = random.Random(5); box((1.84, 1.84, 1.5), "#5d636e", (0, 0, -.82), .04)
for f in range(5):
    for i in range(3):
        for j in range(3 if f else 3):
            w = .6; c = r.choice(("#9aa1ab", "#878f9b", "#a9afb8")); off = .1 if j % 2 else -.04
            u = (i - 1) * .63 + off * (1 if abs((i - 1) * .63 + off) < .7 else 0); v = (j - 1) * .63
            if f == 0: box((w, w, .2), c, ((i - 1) * .64, v, -.1), .07)
            else:
                a = (f - 1) * math.pi / 2; z = -.5 - j * .45
                d = .9; box((.58, .14, .42), c, (math.sin(a) * d + math.cos(a) * (i - 1) * .62, -math.cos(a) * d + math.sin(a) * (i - 1) * .62, z), .06, rot=(0, 0, math.degrees(a)))
part("case_pierre")
# pont (le long de Y)
for s in (-1, 1): box((.14, 2.1, .16), "#6b4226", (s * .66, 0, -.2), .03)
for i in range(6): box((1.75, .3, .11), "#b57a43" if i % 2 else "#a56a38", ((i % 2) * .04 - .02, -.86 + i * .345, -.055), .03, rot=(0, 0, (i % 3 - 1) * 1.5))
for sx in (-1, 1):
    for sy in (-1, 1): limb((sx * .82, sy * .85, -1.6), (sx * .82, sy * .85, .62), .1, .1, "#7a4c2a", 10); cyl(.13, .13, .1, "#c7a878", (sx * .82, sy * .85, .42), 10)
    limb((sx * .82, -.85, .44), (sx * .82, 0, .27), .035, .035, "#d8bd8a", 8); limb((sx * .82, 0, .27), (sx * .82, .85, .44), .035, .035, "#d8bd8a", 8)
part("case_pont")

# ------------------------------------------------------------------ objets
def gold_coin(z=0, s=1, **k):
    lathe([(.3 * s, -.05 * s), (.34 * s, -.035 * s), (.34 * s, .035 * s), (.3 * s, .05 * s)], "#f2b632", 24, **k)


def star_pts(R, r, n=5): return [((R if i % 2 == 0 else r) * math.sin(i * math.pi / n), (R if i % 2 == 0 else r) * math.cos(i * math.pi / n)) for i in range(2 * n)]
lathe([(.3, -.055), (.35, -.035), (.35, .035), (.3, .055)], "#f2b632", 24, rot=(90, 0, 0))
ring(.27, .02, "#c98a1c", m=6, loc=(0, -.055, 0), mat="detail"); ring(.27, .02, "#c98a1c", m=6, loc=(0, .055, 0), mat="detail")
plate(star_pts(.17, .075), .14, "#ffe07a", .01, mat="detail"); part("piece")
for i in range(5): cyl(.42, .42, .13, "#f2b632" if i % 2 else "#e3a324", ((i * 7 % 3 - 1) * .03, (i * 5 % 3 - 1) * .03, .065 + i * .14), 24, bevel=.03)
part("pile_pieces")
lathe([(0, -.55), (.26, -.18), (.26, .2), (0, .6)], "#53c4f7", 6, mat="glow", smooth=False)
part("cristal")
lathe([(0, -.4), (.17, -.1), (.2, .1), (0, .5)], "#b56cff", 5, mat="glow", smooth=False); lathe([(0, -.3), (.1, -.1), (.1, .05), (0, .25)], "#d3a2ff", 5, loc=(.2, 0, -.12), rot=(0, 25, 0), mat="glow", smooth=False)
part("eclat")
def heart_pts(s): return [(s * .062 * 16 * math.sin(t) ** 3, s * .062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [2 * math.pi * i / 28 for i in range(28)]]
plate(heart_pts(.36), .2, "#e2383a", .05, seg=3); part("coeur")
ring(.17, .055, "#f2b632", loc=(0, 0, .32), n=20); limb((0, 0, .17), (0, 0, -.45), .05, .05, "#f2b632")
box((.2, .08, .08), "#f2b632", (.1, 0, -.4), .02); box((.15, .08, .08), "#f2b632", (.08, 0, -.24), .02); part("cle")
# coffre
box((1.1, .76, .46), "#9a5f2e", (0, 0, .25), .04)
for x in (-.44, .44): box((.14, .8, .5), GOLD, (x, 0, .25), .03)
box((1.14, .8, .08), GOLD, (0, 0, .46), .02); c0 = part("coffre")
bm = bmesh.new(); N = 10
prof = [(.38 * math.cos(math.pi * i / N), .34 * math.sin(math.pi * i / N)) for i in range(N + 1)]
def lid(w, k, col, x):
    plate([(a * k, b * k) for a, b in prof], w, col, .02, rot=(0, 0, 90), loc=(x, 0, .5))
bm.free(); lid(1.08, 1, "#b06f38", 0); lid(.14, 1.07, GOLD, -.44); lid(.14, 1.07, GOLD, .44)
box((.24, .1, .28), GOLD, (0, -.41, .5), .04); ball((.045, .03, .045), DARK, (0, -.465, .52), 8, 6, mat="detail"); part("coffre_couvercle", (0, .38, .5), c0)
# pièges
box((1.5, 1.5, .12), "#767d88", (0, 0, .06), .03); part("pics_socle")
for i in range(4):
    for j in range(4): cyl(.13, .0, .62, "#c2cad4", (-.51 + i * .34, -.51 + j * .34, .31), 10)
part("pics")
lathe([(.46, 0), (.5, .03), (.48, .13), (.3, .16)], "#6d7682", 22)
part("ressort_socle")
bm = bmesh.new(); P = [Vector((.28 * math.cos(t), .28 * math.sin(t), .5 * t / (2 * math.pi * 4))) for t in [2 * math.pi * 4 * i / 64 for i in range(65)]]
bm.free()
cu = bpy.data.curves.new("r", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .045; cu.bevel_resolution = 2
sp = cu.splines.new("POLY"); sp.points.add(64)
for p, v in zip(sp.points, P): p.co = (*v, 1)
o = bpy.data.objects.new("r", cu); scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
o = bpy.data.objects.new("r", me); scene.collection.objects.link(o); finish(o, "#aab4c0"); part("ressort_spirale")
lathe([(.44, 0), (.5, .04), (.5, .13), (.4, .2), (0, .22)], "#de3b32", 24); part("ressort_plateau")
# stèle d'énigme
plate([(-.42, 0), (.42, 0), (.46, .9), (.32, 1.18), (0, 1.3), (-.32, 1.18), (-.46, .9)], .3, "#8d95a3", .06)
box((1.1, .5, .16), "#6f7783", (0, 0, .08), .05); 
text("?", .95, "#7deaff", .03, loc=(0, -.16, .7), mat="glow"); text("?", .95, "#7deaff", .03, loc=(0, .16, .7), rot=(0, 0, 180), mat="glow"); part("stele")
limb((0, 0, -.05), (0, 0, 1.25), .07, .06, "#7a4c2a", 10); ball(.09, "#7a4c2a", (0, 0, 1.27), 10, 8)
plate([(-.12, -.13), (.42, -.13), (.6, 0), (.42, .13), (-.12, .13)], .09, "#c08a50", .02, loc=(0, -.07, 1.02), rot=(0, -4, 0)); plate([(.12, -.12), (-.38, -.12), (-.55, 0), (-.38, .12), (.12, .12)], .09, "#de3b32", .02, loc=(0, -.09, .7), rot=(0, 5, 0))
part("panneau")
# caisse, tonneau
box((.8, .8, .8), "#c08a50", (0, 0, .4), .03)
for a in (0, 90, 180, 270):
    R = math.radians(a)
    def P2(x, y, z): return (x * math.cos(R) - y * math.sin(R), x * math.sin(R) + y * math.cos(R), z)
    for x in (-.34, .34): box((.14, .08, .84), "#8a5a33", P2(x, -.4, .4), .02, rot=(0, 0, a))
    for z in (.07, .73): box((.84, .08, .14), "#8a5a33", P2(0, -.4, z), .02, rot=(0, 0, a))
    box((.8, .05, .12), "#8a5a33", P2(0, -.39, .4), .015, rot=(0, 45, a))
part("caisse")
lathe([(.3, 0), (.39, .25), (.41, .45), (.39, .65), (.3, .9)], "#a9713d", 16)
for z, r_ in ((.14, .37), (.45, .425), (.76, .37)): lathe([(r_, z - .05), (r_ + .01, z - .04), (r_ + .01, z + .04), (r_, z + .05)], "#6d7682", 16)
part("tonneau")
# porte d'arrivée : drapeau à damier
lathe([(.34, 0), (.36, .05), (.2, .16), (.0, .18)], "#767d88", 20); limb((0, 0, .1), (0, 0, 2.3), .055, .05, "#8d95a3"); ball(.1, "#c2cad4", (0, 0, 2.34), 12, 8); part("drapeau_mat")
bm = bmesh.new(); g_ = [[bm.verts.new((.05 + i * .2, .09 * math.sin(i * 1.05) , 2.2 - j * .2 - .04 * math.sin(i * .9))) for j in range(5)] for i in range(7)]
bm.free()
for i in range(6):
    for j in range(4):
        a = .09 * math.sin(i * 1.05); b = .09 * math.sin((i + 1) * 1.05); za = -.04 * math.sin(i * .9); zb = -.04 * math.sin((i + 1) * .9)
        bm = bmesh.new(); z = 2.2 - j * .2
        q = [bm.verts.new(p) for p in ((.05 + i * .2, a - .015, z + za), (.25 + i * .2, b - .015, z + zb), (.25 + i * .2, b - .015, z - .2 + zb), (.05 + i * .2, a - .015, z - .2 + za),
                                       (.05 + i * .2, a + .015, z + za), (.25 + i * .2, b + .015, z + zb), (.25 + i * .2, b + .015, z - .2 + zb), (.05 + i * .2, a + .015, z - .2 + za))]
        for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)): bm.faces.new([q[k] for k in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        finish(raw(bm), "#f7f4ea" if (i + j) % 2 else "#2b2b33", grad=0)
part("drapeau", (0, 0, 0))
# végétation et décor
limb((0, 0, -.05), (.03, 0, .8), .17, .11, "#7a4c2a", 10)
for x, y, z, s, c in ((0, 0, 1.25, .62, "#5a9a30"), (.36, -.1, 1.05, .4, "#6fb23b"), (-.36, .08, 1.08, .42, "#4f8c2b"), (.05, -.1, 1.68, .42, "#7fc246")): ball((s, s, s * .85), c, (x, y, z), 14, 10, grad=.25)
part("arbre")
limb((0, 0, -.05), (0, 0, .4), .13, .11, "#6b4226", 10)
for i, (R, z) in enumerate(((.62, .3), (.5, .72), (.36, 1.12))): cyl(R, .06, .72, ("#2f7a4a", "#378a54", "#41995f")[i], (0, 0, z + .36), 12, grad=.25)
part("sapin")
for x, y, s, c in ((0, 0, .34, "#5a9a30"), (.27, .05, .25, "#6fb23b"), (-.26, -.04, .26, "#66a837")): ball((s, s, s * .8), c, (x, y, s * .55), 12, 8, grad=.25)
part("buisson")
r = random.Random(8)
for x, y, s in ((0, 0, .34), (.34, .1, .2), (-.24, -.2, .16)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    for v in bm.verts: v.co *= r.uniform(.85, 1.12)
    finish(raw(bm), "#969eab", loc=(x, y, s * .5), scale=(s, s, s * .8), smooth=False)
part("rocher")
for x, y, s in ((0, 0, 1), (.24, .1, .65)):
    limb((x, y, -.02), (x, y, .26 * s), .07 * s, .06 * s, "#f3e6cf", 10)
    shell((.21 * s, .21 * s, .19 * s), lambda a, b, c: c > -.05, "#d8382e", .02, 16, 12, loc=(x, y, .24 * s))
    for a in (0, 2.1, 4.2): ball(.04 * s, "#fff4e2", (x + .13 * s * math.cos(a), y + .13 * s * math.sin(a), .4 * s), 8, 6, mat="detail")
part("champignon")
# décors des autres mondes : arbre mort, tombe, bougies, petit volcan
limb((0, 0, -.05), (.05, 0, .75), .17, .11, "#6a5a6e", 10); limb((.05, 0, .7), (-.08, .03, 1.35), .11, .06, "#6a5a6e", 8); limb((-.08, .03, 1.33), (.06, 0, 1.75), .06, .012, "#6a5a6e", 8)
for a, b_, r_ in (((.04, 0, .7), (.5, .05, 1.15), .075), ((.5, .05, 1.14), (.58, 0, 1.5), .045), ((.48, .05, 1.12), (.78, .1, 1.2), .04), ((-.06, .02, 1.1), (-.48, -.05, 1.4), .06), ((-.47, -.05, 1.39), (-.5, 0, 1.7), .035)): limb(a, b_, r_, r_ * .5 if r_ > .05 else .01, "#6a5a6e", 8)
part("arbre_mort")
plate([(-.36, 0), (.36, 0), (.36, .62), (.25, .86), (0, .97), (-.25, .86), (-.36, .62)], .2, "#a3a8bd", .04, rot=(-4, 3, 0)); box((.95, .42, .12), "#7b8096", (0, 0, .05), .04)
box((.07, .05, .4), "#666b82", (.0, -.11, .58), .01, mat="detail"); box((.27, .05, .07), "#666b82", (0, -.11, .65), .01, mat="detail"); part("tombe")
for x, y, h_ in ((0, 0, .5), (.24, .08, .34), (-.2, .12, .26)):
    cyl(.1, .1, h_, "#f3e6cf", (x, y, h_ / 2), 12, bevel=.02); lathe([(.03, 0), (.055, .06), (.01, .2)], "#ffb02e", 8, loc=(x, y, h_), mat="detail", grad=0)
part("bougies")
cyl(.75, .3, .85, "#54424a", (0, 0, .42), 9, smooth=False, grad=.3); lathe([(.24, 0), (.27, .05), (0, .07)], "#ff8a2a", 9, loc=(0, 0, .82), mat="detail", grad=0)
for a in (.4, 2.4, 4.6): limb((.26 * math.cos(a), .26 * math.sin(a), .86), (.6 * math.cos(a), .6 * math.sin(a), .22), .06, .09, "#ff8a2a", 6, mat="detail", grad=0)
part("volcan")
# dés : la face « n » pointe selon l'axe indiqué ; 1:+Z 6:-Z 2:-Y 5:+Y 3:+X 4:-X
for name, c in (("de_violet", "#7d3fc9"), ("de_orange", "#ec8a20")):
    box((1, 1, 1), c, (0, 0, 0), .12, seg=3, grad=.12)
    for n, rot, loc in (("2", (0, 0, 0), (0, -.5, 0)), ("5", (0, 0, 180), (0, .5, 0)), ("3", (0, 0, 90), (.5, 0, 0)), ("4", (0, 0, -90), (-.5, 0, 0)), ("1", (-90, 0, 0), (0, 0, .5)), ("6", (90, 0, 0), (0, 0, -.5))):
        text(n, .72, "#ffe9a3", .012, rot=rot, loc=loc, mat="detail")
    part(name)
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=.8); finish(raw(bm), "#25a9a4", bevel=.03, smooth=False); part("d20")
# cartes (dos), jetons
for name, c, c2, g in (("carte_bleue", "#34406f", "#465594", "#6fc3f2"), ("carte_rouge", "#8c2b28", "#ab3a34", "#ff9a4a"), ("carte_verte", "#23683a", "#2f8449", "#b6e05a")):
    def rr(w, h, q=.12): return [(-w + q, -h), (w - q, -h), (w, -h + q), (w, h - q), (w - q, h), (-w + q, h), (-w, h - q), (-w, -h + q)]
    k = dict(rot=(-90, 0, 0))
    plate(rr(1, 1.45), .05, c, .012, loc=(0, 0, .025), **k)
    plate(rr(.88, 1.33), .012, GOLD, 0, loc=(0, 0, .054), mat="detail", **k); plate(rr(.83, 1.28), .012, c2, 0, loc=(0, 0, .058), mat="detail", **k)
    plate(star_pts(.62, .4, 8), .012, GOLD, 0, loc=(0, 0, .064), mat="detail", **k); plate(star_pts(.5, .34, 8), .012, c, 0, loc=(0, 0, .07), mat="detail", **k)
    plate([(0, .3), (.2, 0), (0, -.3), (-.2, 0)], .05, g, .01, loc=(0, 0, .08), mat="glow", **k); part(name)
for name, c in (("jeton_vert", "#3f9a45"), ("jeton_rouge", "#d03a30"), ("jeton_bleu", "#2f78c4")):
    lathe([(.4, 0), (.45, .04), (.45, .12), (.4, .16), (.33, .16), (.31, .12), (0, .12)], c, 26)
    plate(heart_pts(.2), .04, "#fff1d0", .008, rot=(-90, 0, 0), loc=(0, 0, .14), mat="detail"); part(name)
# table et tapis : 6 x 9 cases, centre à l'origine, dessus du tapis à z = 0
W, H = 9.4, 12.4
for i in range(9): box((3.96, 44, .5), ("#7a4c2c", "#84532f", "#704527")[i % 3], (-16 + i * 4, 0, -.62), .06, grad=.05)
part("table")
box((W * 2, H * 2, .3), "#2f6470", (0, 0, -.17), .1, grad=0)
def strip(w, h, t, col, z):
    for s in (-1, 1): box((w * 2 + t, t, .03), col, (0, s * h, z), 0, mat="detail", grad=0); box((t, h * 2 + t, .03), col, (s * w, 0, z), 0, mat="detail", grad=0)
strip(W - .35, H - .35, .12, GOLD, -.01); strip(W - 1.5, H - 1.5, .12, GOLD, .0)
box((W * 2 - 3, H * 2 - 3, .06), "#e9d6ad", (0, 0, -.03), 0, mat="detail", grad=0)
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = sx * (W - .92), sy * (H - .92)
        plate([(0, .5), (.5, 0), (0, -.5), (-.5, 0)], .03, GOLD, 0, rot=(-90, 0, 0), loc=(x, y, 0), mat="detail"); plate([(0, .3), (.3, 0), (0, -.3), (-.3, 0)], .03, "#6fc3f2", 0, rot=(-90, 0, 0), loc=(x, y, .01), mat="detail")
for i in range(-4, 5):
    for s in (-1, 1): plate([(0, .22), (.6, 0), (0, -.22), (-.6, 0)], .03, "#58929b", 0, rot=(-90, 0, 0), loc=(i * 1.7, s * (H - .92), -.005), mat="detail")
for i in range(-6, 7):
    for s in (-1, 1): plate([(0, .6), (.22, 0), (0, -.6), (-.22, 0)], .03, "#58929b", 0, rot=(-90, 0, 0), loc=(s * (W - .92), i * 1.7, -.005), mat="detail")
r = random.Random(4)
for _ in range(16):
    x, y, a = r.uniform(-6.5, 6.5), r.uniform(-9.5, 9.5), r.uniform(0, 6)
    for _ in range(3):
        a += r.uniform(-.7, .7); l = r.uniform(.5, 1.1); x2, y2 = x + l * math.cos(a), y + l * math.sin(a)
        limb((x, y, -.004), (x2, y2, -.004), .025, .015, "#cbb283", 4, mat="detail", grad=0); x, y = x2, y2
part("tapis")

# ------------------------------------------------------------------ export
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in scene.objects if o.type == "MESH")
print("objets", len(scene.objects), "triangles", tris)
glb = os.path.join(OUT, "modeles.glb")
for o in scene.objects:
    if "pivot" in o: del o["pivot"]
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "modeles.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_yup=True, export_apply=False, export_texcoords=False,
                          export_vertex_color="ACTIVE", export_animations=False)
js = os.path.join(OUT, "..", "..", "..", "trois-cristaux", "modeles.js")
with open(glb, "rb") as f, open(js, "w") as g:
    g.write("// Modèles 3D exportés de Blender (voir outils/trois-cristaux/blender/modeles.py). GLB encodé en base64.\nexport const GLB = \"" + base64.b64encode(f.read()).decode() + "\";\n")
print("glb", os.path.getsize(glb) // 1024, "Ko")

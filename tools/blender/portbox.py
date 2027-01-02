"""Shipping containers for Pier 9 (Chapter 4). blender -b --factory-startup -P portbox.py -- [noprev]
Metres, y up. A box: origin at the middle of its underside, length along z, doors at +z. Ends are parts of their own with their outer
plane at z = 0, so that one body serves a shut, an open or a hidden end. src/world/portprops.js places them and knows PITCH and DEPTH
(the corrugation), so that painted names follow the folds."""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np, common as c, hard as h, kit
from mathutils import Matrix, Vector
PI = math.pi; T0 = time.time(); c.reset()
c.COL.update(dict(skin=((.22, .05, .03), 0, .5), frame=((.16, .04, .025), 0, .5), cast=((.05, .05, .05), .6, .6), galv=((.4, .41, .42), .9, .5), rubber=((.006,) * 3, 0, .9), ply=((.3, .2, .1), 0, .7), dark=((.01,) * 3, 0, .9), tag=((.5, .5, .48), .8, .4), steel=((.42, .43, .44), 1, .32), grey=((.2, .21, .21), .1, .5), yellow=((.55, .34, .02), 0, .5), tank=((.5, .5, .48), .7, .35), inner=((.3, .3, .28), 0, .6)))
c.UVK.update({k: 1. for k in c.COL}); rng = np.random.RandomState(11)
W, H = 2.438, 2.595; PITCH, DEPTH = .278, .036; PART = 'x'
def part(n): global PART; PART = n
def fin(o, sharp=36): return h.finish(o, PART, .3, 0, 'p', sharp)
def bev(o, w, seg=1, sharp=36, angle=32): h.bevel(o, w, seg, angle); return fin(o, sharp)
def box(m, x0, y0, z0, x1, y1, z1, b=.008, seg=1, **k): o = h.box('b', m, abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, **k); return bev(o, b, seg) if b else fin(o)
def cyl(m, r, le, x, y, z, axis='y', seg=20, b=.006, r2=None): o = h.cyl('c', m, r, le, x, y, z, axis, r2, seg); return bev(o, b, 1, 42) if b else fin(o, 42)
def rod(m, a, b, r, seg=8): return fin(kit.rod(m, a, b, r, seg), 50)
T = Matrix.Translation; RX = lambda a: Matrix.Rotation(a, 4, 'X'); RY = lambda a: Matrix.Rotation(a, 4, 'Y'); RZ = lambda a: Matrix.Rotation(a, 4, 'Z')
def folds(a, b, pitch=PITCH, depth=DEPTH, out=.27):
    """trapezoid folds from a to b: [(t, how far in)]; starts and ends on the outer flat"""
    n = max(1, round((b - a) / pitch)); p = (b - a) / n; o = [(a, 0.)]
    for i in range(n): s = a + i * p; o += [(s + p * out / 2 + 0, 0.), (s + p * (.5 - out / 2), depth), (s + p * (.5 + out / 2), depth), (s + p * (1 - out / 2), 0.)]
    return o + [(b, 0.)]
def sheet(m, prof, vs, f, want, warp=None, sharp=14):
    """a folded sheet: prof along, vs across; f(t, v, d) -> point; want: the way it faces"""
    P = [[Vector(f(t, v, d)) for t, d in prof] for v in vs]
    if warp: P = [[p + Vector(warp(p)) for p in r] for r in P]
    n = len(prof); V = [p for r in P for p in r]; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(vs) - 1) for i in range(n - 1)]
    a, b, d = (V[F[0][k]] for k in (0, 1, 2)); nr = (b - a).cross(d - a)
    if nr.dot(Vector(want)) < 0: F = [q[::-1] for q in F]
    me = bpy.data.meshes.new('s'); me.from_pydata(V, [], F); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); me.materials.append(c.mat(m)); return fin(o, sharp)
def casting(x, y, z):
    """a corner casting 178 x 162 x 118 with its three holes; x, y, z: signs of the corner it fills, at the real corner given by C"""
    (sx, cx), (sy, cy), (sz, cz) = x, y, z
    o = h.box('k', 'cast', .162, .118, .178, cx - sx * .081, cy - sy * .059, cz - sz * .089)
    for q in (h.box('c', 'dark', .065, .2, .124, cx - sx * .081, cy, cz - sz * .089), h.box('c', 'dark', .1, .05, .079, cx, cy - sy * .059, cz - sz * .089), h.box('c', 'dark', .065, .05, .1, cx - sx * .081, cy - sy * .059, cz)): h.boolean(o, q)
    bev(o, .006)
def body(name, L, warp=None, sides='fold', rows=(0, 1), roof=True):
    Z = L / 2; part(name); wz = Z - .13; y0, y1 = .155, H - .075; vs = [y0 + (y1 - y0) * k for k in rows]
    wf = warp or None
    for s in (-1, 1):
        if sides == 'fold': sheet('skin', folds(-wz, wz), vs, lambda t, v, d, s=s: (s * (W / 2 - .010 - d), v, t), (s, 0, 0), wf)
        else: sheet('skin', folds(-wz, wz, .1, .005, .8), vs, lambda t, v, d, s=s: (s * (W / 2 - .008 - d), v, t), (s, 0, 0), wf, 10)
    if roof: sheet('skin', folds(-Z + .1, Z - .1, .21, .018), [-W / 2 + .05, -.4, .4, W / 2 - .05] if warp else [-W / 2 + .05, W / 2 - .05], lambda t, v, d: (v, H - .012 - d, t), (0, 1, 0), wf)
    for s in (-1, 1):
        box('frame', s * (W / 2 - .060), H - .075, -Z + .15, s * W / 2, H - .010, Z - .15, .008)               # top side rail
        o = h.prism('r', 'frame', [(s * W / 2, .02), (s * W / 2, .165), (s * (W / 2 - .05), .165), (s * (W / 2 - .05), .03), (s * (W / 2 - .09), .02)], -Z + .15, Z - .15, 'z'); bev(o, .006)   # bottom side rail
        if L < 7: [box('dark', s * (W / 2 + .001), .040, q * 1.03 - .18, s * (W / 2 - .01), .145, q * 1.03 + .18, 0) for q in (-1, 1)]     # fork pockets
        for e in (-1, 1):
            o = h.prism('p', 'frame', [(s * W / 2, e * (Z - .005)), (s * W / 2, e * (Z - .15)), (s * (W / 2 - .05), e * (Z - .15)), (s * (W / 2 - .05), e * (Z - .07)), (s * (W / 2 - .13), e * (Z - .06)), (s * (W / 2 - .13), e * (Z - .005))], 0, 1, 'z')
            kit.xf(o, Matrix(((1, 0, 0, 0), (0, 0, H - .2, .1), (0, 1, 0, 0), (0, 0, 0, 1)))); bev(o, .008)     # corner post
            for yy, cy in ((-1, 0), (1, H)): casting((s, s * (W / 2 + .004)), (yy, cy), (e, e * Z))
    for e in (-1, 1): box('frame', -W / 2 + .15, H - .12, e * (Z - .07), W / 2 - .15, H - .015, e * (Z - .004), .008); box('frame', -W / 2 + .15, .015, e * (Z - .11), W / 2 - .15, .15, e * (Z - .004), .008)
    if name in ('c20', 'c40'): part('under' + name[1:])
    for z in np.arange(-Z + .5, Z - .4, .6) if PART.startswith('under') else []: box('dark', -W / 2 + .06, .03, z - .03, W / 2 - .06, .13, z + .03, 0)
ROWS5 = tuple(k / 6 for k in range(7))
body('c20', 5.97); body('c40', 11.97); body('r40', 11.97, sides='flat')
# a box that was dropped: one side stove in, the roof creased, the top rail bent with it
def bash(p):
    k = math.exp(-((p.z - .9) / 1.1) ** 2 - ((p.y - 1.5) / .75) ** 2); r = math.exp(-((p.z + 1.2) / .7) ** 2) if p.y > H - .08 else 0
    w_ = max(0, min(1, (p.y - .155) / .25, (H - .075 - p.y) / .25)) if abs(p.x) > .9 else 1; k *= w_
    j = w_ * math.exp(-((p.z + 1.4) / .8) ** 2 - ((p.y - .9) / .6) ** 2)
    return (-.34 * k if p.x > .9 else .24 * j if p.x < -.9 else 0, -.17 * r * (1 - (p.x / 1.3) ** 2), .10 * k * (p.z - .9) if p.x > .9 else 0)
body('c20d', 5.97, bash, rows=ROWS5)
# ------------------------------------------------------------------ ends: outer plane at z = 0, the box lies behind it
part('front'); sheet('skin', folds(-W / 2 + .12, W / 2 - .12, .25, .045), [.15, H - .12], lambda t, v, d: (t, v, -.02 - d), (0, 0, 1))
def leaf(m='skin', gear=True, x0=.01, x1=1.085):
    """one door leaf from its free edge x0 to its hinge edge x1, outer face at z = -.01"""
    ys = [.165, .30, .36, .80, .86, 1.32, 1.38, 1.84, 1.90, 2.30, 2.36, 2.465]; pr = [(y, 0. if (i // 2) % 2 == 0 else .028) for i, y in enumerate(ys)]
    sheet(m, pr, [x0 + .035, x1 - .03], lambda t, v, d: (v, t, -.016 - d), (0, 0, 1))
    for a, b in ((x0, x0 + .05), (x1 - .05, x1)): box(m, a, .165, -.06, b, 2.465, -.010, .006)
    for a, b in ((.165, .2), (2.43, 2.465)): box(m, x0, a, -.06, x1, b, -.010, .006)
    box('rubber', x0 - .012, .15, -.05, x1 + .010, .168, -.018, 0); box('rubber', x0 - .012, 2.462, -.05, x1 + .010, 2.48, -.018, 0); box('rubber', x1, .15, -.05, x1 + .012, 2.48, -.018, 0); box('rubber', x0 - .012, .15, -.05, x0 + .004, 2.48, -.018, 0)
    for y in (.32, .95, 1.66, 2.28): box(m, x1 - .11, y - .05, -.014, x1 + .035, y + .05, .004, .004); cyl('galv', .016, .13, x1 + .028, y, .004, 'y', 10, 0)
    if not gear: return
    for k, x in enumerate((x0 + .26, x0 + .74)):
        cyl('galv', .017, 2.42, x, 1.31, .030, 'y', 10, 0)
        for y in (.13, 2.50): box('galv', x - .045, y - .030, .0, x + .045, y + .030, .042, .006); box('cast', x - .065, y - .045, -.012, x + .065, y + .045, .006, .004)
        for y in (.42, .82, 1.58, 2.12): box('galv', x - .05, y - .028, -.014, x + .05, y + .028, .012, .004); cyl('galv', .027, .05, x, y, .030, 'y', 10, 0)
        sg = -1 if k else 1; y = 1.10 + .16 * (k == 0)
        o = h.box('hd', 'galv', .40, .030, .012, x + sg * .20, y, .052); bev(o, .004); box('galv', x - .03, y - .045, .012, x + .03, y + .045, .06, .006); box('galv', x + sg * .36 - .035, y - .07, -.014, x + sg * .36 + .035, y + .05, .036, .005); box('tag', x + sg * .36 - .012, y - .11, .034, x + sg * .36 + .012, y - .04, .044, .003)
part('doorL'); leaf()
bm_ = [o for o in bpy.data.objects if o.name.startswith('doorL')]
def mirror(src, dst):
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] == src]:
        q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q); q.data.transform(Matrix.Diagonal((-1, 1, 1, 1))); q.data.flip_normals(); q.name = dst + '.p'
mirror('doorL', 'doorR')
# the back of a leaf, only for doors that stand open: the same folds seen from the inside
part('backL'); _ys = [.165, .30, .36, .80, .86, 1.32, 1.38, 1.84, 1.90, 2.30, 2.36, 2.465]
sheet('skin', [(y, 0. if (i // 2) % 2 == 0 else .028) for i, y in enumerate(_ys)], [.045, 1.055], lambda t, v, d: (v, t, -.019 - d), (0, 0, -1))
mirror('backL', 'backR')
part('plate'); box('tag', .62, .62, -.016, .80, .76, -.010, .002)
# the inside of an open box, seen from +z: lining, ply floor, lashing rings
part('in20'); Z = 5.97 / 2
for s in (-1, 1): sheet('inner', folds(-Z + .13, Z - .13), [.17, H - .018], lambda t, v, d, s=s: (s * (W / 2 - .014 - d), v, t), (-s, 0, 0))
sheet('inner', folds(-W / 2 + .05, W / 2 - .05, .25, .045), [.17, H - .018], lambda t, v, d: (t, v, -Z + .024 + d), (0, 0, 1)); sheet('inner', folds(-Z + .02, Z - .1, .21, .018), [-W / 2 + .012, W / 2 - .012], lambda t, v, d: (v, H - .016 - d, t), (0, -1, 0))
for i in range(5): w = (W - .12) / 5; box('ply', -W / 2 + .06 + i * w + .002, .14, -Z + .05, -W / 2 + .06 + (i + 1) * w - .002, .17, Z - .05, 0)
# ------------------------------------------------------------------ the machine end of a refrigerated box
part('reef'); box('grey', -W / 2 + .14, .16, -.32, W / 2 - .14, H - .13, -.05, .01)
box('skin', -1.0, 1.62, -.055, 1.0, 2.40, -.022, .01); [box('dark', -.92 + i * .155, 1.70, -.024, -.92 + i * .155 + .125, 1.80, -.018, 0) for i in range(12)]
for s in (-1, 1): o = h.lathe('f', 'dark', [(.10, -.05), (.29, -.05), (.29, -.012), (.27, -.012), (.27, -.03), (.10, -.03)], s * .48, 2.10, 28); fin(o, 30); [fin(kit.torus('grey', r, .006, T((s * .48, 2.10, -.014)), 28, 5), 60) for r in (.09, .15, .21, .27)]
box('dark', -1.0, .22, -.056, 1.0, 1.56, -.046, 0)
o = h.lathe('f', 'grey', [(.34, -.05), (.37, -.05), (.37, .0), (.34, .0)], .42, .98, 32); fin(o, 30); [fin(kit.torus('galv', r, .006, T((.42, .98, -.004)), 30, 5), 60) for r in (.06, .12, .18, .24, .30)]; cyl('dark', .05, .04, .42, .98, -.02, 'z', 14, .004)
for a in range(4): an = a * PI / 2 + .4; o = h.box('bl', 'galv', .27, .15, .006, .42 + .17 * math.cos(an), .98 + .17 * math.sin(an), -.03, rz=an, rx=.5); fin(o)
box('grey', -.95, .86, -.05, -.25, 1.50, -.018, .01); box('dark', -.84, 1.22, -.02, -.42, 1.42, -.014, .004); box('yellow', -.90, .92, -.019, -.62, 1.02, -.014, 0); box('grey', -.95, .26, -.05, -.05, .80, -.02, .01); cyl('dark', .15, .5, -.62, .52, .0, 'x', 20, .02); cyl('cast', .11, .26, -.20, .50, .0, 'x', 18, .02)
for i in range(4): x = .15 + i * .2; rod('galv', (x, .26, -.03), (x, .50, -.03), .012); rod('galv', (-.1, .30 + i * .05, -.035), (.95, .30 + i * .05, -.035), .010)
# ------------------------------------------------------------------ a 20 ft tank in its frame
part('tank20'); Z = 5.97 / 2; R = 1.12; cy = 1.30
prof_ = [(.02, -Z + .30)] + [(R * math.sin(a), -Z + .30 + .36 * (1 - math.cos(a))) for a in np.linspace(.25, PI / 2, 7)] + [(R, Z - .66)] + [(R * math.sin(a), Z - .30 - .36 * (1 - math.cos(a))) for a in np.linspace(PI / 2, .25, 7)] + [(.02, Z - .30)]
o = h.lathe('t', 'tank', prof_, 0, cy, 40); fin(o, 30)
for z in (-1.9, -.95, 0, .95, 1.9): fin(kit.torus('tank', R + .01, .022, T((0, cy, z)), 40, 6), 60)
for s in (-1, 1):
    box('frame', s * (W / 2 - .09), .02, -Z + .1, s * W / 2, .15, Z - .1, .008); box('frame', s * (W / 2 - .07), H - .09, -Z + .1, s * W / 2, H - .01, Z - .1, .008)
    for e in (-1, 1):
        box('frame', s * (W / 2 - .13), .1, e * (Z - .13), s * W / 2, H - .1, e * (Z - .01), .01); rod('frame', (s * (W / 2 - .08), .2, e * (Z - .12)), (s * .55, .2, e * (Z - .75)), .05); rod('frame', (s * (W / 2 - .05), H - .1, e * (Z - .1)), (s * (W / 2 - .05), .15, e * (Z - 1.5)), .035)
        for yy, cy_ in ((-1, 0), (1, H)): casting((s, s * (W / 2 + .004)), (yy, cy_), (e, e * Z))
        box('frame', -W / 2 + .13, .03 if s < 0 else H - .12, e * (Z - .11), W / 2 - .13, .14 if s < 0 else H - .02, e * (Z - .01), .008)
    o = h.box('sd', 'frame', .08, .5, 4.4, s * .62, .30, 0); bev(o, .01)
for i in range(4): box('galv', -.28 + i * .15, H - .05, -2.2, -.17 + i * .15, H - .02, 2.2, 0)
cyl('steel', .26, .14, .0, 2.44, 1.3, 'y', 26, .01); cyl('cast', .30, .03, .0, 2.40, 1.3, 'y', 26, .005); [rod('galv', (.27 * math.cos(a), 2.47, 1.3 + .27 * math.sin(a)), (.33 * math.cos(a), 2.50, 1.3 + .33 * math.sin(a)), .014, 6) for a in np.arange(0, 6.2, 1.05)]
for s in (-1, 1): rod('galv', (.72 + s * .16, .2, Z - .02), (.72 + s * .16, H - .05, Z - .02), .014)
for i in range(8): rod('galv', (.56, .35 + i * .28, Z - .02), (.88, .35 + i * .28, Z - .02), .011)
cyl('steel', .06, .22, -.1, .36, Z - .28, 'z', 16, .006); cyl('cast', .09, .03, -.1, .36, Z - .18, 'z', 16, .004); box('yellow', -.04, .44, Z - .32, .22, .47, Z - .28, .004); box('grey', -.34, .2, Z - .34, .18, .24, Z - .06, .004)
# ------------------------------------------------------------------ out
OUT = os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')
import pack; objs = [o for o in bpy.data.objects if o.type == 'MESH']; n = {}
for o in objs: n[o.name.split('.')[0]] = n.get(o.name.split('.')[0], 0) + sum(len(p.vertices) - 2 for p in o.data.polygons)
print('packed', pack.pack(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/portbox.bin'), objs), n, round(time.time() - T0, 1), 's')
if 'noprev' not in sys.argv:
    import portprev; portprev.sheet(OUT, 'portbox', [['c20d', 'doorL', 'tank20']], dict(c20=3.2, c20d=3.2, tank20=3.2, doorL=1.4, doorR=1.4, r40=3.2, reef=3, in20=3), depth=14)

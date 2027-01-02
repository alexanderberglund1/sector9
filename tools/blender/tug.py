"""The harbor tug Kittiwake (Chapter 4). blender -b --factory-startup -P tug.py -- [noprev]
24.6 m long, 7.8 m wide. Metres, y up, bow towards +z, origin amidships on the waterline. src/world/portprops.js places her.
Part names: hull, house, gear (deck machinery), glass, lamps, mast."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as c; c.reset()
from portkit import *
c.COL.update(dict(hull=((.03, .07, .06), 0, .5), boot=((.18, .03, .02), 0, .6), deck=((.13, .05, .035), .1, .8), cream=((.60, .56, .45), 0, .45), ochre=((.55, .30, .06), 0, .5), dark=((.02, .022, .024), .3, .7), iron=((.035,) * 3, .7, .6), steel=((.42, .43, .44), 1, .32), galv=((.3, .31, .32), .9, .5), grey=((.2, .21, .21), .1, .5), rubber=((.006,) * 3, 0, .9), glass=((.01, .012, .014), .2, .05), lamp=((.9, .9, .85), 0, .3), lampR=((.5, .02, .01), 0, .3), lampG=((.02, .3, .08), 0, .3), red=((.4, .02, .01), 0, .4), orange=((.6, .2, .02), 0, .4), wood=((.22, .10, .04), 0, .5), rope=((.3, .25, .16), 0, .95), rust=((.14, .06, .03), .3, .8), sign=((.01,) * 3, 0, .2), yellow=((.55, .34, .02), 0, .5), brass=((.55, .4, .15), 1, .3)))
c.UVK.update({k: 1. for k in c.COL})
L0, L1 = -11.9, 12.1                                   # transom, stem at deck height
def half(z):                                           # half breadth of the deck
    if z < -6: t = (z + 11.9) / 5.9; return 3.0 + .78 * math.sin(t * PI / 2)
    if z < 3: return 3.78
    t = (z - 3) / 9.1; return max(.06, 3.78 * (1 - t ** 2.5) ** .62)
def sheer(z): t = (z + 3) / 15 if z > -3 else (-3 - z) / 9; return 1.15 + (1.55 * t ** 2 if z > -3 else .25 * t ** 2)   # deck height over water
ZS = sorted(set(list(np.linspace(L0, 3, 12)) + list(np.linspace(3, 10, 9)) + [10.7, 11.3, 11.7, 11.95, 12.08]))
def section(z, grow=0., top=None, n=8):                # one side of the hull from keel to deck edge
    b = half(z) + grow; d = top if top is not None else sheer(z); out = []; rake = max(0, (z - 3) / 9.1)
    for i in range(n + 1):
        t = i / n; y = -2.0 + (d + 2.0) * t; k = min(1, (t / .42) ** .55) if t < .42 else 1; flare = 1 - rake * .55 * (1 - t) ** .9; out.append((b * k * flare, y))
    return out
def zs(z, y): return z + .35 * max(0, (z - 9) / 3.1) ** 2 * (y - 1)      # the stem leans forward with height
def xs_(z, y): S_ = section(z, 0, None, 24); return float(np.interp(y, [p[1] for p in S_], [p[0] for p in S_]))
part('hull')
# plating below and above the waterline, both sides, with the bulwark carried up over the deck edge
def skin(mat, y0, y1, n=7, grow=0., both=(-1, 1)):
    for s in both:
        R_ = []
        for z in ZS:
            S_ = section(z, grow, None, 24); ys = [p[1] for p in S_]; xs = [p[0] for p in S_]; a = y0(z) if callable(y0) else y0; b = y1(z) if callable(y1) else y1
            R_.append([(s * float(np.interp(y, ys, xs)) if y <= ys[-1] else s * (xs[-1] + (y - ys[-1]) * .05), y, zs(z, y)) for y in np.linspace(a, b, n)])
        bm = bmesh.new(); V_ = [[bm.verts.new(p) for p in r] for r in R_]
        for i in range(len(V_) - 1):
            for j in range(n - 1): q = [V_[i][j], V_[i + 1][j], V_[i + 1][j + 1], V_[i][j + 1]]; bm.faces.new(q if s < 0 else q[::-1])
        me = bpy.data.meshes.new('skin'); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('skin', me); bpy.context.collection.objects.link(o); c_mat(o, mat); fin(o, 40)
def c_mat(o, mat): q = h.box('tmp', mat, .1, .1, .1, 0, 0, 0); o.data.materials.append(q.data.materials[0]); bpy.data.objects.remove(q)
bulw = lambda z: sheer(z) + (.78 if z > -8.5 else .62)
skin('boot', -1.6, .22, 6); skin('hull', .22, lambda z: bulw(z), 9)
for s in (-1, 1):
    # inside of the bulwark, its capping rail, stays
    R_ = []
    for z in ZS: w = half(z) - .07; R_.append([(s * max(.02, w), sheer(z) - .05, zs(z, sheer(z)) - .04), (s * max(.02, w + .03), bulw(z), zs(z, bulw(z)) - .04)])
    bm = bmesh.new(); V_ = [[bm.verts.new(p) for p in r] for r in R_]
    for i in range(len(V_) - 1): q = [V_[i][0], V_[i + 1][0], V_[i + 1][1], V_[i][1]]; bm.faces.new(q if s > 0 else q[::-1])
    me = bpy.data.meshes.new('in'); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('in', me); bpy.context.collection.objects.link(o); c_mat(o, 'ochre'); fin(o, 40)
    bent('ochre', [(s * max(0, half(z) - .01), bulw(z) + .02, zs(z, bulw(z))) for z in ZS], .065, 8, 0)
    for z in np.arange(-10.6, 9.5, 1.15): x = s * (half(z) - .10); ext('ochre', [(z - .012, sheer(z)), (z + .012, sheer(z)), (z + .012, bulw(z)), (z - .012, bulw(z))], x - s * .30, x); 
    # rubbing strake: a thick rubber band with tyres on it
    bent('rubber', [(s * (half(z) + .05), sheer(z) - .14, zs(z, sheer(z) - .14)) for z in ZS], .17, 10, 0)
    for z in (-9.6, -7.2, -4.8, -2.4, 0, 2.4, 4.8): x = half(z) + .25; tor('rubber', .36, .15, T((s * x, .78, z)) @ RY(PI / 2), 22, 9); [rod('galv', (s * (x - .02), 1.10, z + q), (s * (x - .28), bulw(z) + .03, z + q * .6), .012, 6) for q in (-.12, .12)]
# deck, transom, bow fender
bent('hull', [(0, y, zs(12.06, y)) for y in np.linspace(.22, bulw(12.06) + .03, 8)], .11, 10, 0); bent('boot', [(0, y, zs(12.06, y)) for y in np.linspace(-1.55, .22, 6)], .11, 10, 0)
def plate_y(mat, pts, y_of, up=True):
    bm = bmesh.new(); A = [bm.verts.new((-x, y_of(z), z)) for x, z in pts]; B = [bm.verts.new((x, y_of(z), z)) for x, z in pts]
    for i in range(len(pts) - 1): bm.faces.new([A[i], A[i + 1], B[i + 1], B[i]])
    me = bpy.data.meshes.new('dk'); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('dk', me); bpy.context.collection.objects.link(o); c_mat(o, mat); fin(o, 40)
plate_y('deck', [(half(z), z) for z in ZS], sheer)
T_ = [(xs_(L0, y), y) for y in np.linspace(-1.6, .22, 7)]; ext('boot', [(-x, y) for x, y in T_] + T_[::-1], L0 - .03, L0 + .02, 'z'); T_ = [(xs_(L0, .22), .22), (half(L0), sheer(L0)), (half(L0) * 1.0, bulw(L0))]; ext('hull', [(-x, y) for x, y in T_] + T_[::-1], L0 - .03, L0 + .02, 'z'); rod('ochre', (-half(L0), bulw(L0) + .02, L0), (half(L0), bulw(L0) + .02, L0), .065, 8)
for y in (.95, 1.5, 2.05, 2.55):
    Q = [(xs_(z, y) + .14, y, zs(z, y) + .10) for z in (10.3, 10.8, 11.25, 11.6, 11.85)]; bent('rubber', [(-x, y_, z) for x, y_, z in Q] + [(0, y, zs(12.1, y) + .20)] + Q[::-1], .24, 10, 0)
for x in np.linspace(-2.4, 2.4, 5): tor('rubber', .38, .15, T((x, .92, L0 - .24)), 22, 9)

# ------------------------------------------------------------------ deckhouse, wheelhouse, funnel
part('house')
DK = 1.18
o = h.box('dh', 'cream', 4.5, 2.35, 9.2, 0, DK + 1.16, .6); h.bevel(o, .18, 3, 40, False); fin(o)
box('dark', -2.28, DK, -4.0, 2.28, DK + .14, 5.24, .02)
box('ochre', -2.55, DK + 2.33, -4.35, 2.55, DK + 2.43, 5.5, .03)                                     # boat deck
Y1 = DK + 2.43
# wheelhouse: eight sides, windows leaning out
pts = [(-1.75, .6), (-1.75, 3.9), (-1.05, 4.75), (1.05, 4.75), (1.75, 3.9), (1.75, .6)]
def ring(y, k): return [(x * k, y, .6 + (z - .6) * k if z > .6 else .6 - .12 * (k - 1)) for x, z in pts]
fin(h.loft('wh', 'cream', [ring(Y1, 1), ring(Y1 + .95, 1), ring(Y1 + .97, 1.0)])); fin(h.loft('wh2', 'cream', [ring(Y1 + 1.86, 1.045), ring(Y1 + 2.12, 1.05)]))
o = h.loft('rf', 'ochre', [ring(Y1 + 2.12, 1.12), ring(Y1 + 2.24, 1.14), ring(Y1 + 2.32, 1.06)]); fin(o)
E = [ring(Y1 + .95, 1), ring(Y1 + 1.88, 1.045)]
for i in range(6):
    a0, b0, a1, b1 = Vector(E[0][i]), Vector(E[0][(i + 1) % 6]), Vector(E[1][i]), Vector(E[1][(i + 1) % 6]); n_ = 3 if i in (0, 4) else 2 if i == 2 else 1 if i in (1, 3) else 4
    for k in range(n_ + 1): t = k / n_; rod('cream', tuple(a0.lerp(b0, t)), tuple(a1.lerp(b1, t)), .055, 6)
    for q, p in ((a0, b0), (a1, b1)): rod('wood', tuple(q), tuple(p), .035, 6)
box('wood', -1.5, Y1 + .78, 3.5, 1.5, Y1 + .96, 4.55, .02); rod('iron', (0, Y1 + .5, 3.45), (0, Y1 + 1.0, 3.25), .03); tor('wood', .36, .022, T((0, Y1 + 1.02, 3.22)) @ RX(-.25), 26, 7); [rod('wood', (.42 * math.cos(a) * 1.05, Y1 + 1.02 + .42 * math.sin(a), 3.22), (0, Y1 + 1.02, 3.22), .012, 6) for a in np.arange(0, 6.2, PI / 4)]
part('glass')
for i in range(6):
    a0, b0, a1, b1 = Vector(E[0][i]), Vector(E[0][(i + 1) % 6]), Vector(E[1][i]), Vector(E[1][(i + 1) % 6]); m_ = bpy.data.meshes.new('g'); m_.from_pydata([tuple(v * 1.0) for v in (a0, b0, b1, a1)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('g', m_); bpy.context.collection.objects.link(o); c_mat(o, 'glass'); fin(o)
part('house')
# portholes and doors of the deckhouse
for s in (-1, 1):
    for z in (-2.7, -1.5, 1.7, 3.0, 4.2): tor('brass', .20, .035, T((s * 2.26, DK + 1.55, z)) @ RY(PI / 2), 22, 7); cyl('glass', .18, .03, s * 2.255, DK + 1.55, z, 'x', 22, 0)
    o = h.box('d', 'wood', .07, 1.75, .78, s * 2.265, DK + 1.06, .2); bev(o, .02); cyl('brass', .03, .08, s * 2.33, DK + 1.05, .46, 'x', 10, .004); box('cream', s * 2.25, DK + .12, -.28, s * 2.33, DK + 2.02, -.20, .01); box('cream', s * 2.25, DK + .12, .60, s * 2.33, DK + 2.02, .68, .01); box('cream', s * 2.25, DK + 1.95, -.28, s * 2.33, DK + 2.04, .68, .01)
    # rails of the boat deck
    for y in (.5, 1.0): bent('galv', [(s * 2.45, Y1 + y, -4.25), (s * 2.45, Y1 + y, 5.4)], .022, 6, 0)
    for z in np.linspace(-4.25, 5.4, 9): rod('galv', (s * 2.45, Y1, z), (s * 2.45, Y1 + 1.0, z), .02, 6)
    ladder('galv', s * 1.2, -4.12, DK, Y1 + .9, .42); tor('orange', .30, .075, T((s * 2.50, Y1 + .55, 2.4)) @ RY(PI / 2), 26, 9)
for y in (.5, 1.0): rod('galv', (-.95, Y1 + y, -4.25), (.95, Y1 + y, -4.25), .022, 6)
# funnel with its band, two pipes
for m_, y0, y1, k in (('hull', 0, 1.15, 1), ('ochre', 1.15, 1.75, .985), ('dark', 1.75, 2.15, .97)): fin(h.loft('f', m_, [[(.62 * q * math.cos(a), Y1 + y, -1.9 + .95 * q * math.sin(a) - .10 * y) for a in np.linspace(0, 2 * PI, 24, endpoint=False)] for y, q in ((y0, 1 - .03 * y0), (y1, 1 - .03 * y1))]), 50)
for x in (-.22, .22): cyl('iron', .10, .5, x, Y1 + 2.3, -2.15, seg=14)
for s in (-1, 1): cyl('ochre', .17, .75, s * 1.7, Y1 + .37, -2.7, seg=18); o = h.lathe('v', 'ochre', [(.17, 0), (.20, .12), (.30, .26), (.34, .34), (.31, .34), (.16, .12)], 0, 0, 20); kit.xf(o, T((s * 1.7, Y1 + .78, -2.72)) @ RX(0)); fin(o, 50)
o = h.cyl('raft', 'cream', .30, 1.1, 1.75, Y1 + .42, -.9, 'z', None, 22); bev(o, .05, 2); [box('galv', 1.45, Y1, z - .03, 2.05, Y1 + .16, z + .03, .006) for z in (-1.25, -.55)]; box('orange', -2.1, Y1, -1.5, -1.5, Y1 + .5, -.3, .03)

# ------------------------------------------------------------------ mast, lamps, radar
part('mast')
YR = Y1 + 2.3
rod('ochre', (0, YR, 1.6), (0, YR + 4.1, 1.2), .07, 12); [rod('ochre', (s * .8, YR, .9), (0, YR + 2.6, 1.35), .04, 8) for s in (-1, 1)]; rod('ochre', (-1.1, YR + 2.9, 1.32), (1.1, YR + 2.9, 1.32), .035, 8); cyl('grey', .16, .16, 0, YR + 1.9, 1.75, seg=16); box('grey', -.75, YR + 2.02, 1.67, .75, YR + 2.16, 1.83, .03); box('ochre', -.22, YR + 1.72, 1.35, .22, YR + 1.80, 1.95, .01); [rod('dark', (x, YR + 2.9, 1.32), (x, YR + 4.4, 1.32), .010, 5) for x in (-1.05, 1.05)]; lathe('brass', [(.02, 0), (.12, 0), (.10, .03), (.06, .16), (.02, .18)], T((.55, YR + 2.66, 1.32)) @ UP, 18, 40)
for s in (-1, 1): rod('galv', (0, YR + 4.0, 1.2), (s * 2.4, Y1 + 1.0, -4.2), .008, 4); rod('galv', (0, YR + 4.0, 1.2), (0, 4.0, 11.6), .008, 4) if s > 0 else None
cyl('dark', .10, .5, -1.1, YR + .28, 3.5, seg=14); o = h.cyl('sl', 'grey', .26, .42, -1.1, YR + .62, 3.62, 'z', None, 22); bev(o, .03, 2)
for y in (2.2, 2.75, 3.3): cyl('dark', .09, .07, 0, YR + y - .1, 1.55 - .1 * y / 4, seg=14)
part('lamps'); cyl('lamp', .225, .03, -1.1, YR + .62, 3.84, 'z', 22, .006); [cyl('lamp', .07, .13, 0, YR + y, 1.55 - .1 * y / 4, seg=14, b=.01) for y in (2.2, 2.75, 3.3)]; cyl('lampR', .07, .14, 2.02, Y1 + 1.75, 3.0, seg=14, b=.01); cyl('lampG', .07, .14, -2.02, Y1 + 1.75, 3.0, seg=14, b=.01); [cyl('lamp', .13, .03, s * 1.3, Y1 + 2.05, -.02, 'z', 16, .004) for s in (-1, 1)]
part('mast'); [box('dark', s * 1.84, Y1 + 1.64, 2.6, s * 1.90, Y1 + 1.9, 3.3, .006) for s in (-1, 1)]; [box('dark', s * 1.84, Y1 + 1.64, 2.92, s * 2.12, Y1 + 1.68, 3.08, .004) for s in (-1, 1)]

# ------------------------------------------------------------------ on deck: towing winch, hook, bitts, anchor windlass, hatches, hoses
part('gear')
for s in (-1, 1): o = h.prism('w', 'hull', h.fillet([(-6.3, DK), (-6.3, DK + .5), (-5.75, DK + 1.15), (-5.25, DK + 1.15), (-4.8, DK + .5), (-4.8, DK)], .06, 4), s * .85, s * .95); bev(o, .012); cyl('iron', .52, .04, s * .78, DK + .78, -5.5, 'x', 30, .008)
cyl('iron', .22, 1.56, 0, DK + .78, -5.5, 'x', 24, 0); [tor('rope', .30 + .07 * (i % 2), .045, T((-.66 + i * .11, DK + .78, -5.5)) @ RY(PI / 2), 24, 6) for i in range(13)]; box('grey', .98, DK, -6.0, 1.55, DK + .7, -5.0, .03)
for s in (-1, 1): cyl('ochre', .11, 1.15, s * .55, DK + .58, -8.1, seg=18, b=.03); cyl('ochre', .11, 1.5, s * 1.7, DK + .75, -9.6, seg=18, b=.03)
rod('ochre', (-.95, DK + .85, -8.1), (.95, DK + .85, -8.1), .09, 12); rod('ochre', (-2.2, DK + 1.5, -9.6), (2.2, DK + 1.5, -9.6), .10, 14); bent('rope', [(0, DK + 1.0, -5.9), (0, DK + 1.25, -8.1), (.3, DK + 1.58, -9.6), (.5, DK + .9, -11.4), (.9, DK + .06, -10.9), (1.5, DK + .05, -9.9)], .05, 7, .4)
yb = sheer(8.4)
for s in (-1, 1): cyl('iron', .30, .24, s * .55, yb + .5, 8.1, 'x', 22, .02); [cyl('iron', .12, .6, s * 1.35, sheer(9.6) + .3, 9.5 + q, seg=16, b=.02) for q in (-.28, .28)]
box('grey', -.34, yb, 7.7, .34, yb + .85, 8.5, .04); cyl('iron', .07, 1.6, 0, yb + .5, 8.1, 'x', 14); [fin(kit.torus('rust', .09, .025, T((.55, yb + .78 - .02 * i, 8.25 + i * .19)) @ (RY(PI / 2) if i % 2 else RX(PI / 2)), 10, 5), 60) for i in range(9)]
for s in (-1, 1): [cyl('iron', .11, .55, s * 3.0, DK + .28, z + q, seg=16, b=.02) for z in (-7.4, 1.2) for q in (-.25, .25)]; tor('rope', .38, .05, T((s * 2.9, DK + .06, -3.3)) @ RX(PI / 2), 24, 6); tor('rope', .34, .05, T((s * 2.9, DK + .15, -3.3)) @ RX(PI / 2), 24, 6)
box('ochre', -.5, DK, -7.3, .5, DK + .32, -6.7, .03); box('wood', -.75, sheer(6.3), 5.9, .75, sheer(6.3) + .42, 6.9, .03); cyl('red', .09, .6, 1.9, DK + .32, 5.55, seg=14); [cyl('yellow', .16, .24, -2.6 + i * .0, DK + .14, 5.9 + i * .4, seg=16) for i in range(2)]
done('tug', [['hull', 'house', 'gear', 'mast', 'lamps', 'glass']], dict.fromkeys(('hull', 'house', 'gear', 'mast', 'lamps', 'glass'), 0), span=17, turn=.9, rise=.25)

"""Line 4 subway car (Chapter 3). blender -b --factory-startup -P metrocar.py -- [noprev]
Metres, y up from the trackbed, x along the car (0..17), z across it, centre line z = 0. The floor is at 1.05.
Parts: shell (every car), rear / front (ends with a gangway), shut (the leaf that closes one), cab (driver's end), leaf (one door leaf,
origin at its bottom centre, outer face +z), dead / live lamps are the game's. src/world/metroprops.js places them."""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np, common as c, hard as h, kit
from mathutils import Matrix, Vector
PI = math.pi; T0 = time.time(); c.reset()
C = dict(steel=((.42, .43, .44), 1, .32), dark=((.02, .022, .024), .3, .7), green=((.016, .075, .055), .1, .45), cream=((.52, .49, .41), 0, .5), seat=((.10, .035, .012), 0, .42), chrome=((.7, .7, .7), 1, .15), rubber=((.006, .006, .006), 0, .9), glass=((.02, .03, .03), .2, .05),
    floor=((.06, .065, .065), 0, .6), yellow=((.55, .34, .02), 0, .5), iron=((.035, .030, .027), .6, .75), red=((.4, .02, .01), 0, .4), headlamp=((4, 4, 3.6), 0, .3), taillamp=((2, .05, .03), 0, .3), sign=((.01, .01, .01), 0, .2))
c.COL.update(C); c.UVK.update({k: 1. for k in C})
L, Y, H, HW = 17., 1.05, 2.35, 1.44          # length, floor, clear height, half width
DOORS, DW = (3.5, 8.5, 13.5), .75            # centres, half opening
CAB = 15.2; GW = .80
def fin(o, part='shell', sharp=34, name='p'): return h.finish(o, part, .3, 0, name, sharp)
def bev(o, w, part='shell', seg=2, sharp=34, angle=32): h.bevel(o, w, seg, angle); return fin(o, part, sharp)
def box(m, x0, y0, z0, x1, y1, z1, b=.008, part='shell', seg=1, **k):
    if b and b <= .006 and part == 'shell': b = 0
    o = h.box('b', m, abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, **k); return bev(o, b, part, seg) if b else fin(o, part)
def rod(m, a, b, r, part='shell', seg=8): return fin(kit.rod(m, a, b, r, seg), part, 50)
def cyl(m, r, le, x, y, z, axis, part='shell', seg=24, b=.006, r2=None): o = h.cyl('c', m, r, le, x, y, z, axis, r2, seg); return bev(o, b, part, 1, 40) if b else fin(o, part, 40)
def ext(m, poly, x0, x1): return h.prism('e', m, poly, x0, x1)                 # (z, y) section along the car
def slot(m, x0, x1, y0, y1, z0, z1, R=.07): return h.prism('cut', m, h.fillet([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], R, 5), z0, z1, 'z')
def bent(m, pts, r, part='shell', seg=8, R=.08):
    """a tube through points with rounded corners"""
    P = [Vector(p) for p in pts]; out = [P[0]]
    for i in range(1, len(P) - 1):
        a, p, b = P[i - 1], P[i], P[i + 1]; la, lb = (a - p).length, (b - p).length; t = min(R, la * .45, lb * .45); p0, p1 = p.lerp(a, t / la), p.lerp(b, t / lb)
        for k in range(5): s = k / 4; out.append(p0 * (1 - s) ** 2 + p * 2 * s * (1 - s) + p1 * s * s)
    out.append(P[-1]); rings = []; up = Vector((0, 0, 1)) if abs((out[1] - out[0]).normalized().z) < .9 else Vector((1, 0, 0))
    for i, p in enumerate(out):
        d = (out[min(i + 1, len(out) - 1)] - out[max(i - 1, 0)]).normalized(); u = d.cross(up).normalized(); v = d.cross(u); rings.append([p + (u * math.cos(t) + v * math.sin(t)) * r for t in [2 * PI * k / seg for k in range(seg)]])
    return fin(h.loft('bent', m, rings), part, 50)
# ------------------------------------------------------------------ section: outer skin and the lining inside it
def half(pts): return pts + [(-z, y) for z, y in reversed(pts)]
def arc(cz, cy, rz, ry, a0, a1, n): return [(cz + rz * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
OUT = half([(HW - .05, Y - .30), (HW, Y - .22), (HW, Y + 1.98)] + arc(HW - .34, Y + 1.98, .34, .46, 8, 80, 8) + [(.62, Y + 2.52), (.25, Y + 2.55)])
INN = half([(HW - .10, Y - .06), (HW - .10, Y + 1.94)] + arc(HW - .36, Y + 1.94, .26, .34, 12, 84, 6) + [(.86, Y + 2.33), (.84, Y + H)])
S0, S1 = .14, L - .14
shell = ext('steel', OUT, S0, L - .10); h.boolean(shell, ext('cream', INN, S0 - .1, L))
WIN = [(.42, 1.93), (5.12, 6.88), (10.12, 11.88), (15.62, 16.46)]
for d in DOORS: h.boolean(shell, slot('dark', d - DW, d + DW, Y - .02, Y + 2.0, -2, 2, .03))
for a, b in WIN: h.boolean(shell, slot('dark', a, b, Y + .92, Y + 1.78, -2, 2, .09))
h.bevel(shell, .006, 1, 40); fin(shell, sharp=36)
for s in (-1, 1):
    # glazing with rubber gaskets, a hopper bar across the top third
    for a, b in WIN:
        g = slot('rubber', a - .03, b + .03, Y + .89, Y + 1.81, s * (HW - .002), s * (HW + .010), .11); h.boolean(g, slot('rubber', a + .012, b - .012, Y + .932, Y + 1.768, -2, 2, .08)); fin(g)
        fin(slot('glass', a + .005, b - .005, Y + .925, Y + 1.775, s * (HW - .045), s * (HW - .037), .085), 'glass')
        gi = slot('chrome', a - .035, b + .035, Y + .885, Y + 1.815, s * (HW - .112), s * (HW - .098), .11); h.boolean(gi, slot('chrome', a + .006, b - .006, Y + .926, Y + 1.774, -2, 2, .085)); bev(gi, .004, seg=1)
        if b - a > 1: box('chrome', a, Y + 1.46, s * (HW - .055), b, Y + 1.49, s * (HW - .02), .004)
    # fluted skirt below the belt, plain letterboard above, the line's colour band
    def flutes(x0, x1, y0, y1, pitch=.052, d=.011):
        n = max(1, round((y1 - y0) / pitch)); p = (y1 - y0) / n; pts = [(s * (HW - .004), y0)]
        for i in range(n):
            q = y0 + i * p; pts += [(s * (HW + .001), q + p * .10), (s * (HW + d), q + p * .28), (s * (HW + d), q + p * .62), (s * (HW + .001), q + p * .80)]
        pts.append((s * (HW - .004), y1)); fin(ext('steel', pts, x0, x1), sharp=28)
    segs = [(S0, DOORS[0] - DW - .05)] + [(DOORS[i] + DW + .05, DOORS[i + 1] - DW - .05) for i in range(2)] + [(DOORS[2] + DW + .05, L - .10)]
    for a, b in segs:
        flutes(a, b, Y - .18, Y + .62); box('green', a, Y + .66, s * (HW - .002), b, Y + .80, s * (HW + .006), .002); box('steel', a, Y + .815, s * (HW - .002), b, Y + .835, s * (HW + .012), .003)
        box('steel', a, Y + 1.90, s * (HW - .002), b, Y + 1.925, s * (HW + .014), .004)
    for d in DOORS:
        for q in (-1, 1): box('steel', d + q * (DW + .025) - .022, Y - .2, s * (HW - .01), d + q * (DW + .025) + .022, Y + 2.0, s * (HW + .014), .004); box('rubber', d + q * DW - .008, Y, s * (HW - .1), d + q * DW + .008, Y + 2., s * (HW - .012), 0)
        box('steel', d - DW - .05, Y + 2.0, s * (HW - .02), d + DW + .05, Y + 2.05, s * (HW + .018), .005); box('steel', d - DW, Y - .035, s * (HW - .16), d + DW, Y + .006, s * (HW + .012), .003)   # drip rail, threshold
        for i in range(4): box('dark', d - DW + .03, Y + .0062, s * (HW - .145 + i * .026), d + DW - .03, Y + .0082, s * (HW - .135 + i * .026), 0)
        box('cream', d - DW - .34, Y + 2.02, s * (HW - .24), d + DW + .34, Y + 2.30, s * (HW - .10), .02)       # door engine cover
        cyl('taillamp', .022, .02, d, Y + 2.10, s * (HW + .02), 'z', b=0, seg=12); cyl('dark', .032, .012, d, Y + 2.10, s * (HW + .012), 'z', b=0, seg=12)
        x = d + DW + .16; box('red', x - .045, Y + 1.50, s * (HW - .128), x + .045, Y + 1.64, s * (HW - .10), .008); box('chrome', x - .012, Y + 1.53, s * (HW - .15), x + .012, Y + 1.60, s * (HW - .125), .004)   # emergency release
    # underframe: sill, skirts of equipment
    box('dark', S0, Y - .20, s * (HW - .16), L - .10, Y - .05, s * (HW - .04), 0)
# ------------------------------------------------------------------ floor and underframe
box('floor', S0, Y - .05, -(HW - .09), L - .08, Y, HW - .09, 0)
box('iron', S0, Y - .22, -.18, L - .14, Y - .05, .18, .01)
for x in np.linspace(.9, L - .9, 11): box('iron', x - .04, Y - .17, -(HW - .12), x + .04, Y - .05, HW - .12, 0)
rng = np.random.RandomState(4)
for x0, x1, m in ((4.5, 5.7, 'dark'), (5.9, 7.2, 'iron'), (7.45, 8.2, 'dark'), (8.6, 10.1, 'iron'), (10.35, 11.2, 'dark'), (11.4, 12.4, 'iron')):
    for s in (-1, 1):
        x0_, x1_ = (x0, x1) if s > 0 else (17 - x1, 17 - x0); d = rng.uniform(.34, .48); box(m, x0_, Y - .24 - d, s * .55, x1_, Y - .20, s * (HW - .14), .015)
        for q in np.arange(x0_ + .10, x1_ - .08, .16): box('iron', q, Y - .20 - d + .04, s * (HW - .142), q + .05, Y - .30, s * (HW - .128), 0)
        for q in (x0_ + .08, x1_ - .08): rod('iron', (q, Y - .2, s * 1.18), (q, Y - .26 - d, s * 1.18), .012, seg=6)
for z in (-.42, .42): rod('iron', (4.2, .62, z), (12.8, .62, z), .028, seg=8)
def bogie(cx):
    for s in (-1, 1):
        fr = h.prism('fr', 'iron', h.fillet([(cx - 1.42, .50), (cx - 1.42, .66), (cx - .78, .70), (cx - .42, .52), (cx + .42, .52), (cx + .78, .70), (cx + 1.42, .66), (cx + 1.42, .50), (cx + .80, .48), (cx + .46, .32), (cx - .46, .32), (cx - .80, .48)], .06, 4), s * .98, s * 1.12, 'z'); bev(fr, .015)
        for q in (-1.05, 1.05):
            W = h.lathe('w', 'iron', [(.06, .0), (.34, .0), (.388, .015), (.388, .038), (.365, .05), (.36, .125), (.315, .13), (.30, .085), (.14, .07), (.13, .13), (.06, .13)], 0, 0, 26)
            kit.xf(W, Matrix.Translation((cx + q, .57, s * .655)) @ Matrix.Diagonal((1, 1, s, 1))); fin(W, 'shell', 34)
            tr = h.lathe('t', 'chrome', [(.3605, .052), (.3625, .052), (.3625, .122), (.3605, .122)], 0, 0, 26); kit.xf(tr, Matrix.Translation((cx + q, .57, s * .655)) @ Matrix.Diagonal((1, 1, s, 1))); fin(tr, 'shell', 34)
            box('iron', cx + q - .13, .44, s * 1.0, cx + q + .13, .70, s * 1.18, .02); cyl('iron', .085, .05, cx + q, .57, s * 1.20, 'z', seg=14, b=0)
            for k in range(4): fin(kit.torus('iron', .075, .018, Matrix.Translation((cx + q + (.24 if q < 0 else -.24), .71 + k * .044, s * 1.05)) @ Matrix.Rotation(PI / 2, 4, 'X'), 10, 4), 'shell', 60)
            box('iron', cx + q * 1.52 - .05, .44, s * .62, cx + q * 1.52 + .05, .72, s * .80, .012)     # brake shoe
        kit_b = h.lathe('air', 'rubber', [(.05, 0), (.19, 0), (.235, .04), (.235, .08), (.20, .11), (.235, .14), (.235, .18), (.19, .22), (.05, .22)], 0, 0, 18); kit.xf(kit_b, Matrix.Translation((cx, .56, s * 1.0)) @ Matrix.Rotation(-PI / 2, 4, 'X')); fin(kit_b, 'shell', 40)
        box('yellow', cx - .42, .27, s * 1.15, cx + .42, .31, s * 1.24, .006); box('iron', cx - .30, .20, s * 1.22, cx + .30, .235, s * 1.42, .01)      # third-rail beam and shoe
    for q in (-1.05, 1.05): cyl('iron', .075, 1.5, cx + q, .57, 0, 'z', seg=12, b=0)
    box('iron', cx - .22, .44, -1.0, cx + .22, .70, 1.0, .02)
    for s in (-1, 1): cyl('dark', .24, .62, cx + s * .52, .58, s * .18, 'x', seg=20, b=.02)
bogie(2.6); bogie(L - 2.6)
# ------------------------------------------------------------------ roof: ribs, vents
RB = half([(z, y + .012) for z, y in arc(HW - .34, Y + 1.98, .345, .465, 25, 80, 4)] + [(.6, Y + 2.538), (.25, Y + 2.567)])
for x in np.linspace(.9, L - .9, 15): fin(ext('steel', RB + [(z * .98, y - .03) for z, y in reversed(RB)], x - .02, x + .02), sharp=30)
for x in (2.2, 6., 11., 14.8): box('steel', x - .7, Y + 2.52, -.42, x + .7, Y + 2.60, .42, .02)
# ------------------------------------------------------------------ inside: seats, windscreens, poles, straps, ceiling
def bench(x0, x1, s):
    n = max(1, round((x1 - x0) / .53)); w = (x1 - x0) / n; zi = HW - .10; nu, bm = 5, bmesh.new()
    sec = [(-.47, .335), (-.485, .385), (-.47, .43), (-.40, .438), (-.25, .422), (-.12, .418), (-.075, .45), (-.055, .56), (-.03, .74), (-.012, .87), (-.0, .89)]; R = []
    for i in range(n * nu + 1):
        u = (i % nu) / nu; dish = .5 - .5 * math.cos(2 * PI * u); x = x0 + i * w / nu; ring = []
        for k, (z, y) in enumerate(sec):
            a = [0, 0, .2, .7, 1, 1, .8, .8, .6, .1, 0][k]; ring.append(bm.verts.new((x, Y + y - .022 * dish * a * (k < 6), s * (zi + z + (.020 * dish * a if k >= 6 else 0)))))
        ring += [bm.verts.new((x, Y + .33, s * zi))]; R.append(ring)
    for a, b in zip(R, R[1:]):
        for k in range(len(a) - 1): bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]) if s > 0 else (a[k], a[k + 1], b[k + 1], b[k]))
        bm.faces.new((a[-1], b[-1], b[0], a[0]) if s > 0 else (a[-1], a[0], b[0], b[-1]))
    for r in (R[0], R[-1]): bm.faces.new(r)
    fin(h.link('bench', bm, 'seat'), 'shell', 50)
    for i in range(1, n): box('chrome', x0 + i * w - .006, Y + .42, s * (zi - .44), x0 + i * w + .006, Y + .447, s * (zi - .10), 0)
    pl = ext('steel', [(s * (zi - .36), Y + .0), (s * (zi - .40), Y + .33), (s * (zi - .02), Y + .33), (s * (zi - .02), Y)], x0 + .01, x1 - .01); fin(pl)
    for x in np.arange(x0 + .25, x1 - .2, .5): box('dark', x - .16, Y + .10, s * (zi - .378), x + .16, Y + .22, s * (zi - .392), 0, rx=0)
def screen(x, s, depth=.50):
    """draught screen beside a door: a bent tube with a steel panel below and glass above, a pole to the ceiling"""
    zi = HW - .10; a, b = s * zi, s * (zi - depth)
    box('steel', x - .008, Y + .10, a, x + .008, Y + .82, s * (zi - depth + .02), .003); fin(h.box('g', 'glass', .008, .62, depth - .06, x, Y + 1.15, s * (zi - depth / 2)), 'glass')
    rod('chrome', (x, Y, b), (x, Y + H - .01, b), .017); rod('chrome', (x, Y + .84, a), (x, Y + .84, b), .014); rod('chrome', (x, Y + 1.47, a), (x, Y + 1.47, b), .014)
    cyl('chrome', .034, .012, x, Y + .006, b, 'y', seg=14, b=0); cyl('chrome', .034, .012, x, Y + H - .006, b, 'y', seg=14, b=0)
BN = [(.36, DOORS[0] - DW - .10), (DOORS[0] + DW + .10, DOORS[1] - DW - .10), (DOORS[1] + DW + .10, DOORS[2] - DW - .10)]
for s in (-1, 1):
    for i, (a, b) in enumerate(BN):
        bench(a, b, s)
        if i: screen(a - .02, s)
        else: box('steel', a - .03, Y, s * (HW - .1), a - .005, Y + .9, s * (HW - .56), .006)
        screen(b + .02, s)
    screen(DOORS[2] + DW + .08, s, .42)
    # overhead rail with hand holds
    for a, b in BN:
        z = s * .84; bent('chrome', [(a + .12, Y + H - .01, z), (a + .12, Y + 1.90, z), (b - .12, Y + 1.90, z), (b - .12, Y + H - .01, z)], .016, R=.10)
        for x in np.arange(a + .45, b - .3, .42):
            t = float(rng.uniform(-.10, .10)); M = Matrix.Translation((x, Y + 1.90, z)) @ Matrix.Rotation(t, 4, 'X'); o = h.box('st', 'dark', .032, .13, .006, 0, -.07, 0); kit.xf(o, M); fin(o)
            fin(kit.torus('dark', .052, .008, M @ Matrix.Translation((0, -.185, 0)) @ Matrix.Diagonal((1.15, .9, 1, 1)), 12, 4), 'shell', 60); fin(kit.torus('dark', .019, .006, M @ Matrix.Rotation(PI / 2, 4, 'Y'), 8, 3), 'shell', 60)
    # advert frames in the cove, above the windows
    for a, b in BN:
        for x0, x1 in ((a + .12, (a + b) / 2 - .05), ((a + b) / 2 + .05, b - .12)): o = h.box('ad', 'chrome', x1 - x0, .30, .012, 0, 0, 0); h.boolean(o, h.box('q', 'chrome', x1 - x0 - .03, .27, .1, 0, 0, 0)); kit.xf(o, Matrix.Translation(((x0 + x1) / 2, Y + 2.03, s * (HW - .142))) @ Matrix.Rotation(-s * .30, 4, 'X')); fin(o)
for x in (DOORS[0], DOORS[1], DOORS[2]): rod('chrome', (x, Y, 0), (x, Y + H, 0), .019, seg=12); cyl('chrome', .045, .012, x, Y + .006, 0, 'y', seg=16, b=0); cyl('chrome', .045, .012, x, Y + H - .006, 0, 'y', seg=16, b=0)
for s in (-1, 1): box('chrome', S0 + .2, Y + H - .022, s * .505, CAB - .1, Y + H + .002, s * .525, 0); box('chrome', S0 + .2, Y + H - .022, s * .715, CAB - .1, Y + H + .002, s * .735, 0)      # the light troughs' lips (tubes: the game)
for x in np.arange(1.2, CAB - .6, 1.55):
    box('dark', x - .42, Y + H - .010, -.17, x + .42, Y + H + .004, .17, 0)
    for k in range(7): box('chrome', x - .42, Y + H - .016, -.165 + k * .05, x + .42, Y + H - .004, -.150 + k * .05, 0)
# ------------------------------------------------------------------ ends
def end(part, x, d):
    """d: outward direction along x. Bulkhead with the gangway opening, posts, bellows out to the car's end"""
    sec = [(z * .985, y if y > Y else Y - .03) for z, y in OUT]; o = ext('cream', h.fillet(sec, 0), x - .035, x + .035); h.boolean(o, ext('steel', h.fillet([(-GW, Y - .1, 0), (GW, Y - .1, 0), (GW, Y + 2.0), (-GW, Y + 2.0)], .10), -1, 18)); bev(o, .008, part, 1)
    fr = ext('steel', h.fillet([(-GW - .05, Y, 0), (GW + .05, Y, 0), (GW + .05, Y + 2.05), (-GW - .05, Y + 2.05)], .13), x - .05, x + .05); h.boolean(fr, ext('steel', h.fillet([(-GW, Y - .1, 0), (GW, Y - .1, 0), (GW, Y + 2.0), (-GW, Y + 2.0)], .10), -1, 18)); bev(fr, .006, part, 1)
    e = 17. if d > 0 else 0.; a = x + d * .04; n = 3
    for k in range(n):
        q0, q1 = a + (e - a) * k / n, a + (e - a) * (k + 1) / n; m = (q0 + q1) / 2; rings = []
        for q, g in ((q0, .02), (m, .10), (q1, .02)): rings.append([(q, y, z) for z, y in h.fillet([(-GW - g, Y - .06, 0), (GW + g, Y - .06, 0), (GW + g, Y + 2.0 + g), (-GW - g, Y + 2.0 + g)], .12)])
        bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rings]; n_ = len(rings[0])
        for A, B in zip(V, V[1:]):
            for i in range(n_): bm.faces.new((A[i], A[(i + 1) % n_], B[(i + 1) % n_], B[i]))
        o = h.link('bellow', bm, 'rubber'); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .015; md.offset = 1; c.bake(o); fin(o, part, 25)
    box('steel', min(x, e), Y - .03, -GW + .02, max(x, e), Y + .006, GW - .02, 0, part)
    for i in range(9): box('dark', min(x, e) + .01, Y + .0062, -GW + .1 + i * .17, max(x, e) - .01, Y + .0085, -GW + .15 + i * .17, 0, part)
    for s in (-1, 1): rod('chrome', (x - d * .09, Y + .85, s * (GW + .16)), (x - d * .09, Y + 1.45, s * (GW + .16)), .014, part); [box('chrome', x - d * .10, y - .02, s * (GW + .14), x - d * .03, y + .02, s * (GW + .18), .004, part) for y in (Y + .87, Y + 1.43)]
    box('steel', x - d * .045, Y + 1.0, -(GW + .52), x - d * .037, Y + 1.5, -(GW + .24), 0, part)   # line map frame
    box('iron', min(x, e), .62, -.16, max(x, e), .88, .16, .02, part)                                  # coupler
end('rear', .17, -1); end('front', L - .17, 1)
def shut(x):
    o = slot('dark', -GW - .01, GW + .01, Y + .005, Y + 2.0, -.02, .02, .09); h.boolean(o, slot('dark', -.52, .52, Y + 1.02, Y + 1.80, -1, 1, .08)); h.bevel(o, .006, 1, 34)
    R = Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(PI / 2, 4, 'Y'); kit.xf(o, R); fin(o, 'shut'); o = slot('glass', -.53, .53, Y + 1.01, Y + 1.81, -.004, .004, .09); kit.xf(o, R); fin(o, 'shutglass')
    for s in (-1, 1): bent('chrome', [(x + s * .02, Y + .95, .62), (x + s * .07, Y + .95, .62), (x + s * .07, Y + 1.2, .62), (x + s * .02, Y + 1.2, .62)], .011, 'shut', 8, .03)
shut(.17)
# ------------------------------------------------------------------ door leaf: closed z = 0 is the leaf's middle
W2 = DW / 2 - .004; o = slot('steel', -W2, W2, 0, 1.985, -.022, .022, .02); h.boolean(o, slot('rubber', -W2 + .12, W2 - .12, .86, 1.72, -1, 1, .10)); h.bevel(o, .006, 1, 34); fin(o, 'leaf')
for z in (-.0235, .0235):
    g = slot('rubber', -W2 + .095, W2 - .095, .835, 1.745, z - .003, z + .003, .12); h.boolean(g, slot('rubber', -W2 + .125, W2 - .125, .865, 1.715, -1, 1, .095)); fin(g, 'leaf')
fin(slot('glass', -W2 + .115, W2 - .115, .855, 1.725, -.004, .004, .10), 'leafglass'); box('green', -W2 + .005, .66, .021, W2 - .005, .80, .0245, 0, 'leaf')
for s in (-1, 1): box('rubber', s * W2 - .008, .01, -.026, s * W2 + .008, 1.97, .026, 0, 'leaf')
for y in (.12, .24, .36, .48): box('steel', -W2 + .05, y, .021, W2 - .05, y + .035, .028, .003, 'leaf')
# ------------------------------------------------------------------ driver's end
P = 'cab'; F = L - .10
sec = [(z * .992, y if y > Y else Y - .30) for z, y in OUT]; nose = ext('steel', sec, F - .02, L + .04); FW = [(-1.24, -.50), (.50, 1.24)]
def fcut(m, z0, z1, y0, y1, x0=F - 1, x1=L + 1, R=.08): return ext(m, h.fillet([(z0, y0), (z1, y0), (z1, y1), (z0, y1)], R, 5), x0, x1)
h.bevel(nose, .045, 3, 50)
mask = fcut('dark', -1.30, 1.30, Y + 1.02, Y + 2.02, L + .03, L + .055, .12)
for o in (nose, mask):
    for a, b in FW: h.boolean(o, fcut('dark', a, b, Y + 1.10, Y + 1.94))
    h.boolean(o, fcut('dark', -.30, .30, Y + 1.10, Y + 1.86))
fin(nose, P, 36); bev(mask, .006, P, 1)
for a, b in FW + [(-.30, .30)]:
    t = 1.94 if a != -.30 else 1.86; fin(fcut('glass', a - .005, b + .005, Y + 1.095, Y + t + .005, L + .012, L + .020, .085), 'cabglass')
    g = fcut('rubber', a - .022, b + .022, Y + 1.078, Y + t + .022, L + .052, L + .062, .10); h.boolean(g, fcut('rubber', a + .01, b - .01, Y + 1.11, Y + t - .01, R=.07)); fin(g, P)
dr = fcut('steel', -.38, .38, Y - .02, Y + 2.0, L + .038, L + .050, .05); h.boolean(dr, fcut('steel', -.36, .36, Y, Y + 1.98, R=.04)); fin(dr, P)      # the emergency door's seam
box('green', L + .036, Y + .56, -1.36, L + .046, Y + .86, -.40, .002, P); box('green', L + .036, Y + .56, .40, L + .046, Y + .86, 1.36, .002, P); box('yellow', L + .036, Y + .50, -1.36, L + .046, Y + .545, -.40, .002, P); box('yellow', L + .036, Y + .50, .40, L + .046, Y + .545, 1.36, .002, P)
box('sign', L + .03, Y + 2.09, -.55, L + .062, Y + 2.32, .55, .01, P); bx = fcut('steel', -.60, .60, Y + 2.06, Y + 2.35, L + .035, L + .072, .03); h.boolean(bx, fcut('steel', -.55, .55, Y + 2.09, Y + 2.32, R=.02)); fin(bx, P)
for s in (-1, 1):
    for z in (.80, 1.06):
        cyl('chrome', .105, .035, L + .05, Y + .30, s * z, 'x', P, 28, .010); o = kit.ball('headlamp' if z < 1 else 'taillamp', .088, L + .062, Y + .30, s * z, .22, 1, 1, 20); fin(o, P + ('head' if z < 1 else 'tail'), 60)
    rod('chrome', (L + .09, Y + .95, s * 1.36), (L + .09, Y + 1.75, s * 1.36), .014, P); [box('chrome', L + .03, y - .015, s * 1.345, L + .10, y + .015, s * 1.375, .004, P) for y in (Y + .97, Y + 1.73)]
    rod('rubber', (L + .068, Y + 1.10, s * .62), (L + .068, Y + 1.72, s * 1.02), .008, P, 6); rod('rubber', (L + .07, Y + 1.42, s * .70), (L + .07, Y + 1.88, s * 1.00), .013, P, 6); cyl('dark', .03, .04, L + .06, Y + 1.10, s * .62, 'x', P, 14, .004)
    box('dark', L + .02, Y - .02, s * .42, L + .16, Y + .02, s * 1.30, .008, P)                       # step
for i in range(5): box('dark', L + .03, Y - .24 + i * .036, -1.18, L + .11, Y - .222 + i * .036, 1.18, .004, P)     # anti-climber
box('iron', L - .15, .60, -.17, L + .30, .88, .17, .03, P); cyl('iron', .13, .16, L + .32, .74, 0, 'x', P, 20, .015); cyl('dark', .05, .02, L + .405, .74, .04, 'x', P, 14, .003)
for s in (-1, 1): bent('rubber', [(L, .86, s * .30), (L + .14, .70, s * .34), (L + .20, .52, s * .28), (L + .06, .46, s * .20)], .022, P, 8, .08)
# bulkhead behind the driver, console, seat
bk = ext('cream', [(z * .985, y if y > Y else Y - .03) for z, y in INN], CAB - .035, CAB + .035); h.boolean(bk, ext('steel', h.fillet([(-GW, Y - .1, 0), (GW, Y - .1, 0), (GW, Y + 2.0), (-GW, Y + 2.0)], .06), -1, 18)); bev(bk, .008, P, 1)
fr = ext('steel', h.fillet([(-GW - .05, Y, 0), (GW + .05, Y, 0), (GW + .05, Y + 2.05), (-GW - .05, Y + 2.05)], .08), CAB - .05, CAB + .05); h.boolean(fr, ext('steel', h.fillet([(-GW, Y - .1, 0), (GW, Y - .1, 0), (GW, Y + 2.0), (-GW, Y + 2.0)], .06), -1, 18)); bev(fr, .006, P, 1)
co = h.prism('con', 'dark', h.fillet([(F - .02, Y, 0), (F - .02, Y + 1.02, .02), (F - .18, Y + 1.02, .02), (F - .58, Y + .86, .03), (F - .58, Y + .74, .02), (F - .34, Y + .70, .03), (F - .30, Y, 0)], .02, 3), -(HW - .12), HW - .12, 'z'); bev(co, .010, P, 1)
sl = math.atan2(.16, .40)
def panel(m, u, z, w, d, t, part=P, b=.004): o = h.box('pp', m, w, t, d, 0, 0, 0); (h.bevel(o, b, 1, 32) if b else None); kit.xf(o, Matrix.Translation((F - .58 + u * math.cos(sl), Y + .862 + u * math.sin(sl) + t / 2, z)) @ Matrix.Rotation(sl, 4, 'Z')); return fin(o, part)
for z, w in ((-.95, .42), (-.35, .52), (.32, .52)): panel('steel', .22, z, .26, w, .006)
for z in (-.45, -.25): panel('sign', .27, z, .13, .16, .010)
for i in range(16): panel(['red', 'green', 'yellow', 'cream'][rng.randint(4)], .14 + .07 * (i % 3), -1.10 + .035 * i if i < 8 else .12 + .045 * (i - 8), .022, .022, .018, b=.003)
for z, m in ((.62, 'dark'), (-.72, 'red')): x = F - .40; rod('steel', (x, Y + .92, z), (x - .06, Y + 1.10, z), .010, P); o = h.cyl('kn', m, .026, .11, x - .062, Y + 1.11, z, 'z', seg=14); bev(o, .008, P, 1)
cyl('steel', .09, .015, F - .40, Y + .935, .62, 'y', P, 20, .003)
bx = F - 1.02; box('dark', bx - .22, Y + .42, -.24 + .45, bx + .22, Y + .52, .24 + .45, .03, P, 2); box('dark', bx - .26, Y + .50, .45 - .23, bx - .18, Y + 1.06, .45 + .23, .03, P, 2); cyl('steel', .035, .42, bx, Y + .21, .45, 'y', P, 14, 0); cyl('dark', .17, .03, bx, Y + .015, .45, 'y', P, 20, .006)
OUTD = os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')
import pack; objs = [o for o in bpy.data.objects if o.type == 'MESH']; n = {}
for o in objs: n[o.name.split('.')[0]] = n.get(o.name.split('.')[0], 0) + sum(len(p.vertices) - 2 for p in o.data.polygons)
by = {}
for o in objs:
    k = '.'.join(o.name.split('.')[:2]); by[k] = by.get(k, 0) + sum(len(p.vertices) - 2 for p in o.data.polygons)
print(sorted(by.items(), key=lambda q: -q[1])[:14])
print('packed', pack.pack(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/metrocar.bin'), objs), n, round(time.time() - T0, 1), 's')
for p, m in ((-1, 1), (1, 1)):   # leaves in place for the picture and the live window
    for q in DOORS:
        for k in (-1, 1):
            for o in [o for o in objs if o.name.split('.')[0] in ('leaf', 'leafglass')]: d = o.copy(); d.matrix_world = Matrix.Translation((q + k * (DW / 2 if p > 0 else 1.10), Y, p * (HW - .055))) @ Matrix.Diagonal((1, 1, p, 1)); bpy.context.collection.objects.link(d)
for o in objs:
    if o.name.split('.')[0] in ('leaf', 'leafglass', 'front', 'shut', 'shutglass'): bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=OUTD + '/metrocar.blend')
if 'noprev' not in sys.argv:
    sc = bpy.context.scene; c.previews(OUTD, [], exposure=0)
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    def sun(loc, e, col): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = .2; o = bpy.data.objects.new('s', l); o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    sun((.7, .9, .6), 3, (1, .96, .9)); sun((-.4, .5, .8), 1.4, (.8, .88, 1)); sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.35, .37, .40, 1)
    for x in (3.5, 8.5, 13.5): l = bpy.data.lights.new('p', 'AREA'); l.energy = 45; l.size = 1.4; o = bpy.data.objects.new('p', l); o.location = (x, Y + H - .1, 0); o.rotation_euler = (-PI / 2, 0, 0); sc.collection.objects.link(o)
    cam = sc.camera; cam.data.clip_end = 100
    for n, e, t, Le in [('car_34', (23, 2.6, 6.5), (13.5, 1.9, 0), 34), ('car_side', (8.5, 2.2, 13), (8.5, 2.0, 0), 30), ('car_front', (22.5, 2.3, 1.2), (17, 2.0, 0), 45), ('car_in', (1.2, 2.75, -.25), (12, 2.0, .1), 20), ('car_seat', (6.9, 2.65, -.8), (4.6, 1.75, 1.2), 24), ('car_bogie', (4.6, 1.0, 4.2), (2.6, .7, 1.2), 40), ('car_cab', (15.35, 2.8, -.3), (17.2, 2.0, .2), 20)]:
        e, t = Vector(e), Vector(t); z = (e - t).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); cam.matrix_world = Matrix((x, z.cross(x), z)).transposed().to_4x4(); cam.matrix_world.translation = e; cam.data.lens = Le; sc.render.filepath = f'{OUTD}/{n}.png'; bpy.ops.render.render(write_still=True)
print('done', round(time.time() - T0, 1), 's')

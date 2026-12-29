"""Dustoff Two: the medevac helicopter that lifts you off St. Aldric's roof. blender -b --factory-startup -P heli.py -- [noprev]
Metres, y up, nose toward -z, origin on the ground under the mast. Parts: body, rotor (pivot 0 3.95 0), trotor (pivot -.34 3.22 8.45)."""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, common as c, hard as h, kit
from mathutils import Matrix, Vector
PI = math.pi; T0 = time.time(); c.reset()
C = dict(olive=((.033, .037, .021), .1, .62), olive2=((.018, .020, .013), .1, .7), alu=((.30, .31, .31), .9, .4), black=((.006, .006, .0065), 0, .8), glass=((.012, .017, .018), .3, .06), rubber=((.005, .005, .0055), 0, .95), white=((.55, .54, .50), 0, .6),
    red=((.35, .02, .012), 0, .55), grey=((.10, .105, .105), .1, .7), seat=((.05, .055, .04), 0, .95), yellow=((.50, .30, .02), 0, .6), lampR=((3, .1, .05), 0, .5), lampG=((.1, 3, .3), 0, .5), lampW=((4, 4, 3.6), 0, .5), dial=((.2, .9, .4), 0, .5), skin=((.30, .20, .15), 0, .6), blade=((.012, .012, .013), .2, .6))
c.COL.update(C); c.UVK.update({k: 1.1 for k in C})
def fin(o, part='body', name='p', sharp=34): return h.finish(o, part, .3, 0, name, sharp)
def bev(o, w, seg=2, part='body', name='p', angle=32, sharp=34): h.bevel(o, w, seg, angle); return fin(o, part, name, sharp)
def box(m, w, hh, d, x, y, z, b=.01, part='body', **k): o = h.box('b', m, w, hh, d, x, y, z, **k); return bev(o, b, 2, part) if b else fin(o, part)
def rod(m, a, b, r, part='body', seg=14): return fin(kit.rod(m, a, b, r, seg), part, 'rod', 50)
def cyl(m, r, L, x, y, z, axis='z', part='body', r2=None, seg=28, b=.006): o = h.cyl('c', m, r, L, x, y, z, axis, r2, seg); return bev(o, b, 2, part, sharp=40) if b else fin(o, part, sharp=40)
# ------------------------------------------------------------------ the shell: rounded sections along z (bottom, top, half width, squareness)
SEC = [(-4.42, 1.02, 1.26, .16, 2.0), (-4.34, .90, 1.44, .42, 2.1), (-4.16, .78, 1.62, .66, 2.2), (-3.85, .69, 1.76, .86, 2.4), (-3.45, .63, 1.90, 1.01, 2.6), (-3.10, .60, 2.09, 1.10, 2.7), (-2.75, .58, 2.33, 1.16, 2.8), (-2.40, .57, 2.51, 1.20, 3.0),
    (-2.0, .56, 2.60, 1.23, 3.3), (-1.4, .56, 2.64, 1.25, 3.7), (-.5, .56, 2.66, 1.26, 3.9), (.6, .56, 2.66, 1.26, 3.9), (1.5, .57, 2.65, 1.25, 3.7), (2.0, .62, 2.62, 1.19, 3.3), (2.5, .78, 2.56, 1.02, 2.9), (3.0, 1.04, 2.48, .78, 2.6), (3.5, 1.30, 2.40, .56, 2.4),
    (4.1, 1.47, 2.33, .42, 2.2), (5.2, 1.60, 2.27, .335, 2.1), (6.6, 1.74, 2.24, .26, 2.1), (7.9, 1.87, 2.24, .19, 2.1), (8.75, 1.98, 2.26, .11, 2.0)]
def ring(s, inset=0., n=64):
    z, lo, hi, w, e = s; cy, ry = (lo + hi) / 2, (hi - lo) / 2 - inset; w = w - inset; out = []
    for i in range(n):
        t = 2 * PI * (i + .5) / n; C_, S = math.cos(t), math.sin(t); tum = 1 - .10 * max(0, S) ** 2   # tumblehome: narrower at the roof
        out.append((w * tum * abs(C_) ** (2 / e) * (1 if C_ >= 0 else -1), cy + ry * abs(S) ** (2 / e) * (1 if S >= 0 else -1), z))
    return out
def dense(sec, k=3):
    A = np.array(sec, float); z = A[:, 0]; out = []
    for i in range(len(z) - 1):
        for j in range(k): out.append(z[i] + (z[i + 1] - z[i]) * j / k)
    out.append(z[-1]); m = np.gradient(A, z, axis=0); r = []
    for q in out:   # smooth cubic through the sections
        i = min(max(int(np.searchsorted(z, q, 'right')) - 1, 0), len(z) - 2); d = z[i + 1] - z[i]; t = (q - z[i]) / d; a, b, p, s = 2*t**3-3*t**2+1, t**3-2*t**2+t, -2*t**3+3*t**2, t**3-t**2
        r.append(tuple(a * A[i] + b * d * m[i] + p * A[i + 1] + s * d * m[i + 1]))
    return r
D = dense(SEC); full = [ring(s) for s in D]; cab = [s for s in D if -3.95 <= s[0] <= 2.3]
shell = h.loft('shell', 'olive', full); inner = h.loft('inner', 'grey', [ring(s, .075) for s in cab]); h.boolean(shell, inner)
# openings: windscreen, chin bubbles, roof panes, cockpit doors, the big cabin doors
def side(pts, x0, x1, m='black', R=.08): return h.prism('cut', m, h.fillet(pts, R, 5), x0, x1)
def front(x0, x1, y0, y1): return h.prism('cut', 'black', h.fillet([(x0, y0), (x1, y0), (x1 * .86, y1), (x0 * (.86 if x0 * x1 > 0 else 1), y1)] if x0 >= 0 else [(x0, y0), (x1, y0), (x1, y1), (x0 * .86, y1)], .07, 5), -4.0, -2.2, 'z')
WIN = []
def cuts():
    out = [front(.045, 1.02, 1.86, 2.44), front(-1.02, -.045, 1.86, 2.44)]
    for s in (-1, 1):
        a, b = (.55, 1.6) if s > 0 else (-1.6, -.55)
        out.append(side([(-3.62, 1.72), (-2.74, 1.52), (-2.10, 1.46), (-2.10, 2.30), (-2.62, 2.30), (-3.16, 1.98)], a, b))   # cockpit door window
        out.append(h.prism('cut', 'black', h.fillet([(-4.28, .60), (-3.30, .60), (-3.36, 1.10), (-4.12, 1.16)], .08, 5), .16 if s > 0 else -.95, .95 if s > 0 else -.16))   # chin bubble
        out.append(h.box('cut', 'black', .62, .5, .55, s * .5, 2.75, -1.78))   # roof pane
    return out
for k in cuts(): h.boolean(shell, k)
for s in (-1, 1): h.boolean(shell, side([(-1.02, .73), (1.42, .73), (1.42, 2.36), (-1.02, 2.36)], .8 * s if s > 0 else -1.6, 1.6 if s > 0 else -.8, 'olive2', .09))
for s in (-1, 1):   # seams: cockpit door, panels, tail-boom rings
    for p in ([(-1.12, .74), (-1.10, .74), (-1.10, 2.40), (-1.12, 2.40)], [(-2.98, .74), (-2.96, .74), (-2.96, 1.55), (-2.98, 1.55)]): h.boolean(shell, side(p, 1.05 * s if s > 0 else -1.6, 1.6 if s > 0 else -1.05, 'black', 0))
for z in (2.72, 4.6, 6.1, 7.5): h.boolean(shell, h.lathe('cut', 'black', [(.30 if z > 4 else .3, z), (2, z), (2, z + .012), (.30, z + .012)], 0, 1.9)) if False else None
h.bevel(shell, .012, 2, 40); fin(shell, 'body', 'shell', 36)
# glazing: the same shell a little inside, kept only where the windows are
for i, k in enumerate(cuts()):
    g = h.loft('glass', 'glass', [ring(s, .030) for s in cab]); g2 = h.loft('g2', 'glass', [ring(s, .044) for s in cab]); h.boolean(g, g2); h.boolean(g, k, 'INTERSECT')
    for j in range(len(g.data.materials)): g.data.materials[j] = c.mat('glass')
    fin(g, 'glass', 'pane', 40)
box('olive', .05, .05, .9, 0, 2.18, -2.86, .01, rx=-.62)   # windscreen centre post
for s in (-1, 1): rod('black', (s * .12, 1.80, -3.52), (s * .62, 2.10, -3.18), .012); box('black', .5, .018, .03, s * .45, 2.05, -3.24, .004, rz=s * .55, rx=-.5)   # wipers
rod('black', (0, 1.9, -3.55), (0, 2.75, -2.9), .02); rod('black', (0, .62, -3.55), (0, .28, -3.0), .02)   # wire cutters
# ------------------------------------------------------------------ cabin
flr = h.prism('floor', 'olive2', h.fillet([(-1.12, -3.5), (1.12, -3.5), (1.17, 1.9), (-1.17, 1.9)], .1), .64, .73, 'z'); kit.xf(flr, Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))); fin(flr, 'body', 'floor')
for x in np.linspace(-.9, .9, 10): box('alu', .018, .008, 3.0, x, .735, .15, 0)
bulk = h.prism('bulk', 'grey', h.fillet([(-1.12, .66), (1.12, .66), (1.05, 2.5), (-1.05, 2.5)], .15), 1.92, 1.98, 'z'); bev(bulk, .01)
for x in np.linspace(-.8, .8, 5): box('seat', .30, 1.25, .05, x, 1.65, 1.90, .02)   # quilted blankets
for i in range(4):   # troop seats along the back wall: canvas on tubes, lap belts
    x = -.78 + i * .52; box('seat', .48, .05, .46, x, 1.13, 1.62, .02); box('seat', .46, .58, .05, x, 1.50, 1.84, .02, rx=-.08)
    for q in (-.2, .2): rod('alu', (x + q, .74, 1.42), (x + q, 1.12, 1.42), .014)
    rod('alu', (x - .24, 1.12, 1.40), (x + .24, 1.12, 1.40), .016); box('black', .05, .012, .40, x - .12, 1.165, 1.60, .003, ry=.3); box('black', .05, .012, .40, x + .12, 1.165, 1.60, .003, ry=-.3)
for y in (1.12, 1.78):   # litter rack behind the pilots, one stretcher still on it
    for q in (-.27, .27): rod('alu', (-1.02, y, -.62 + q), (1.02, y, -.62 + q), .02)
    box('seat', 1.86, .02, .52, 0, y + .012, -.62, .006)
for x in (-.98, .98):
    for q in (-.27, .27): rod('alu', (x, .73, -.62 + q), (x, 2.5, -.62 + q), .02)
box('olive', 1.55, .13, .46, -.05, 1.20, -.62, .05); box('white', .34, .09, .36, .74, 1.20, -.62, .035); box('red', .38, .28, .22, .55, 1.95, -.62, .03); box('white', .12, .12, .008, .55, 1.95, -.505, 0); box('olive2', .42, .30, .24, -.35, 1.95, -.62, .03)
for x in (-.5, .5): cyl('lampR', .05, .03, x, 2.545, .5, 'y', b=.004); cyl('black', .07, .03, x, 2.56, .5, 'y', b=.004)
for s in (-1, 1): rod('yellow', (s * .95, 1.15, 1.35), (s * .95, 2.3, 1.35), .016); box('yellow', .03, .015, 2.3, s * 1.14, .742, .2, .003)   # grab bar, sill tape
# cockpit: seats, panel with lit dials, consoles, sticks, two pilots in helmets
pan = h.prof('panel', 'black', [(-3.22, 1.25, .02), (-3.40, 1.86, .05), (-3.10, 1.90, .05), (-2.98, 1.78, .03), (-3.02, 1.25, .02)], 1.75); bev(pan, .012)
rng = np.random.RandomState(4)
for s in (-1, 1):
    for i in range(3):
        for j in range(3): cyl('dial' if rng.rand() < .7 else 'lampW', .032 + .012 * (j == 1), .004, s * (.22 + i * .20), 1.42 + j * .14, -3.03 + j * .012 + .012, 'z', b=0, seg=18); cyl('alu', .040 + .012 * (j == 1), .006, s * (.22 + i * .20), 1.42 + j * .14, -3.034 + j * .012 + .012, 'z', b=0, seg=18)
box('black', .34, .45, 1.0, 0, .98, -2.55, .03)
for i in range(14): box(['dial', 'lampR', 'yellow', 'lampW'][rng.randint(4)], .018, .006, .012, rng.uniform(-.13, .13), 1.208, rng.uniform(-2.95, -2.15), 0)
box('black', .44, .10, .7, 0, 2.50, -1.9, .02)
for s in (-1, 1):
    x = s * .56; box('black', .50, .10, .50, x, 1.08, -2.05, .03); box('black', .50, .92, .10, x, 1.56, -1.78, .04, rx=-.14); box('black', .30, .22, .08, x, 2.10, -1.70, .03, rx=-.14); box('alu', .42, .30, .42, x, .88, -2.05, .02)
    rod('black', (x, .75, -2.55), (x, 1.32, -2.42), .014); rod('black', (x, 1.32, -2.42), (x, 1.44, -2.44), .022); rod('black', (x - .30, .85, -1.9), (x - .30, 1.12, -2.35), .014)
    # the crew: flight suit, vest, gloves, helmet with the visor down
    tor = h.loft('tor', 'seat', [[(x + (.19 + .05 * math.sin(k * PI)) * math.cos(t) * (1 if k < .9 else .75), 1.14 + .56 * k, -1.98 - .02 * k + (.125 + .02 * math.sin(k * PI)) * math.sin(t)) for t in np.linspace(0, 2 * PI, 20, endpoint=False)] for k in np.linspace(0, 1, 9)]); fin(tor, 'body', 'pilot', 60)
    box('olive2', .34, .36, .30, x, 1.44, -2.0, .05); fin(kit.ball('seat', .065, x, 1.74, -2.0), 'body', 'neck', 60)
    fin(kit.ball('olive', .150, x, 1.92, -2.0, .92, 1.0, 1.08), 'body', 'helmet', 60); fin(kit.ball('black', .142, x, 1.905, -2.035, .90, .62, 1.05), 'body', 'visor', 60); fin(kit.ball('skin', .085, x, 1.825, -2.075, .8, .8, .8), 'body', 'chin', 60); rod('black', (x + .12, 1.86, -2.05), (x + .02, 1.80, -2.17), .008)
    for q in (-1, 1): rod('seat', (x + q * .21, 1.62, -1.99), (x + q * .25, 1.34, -2.08), .055); rod('seat', (x + q * .25, 1.34, -2.08), (x + q * .10, 1.34, -2.38), .045); fin(kit.ball('black', .05, x + q * .09, 1.35, -2.42), 'body', 'hand', 60); rod('seat', (x + q * .10, 1.16, -2.05), (x + q * .14, 1.20, -2.50), .075); rod('seat', (x + q * .14, 1.20, -2.50), (x + q * .13, .80, -2.70), .055); box('black', .10, .10, .26, x + q * .13, .78, -2.78, .03)
# sliding cabin doors, run back on their rails
for s in (-1, 1):
    d = h.loft('door', 'olive', [ring(s_, -.030) for s_ in D if 1.4 <= s_[0] <= 3.45]); h.boolean(d, h.loft('i', 'olive2', [ring((q[0], *q[1:]), .005) for q in D if 1.2 <= q[0] <= 3.6])); h.boolean(d, side([(1.48, .80), (3.30, 1.24), (3.30, 2.28), (1.48, 2.36)], .3 * s if s > 0 else -1.6, 1.6 if s > 0 else -.3, 'olive', .12), 'INTERSECT')
    w = side([(1.72, 1.52), (2.55, 1.56), (2.55, 2.14), (1.72, 2.16)], .3 * s if s > 0 else -1.6, 1.6 if s > 0 else -.3, 'black', .10); h.boolean(d, w); h.bevel(d, .006, 2, 40); fin(d, 'body', 'door', 36)
    rod('alu', (s * 1.27, 2.42, -1.0), (s * 1.24, 2.42, 1.6), .014); box('black', .03, .05, .16, s * 1.25, 1.35, 1.60, .008)
# markings: white squares with the red cross on the nose and both doors
def cross(M, k=1.):
    for m, w, hh, z in (('white', .52, .52, 0), ('red', .40, .13, .003), ('red', .13, .40, .0034)): o = h.box('m', m, w * k, hh * k, .004, 0, 0, z); kit.xf(o, M); fin(o, 'body', 'mark')
for s in (-1, 1): cross(Matrix.Translation((s * 1.205, 1.10, -2.42)) @ Matrix.Rotation(s * PI / 2 + s * .10, 4, 'Y') @ Matrix.Rotation(-.0, 4, 'X'), .74)
def text(tx, size, x, y, z, s, m='white', turn=0.):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = tx; cu.size = size; cu.extrude = .002; cu.align_x = 'CENTER'; cu.resolution_u = 2; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(s * (PI / 2 - turn), 4, 'Y'); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); bpy.data.objects.remove(o); ob = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(ob); me.materials.clear(); me.materials.append(c.mat(m)); fin(ob, 'body', 'text')
for s in (-1, 1): text('RESCUE', .22, s * .386, 1.86, 4.75, s, turn=.078); text('DUSTOFF 2', .17, s * .20, 2.62, 8.42, s)
# ------------------------------------------------------------------ transmission hump, engine, exhaust, mast
def hump(z, w, y1, e=2.6, y0=2.45): return ring((z, 2 * y0 - y1, y1, w, e))
hp = h.loft('hump', 'olive', [hump(*q) for q in [(-1.35, .22, 2.68), (-1.1, .42, 2.86), (-.7, .54, 3.02), (-.1, .60, 3.12), (.8, .60, 3.12), (1.6, .56, 3.08), (2.4, .47, 3.00), (3.1, .36, 2.88), (3.45, .28, 2.76)]])
for s in (-1, 1):
    for i in range(7): h.boolean(hp, h.box('c', 'black', .10, .030, .52, s * .60, 2.78 + i * .042, .15, rz=0))
    h.boolean(hp, h.box('c', 'black', .04, .22, .012, s * .58, 2.86, 1.2)); h.boolean(hp, h.box('c', 'black', .04, .22, .012, s * .55, 2.86, 2.1))
h.boolean(hp, h.cyl('c', 'black', .19, .5, 0, 2.86, -1.15, 'z')); h.bevel(hp, .008, 2, 40); fin(hp, 'body', 'hump', 36)
ex = h.lathe('ex', 'alu', [(.14, 3.1), (.20, 3.2), (.215, 3.55), (.235, 3.86), (.222, 3.86), (.20, 3.55), (.12, 3.3)], 0, 2.86); kit.xf(ex, Matrix.Translation((0, 2.86, 3.3)) @ Matrix.Rotation(.16, 4, 'X') @ Matrix.Translation((0, -2.86, -3.3))); fin(ex, 'body', 'exhaust', 50); cyl('black', .19, .02, 0, 2.90, 3.45, b=0)
cyl('alu', .075, 1.0, 0, 3.42, 0, 'y', b=.004); cyl('olive2', .20, .16, 0, 3.12, 0, 'y', r2=.14); cyl('alu', .17, .05, 0, 3.40, 0, 'y')
for t in range(4): a = t * PI / 2 + .4; rod('alu', (.15 * math.cos(a), 3.14, .15 * math.sin(a)), (.13 * math.cos(a), 3.42, .13 * math.sin(a)), .012)
# ------------------------------------------------------------------ tail: fin, stabilisers, drive shaft, tail rotor gearbox
fn = h.prof('fin', 'olive', [(7.55, 2.14, .1), (8.42, 3.46, .10), (8.98, 3.50, .08), (8.92, 2.05, .1), (8.55, 1.42, .08), (8.25, 1.46, .1)], .13); h.bevel(fn, .05, 4, 40); fin(fn, 'body', 'fin', 40)
for s in (-1, 1): st = h.prism('stab', 'olive', h.fillet([(6.15, 0), (6.78, 0), (6.70, 1.35), (6.32, 1.35)], .06), -.03, .03); kit.xf(st, Matrix.Translation((s * .22, 1.98, 0)) @ Matrix.Rotation(-s * PI / 2, 4, 'Z')); h.bevel(st, .018, 3, 40); fin(st, 'body', 'stab', 40)
rod('olive2', (0, 2.42, 3.6), (0, 2.28, 7.9), .045); rod('olive2', (0, 2.28, 7.9), (0, 3.22, 8.55), .04); cyl('olive2', .11, .30, -.12, 3.22, 8.45, 'x'); rod('alu', (0, 1.55, 8.35), (0, 1.12, 8.75), .018)
box('lampR', .05, .05, .07, 0, 3.55, 8.72, .01); box('lampW', .05, .05, .04, 0, 2.02, 8.84, .01); box('lampR', .07, .05, .08, 0, 3.155, .75, .015)
for s, m in ((-1, 'lampR'), (1, 'lampG')): box(m, .04, .05, .09, s * 1.565, 1.98, 6.42, .01)
# ------------------------------------------------------------------ skids, steps, searchlight, hoist
for s in (-1, 1):
    x = s * 1.32; rod('olive2', (x, .05, -2.35), (x, .05, 1.65), .05, seg=18)
    for a, b in (((x, .05, -2.35), (x, .12, -2.72)), ((x, .12, -2.72), (x, .30, -2.95))): rod('olive2', a, b, .048, seg=18)
    rod('olive2', (x, .05, 1.65), (x, .09, 1.95), .048, seg=18); box('black', .12, .02, 3.6, x, .012, -.35, .004)
    for z in (-1.35, .95):
        P = [(s * (1.32 - .92 * k), .06 + .60 * math.sin(k * PI / 2) ** .8) for k in np.linspace(0, 1, 8)]
        for p, q in zip(P, P[1:]): rod('olive2', (p[0], p[1], z), (q[0], q[1], z), .038, seg=14)
    box('black', .16, .03, 1.5, s * 1.30, .40, .2, .008); [rod('black', (s * 1.30, .40, z), (s * 1.08, .60, z), .016) for z in (-.4, .8)]
cyl('black', .17, .16, .35, .50, -3.35, 'y'); fin(kit.ball('black', .16, .35, .40, -3.42), 'body', 'lamphouse', 60); cyl('lampW', .12, .03, .35, .34, -3.56, 'z', b=.004); [cyl('lampW', .075, .03, x, .575, -3.0, 'y', b=.004) for x in (-.3,)]
cyl('olive2', .09, .55, 1.12, 2.72, -.85, 'z'); rod('olive2', (.75, 2.70, -.85), (1.55, 2.86, -.85), .04); cyl('alu', .07, .06, 1.52, 2.80, -.85, 'z'); rod('black', (1.52, 2.74, -.85), (1.52, 2.40, -.85), .008); fin(kit.torus('alu', .035, .010, Matrix.Translation((1.52, 2.36, -.85)) @ Matrix.Rotation(PI / 2, 4, 'Y'), 20, 8), 'body', 'hook', 60)
for x, z in ((.25, 3.9), (0, 5.6)): rod('black', (x * .3, 2.3, z), (x * .3, 2.72, z + .12), .010)
rod('black', (-.3, 2.7, -1.6), (-.3, 3.1, -1.5), .010); cyl('white', .09, .05, .2, 2.68, -1.2, 'y')
# ------------------------------------------------------------------ rotors
cyl('alu', .13, .16, 0, 3.95, 0, 'y', 'rotor'); cyl('olive2', .09, .16, 0, 4.09, 0, 'y', 'rotor'); box('alu', .22, .10, 1.7, 0, 3.96, 0, .02, 'rotor')
rod('alu', (-1.1, 4.06, .05), (1.1, 4.06, -.05), .018, 'rotor')
for s in (-1, 1): fin(kit.ball('alu', .06, s * 1.1, 4.06, 0), 'rotor', 'weight', 60)
for s in (-1, 1):
    def foil(z, ch, th, tw, dy): return [(s * (ch * (.5 - .5 * math.cos(t)) * (1 if True else 0) - ch * .28) * 1., 3.965 + dy + (th * .5 * math.sin(t) * (1.45 - .9 * (.5 - .5 * math.cos(t))) + tw * (ch * (.5 - .5 * math.cos(t)) - ch * .28)), s * z) for t in np.linspace(0, 2 * PI, 22, endpoint=False)]
    bl = h.loft('blade', 'blade', [foil(z, ch, th, tw, dy) for z, ch, th, tw, dy in [(.75, .20, .07, .12, 0), (1.2, .36, .065, .12, .0), (1.5, .53, .062, .11, -.004), (3.0, .53, .058, .08, -.05), (5.0, .53, .052, .04, -.13), (6.6, .53, .046, .01, -.21), (7.25, .53, .042, 0, -.245), (7.32, .44, .02, 0, -.248)]]); fin(bl, 'rotor', 'blade', 50)
    tip = h.loft('tip', 'yellow', [foil(z, .535, .046, 0, dy) for z, dy in [(6.95, -.229), (7.20, -.242)]]); fin(tip, 'rotor', 'tip', 50)
cyl('alu', .06, .22, -.34, 3.22, 8.45, 'x', 'trotor'); box('alu', .05, .5, .09, -.40, 3.22, 8.45, .012, 'trotor')
for s in (-1, 1): box('blade', .022, 1.05, .20, -.40, 3.22 + s * .76, 8.45, .008, 'trotor', ry=.08); box('yellow', .024, .10, .202, -.40, 3.22 + s * 1.20, 8.45, 0, 'trotor', ry=.08); box('red', .024, .08, .202, -.40, 3.22 + s * 1.06, 8.45, 0, 'trotor', ry=.08)
OUT = os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')
import pack; print('packed', pack.pack(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/heli.bin'), [o for o in bpy.data.objects if o.type == 'MESH']), round(time.time() - T0, 1), 's')
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/heli.blend')
if 'noprev' not in sys.argv:
    sc = bpy.context.scene; c.previews(OUT, [], exposure=0)   # sets up engine, world, camera
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    def sun(loc, e, col): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = .2; o = bpy.data.objects.new('s', l); o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    sun((-.6, .9, -.5), 3.2, (1, .96, .9)); sun((.8, .3, -.3), 1.2, (.7, .8, 1)); sun((.2, .4, 1), 1.4, (1, .85, .7)); sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.20, .22, .25, 1)
    cam = sc.camera; cam.data.clip_end = 100
    for n, e, t, L in [('h_l34', (-7.5, 2.6, -8.5), (0, 1.75, .6), 42), ('h_side', (-13, 2.2, 1.6), (0, 1.9, 1.7), 38), ('h_front', (1.8, 1.7, -9.5), (0, 1.8, 0), 50), ('h_door', (-3.6, 1.9, .1), (.2, 1.55, .3), 26), ('h_seat', (-.75, 1.75, .55), (-6, 1.0, -1.5), 20), ('h_back', (6.5, 3.2, 10.5), (0, 2, 2.5), 40)]:
        e, t = Vector(e), Vector(t); z = (e - t).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); cam.matrix_world = Matrix((x, z.cross(x), z)).transposed().to_4x4(); cam.matrix_world.translation = e; cam.data.lens = L; sc.render.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True)
print('done', round(time.time() - T0, 1), 's', sum(c.tris().values()), 'tris')

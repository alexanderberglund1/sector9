"""Line 4 station and tunnel furniture (Chapter 3). blender -b --factory-startup -P metroset.py -- [noprev]
Metres, y up. Every prop is a part with its origin at the bottom centre and its front towards +z, unless noted. src/world/metroprops.js places them."""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np, common as c, hard as h, kit
from mathutils import Matrix, Vector
PI = math.pi; T0 = time.time(); c.reset()
C = dict(steel=((.42, .43, .44), 1, .32), dark=((.02, .022, .024), .3, .7), green=((.016, .075, .055), .1, .45), cream=((.52, .49, .41), 0, .5), chrome=((.7, .7, .7), 1, .15), rubber=((.006, .006, .006), 0, .9), glass=((.02, .03, .03), .2, .05), iron=((.035, .030, .027), .6, .75), rust=((.12, .05, .025), .4, .85),
    wood=((.22, .12, .05), 0, .6), red=((.4, .02, .01), 0, .4), yellow=((.55, .34, .02), 0, .5), brass=((.5, .33, .08), 1, .3), copper=((.55, .22, .10), 1, .35), concrete=((.25, .24, .22), 0, .9), teal=((.05, .13, .14), .1, .5), sign=((.01, .01, .01), 0, .2), lamp=((4, 4, 3.6), 0, .3), lampR=((3, .05, .03), 0, .3), cloth=((.05, .06, .09), 0, .95), leather=((.10, .045, .02), 0, .55), grey=((.22, .23, .23), .1, .6), paper=((.5, .47, .4), 0, .9))
c.COL.update(C); c.UVK.update({k: 1. for k in C}); rng = np.random.RandomState(7)
PART = 'x'
def part(n): global PART; PART = n
def fin(o, sharp=36): return h.finish(o, PART, .3, 0, 'p', sharp)
def bev(o, w, seg=1, sharp=36, angle=32): h.bevel(o, w, seg, angle); return fin(o, sharp)
def box(m, x0, y0, z0, x1, y1, z1, b=.008, seg=1, **k): o = h.box('b', m, abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, **k); return bev(o, b, seg) if b else fin(o)
def rod(m, a, b, r, seg=8): return fin(kit.rod(m, a, b, r, seg), 50)
def cyl(m, r, le, x, y, z, axis='y', seg=20, b=.006, r2=None): o = h.cyl('c', m, r, le, x, y, z, axis, r2, seg); return bev(o, b, 1, 42) if b else fin(o, 42)
def lathe(m, prof, M, seg=24, sharp=40): o = h.lathe('l', m, prof, 0, 0, seg); kit.xf(o, M); return fin(o, sharp)
def ext(m, poly, a, b, axis='x', R=0, b_=0, seg=4): o = h.prism('e', m, h.fillet(poly, R, seg) if R else poly, a, b, axis); return bev(o, b_) if b_ else fin(o)
def tor(m, R, r, M, seg=20, rs=6): return fin(kit.torus(m, R, r, M, seg, rs), 60)
def bent(m, pts, r, seg=8, R=.08):
    P = [Vector(p) for p in pts]; out = [P[0]]
    for i in range(1, len(P) - 1):
        a, p, b = P[i - 1], P[i], P[i + 1]; la, lb = (a - p).length, (b - p).length; t = min(R, la * .45, lb * .45); p0, p1 = p.lerp(a, t / la), p.lerp(b, t / lb)
        for k in range(5): s = k / 4; out.append(p0 * (1 - s) ** 2 + p * 2 * s * (1 - s) + p1 * s * s)
    out.append(P[-1]); rings = []; up = Vector((0, 0, 1)) if abs((out[1] - out[0]).normalized().z) < .9 else Vector((1, 0, 0))
    for i, p in enumerate(out):
        d = (out[min(i + 1, len(out) - 1)] - out[max(i - 1, 0)]).normalized(); u = d.cross(up).normalized(); v = d.cross(u); rings.append([p + (u * math.cos(t) + v * math.sin(t)) * r for t in [2 * PI * k / seg for k in range(seg)]])
    return fin(h.loft('bent', m, rings), 50)
T = Matrix.Translation; RX = lambda a: Matrix.Rotation(a, 4, 'X'); RY = lambda a: Matrix.Rotation(a, 4, 'Y'); RZ = lambda a: Matrix.Rotation(a, 4, 'Z'); UP = RX(-PI / 2)
def rivets(m, pts, r=.018, d=.010, axis='z', side=1):
    bm = bmesh.new()
    for p in pts:
        g = bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=r * .45, depth=d); R = {'z': RY(0 if side > 0 else PI), 'x': RY(PI / 2 * side), 'y': RX(-PI / 2 * side)}[axis]
        bmesh.ops.transform(bm, matrix=T(p) @ R, verts=g['verts'])
    return fin(h.link('riv', bm, m), 50)
# ------------------------------------------------------------------ track: 3 m along x, origin at the trackbed. Rail heads at 0.21
part('track')
for i in range(4):
    x = -1.125 + i * .75; box('wood', x - .12, .0, -1.24, x + .12, .075, 1.24, .012)
    for z in (-.7175, .7175):
        box('iron', x - .10, .075, z - .19, x + .10, .09, z + .19, 0)
        for q in (-1, 1): box('iron', x - .045, .088, z + q * .075 - .03, x + .045, .118, z + q * .075 + .03, .008); [cyl('rust', .015, .05, x + e, .108, z + q * .14, seg=6, b=0) for e in (-.06, .06)]
for z in (-.7175, .7175):
    g = [(z - .07, .088), (z + .07, .088), (z + .07, .096), (z + .012, .112), (z + .009, .168), (z + .035, .180), (z + .035, .203), (z + .027, .2095), (z - .027, .2095), (z - .035, .203), (z - .035, .180), (z - .009, .168), (z - .012, .112), (z - .07, .096)]
    o = h.prism('rail', 'rust', g, -1.5, 1.5); fin(o, 30); box('chrome', -1.5, .2092, z - .026, 1.5, .2104, z + .026, 0)
part('third')       # the covered third rail, z = 0 is its centre line
fin(h.prism('r3', 'rust', [(-.05, .13), (.05, .13), (.05, .14), (.012, .15), (.012, .20), (.035, .21), (.035, .235), (-.035, .235), (-.035, .21), (-.012, .20), (-.012, .15), (-.05, .14)], -1.5, 1.5), 30)
fin(h.prism('cov', 'yellow', [(-.10, .19), (-.085, .19), (-.085, .275), (.095, .285), (.095, .30), (-.10, .29)], -1.5, 1.5), 30)
for x in (-.75, .75): cyl('cream', .05, .13, x, .065, 0, seg=12, b=.012); box('iron', x - .025, .0, -.16, x + .025, .02, .12, 0); box('iron', x - .02, .0, -.15, x + .02, .285, -.125, 0); box('iron', x - .02, .265, -.15, x + .02, .285, .02, 0)
# ------------------------------------------------------------------ riveted column: shaft per metre, base, cap (H section 0.32 x 0.30)
part('shaft')
for s in (-1, 1): box('green', -.16, 0, s * .15 - .011, .16, 1, s * .15 + .011, 0)
box('green', -.011, 0, -.14, .011, 1, .14, 0)
for a in (-1, 1):
    for s in (-1, 1): fin(h.prism('an', 'green', [(s * .139, 0 + a * .011), (s * .139, a * .085), (s * .128, a * .085), (s * .128, a * .022), (s * .065, a * .022), (s * .065, a * .011)], 0, 1), 30); kit.xf(bpy.data.objects[-1] if False else [o for o in bpy.data.objects if o.name.startswith('shaft')][-1], Matrix(((0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))))
for s in (-1, 1): rivets('green', [(x, .1 + .2 * k, s * .166) for k in range(5) for x in (-.055, .055)], side=s); rivets('green', [(x, .1 + .2 * k, s * .166) for k in range(5) for x in (-.13, .13)], .012, .008, side=s)
part('colbase')
o = h.loft('b', 'concrete', [[(x * w, y, z * w) for x, z in h_] for w, y, h_ in [(w, y, [(-1, -1), (1, -1), (1, 1), (-1, 1)]) for w, y in ((.30, 0), (.30, .26), (.25, .34))]]); bev(o, .02, 2)
for s in (-1, 1):
    box('green', -.20, .34, s * .17 - .012, .20, .62, s * .17 + .012, .004); rivets('green', [(x, y, s * .188) for x in (-.15, -.05, .05, .15) for y in (.40, .56)], side=s)
part('colcap')      # hangs down from y = 0
for s in (-1, 1):
    box('green', -.20, -.55, s * .17 - .012, .20, -.02, s * .17 + .012, .004); rivets('green', [(x, y, s * .188) for x in (-.15, -.05, .05, .15) for y in (-.48, -.34, -.20, -.08)], side=s)
    fin(h.prism('gus', 'green', [(-.02, .16 * 1), (-.02, .55), (-.10, .55), (-.50, .16)] if False else [(.0, 0), (0, -.02), (0, -.02)][:0] or [(0, 0), (0, -.5), (.02, -.5), (.38, -.10), (.38, 0)], -.011, .011, 'z'), 30); g = [o for o in bpy.data.objects if o.name.startswith('colcap')][-1]; kit.xf(g, T((.16, 0, 0)) if s > 0 else T((-.16, 0, 0)) @ RY(PI))
box('green', -.55, -.022, -.20, .55, 0, .20, .004)
# ------------------------------------------------------------------ turnstile: 1.5 long on x, the arms reach to +z (0.32 wide, bay beside it)
part('turnstile')
o = h.prism('t', 'steel', h.fillet([(-.75, .02), (.75, .02), (.75, .86), (.62, 1.0), (-.62, 1.0), (-.75, .86)], .05, 4), -.15, .15, 'z'); h.boolean(o, h.box('c', 'dark', .52, .34, .1, 0, .42, .16)); bev(o, .012, 2)
box('dark', -.72, 0, -.13, .72, .03, .13, 0); box('sign', -.60, 1.0, -.11, -.18, 1.012, .11, .003); box('green', .20, 1.0, -.10, .58, 1.014, .10, .003)
for s in (-1, 1): box('sign', s * .752 - .004, .64, -.09, s * .752 + .004, .78, .09, .002); fin(kit.ball('lampR' if s > 0 else 'red', .035, s * .755, .90 - .05, 0, .3, 1, 1, 14), 60)
cyl('chrome', .085, .10, 0, .80, .19, 'z', 24, .012)
part('arms')
for k in range(3): a = k * 2 * PI / 3 + PI / 2; d = Vector((math.sin(a) * .95, math.cos(a) * .95 * .62, .55)); rod('chrome', (0, .80, .22), tuple(Vector((0, .80, .22)) + d.normalized() * .52), .019, 10)
part('turnstile')
for x in (-.5, .5): box('chrome', x - .15, .12, .150, x + .15, .56, .156, .002)
# ------------------------------------------------------------------ ticket machine 1.05 x 0.62 x 1.95
part('ticket')
o = h.box('t', 'dark', 1.05, 1.95, .60, 0, .975, 0); h.boolean(o, h.box('c', 'steel', .86, 1.02, .10, 0, 1.22, .30)); bev(o, .018, 2)
box('green', -.525, 1.79, .300, .525, 1.93, .306, .002); box('sign', -.34, 1.30, .245, .12, 1.66, .262, .006); box('chrome', -.37, 1.27, .245, .15, 1.69, .254, .004)
for i in range(4):
    for j in range(3): box('steel', .20 + j * .06, 1.42 + i * .055, .25, .245 + j * .06, 1.462 + i * .055, .264, .004)
box('red', .19, 1.31, .25, .37, 1.36, .262, .004); box('sign', .19, 1.12, .25, .37, 1.15, .258, 0); box('chrome', .17, 1.09, .25, .39, 1.18, .254, .003); box('yellow', -.34, 1.12, .25, -.05, 1.20, .262, .004); box('sign', -.30, 1.155, .26, -.09, 1.165, .264, 0)
o = h.box('tr', 'steel', .56, .22, .06, 0, .84, .28); h.boolean(o, h.box('c', 'sign', .46, .14, .10, 0, .84, .31)); bev(o, .008); box('dark', -.46, .10, .300, .46, .62, .304, 0); cyl('chrome', .02, .02, .38, .40, .306, 'z', 12, 0); box('iron', -.50, 0, -.26, .50, .05, .27, 0)
# ------------------------------------------------------------------ platform bench 2.0 x 0.6
part('bench')
for x in (-.88, 0, .88):
    ext('green', [(-.22, 0), (-.16, 0), (-.13, .36), (.17, .40), (.20, 0), (.26, 0), (.23, .44), (-.18, .41)], x - .022, x + .022, b_=.006); ext('green', [(-.18, .40), (-.13, .40), (-.19, .86), (-.24, .86)], x - .022, x + .022, b_=.006)
    bent('green', [(x, .43, .21), (x, .64, .20), (x, .64, -.17)], .018)
for i in range(5): box('wood', -.98, .425 + .006 * i, -.13 + i * .078, .98, .452 + .006 * i, -.065 + i * .078, .008)
for i in range(3): o = h.box('s', 'wood', 1.96, .085, .026, 0, .54 + i * .115, -.158 - i * .016, rx=-.13); bev(o, .008)
# ------------------------------------------------------------------ news stand 2.8 x 2.2 x 2.4, serving hatch to +z
part('stand')
o = h.box('k', 'green', 2.7, 2.28, 2.1, 0, 1.14, 0); h.boolean(o, h.box('c', 'dark', 2.2, 1.02, 1.7, 0, 1.52, .42)); bev(o, .015)
for x in (-1.32, -1.0 + -.10, 1.10, 1.32): box('green', x - .03, .05, 1.045, x + .03, 2.2, 1.075, .006)
for x0, x1 in ((-1.27, -.02), (.02, 1.27)): o = h.box('p', 'green', x1 - x0, .66, .03, (x0 + x1) / 2, .50, 1.055); h.boolean(o, h.box('c', 'green', x1 - x0 - .16, .50, .02, (x0 + x1) / 2, .50, 1.072)); bev(o, .005)
box('wood', -1.18, 1.0, .85, 1.18, 1.05, 1.22, .012); box('dark', -1.36, 0, -1.06, 1.36, .10, 1.07, .01); box('dark', -1.42, 2.26, -1.12, 1.42, 2.36, 1.16, .02, 2); box('cream', -1.35, 2.06, 1.06, 1.35, 2.25, 1.10, .008); box('grey', -1.12, 1.80, 1.02, 1.12, 2.02, 1.075, 0)
for i in range(6): box('grey', -1.12, 1.80 + i * .037, 1.07, 1.12, 1.825 + i * .037, 1.085, 0)
for y in (1.25, 1.55): box('steel', -1.05, y, -.40, 1.05, y + .02, -.05, 0)
for i in range(26): y = 1.27 if i < 13 else 1.57; x = -.98 + (i % 13) * .155 + rng.uniform(-.02, .02); w = rng.uniform(.03, .055); hh = rng.uniform(.12, .22); box(['paper', 'red', 'yellow', 'teal', 'cream', 'grey'][rng.randint(6)], x, y, -.36, x + w * 2, y + hh, -.2 + rng.uniform(0, .08), 0)
for i in range(5): x = -1.0 + i * .46; [box(['paper', 'cream', 'paper'][(i + k) % 3], x + rng.uniform(-.01, .01), 1.05 + k * .012, .92 + rng.uniform(-.01, .01), x + .30, 1.062 + k * .012, 1.16, 0) for k in range(rng.randint(2, 9))]
for s in (-1, 1):   # magazine racks on the flanks
    for k in range(4):
        box('steel', s * 1.35, .55 + k * .36, -.75, s * 1.43, .565 + k * .36, .75, 0); box('steel', s * 1.425, .60 + k * .36, -.75, s * 1.435, .615 + k * .36, .75, 0)
        for j in range(6): (box(['paper', 'red', 'yellow', 'teal', 'cream', 'grey'][rng.randint(6)], s * 1.375, .57 + k * .36, -.72 + j * .25, s * 1.392, .57 + k * .36 + .27, -.72 + j * .25 + .20, 0) if rng.rand() < .72 else None)
# ------------------------------------------------------------------ lamps
part('bulkhead')    # on a wall: back at z = 0, centre at y = 0
o = h.box('b', 'iron', .34, .17, .05, 0, 0, .025); bev(o, .015, 2); o = h.prism('l', 'lamp', h.fillet([(-.13, -.055), (.13, -.055), (.13, .055), (-.13, .055)], .05, 5), .05, .105, 'z'); h.bevel(o, .02, 2, 40); PART = 'bulkheadlamp'; fin(o, 50); part('bulkhead')
for x in (-.09, 0, .09): bent('iron', [(x, -.075, .04), (x, -.075, .118), (x, .075, .118), (x, .075, .04)], .006, 6, .03)
for y in (0,): bent('iron', [(-.155, y, .04), (-.155, y, .118), (.155, y, .118), (.155, y, .04)], .006, 6, .03)
rod('iron', (-.17, 0, .025), (-.30, 0, .025), .013); rod('iron', (.17, 0, .025), (.30, 0, .025), .013)
part('tube')        # 1.5 m platform batten: top at y = 0, along x
o = h.prism('b', 'cream', h.fillet([(-.10, 0), (.10, 0), (.075, -.055), (-.075, -.055)], .008, 2), -.78, .78); fin(o)
for s in (-1, 1): box('grey', s * .78 - .012, -.075, -.105, s * .78 + .012, .0, .105, .004); box('grey', s * .69 - .02, -.095, -.03, s * .69 + .02, -.05, .03, 0)
PART = 'tubelamp'; cyl('lamp', .019, 1.36, 0, -.078, 0, 'x', 10, 0)
part('clock')       # double-faced, hung: top at y = 0, centre 0.62 below; faces +-z
cyl('dark', .30, .16, 0, -.62, 0, 'z', 40, .02); rod('dark', (0, -.32, 0), (0, 0, 0), .022, 10); cyl('dark', .06, .02, 0, -.01, 0, seg=16)
for s in (-1, 1): PART = 'clockface'; cyl('lamp', .262, .004, 0, -.62, s * .082, 'z', 40, 0); part('clock'); tor('chrome', .275, .012, T((0, -.62, s * .082)), 40, 6); [box('dark', -.008, -.62 + .20, s * .0855 - .001, .008, -.62 + .25, s * .0855 + .001, 0, rz=0) if False else kit.xf(box('dark', -.008, .19, -.001, .008, .245, .001, 0), T((0, -.62, s * .0855)) @ RZ(k * PI / 6)) for k in range(12)]; kit.xf(box('dark', -.012, -.04, -.001, .012, .13, .001, 0), T((0, -.62, s * .087)) @ RZ(-s * 2.27)); kit.xf(box('dark', -.008, -.05, -.001, .008, .20, .001, 0), T((0, -.62, s * .088)) @ RZ(s * .82)); cyl('dark', .022, .004, 0, -.62, s * .088, 'z', 14, 0)
part('signal')      # three-aspect tunnel signal on a short post, lenses to +z
cyl('iron', .05, .9, 0, .45, 0, seg=14); box('iron', -.14, 0, -.14, .14, .03, .14, .005); o = h.box('b', 'dark', .30, .92, .16, 0, 1.34, 0); bev(o, .03, 2)
for i, m in enumerate(('yellow', 'green', 'lampR')):
    y = 1.05 + i * .28; o = h.lathe('hood', 'dark', [(.095, .07), (.105, .07), (.105, .24), (.098, .24)], 0, y, 24); h.boolean(o, h.box('c', 'dark', .4, .2, .3, 0, y - .16, .25)); fin(o, 40); PART = 'signalred' if m == 'lampR' else 'signal'; fin(kit.ball(m, .088, 0, y, .078, 1, 1, .25, 18), 60); part('signal')
bent('rubber', [(.10, .95, -.05), (.18, .8, -.05), (.12, .3, -.06), (.30, .02, -.1)], .016)
# ------------------------------------------------------------------ luggage of the stranded
part('case1'); o = h.box('c', 'leather', .62, .44, .20, 0, .225, 0); bev(o, .03, 2); [box('brass', x - .02, .28, .10, x + .02, .34, .112, .003) for x in (-.18, .18)]; bent('dark', [(-.07, .44, 0), (-.07, .49, 0), (.07, .49, 0), (.07, .44, 0)], .011); [box('dark', x - .02, 0, -.103, x + .02, .452, .103, 0) for x in (-.24, .24)]
part('case2'); o = h.box('c', 'teal', .42, .66, .26, 0, .37, 0); bev(o, .05, 3); [box('dark', x - .008, .08, .128, x + .008, .66, .136, .003) for x in (-.14, -.07, 0, .07, .14)]; bent('steel', [(-.11, .69, -.10), (-.11, 1.02, -.10), (.11, 1.02, -.10), (.11, .69, -.10)], .010, 8, .04); [cyl('rubber', .035, .03, x, .035, z, 'x', 12, .004) for x in (-.16, .16) for z in (-.09, .09)]
part('duffel')
R_ = [[(x, .16 + r * .16 * math.sin(t) * (.82 if math.sin(t) < 0 else 1) - .02, r * .19 * math.cos(t)) for t in np.linspace(0, 2 * PI, 18, endpoint=False)] for x, r in ((-.36, .62), (-.34, .84), (-.28, .97), (-.1, 1.0), (.08, .97), (.27, 1.0), (.33, .86), (.35, .64))]; o = h.loft('d', 'cloth', R_); fin(o, 70); [bent('dark', [(-.14, .16, s * .19), (-.14, .34, s * .11), (.14, .34, s * .11), (.14, .16, s * .19)], .011, 6) for s in (-1, 1)]
part('reel')        # cable drum on its rim, axis x, 1.1 m across
for s in (-1, 1):
    cyl('wood', .55, .05, s * .32, .55, 0, 'x', 28, .008); rivets('iron', [(s * .347, .55 + .40 * math.sin(a), .40 * math.cos(a)) for a in np.linspace(0, 2 * PI, 10, endpoint=False)], .02, .012, 'x', s); cyl('iron', .08, .01, s * .35, .55, 0, 'x', 16, 0)
lathe('rubber', [(.24, -.295)] + [(.40 + .022 * math.cos(k * PI), -.295 + .59 * k / 22) for k in range(23)] + [(.24, .295)], T((0, .55, 0)) @ RY(PI / 2), 28, 60)
bent('rubber', [(.05, .94, .10), (.05, .80, .50), (.08, .10, .62), (.12, .024, .9), (.45, .024, 1.15)], .024, 8, .2)
# ------------------------------------------------------------------ plant
part('fan')         # tunnel ventilation fan 2.9 x 2.6 x 3.2, the bell mouth to +z
box('iron', -1.35, 0, -1.3, 1.35, .22, 1.1, .02); [ext('iron', [(z - .09, .2), (z + .09, .2), (z + .09, .9), (z - .09, .9)], -1.15, 1.15, b_=.01) for z in (-.95, .60)]
o = h.lathe('cs', 'teal', [(1.12, -1.35), (1.16, -1.35), (1.16, .70), (1.18, .86), (1.24, 1.0), (1.22, 1.02), (1.14, .86), (1.12, .70)], 0, 0, 48); kit.xf(o, T((0, 1.40, 0))); fin(o, 30)
for z in (-1.33, -.35, .55): tor('teal', 1.19, .035, T((0, 1.40, z)), 48, 6)
cyl('iron', .30, 1.2, 0, 1.40, -.55, 'z', 28, .03); fin(kit.ball('iron', .34, 0, 1.40, .10, 1, 1, .75, 24), 60)
for k in range(4): a = k * PI / 2 + PI / 4; rod('iron', (.25 * math.cos(a), 1.40 + .25 * math.sin(a), -.85), (1.13 * math.cos(a), 1.40 + 1.13 * math.sin(a), -.85), .045, 10)
for k in range(9):
    a = k * 2 * PI / 9; rg = []
    for r in np.linspace(.30, 1.09, 7):
        tw = 1.05 - .62 * (r - .3) / .79; ch = .34 - .08 * (r - .3); rg.append([((r) * math.cos(a) - u * ch * math.cos(tw) * math.sin(a), 1.40 + r * math.sin(a) + u * ch * math.cos(tw) * math.cos(a), .10 + u * ch * math.sin(tw) + v) for u, v in ((-.5, 0), (-.2, .018), (.2, .018), (.5, 0), (.2, -.006), (-.2, -.006))])
    fin(h.loft('bl', 'grey', rg), 40)
for r in (.42, .64, .86, 1.08): tor('dark', r, .009, T((0, 1.40, .97)), 40, 5)
for k in range(4): a = k * PI / 4; rod('dark', (1.2 * math.cos(a), 1.40 + 1.2 * math.sin(a), .985), (-1.2 * math.cos(a), 1.40 - 1.2 * math.sin(a), .985), .012, 6)
box('grey', 1.16, 1.1, -.9, 1.42, 1.7, -.3, .015); bent('dark', [(1.3, 1.1, -.6), (1.3, .5, -.6), (1.3, .12, -.2)], .03)
part('rectifier')   # 1.8 x 2.6 x 2.5: oil-cooled transformer rectifier
o = h.box('t', 'teal', 1.30, 1.55, 1.30, 0, 1.02, 0); bev(o, .03, 2); box('iron', -.8, 0, -.95, .8, .22, .95, .02); [box('iron', x - .06, .02, -1.2, x + .06, .20, 1.2, .01) for x in (-.55, .55)]
for s in (-1, 1):
    for i in range(9): x = -.56 + i * .14; o = h.prism('f', 'teal', h.fillet([(s * .66, .40), (s * 1.10, .40), (s * 1.10, 1.62), (s * .66, 1.62)], .06, 3), x - .018, x + .018); fin(o)
    rod('teal', (-.62, 1.56, s * .82), (.62, 1.56, s * .82), .05, 10); rod('teal', (-.62, .46, s * .82), (.62, .46, s * .82), .05, 10)
box('teal', -.68, 1.79, -.68, .68, 1.84, .68, .01); rivets('iron', [(x, 1.845, z) for x in np.linspace(-.6, .6, 7) for z in (-.63, .63)] + [(x, 1.845, z) for z in np.linspace(-.42, .42, 5) for x in (-.63, .63)], .018, .014, 'y')
for x in (-.42, 0, .42): lathe('cream', [(.03, 0), (.09, 0)] + [q for k in range(6) for q in ((.065, .04 + k * .07), (.105, .055 + k * .07), (.065, .085 + k * .07))] + [(.045, .48), (.03, .48)], T((x, 1.84, .25)) @ UP, 18, 30); cyl('copper', .022, .16, x, 2.38, .25, seg=10); bent('copper', [(x, 2.44, .25), (x, 2.50, .20), (x, 2.50, -.50)], .016, 8, .05)
cyl('teal', .17, .95, .05, 2.12, -.42, 'x', 22, .02); rod('teal', (.3, 1.84, -.42), (.3, 1.98, -.42), .03); cyl('chrome', .06, .02, -.44, 2.12, -.42, 'x', 16, .003); box('grey', .652, .9, -.35, .80, 1.45, .35, .012); box('yellow', .802, 1.18, -.08, .806, 1.36, .08, 0)
part('battery')     # two-tier rack of jars, 1.7 long on x, 0.9 deep
for z in (-.38, .38):
    for x in (-.82, 0, .82): box('green', x - .025, 0, z - .025, x + .025, 1.0, z + .025, 0)
for y in (.22, .78): [box('green', -.85, y, z - .03, .85, y + .05, z + .03, 0) for z in (-.38, -.02, .02, .38)]
for y in (.27, .83):
    for z in (-.21, .21):
        for i in range(8):
            x = -.74 + i * .211; box('grey' if y < .5 else 'dark', x - .088, y, z - .15, x + .088, y + .34, z + .15, .012); box('cream', x - .080, y + .34, z - .14, x + .080, y + .356, z + .14, 0); [cyl(m, .018, .05, x, y + .375, z + q, seg=8, b=0) for m, q in (('red', -.09), ('dark', .09))]; cyl('yellow', .022, .02, x, y + .365, z, seg=8, b=0)
            if i < 7: box('copper', x - .01, y + .392, z + (-.10 if i % 2 else .08), x + .22, y + .400, z + (-.08 if i % 2 else .10), 0)
part('cabinet')     # switchgear cubicle 0.9 x 2.1 x 0.9
o = h.box('b', 'grey', .88, 2.0, .86, 0, 1.08, 0); bev(o, .012); box('dark', -.42, 0, -.40, .42, .09, .40, 0); box('grey', -.40, .14, .432, .40, 1.32, .452, .006); box('grey', -.40, 1.36, .432, .40, 2.04, .452, .006)
[box('dark', -.28, .24 + i * .035, .4515, .28, .254 + i * .035, .4535, 0) for i in range(7)]; box('chrome', .30, .70, .452, .33, .88, .485, .005); box('sign', -.30, 1.62, .452, -.02, 1.86, .462, .006); box('sign', .06, 1.62, .452, .32, 1.86, .462, .006)
for i, m in enumerate(('red', 'green', 'yellow', 'dark')): cyl(m, .020, .022, -.26 + i * .11, 1.50, .463, 'z', 12, .004)
cyl('dark', .05, .03, .24, 1.48, .465, 'z', 16, .006); box('red', .225, 1.45, .478, .255, 1.55, .495, .004); box('yellow', -.10, 1.02, .4525, .10, 1.20, .4545, 0)
part('valve')       # pipe with a hand wheel, 1.2 m tall
cyl('teal', .11, .9, 0, .45, 0, seg=20); [cyl('teal', .17, .035, 0, y, 0, seg=20) for y in (.02, .52, .88)]; o = kit.ball('teal', .17, 0, .70, 0, 1, 1.05, .9, 18); fin(o, 60); rod('chrome', (0, .7, .1), (0, .7, .34), .022, 10); tor('red', .19, .017, T((0, .70, .32)), 26, 7); [rod('red', (0, .70, .32), (.19 * math.cos(a), .70 + .19 * math.sin(a), .32), .012, 6) for a in np.linspace(0, 2 * PI, 5, endpoint=False)]
# ------------------------------------------------------------------ the river floodgate: 4.0 wide on x, 3.9 high, 0.5 deep, stiffened face to +z; the frame is its own part
part('gate')
box('yellow', -1.93, .05, -.10, 1.93, 3.72, .0, .01); [box('yellow', -1.93, y, .0, 1.93, y + .06, .22, .006) for y in (.08, .72, 1.36, 2.0, 2.64, 3.28, 3.62)]; [box('yellow', x - .03, .08, .0, x + .03, 3.66, .20, .006) for x in (-1.88, -1.0, 0, 1.0, 1.88)]
rivets('iron', [(x + q, y, .004) for x in (-1.0, 0, 1.0) for q in (-.09, .09) for y in np.arange(.22, 3.6, .16)], .02, .016); box('rubber', -1.97, 0, -.14, 1.97, .08, .03, .02)
for s in (-1, 1): box('rubber', s * 1.90, 0, -.15, s * 1.99, 3.74, -.08, .02); cyl('chrome', .06, 1.6, s * 1.45, 2.9, .30, seg=18); cyl('iron', .11, 1.2, s * 1.45, 3.25, .30, seg=20, b=.015); box('iron', s * 1.45 - .12, 2.0, .18, s * 1.45 + .12, 2.2, .40, .02)
part('gateframe')
for s in (-1, 1): box('iron', s * 1.86, 0, .02 + .22, s * 2.0, 3.95, .46, .015); box('iron', s * 1.86, 0, -.40, s * 2.0, 3.95, -.16, .015); rivets('iron', [(s * 1.93, y, .465) for y in np.arange(.2, 3.8, .25)], .024, .018)
box('iron', -2.0, 3.72, -.40, 2.0, 4.1, .46, .02)
# ------------------------------------------------------------------ works wagon: 6.6 long on x, 3.0 wide, on rails at z = +-0.7175
part('wagon')
box('yellow', -3.2, .84, -1.4, 3.2, 1.04, 1.4, .02); box('iron', -3.2, .66, -.9, 3.2, .84, -.7, .01); box('iron', -3.2, .66, .7, 3.2, .84, .9, .01); box('wood', -3.15, 1.04, -1.35, 3.15, 1.09, 1.35, .008)
for x in (-2.1, 2.1):
    for s in (-1, 1): W = h.lathe('w', 'iron', [(.06, 0), (.34, 0), (.388, .015), (.388, .038), (.365, .05), (.36, .125), (.315, .13), (.30, .085), (.14, .07), (.13, .13), (.06, .13)], 0, 0, 26); kit.xf(W, T((x, .57, s * .655)) @ Matrix.Diagonal((1, 1, s, 1))); fin(W); box('iron', x - .22, .44, s * .86, x + .22, .72, s * 1.02, .03)
    cyl('iron', .07, 1.5, x, .57, 0, 'z', 12, 0)
for s in (-1, 1): cyl('iron', .13, .30, s * 3.34, .74, .75, 'x', 18, .02); cyl('iron', .13, .30, s * 3.34, .74, -.75, 'x', 18, .02); box('iron', s * 3.2, .62, -.12, s * 3.44, .86, .12, .02)
o = h.box('g', 'yellow', 1.9, 1.15, 1.5, 1.7, 1.70, 0); bev(o, .05, 3); [box('dark', .95 + i * .11, 1.35, s * .748, 1.0 + i * .11, 2.05, s * .754, 0) for i in range(8) for s in (-1, 1)]; cyl('iron', .05, .5, 2.4, 2.5, .3, seg=14); box('sign', .74, 1.65, -.35, .752, 2.05, .35, .004)
for i, (x, z, r) in enumerate(((-2.7, -.9, 0), (-2.7, -.55, .02), (-2.68, -.2, -.02), (-2.72, -.72, .03), (-2.7, -.38, 0))): o = h.box('sl', 'wood', 2.4, .14, .24, -1.5, 1.16 + (.15 if i > 2 else 0), z, ry=r); bev(o, .012)
for x, z in ((-2.4, .8), (-1.7, .85), (-1.0, .75)): cyl('red' if x < -2 else 'teal', .29, .88, x, 1.53, z, seg=26, b=.012); [tor('red' if x < -2 else 'teal', .295, .012, T((x, 1.09 + y, z)) @ RX(PI / 2), 26, 5) for y in (.29, .58)]
for s in (-1, 1): [rod('yellow', (x, 1.04, s * 1.37), (x, 2.0, s * 1.37), .02) for x in (-3.1, -1.6, 0)]; rod('yellow', (-3.1, 2.0, s * 1.37), (0, 2.0, s * 1.37), .02); rod('yellow', (-3.1, 1.55, s * 1.37), (0, 1.55, s * 1.37), .016)
# ------------------------------------------------------------------ rubble: broken slab with its bars showing. r1..r4 about 1 m across, pile 2.4 x 2.0
def chunk(x, y, z, sx, sy, sz, seed, rot=(0, 0, 0), bars=3, seg=1):
    r = np.random.RandomState(seed); bm = bmesh.new()
    for i in range(16): v = r.uniform(-1, 1, 3); v = np.sign(v) * np.abs(v) ** .45; bm.verts.new((v[0] * sx / 2 * r.uniform(.8, 1), v[1] * sy / 2, v[2] * sz / 2 * r.uniform(.8, 1)))
    q = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=list({e for e in q['geom_interior'] + q['geom_unused'] if isinstance(e, bmesh.types.BMVert)}), context='VERTS')
    M = T((x, y, z)) @ RY(rot[1]) @ RX(rot[0]) @ RZ(rot[2]); o = h.link('ch', bm, 'concrete'); kit.xf(o, M); bev(o, .018, 1, 24, 20)
    for i in range(bars):
        z_ = (-.5 + (i + .7) / (bars + .4)) * sz * .8; e = sx / 2; P = [Vector((e * .6, 0, z_)), Vector((e + .10, .0, z_)), Vector((e + r.uniform(.16, .3), r.uniform(-.16, .10), z_ + r.uniform(-.06, .06))), Vector((e + r.uniform(.3, .55), r.uniform(-.35, .12), z_ + r.uniform(-.12, .12)))]; bent('rust', [M @ q_ for q_ in P], .011, 5, .06)
part('r1'); chunk(0, .28, 0, 1.15, .30, .85, 3, (.18, .4, .32))
part('r2'); chunk(0, .22, 0, .8, .42, .7, 8, (.1, 1.2, -.2), 2); chunk(.42, .10, .35, .34, .2, .3, 5, (.2, .3, .1), 0)
part('r3'); chunk(0, .13, 0, .45, .26, .38, 11, (.1, .2, .1), 0); chunk(-.34, .08, .22, .22, .16, .2, 12, (.3, 1, .1), 0); chunk(.28, .06, .26, .18, .12, .15, 13, (.1, 2, .4), 0); chunk(.12, .05, -.32, .16, .1, .14, 14, (.1, .5, .2), 0)
part('r4'); chunk(0, .62, 0, 1.6, .26, 1.1, 21, (.15, .2, .95), 4); chunk(-.45, .18, .5, .6, .34, .5, 22, (.1, .9, .1), 0)
part('pile')
for i in range(16): a = rng.uniform(0, 6.28); q = rng.uniform(0, 1) ** .7; k = rng.uniform(.35, .95) * (1.15 - .5 * q); chunk(q * 1.15 * math.cos(a), .12 + (1 - q) * .55, q * .95 * math.sin(a), k, k * rng.uniform(.3, .6), k * rng.uniform(.6, 1), 40 + i, (rng.uniform(-.5, .5), rng.uniform(0, 6), rng.uniform(-.5, .5)), 2 if i % 4 == 0 else 0)
for i in range(34): a = rng.uniform(0, 6.28); q = rng.uniform(.5, 1.35); k = rng.uniform(.06, .2); chunk(q * 1.15 * math.cos(a), k * .25, q * .95 * math.sin(a), k, k * .6, k * .8, 90 + i, (0, rng.uniform(0, 6), 0), 0)
# ------------------------------------------------------------------ out
OUT = os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')
import pack; objs = [o for o in bpy.data.objects if o.type == 'MESH']; n = {}
for o in objs: n[o.name.split('.')[0]] = n.get(o.name.split('.')[0], 0) + sum(len(p.vertices) - 2 for p in o.data.polygons)
print('packed', pack.pack(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/metroset.bin'), objs), n, round(time.time() - T0, 1), 's')
LAY = [['track', 'third', 'shaft', 'colbase', 'colcap'], ['turnstile', 'ticket', 'bench', 'stand'], ['bulkhead', 'tube', 'clock', 'signal', 'case1', 'case2', 'duffel', 'reel'], ['fan', 'rectifier', 'battery', 'cabinet', 'valve'], ['gate', 'wagon'], ['r1', 'r2', 'r3', 'r4', 'pile']]
W_ = dict(track=3.4, third=3.4, stand=3.4, bench=2.4, fan=3.2, rectifier=2.4, battery=2.2, gate=4.6, wagon=7.2, r1=2, r2=2, r3=1.6, r4=2.6, pile=4); pos = {}
for r, row in enumerate(LAY):
    x = 0
    for p in row: w = W_.get(p, 1.3); pos[p] = (x + w / 2, 1.2 if p in ('bulkhead', 'tube', 'clock', 'colcap') else 0, -r * 5); x += w
for o in objs:
    p = o.name.split('.')[0]; k = next((q for q in sorted(pos, key=len, reverse=True) if p.startswith(q)), None); o.matrix_world = T(pos[k])
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/metroset.blend')
if 'noprev' not in sys.argv:
    sc = bpy.context.scene; c.previews(OUT, [], res=(1500, 640), exposure=0)
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    def sun(loc, e, col): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = .2; o = bpy.data.objects.new('s', l); o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    sun((-.5, .9, .7), 3, (1, .96, .9)); sun((.8, .4, .3), 1.3, (.8, .88, 1)); sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.35, .37, .40, 1); cam = sc.camera; cam.data.clip_end = 100
    for r, row in enumerate(LAY):
        x1 = max(pos[p][0] + W_.get(p, 1.3) / 2 for p in row); m = x1 / 2; [setattr(o, 'hide_render', o.type == 'MESH' and abs(o.matrix_world.translation.z + r * 5) > .1) for o in bpy.data.objects]
        e, t = Vector((m + x1 * .12, 1.0 + x1 * .22, -r * 5 + x1 * 1.05 + 1.2)), Vector((m, 1.0, -r * 5)); z = (e - t).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); cam.matrix_world = Matrix((x, z.cross(x), z)).transposed().to_4x4(); cam.matrix_world.translation = e; cam.data.lens = 34; sc.render.filepath = f'{OUT}/set{r}.png'; bpy.ops.render.render(write_still=True)
print('done', round(time.time() - T0, 1), 's')

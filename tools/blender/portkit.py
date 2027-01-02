"""Helpers of the harbor models (portset.py, tug.py): the same small set metroset.py works with, every piece finished into the current part."""
import bpy, bmesh, math, numpy as np, common as c, hard as h, kit
from mathutils import Matrix, Vector
PI = math.pi; S = dict(part='x')
def part(n): S['part'] = n
def fin(o, sharp=36): return h.finish(o, S['part'], .3, 0, 'p', sharp)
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

def wheel(x, y, z, r, w, s=1, tyre='rubber', rim='grey', hub='iron', seg=28, dual=False, lugs=True):
    """a road wheel on an axle along x; s: +1 / -1, the side its dish faces"""
    R = T((x, y, z)) @ RY(PI / 2 * s); k = r / .5
    for q in ((0,) if not dual else (0, -w - .05)):
        P = [(r * .60, -w / 2), (r * .88, -w / 2), (r * .97, -w * .40), (r, -w * .30)] + [v for g in (-.18, 0, .18) for v in ((r, w * g - .012 * k), (r - .018 * k, w * g - .008 * k), (r - .018 * k, w * g + .008 * k), (r, w * g + .012 * k))] + [(r, w * .30), (r * .97, w * .40), (r * .88, w / 2), (r * .60, w / 2)]
        lathe(tyre, P, T((q * s, 0, 0)) @ R, seg, 30)
    lathe(rim, [(.02, w * .16), (r * .28, w * .16), (r * .34, w * .05), (r * .50, w * .05), (r * .56, w * .44), (r * .62, w * .47), (r * .62, w * .36), (r * .58, -w * .4), (.02, -w * .4)], R, seg, 34)
    cyl(hub, r * .20, w * .34, x + s * w * .22, y, z, 'x', 14, .01 * k)
    if lugs: [fin(h.cyl('n', hub, r * .035, .03 * k, x + s * (w * .16 + .015 * k), y + r * .25 * math.cos(a), z + r * .25 * math.sin(a), 'x', None, 6), 50) for a in np.arange(0, 2 * PI - .01, PI / 4)]
def ladder(m, x, z, y0, y1, w=.42, r=.016, step=.3, out=(0, 0, 1)):
    for s in (-1, 1): rod(m, (x + s * w / 2, y0, z), (x + s * w / 2, y1, z), r, 6)
    for y in np.arange(y0 + step / 2, y1, step): rod(m, (x - w / 2, y, z), (x + w / 2, y, z), r * .8, 6)
def done(name, lay=None, width={}, **k):
    import os, sys, pack, portprev
    here = os.path.dirname(os.path.abspath(__file__)); out = os.environ.get('WORK') or os.path.join(here, 'work'); objs = [o for o in bpy.data.objects if o.type == 'MESH']; n = {}
    for o in objs: p = o.name.split('.')[0]; n[p] = n.get(p, 0) + sum(len(q.vertices) - 2 for q in o.data.polygons)
    print('packed', pack.pack(os.path.join(os.environ.get('BIN') or os.path.join(here, '../../public/models'), name + '.bin'), objs), n)
    if lay and 'noprev' not in sys.argv: portprev.sheet(out, name, lay, width, **k)

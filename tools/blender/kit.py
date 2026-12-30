"""Parts every gun shares, on top of hard.py: rails, knurling, screws, grips, triggers, engraving, and the final assembly."""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh, numpy as np
import common as c, hard as h
from mathutils import Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('WORK') or HERE + '/work'; os.makedirs(OUT, exist_ok=True)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HANDTRIS = dict(glove=17000, palm=6500, knuckle=3000, nylon=1800, sleeve=6500); PI = math.pi
class Gun:
    def __init__(s, name, wear): s.name, s.wear, s.t = name, wear, time.time(); c.reset()
    def done(s, ob, part='body', name='p', handle=0., wear=None, sharp=38): return h.finish(ob, part, s.wear if wear is None else wear, handle, name, sharp)
    def bev(s, ob, w, seg=2, part='body', name='p', angle=30, **k): h.bevel(ob, w, seg, angle); return s.done(ob, part, name, **k)
    # ---- shared parts
    def text(s, tx, size, x, y, z, m='steel', part='body', depth=.0003):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = tx; cu.size = size; cu.extrude = depth; cu.align_x = 'CENTER'; cu.resolution_u = 2; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
        o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(-PI / 2 if x < 0 else PI / 2, 4, 'Y'); bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); bpy.data.objects.remove(o)
        ob = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(ob); me.materials.clear(); me.materials.append(c.mat(m)); s.done(ob, part, 'text', 0, 0)
    def rail(s, m, z0, z1, top, part='body', w=.0106, base=.0095, name='rail'):
        """picatinny: dovetail section, recoil slots cut across every 10 mm; z0 rear, z1 front"""
        r = h.prism('rail', m, h.fillet([(-w * .74, top - base, 0), (w * .74, top - base, 0), (w * .74, top - .0062, 0), (w, top - .0036, .0004), (w, top - .0028, .0004), (w * .75, top, .0003), (-w * .75, top, .0003), (-w, top - .0028, .0004), (-w, top - .0036, .0004), (-w * .74, top - .0062, 0)], .0003, 2), z1, z0, 'z')
        n = int((z0 - z1 - .004) / .010); h.boolean(r, multi(m, [(.05, .006, .0052, 0, top, z0 - .0075 - i * .010) for i in range(n)])); s.bev(r, .0004, 2, part, name, 60)
    def screw(s, x, y, z, axis='x', r=.0026, part='body', m='steel', side=1, t=.0012):
        k = h.cyl('s', m, r, t * 2, x, y, z, axis, seg=20); d = {'x': (side * t, 0, 0), 'y': (0, side * t, 0), 'z': (0, 0, side * t)}[axis]
        h.boolean(k, h.cyl('c', 'cavity', r * .5, t * 1.6, x + d[0], y + d[1], z + d[2], axis, seg=6)); s.bev(k, .0003, 2, part, 'screw')
    def pin(s, y, z, x, r=.0021, part='body'):
        for sx in (-1, 1): s.screw(sx * x, y, z, 'x', r, part, side=sx, t=.0007)
    def trigger(s, m, z, y0, y1, w=.0062, guard=None):
        L = y0 - y1; t = h.prof('t', m, [(z + .0035, y0, 0), (z - .0015, y0, 0), (z - .0040, y0 - L * .45, .004), (z - .0065, y1 + .002, .003), (z - .0042, y1 - .0006, .0012), (z - .0008, y1 + .0025, .003), (z + .0016, y0 - L * .45, .004)], w, R=.001); s.bev(t, .0011, 3, 'body', 'trigger', handle=.6)
    def grip(s, y0, y1, zf, zb, w=.0148, core='polymer', skin='grip', grooves=True, side=None, cap=True, tilt=.26):
        """ergonomic pistol grip between y0 and y1; zf / zb = (top, bottom) of the front and back edge"""
        L = y0 - y1
        def ring(k, grow=0., n=56, e=2.7):
            y = y0 - k * L; f = zf[0] + k * (zf[1] - zf[0]); b = zb[0] + k * (zb[1] - zb[0]); bump = math.exp(-((k - .42) / .30) ** 2); q = np.clip
            f -= .0016 * bump; f += .0017 * (math.cos((k - .10) / .245 * 2 * PI) * -.5 + .5) * q((k - .10) / .05, 0, 1) * q((.86 - k) / .05, 0, 1) * grooves; b += .0032 * math.exp(-((k - .50) / .26) ** 2) - .004 * math.exp(-(k / .13) ** 2)
            ww = w + .0011 * bump + .0012 * q((k - .9) / .1, 0, 1) + grow; cz, rz = (f + b) / 2, (b - f) / 2 + grow; out = []
            for i in range(n):
                t = 2 * PI * i / n; C, S = math.cos(t), math.sin(t); out.append((ww * abs(C) ** (2 / e) * (1 if C >= 0 else -1), y + tilt * (rz * S), cz + rz * abs(S) ** (2 / e) * (1 if S >= 0 else -1)))
            return out
        K = [i / 60 for i in range(61)]; g = h.loft('grip', core, [ring(k) for k in K])
        if cap: s_ = h.prof('c', 'cavity', [(zf[1] + .006, y1 + .003, .002), (zf[1] + .006, y1 - .03, 0), (zb[1] - .007, y1 - .03, 0), (zb[1] - .007, y1 + .003, .002)], w * 1.3); h.boolean(g, s_)
        h.bevel(g, .0006, 2, 55); s.done(g, 'body', 'grip', .5, sharp=50)
        z = lambda k, t: (zf[0] + k * (zf[1] - zf[0])) * (1 - t) + (zb[0] + k * (zb[1] - zb[0])) * t; Y = lambda k: y0 - k * L
        p = h.loft('panel', skin, [ring(k, .00055) for k in K[4:55]]); sd = side or [(z(.18, .26), Y(.18), .006), (z(.80, .22), Y(.80), .005), (z(.80, .82), Y(.80), .006), (z(.18, .84), Y(.18), .008)]
        h.boolean(p, h.prof('c', skin, sd, .06), 'INTERSECT'); h.bevel(p, .0003, 2, 60); s.done(p, 'body', 'panel', .8, sharp=50)
        for q in (0, 1):
            t = h.loft('strap', skin, [ring(k, .0005) for k in K[8:52]]); zc = lambda k: z(k, q) + (-.012 if q == 0 else .012)
            h.boolean(t, h.prism('c', skin, [(z(-.2, q) + (-.03 if q == 0 else -.004), Y(-.2)), (z(1.2, q) + (-.03 if q == 0 else -.004), Y(1.2)), (z(1.2, q) + (.004 if q == 0 else .03), Y(1.2)), (z(-.2, q) + (.004 if q == 0 else .03), Y(-.2))], -w * .56, w * .56), 'INTERSECT'); s.done(t, 'body', 'strap', .8, sharp=50)
    # ---- hands, pack, live file, previews
    def finish(s, hands=(), shots=(), exposure=1.8):
        gun = sum(c.tris().values())
        for part, tag in hands:
            for m in HANDTRIS:
                z = np.load(f'{OUT}/hand_{tag}_{m}.npz'); ob = c.from_arrays(f'{part}.{m}', m, z['v'], z['t'], z['q'], HANDTRIS[m]); c.finish_attr(ob, 0, .3 if m != 'sleeve' else 0)
        import pack
        print('packed', s.name, pack.pack(os.path.join(HERE, f'../../public/models/{s.name}.bin'), [o for o in bpy.data.objects if o.type == 'MESH']), 'gun tris', gun, round(time.time() - s.t, 1), 's')
        bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{s.name}.blend')
        if 'noprev' not in ARGS: c.previews(OUT, [(f'{s.name}_{i}', *q) for i, q in enumerate(shots)], exposure=exposure)
def multi(m, boxes):
    """many boxes (w, h, d, x, y, z, rx, ry, rz) in one mesh: one boolean cuts them all"""
    bm = bmesh.new()
    for b in boxes:
        w, hh, d, x, y, z = b[:6]; rx, ry, rz = (list(b[6:]) + [0, 0, 0])[:3]; r = bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((w, hh, d, 1)), verts=r['verts'])
    return h.link('multi', bm, m)
def gear(m, r, dep, n, L, x, y, z, axis='z', duty=.5):
    """knurled cylinder: n ridges"""
    p = []
    for i in range(n):
        for a, q in ((0, r), (duty * .8, r), (duty, r - dep), (.92, r - dep)): t = (i + a) / n * 2 * PI; p.append((math.cos(t) * q, math.sin(t) * q))
    o = h.prism('gear', m, p, -L / 2, L / 2, 'z'); xf(o, Matrix.Translation((x, y, z)) @ {'z': Matrix(), 'x': Matrix.Rotation(PI / 2, 4, 'Y'), 'y': Matrix.Rotation(-PI / 2, 4, 'X')}[axis]); return o
def xf(o, M): o.data.transform(M); o.data.update(); return o
def rod(m, a, b, r, seg=20):
    from mathutils import Vector; a, b = Vector(a), Vector(b); d = b - a; o = h.cyl('rod', m, r, d.length, 0, 0, 0, 'z', seg=seg); return xf(o, Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
def torus(m, R, r, M=None, seg=40, rs=10):
    bm = bmesh.new(); V = [[bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for b in [j * 2 * PI / rs for j in range(rs)]] for a in [i * 2 * PI / seg for i in range(seg)]]
    for i in range(seg):
        for j in range(rs): bm.faces.new((V[i][j], V[(i + 1) % seg][j], V[(i + 1) % seg][(j + 1) % rs], V[i][(j + 1) % rs]))
    o = h.link('torus', bm, m); return xf(o, M) if M else o
def ball(m, r, x, y, z, sx=1, sy=1, sz=1, seg=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r); o = h.link('ball', bm, m); return xf(o, Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1)))
def walnut(pts, W=.0205, R=.0235, wrist=(.16, .06, .13), box_=None, check=None, name='stock', part='body', hh=.0009, tris=12000, grain=None):
    """a carved wooden stock: the (z, y) side profile blown up to a soft oval, half width W, edges rolled over R; wrist = (z full, z thin, how much thinner);
    check = (z, y) outline of a chequered panel; grain = (top(z), bottom(z)) of the piece, so that the figure follows its taper"""
    import hands
    def sdf(poly):
        P = np.array([(p[0], p[1]) for p in h.fillet(poly, .004, 6)], np.float32); D = np.roll(P, -1, 0) - P
        def f(z, y):
            best = np.full(np.broadcast_shapes(z.shape, y.shape), 1e9, np.float32); ins = np.zeros(best.shape, bool)
            for (az, ay), (dz, dy) in zip(P, D):
                L = dz * dz + dy * dy
                if L < 1e-14: continue
                pz, py = z - az, y - ay; t = np.clip((pz * dz + py * dy) / L, 0, 1); best = np.minimum(best, (pz - dz * t) ** 2 + (py - dy * t) ** 2)
                if abs(dy) > 1e-9: ins ^= ((ay > y) != (ay + dy > y)) & (z < az + dz * (y - ay) / dy)
            return np.where(ins, -1, 1) * np.sqrt(best)
        return f
    body = sdf(pts)
    def wood(X):
        s_ = -body(X[2], X[1]); w = W * (1 - (wrist[2] * hands.sstep(wrist[0], wrist[1], X[2]) if wrist else 0)); q = np.maximum(R - s_, 0); return (np.sqrt((X[0] / w) ** 2 + (q / R) ** 2) - 1) * w * .9
    zs = [p[0] for p in pts]; ys = [p[1] for p in pts]; lo, hi = np.array([-W - .005, min(ys) - .004, min(zs) - .004]), np.array([W + .005, max(ys) + .004, max(zs) + .004])
    top, bot = grain or (lambda z: max(ys), lambda z: min(ys)); yc = lambda z: (top(z) + bot(z)) / 2; hh_ = lambda z: max(.012, (top(z) - bot(z)) / 2)
    sp = lambda fn, a, b, s: hands.sparse(lambda X: [np.broadcast_to(np.float32(fn(X)), np.broadcast_shapes(*(x.shape for x in X)))], a, b, s, n=32, count=1)[0]
    o = c.from_arrays(f'{part}.{name}', 'wood', *sp(wood, lo, hi, hh), tris); c.finish_attr(o, .9, .5); c.grain_uv(o, yc, W, hh_)
    if check:
        reg = sdf(check)
        def checker(X):
            u, v = X[2] * .84 + X[1] * .55, X[2] * .84 - X[1] * .55; gr = lambda t: np.exp(-((np.mod(t, .0030) - .0015) / .00042) ** 2)
            return np.maximum(np.maximum(wood(X) - .0006 + .0006 * np.maximum(gr(u), gr(v)), reg(X[2], X[1])), .005 - np.abs(X[0]))
        cz = [p[0] for p in check]; cy = [p[1] for p in check]
        q = c.from_arrays(f'{part}.{name}_check', 'wood', *sp(checker, np.array([lo[0], min(cy) - .003, min(cz) - .003]), np.array([hi[0], max(cy) + .003, max(cz) + .003]), .00042), 15000, smooth=0); c.finish_attr(q, .9, .8); c.grain_uv(q, yc, W, hh_)
    return o
def engrave(g, ob, sx, vines, w=.00075, part='body', limit=.8):
    """running scroll cut into a side plate: every vine = (z0, z1, middle y, half height); a stem in waves with a curl growing out of each bend and small leaves"""
    from mathutils.bvhtree import BVHTree
    bv = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get()); lines = []
    for z0, z1, yc, A in vines:
        n = max(2, round(abs(z1 - z0) / (A * 2.15))); d = (z1 - z0) / n; s = 1 if d > 0 else -1; m = n * 22
        lines.append([(z0 + (z1 - z0) * i / m, yc + A * math.sin(PI * i / 22), .55 + .45 * math.sin(PI * i / m)) for i in range(m + 1)])
        for i in range(n):
            up = 1 if i % 2 == 0 else -1; zc = z0 + (i + .5) * d; r0 = A * .92; q = []
            for k in range(60): t = k / 59; a = up * (PI / 2 - t * 1.62 * 2 * PI); r = r0 * (1 - .84 * t ** .8); q.append((zc + s * r * math.cos(a), yc + up * (A - r0) + r * math.sin(a), 1 - .55 * t))
            lines.append(q); e = q[-1]; lines.append([(e[0] - .0002, e[1], 1.7), (e[0] + .0002, e[1], 1.7)])
            zl = zc + d * .30; yl = yc + up * A * .62   # a leaf in the outer corner
            for b in (0, .5): lines.append([(zl + d * (.10 + .20 * t), yl + up * A * ((.10 + b * .5) * t + .36 * t * t), 1.1 * (1 - t) + .15) for t in [j / 7 for j in range(8)]])
    L = []
    for q in lines:
        for (za, ya, wa), (zb, yb, wb) in zip(q, q[1:]):
            hit = bv.ray_cast((sx * .1, (ya + yb) / 2, (za + zb) / 2), (-sx, 0, 0)); ln = math.hypot(zb - za, yb - ya)
            if hit[0] and abs(hit[1].x) > limit: L.append((.0007, w * (wa + wb) / 2, ln * 1.25 + .0001, hit[0].x, (ya + yb) / 2, (za + zb) / 2, -math.atan2(yb - ya, zb - za), 0, 0))
    g.done(multi('cavity', L), part, 'engraving', 0, 0)

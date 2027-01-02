"""Drapes the walker's shirt and trousers with Blender's cloth solver over the sculpted body.
headless Blender: cloth.py -- shirt|trousers  ->  work/shirt.npz, work/trousers.npz (P rest-pose surface, O the
flat pattern position of every vertex, T triangles), closed at the openings so it can become a volume."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np, math, time, sdf, walker, ghoul, livemesh, kinds
from kinds import K, KIND, SHX, GOWN
from sdf import sstep, bump, rot
what = sys.argv[sys.argv.index('--') + 1]; FR = int(os.environ.get('FRAMES', 70)); H = float(os.environ.get('CELL', 9)) / 1000; EASE = float(os.environ.get('EASE', 1.6)); FRIC = float(os.environ.get('FRIC', 3)); TAG = os.environ.get('TAG', ''); W = os.environ['WORK']; T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); sc.frame_start = 1; sc.frame_end = FR
def obj(n, P, F):
    me = bpy.data.meshes.new(n); me.from_pydata(P.tolist(), [], F); me.update(); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
get = lambda me: np.array([v.co for v in me.vertices])
shirt = what == 'shirt'
# the body to drape over
cache = f'{W}/collider.npz'; here = os.path.dirname(os.path.abspath(__file__)); body_f = ghoul.Walker()
if os.path.exists(cache) and os.path.getmtime(cache) > max(os.path.getmtime(os.path.join(here, f)) for f in ('walker.py', 'sdf.py', 'kinds.py')[:2 if KIND == 'walker' else 3]) and not os.environ.get('FRESH'): z = np.load(cache); P, q = z['P'], z['q']
else: BX = body_f.hi[0] + .06; P, t, q = sdf.mesh(body_f.h.field, (-BX, -.01, body_f.lo[2]), (BX, 1.83, body_f.hi[2]), .006); np.savez(cache, P=P, q=q)
TAG or livemesh.put('body', P, q, 'the sculpted body')
k = (P[q].mean(1)[:, 1] > (.10 if GOWN else .80)) if shirt else (P[q].mean(1)[:, 1] < 1.15) & (np.abs(P[q].mean(1)[:, 0]) < .23 * K['g'] ** .8 + .02 * (KIND != 'walker')); body = obj('body', P, q[k].tolist())
m = body.modifiers.new('d', 'DECIMATE'); m.ratio = .14; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(body.evaluated_get(bpy.context.evaluated_depsgraph_get())); body.modifiers.clear(); body.data = me; m = body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = .004; body.collision.thickness_inner = .02; body.collision.cloth_friction = FRIC; body.collision.use_culling = False
# the garment, cut open at the neck, cuffs, waist and hems
g = walker.tops() if shirt else walker.bottoms(); sk = body_f.h; g.ops = kinds.refit([o for o in g.ops if not (shirt and o[1].c[0] and abs(o[1].c[0]) > .2)] if shirt else [o for o in g.ops if o[1].c[1] > .8], 'trunk') + kinds.refit([o for o in g.ops if shirt and abs(o[1].c[0]) > .2], 'arm') + kinds.refit([o for o in g.ops if not shirt and o[1].c[1] <= .8], 'leg'); shirt and kinds.skirt(g); GX = body_f.hi[0] + .06   # it starts outside the body everywhere
loose = lambda x, y: .009 if KIND != 'nurse' else .010 + (.020 * sstep(1.40, 1.22, y) * sstep(.30, .16, np.abs(x)) + .010 * sstep(.16, .26, np.abs(x)) + .016 * sstep(1.04, .92, y) * sstep(.30, .22, np.abs(x)) if shirt else .008 * sstep(.80, .60, y))   # scrubs hang loose from the chest
P, t, q = sdf.mesh(lambda x, y, z: sdf.smin(g.field(x, y, z), np.minimum(sk.field(x, y, z), .2) - loose(x, y), .02), (-GX, .02, body_f.lo[2] - .06), (GX, 1.60 if KIND != 'walker' else 1.56, body_f.hi[2] + .06), H)
o = obj(what, P, [tuple(f) for f in q] + [tuple(f) for f in t]); bm = bmesh.new(); bm.from_mesh(o.data); L, _ = walker.along(P[:, 0], P[:, 1])
# ---- torn before it is draped, so the rags hang
fb = ghoul.fbm; x, y, z = P.T.astype(np.float32); th = np.arctan2(x, z); rg = fb(x, y, z, 34, 3, 5.) - .5; E = lambda c, r, k=.35, R=None: sdf.ell(c, r, R).f(x, y, z) + k * .13 * rg; right, left = x < -SHX - .01, x > SHX + .01; s_ = np.where(x < 0, -1, 1)
def around(L_, f=2.3, p=0.):       # noise round a limb: long rags and deep notches
    a, i, k = ghoul.armc(x, y, z, 1); a2, i2, k2 = ghoul.armc(x, y, z, -1); an = np.where(x > 0, np.arctan2(i, k), np.arctan2(i2, k2)); return fb(np.cos(an) * f + p, np.sin(an) * f, L_ * 2.5, 1.6, 3, p)
if KIND != 'walker': out = kinds.tear(what, x, y, z, L, th, rg, around, fb, E, walker)
elif shirt:
    out = (y > walker.collar(x, z)) | (y < .840 + .17 * (fb(np.sin(th) * 2.6, np.cos(th) * 2.6, y * 1.5, 1.7, 3, 3.) - .38)); out |= left & (L > .37 + .36 * (around(L) - .45)); out |= right & (L > .13 + .42 * (around(L, 2.6, 8.) - .42))
    d = np.minimum.reduce([E((-.108, 1.235, .070), (.062, .098, .085)), E((-.055, 1.150, .110), (.022, .060, .06)), E((.018, 1.415, .100), (.026 + 0, .085, .06), .3, rot(0, 0, -.16)), E((.090, 1.395, .110), (.060, .0105, .06), .12, rot(0, 0, .5)), E((.066, 1.355, .110), (.064, .0095, .06), .12, rot(0, 0, .5)), E((.055, 1.290, -.120), (.070, .0115, .06), .12, rot(0, 0, -.6)), E((.105, 1.060, .080), (.018, .050, .06)), E((-.080, 1.10, -.100), (.026, .045, .05)), E(walker.arm(1)[2](.20, .0, .055), (.018, .045, .03))]); out |= d < 0
else:
    ring = fb(np.sin(th * 1) * 0 + (np.abs(x) - .115) * 30, z * 30, x * 0 + s_ * 7, 1.1, 3, 4.); out = (y > .995) | (y < np.where(x < 0, .175 + .42 * (ring - .42), .098 + .10 * (ring - .45)))
    d = np.minimum.reduce([E((.112, .520, .075), (.046, .050, .05)), E((-.095, .690, .085), (.050, .013, .05), .15, rot(0, 0, .3)), E((-.150, .400, .020), (.03, .070, .035)), E((.150, .770, -.030), (.03, .035, .04)), E((.105, .280, -.07), (.020, .055, .04))]); out |= d < 0
bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v, k in zip(bm.verts, out) if k], context='VERTS'); seen = set(); parts = []
for v in bm.verts:
    if v in seen: continue
    st = [v]; seen.add(v); g_ = []
    while st:
        u = st.pop(); g_.append(u)
        for e in u.link_edges:
            w = e.other_vert(u)
            if w not in seen: seen.add(w); st.append(w)
    parts.append(g_)
top = max(len(g_) for g_ in parts); bmesh.ops.delete(bm, geom=[v for g_ in parts if len(g_) < top * .3 for v in g_], context='VERTS'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if len(v.link_faces) < 2], context='VERTS'); bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True); bm.to_mesh(o.data); bm.free()
P = get(o.data); x, y, z = P.T; L, _ = walker.along(x, y); n = len(P); r = np.random.RandomState(5)
if KIND == 'nurse':   # fresh scrubs: no solver (it crumples such thin loose cloth); the cut itself, with clean hems and soft folds that hang from the chest, seat and knees
    faces = [list(p.vertices) for p in o.data.polygons]; ec = {}
    for f in faces:
        for a, b in zip(f, f[1:] + f[:1]): ec[(min(a, b), max(a, b))] = ec.get((min(a, b), max(a, b)), 0) + 1
    E2 = np.array(list(ec)); rim = E2[[ec[tuple(e)] == 1 for e in E2]]; isrim = np.zeros(n, bool); isrim[rim.ravel()] = True
    def relax(Q, ed, sel, k):
        for _ in range(k): S = np.zeros_like(Q); N = np.zeros(n); np.add.at(S, ed[:, 0], Q[ed[:, 1]]); np.add.at(S, ed[:, 1], Q[ed[:, 0]]); np.add.at(N, ed.ravel(), 1); Q = np.where((sel & (N > 0))[:, None], Q * .4 + .6 * S / np.maximum(N, 1)[:, None], Q)
        return Q
    P = relax(P, rim, isrim, 30); P = relax(P, E2, ~isrim, 14); tri = np.array([t for f in faces for t in ([f[:3]] if len(f) == 3 else [f[:3], [f[0], f[2], f[3]]])])
    def nrm(Q): c = np.cross(Q[tri[:, 1]] - Q[tri[:, 0]], Q[tri[:, 2]] - Q[tri[:, 0]]); v = np.zeros_like(Q); [np.add.at(v, tri[:, i], c) for i in range(3)]; return v / np.maximum(np.linalg.norm(v, axis=1), 1e-9)[:, None]
    x, y, z = P.T.astype(np.float32); L = walker.along(x, y)[0]; ax = np.abs(x); sg = np.where(x < 0, -1., 1.); ridge = lambda q, p=1.: (1 - np.abs(2 * np.clip((q - .5) * 1.6 + .5, 0, 1) - 1)) ** p - .5
    if shirt:
        th = np.arctan2(x, z * 1.3); slv = sstep(SHX - .01, SHX + .05, ax) * sstep(1.20, 1.28, y); hang = sstep(1.32, .92, y); u, v = ax * .55 + (1.42 - y) * .83, ax * .83 - (1.42 - y) * .55
        d = (1 - slv) * ((.0015 + .0115 * hang) * ridge(fb(np.cos(th) * 1.9 + .25 * y, np.sin(th) * 1.9, y * .9, 1.25, 2, 7.), 1.3) + .0060 * sstep(.95, 1.25, y) * ridge(fb(u * 5 + sg, v * 30, z * 4, 1., 2, 3.), 1.5) * sstep(1.46, 1.38, y) + .0040 * sstep(.10, .04, np.abs(y - 1.02)) * ridge(fb(x * 6, y * 34, z * 6, 1., 2, 11.)))
        d = d + slv * .0050 * ridge(fb(L * 30, x * 5, z * 14, 1., 2, 4.))
    else:
        lx = ax - .105; th = np.arctan2(lx, z); ank = sstep(.36, .13, y); knee = np.exp(-((y - .50) / .07) ** 2)
        d = (.0020 + .0060 * sstep(.86, .45, y)) * ridge(fb(np.cos(th) * 1.7 + sg * 3, np.sin(th) * 1.7, y * 1.1, 1.2, 2, 5.), 1.3) + (.0085 * ank + .0045 * knee * (z < .03)) * ridge(fb(lx * 7 + sg * 5, y * 30 + lx * 6, z * 7, 1., 2, 8.), 1.2) + .0040 * np.exp(-((y - .86) / .05) ** 2) * ridge(fb((ax * .5 + y) * 30, ax * 8, z * 6, 1., 2, 2.)) * (z > 0)
    d = d * np.where(isrim, .35, 1); D = P + nrm(P) * 1.45 * d[:, None] * (1 if (nrm(P) * (P - [0, 1, 0]) * [1, 0, 1]).sum() > 0 else -1)
    for _ in range(3): gap = sk.field(*D.T.astype(np.float32)); D = D + (nrm(D) * (1 if (nrm(D) * (D - [0, 1, 0]) * [1, 0, 1]).sum() > 0 else -1)) * np.clip(.0055 - gap, 0, .02)[:, None]
    D = relax(D, E2, ~isrim, 1); fa = np.array([f + [-1] * (4 - len(f)) for f in faces]); print(what + TAG, n, 'verts, cut and folded,', round(time.time() - T0, 1), 's'); assert np.isfinite(D).all(); np.savez(f'{W}/{what}{TAG}_sim.npz', P=D, O=P, F=fa); sys.exit(0)
# the pattern: more cloth than the body needs, so it buckles into folds where cloth really does
def extra(t, knots, f):       # integral of (stretch - 1) along a limb
    g = np.linspace(knots[0], knots[-1], 400); s = np.interp(g, knots, f); c = np.concatenate([[0], np.cumsum((s[1:] + s[:-1]) / 2 * np.diff(g))]); return np.interp(t, g, c) * EASE
R = P.copy()
if shirt:
    sl = sstep(.0, .05, L) * sstep(SHX - .04, SHX + .01, np.abs(x)); d = extra(L, (0, .08, .16, .24, .30, .36, .44, .53), (.0, .04, .10, .20, .20, .12, .16, .10)) * sl
    R[:, 0] += np.sign(x) * math.sin(walker.ARM) * d; R[:, 1] -= math.cos(walker.ARM) * d; tor = 1 - sl; R[:, 1] -= extra(-y, (-1.40, -1.25, -1.05, -.90), (0, .06, .05, .02)) * tor; wd = 1 + (.07 if KIND != 'nurse' else .01) * tor * sstep(1.42, 1.15, y); R[:, 0] *= wd; R[:, 2] *= wd
    cd = {'brute': .032, 'screamer': .022, 'patient': .018}.get(KIND, 0) * ((z > 0) | (KIND == 'brute')); pin = np.clip(np.maximum(sstep(-.020, -.006, y - walker.collar(x, z) + cd) * (np.abs(x) > .035), .6 * sstep(1.455, 1.475, y) * (np.abs(x) > .06)), 0, 1); pin = sstep(1.42, 1.47, y) if KIND == 'brute' else pin
else:
    R[:, 1] -= extra(-y, (-.90, -.80, -.62, -.52, -.42, -.32, -.20, -.09), (0, .02, .04, .12, .08, .10, .24, .20)); pin_y = .945 if KIND in ('walker', 'runner', 'riot', 'captain', 'lineman', 'drowned') else .92; R[:, 0] += (x - np.sign(x) * .11) * .03 * sstep(.85, .7, y); pin = (y > pin_y).astype(float)
P2 = P + r.normal(0, .0003, P.shape) * (1 - pin)[:, None]
o.shape_key_add(name='Basis'); K = o.shape_key_add(name='pattern'); K.data.foreach_set('co', R.astype(np.float32).ravel()); o.data.shape_keys.key_blocks['Basis'].data.foreach_set('co', P2.astype(np.float32).ravel()); o.data.vertices.foreach_set('co', P2.astype(np.float32).ravel())
vg = o.vertex_groups.new(name='pin'); [vg.add([int(i)], float(pin[i]), 'REPLACE') for i in np.flatnonzero(pin > 0)]
c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 5; s.mass = .15; s.air_damping = 2; s.tension_stiffness = s.compression_stiffness = 60; s.shear_stiffness = 15; s.bending_stiffness = float(os.environ.get('BEND', .35 if shirt else .6)); s.tension_damping = s.compression_damping = s.shear_damping = 8; s.bending_damping = 2
s.vertex_group_mass = 'pin'; s.pin_stiffness = 1; s.rest_shape_key = K; cc = c.collision_settings; cc.collision_quality = 2; cc.distance_min = .003; cc.use_self_collision = True; cc.self_distance_min = .004; cc.self_friction = 5
c.point_cache.frame_start = 1; c.point_cache.frame_end = FR; dg = None
faces = lambda: np.array([list(p.vertices) + [-1] * (4 - len(p.vertices)) for p in o.data.polygons]); FA = faces(); TAG or livemesh.put(what, P2, FA, 'draping')
T1 = time.time()
for f in range(1, FR + 1):
    sc.frame_set(f); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); C = np.empty(n * 3, np.float32); e.data.vertices.foreach_get('co', C); TAG or livemesh.put(what, C.reshape(-1, 3), FA, f'cloth simulation, frame {f} of {FR}')
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); D = get(e.data); print(what + TAG, n, 'verts, moved', np.abs(D - P).max().round(3), 'm,', round(time.time() - T0, 1), 's, per frame', round((time.time() - T1) / FR, 2)); up = P[:, 1] > 1.15 if GOWN else P[:, 1] > -1; print('99% moved less than', np.percentile(np.abs(D - P)[up], 99).round(3), 'all', np.percentile(np.abs(D - P), 99).round(3)); assert np.isfinite(D).all() and np.percentile(np.abs(D - P)[up], 99) < .2 and np.percentile(np.abs(D - P), 99) < .4
np.savez(f'{W}/{what}{TAG}_sim.npz', P=D, O=P, F=faces())

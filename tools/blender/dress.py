"""Finishes a draped garment: big folds kept, small crinkles softened, two subdivisions, thickness, seams, dirt and blood.
make(name) -> P, q (quads), C, R, M (1 = recolourable cloth, 0 = blood), O (pattern position)"""
import bpy, bmesh, numpy as np, math, os, ghoul
from sdf import sstep, bump, V
W = os.environ['WORK']; get = lambda a, k, n, t=np.float32: (lambda b: (a.foreach_get(k, b), b)[1])(np.empty(n, t))
from kinds import K, KIND, LOOK, stains, GOWN
import walker as W0
def make(g, body_field, levels=2, gear=None):
    z = np.load(f'{W}/{g}_sim.npz'); P, O, F = z['P'].astype(np.float64), z['O'].astype(np.float64), z['F']; tri = F[:, 3] < 0
    E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], np.where(tri[:, None], F[:, [2, 0]], F[:, [2, 3]]), F[~tri][:, [3, 0]]]); E = np.sort(E, 1); E, cnt = np.unique(E, axis=0, return_counts=True); n = len(P); rim = np.zeros(n, bool); rim[E[cnt == 1].ravel()] = True
    def lap(X):
        s = np.stack([np.bincount(E[:, 0], X[E[:, 1], j], n) + np.bincount(E[:, 1], X[E[:, 0], j], n) for j in range(3)], 1); return s / np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]
    S = P.copy()
    for i in range(14): S += (lap(S) - S) * .62; S += (lap(S) - S) * -.42            # low-pass that does not shrink
    keep = .42; P = np.where(rim[:, None], P * .6 + S * .4, S + (P - S) * keep)
    me = bpy.data.meshes.new(g); me.from_pydata(P.tolist(), [], [[int(i) for i in f if i >= 0] for f in F]); a = me.attributes.new('O', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', O.astype(np.float32).ravel()); a = me.attributes.new('rim', 'FLOAT', 'POINT'); a.data.foreach_set('value', rim.astype(np.float32)); o = bpy.data.objects.new(g, me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = levels; m.boundary_smooth = 'ALL'; bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(e); bpy.data.objects.remove(o); n = len(me.vertices)
    P = get(me.vertices, 'co', n * 3).reshape(-1, 3).astype(np.float64); O = get(me.attributes['O'].data, 'vector', n * 3).reshape(-1, 3); r = get(me.attributes['rim'].data, 'value', n); q = get(me.loops, 'vertex_index', len(me.loops), np.int32).reshape(-1, 4)
    def nrm(P): f = np.cross(P[q[:, 2]] - P[q[:, 0]], P[q[:, 3]] - P[q[:, 1]]); N = np.stack([sum(np.bincount(q[:, i], f[:, j], n) for i in range(4)) for j in range(3)], 1); return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-20)
    N = nrm(P); d = body_field(P)                                                       # out of the body
    P += N * np.maximum(.0036 - d, 0)[:, None] * (d > -.02)[:, None]; d = body_field(P); P += N * np.maximum(.0030 - d, 0)[:, None] * (d > -.02)[:, None]
    if gear is not None:                                                                # armour is worn over the cloth: tuck it under, down to the skin at most
        for i in range(3): dg = gear.at(P); d = body_field(P); P -= nrm(P) * (np.clip(np.minimum(dg + .005, d - .0008), 0, .012) * sstep(.020, .009, dg))[:, None]
    N = nrm(P); x, y, z_ = O.T; X, Y, Z = P.T.astype(np.float32); F_ = lambda f, k=4, p=0.: ghoul.fbm(x, y, z_, f, k, p); ax = np.abs(x)
    # ---- weave, seams, wear
    fib = ghoul.n3(x * 1400, y * 260, z_ * 1400) * .5 + ghoul.n3(x * 260, y * 1500, z_ * 260) * .5; fuzz = F_(300, 3, 2.); L = W0.along(x, y)[0]; plain = GOWN or KIND == 'nurse'; front = (z_ > .02)
    line = lambda t, w=.0016: np.exp(-(t / w) ** 2)
    if g == 'shirt': seam = np.maximum.reduce([line(L - .004) * (ax > .12) * (y > 1.25), line(z_ + .004) * (ax > .10) * (y < 1.38), line(z_ + .016) * (y > 1.40) * (ax < .17)]); plk = front * (y < 1.44); seam = np.maximum(seam, np.maximum(line(np.abs(x) - .0165, .0011), 0) * plk * (KIND != 'nurse')); seam = np.maximum(seam, line(y - .878, .0010) + line(L - .176, .0010) * (ax > .12) + line(y - 1.392 - 1.30 * ax + .020, .0012) * front * (ax < .10)) if KIND == 'nurse' else seam; btn = 0 * x if plain else sum(np.exp(-(((x - .001) ** 2 + (y - b) ** 2) / .0048 ** 2) ** 3) for b in np.arange(.95, 1.44, .082)) * front; lift = .0012 * plk * (not plain) * sstep(.0175, .0160, ax); pk = np.maximum(np.abs(x - .078) - .040, np.abs(y - 1.330) - .046) * 1.; seam = np.maximum(seam, line(pk, .0012) * front); lift = lift + .0009 * front * sstep(.0, -.0015, pk)
    else: seam = np.maximum.reduce([line(z_ + .002) * ((ax > .15) | (y < .82) & (ax < .11)), line(ax, .0016) * (y > .86) * front, line(y - .962, .0014)]); btn = np.exp(-((x ** 2 + (y - .980) ** 2) / .0075 ** 2) ** 3) * front; lift = .0014 * sstep(.960, .964, y); pk = np.abs((ax - .105) - (.985 - y) * .55); seam = np.maximum(seam, line(pk, .0014) * front * (y > .84) * (y < .95))
    vest = 0 * x
    if KIND == 'lineman' and g == 'shirt':          # the hi-vis vest is worn over the shirt: a raised layer of its own, with piping along its edges
        dv = np.minimum.reduce([np.where(ax > .14, .026 - L, .05), np.where(front, 1.318 + 1.30 * ax - y, 1.478 - y), y - (.925 + .012 * np.sin(x * 21))]); vest = sstep(0, .0016, dv); lift = lift * (1 - vest) + .0024 * vest + .0010 * line(dv - .004, .0032) * vest; seam = seam * (1 - vest); btn = btn * (1 - vest); zip_ = line(ax, .0042) * front * vest; lift = lift + .0008 * zip_
        band = np.minimum(np.minimum(np.abs(y - 1.010), np.abs(y - 1.140)), np.where(y > 1.140, np.abs(ax - .092 - .10 * np.maximum(y - 1.38, 0)), 9)); lift = lift + .0006 * vest * sstep(.0270, .0262, band)
    P += N * (.0006 * (fib - .5) + .0009 * (fuzz - .5) - .0010 * seam + lift + .0016 * btn)[:, None]
    P += np.random.RandomState(3).normal(0, .0016 if KIND not in ('nurse', 'captain') else .0002, P.shape) * sstep(.25, 1, r)[:, None]          # frayed rim
    base = np.tile(np.float32(LOOK[g]), (n, 1)) * (.62 + .30 * fib + .40 * F_(22, 3, 4.))[:, None]; mix = lambda a, b, t: a + (np.asarray(b, np.float32) - a) * np.clip(np.asarray(t), 0, 1)[:, None]
    if KIND == 'patient': u_ = (x + .5 * y) / .021 + (np.floor(y / .0182) % 2) * .5; base *= (1 - .55 * sstep(.0052, .0034, np.hypot((u_ % 1 - .5) * .021, (y / .0182 % 1 - .5) * .0182)))[:, None]          # the ward's printed dots
    if vest.any():
        hv = np.float32([.600, .112, .014]) * (.70 + .26 * fib + .30 * F_(22, 3, 4.))[:, None]; hv = mix(hv, np.float32([.50, .235, .115]) * (.8 + .3 * fib)[:, None], .55 * sstep(.46, .70, F_(9, 3, 12.)))          # faded by years of washing
        hv = mix(hv, np.float32([.330, .420, .022]) * (.7 + .4 * fib)[:, None], sstep(.0270, .0262, band)); tape = sstep(.0172, .0166, band) * (1 - .85 * sstep(.60, .72, F_(30, 3, 77.))); hv = mix(hv, np.float32([.370, .380, .375]) * (.86 + .22 * (np.sin((x + y) * 1900) * np.sin((x - y) * 1900) > 0))[:, None], tape)
        hv = mix(hv, (.030, .030, .030), np.maximum(zip_, sstep(.0075, .0068, dv) * .9)); base = mix(base, hv, vest)
    base *= (1 - .45 * seam)[:, None]; base = mix(base, base.mean(1, keepdims=True) * np.float32([1.25, 1.2, 1.12]), .5 * sstep(.45, .7, F_(8, 3, 9.)))                                   # faded where it rubs
    if KIND == 'captain':        # field uniform: brown and black-green patches over olive
        c1, c2 = F_(8, 3, 41.) + .10 * (F_(40, 2, 5.) - .5), F_(10, 3, 83.) + .10 * (F_(44, 2, 9.) - .5); base = mix(base, np.float32([.070, .046, .026]) * (.66 + .5 * fib)[:, None], sstep(.535, .550, c1)); base = mix(base, np.float32([.026, .031, .020]) * (.66 + .5 * fib)[:, None], sstep(.575, .590, c2))
    clean = .38 if KIND == 'nurse' else .55 if KIND == 'captain' else 1.
    dirt = clean * np.clip(sstep(.40, .68, F_(7, 4, 21.)) * .75 + sstep(.60, .05, y) * .75 + sstep(1.0, .86, y) * .25 * (g == 'shirt') + sstep(.4, 1, r) * .45, 0, 1); base = mix(base, base * np.float32([.36, .28, .19]), dirt); base = mix(base, (.045, .036, .022), .55 * sstep(.58, .74, F_(15, 4, 51.)))
    if KIND == 'drowned':        # soaked through: darker, with slime climbing up from the hems and salt dried white along the folds
        base = base * .72; base = mix(base, (.040, .054, .022), np.clip(sstep(.42, .66, F_(9, 4, 14.)) * .7 + sstep(.75, .25, y) * .35, 0, .85)); base = mix(base, (.25, .26, .235), .35 * sstep(.62, .78, F_(20, 3, 61.)))
    # ---- blood: soaked in round the wounds, a bib under the mouth, spatter; browner at the edge of a stain
    c = lambda p, s: np.exp(-(((X - p[0]) / s[0]) ** 2 + ((Y - p[1]) / s[1]) ** 2 + ((Z - p[2]) / s[2]) ** 2)); st = np.zeros(n)
    spots = [((-.100, 1.215, .08), (.085, .165, .10), 1.15), ((.005, 1.375, .10), (.085, .170, .08), 1.05), ((-.090, 1.460, .02), (.080, .080, .09), 1.), ((.085, 1.36, .10), (.060, .075, .06), .75), ((.045, 1.22, -.11), (.07, .10, .05), .7), ((.30, 1.18, .0), (.07, .07, .08), .8)] if g == 'shirt' else [((.112, .500, .07), (.055, .085, .06), 1.), ((-.115, .300, .03), (.05, .13, .06), .95), ((-.105, .880, .08), (.085, .110, .08), .85), ((-.09, .67, .09), (.05, .10, .05), .6)]
    if KIND != 'walker': spots = stains(g)
    for p, s, k in spots: st = np.maximum(st, k * c(p, s))
    wet = st + .42 * (F_(18, 4, 33.) - .5) * 2 + .16 * (F_(75, 3, 7.) - .5) * 2; bl = sstep(.40, .56, wet); core = sstep(.56, .86, wet); spat = sstep(.735, .765, F_(62, 2, 88.)) * sstep(.12, .35, st + .25 * (g == 'shirt')); bl = np.maximum(bl, spat * .85)
    bc = mix(np.tile(np.float32([.070, .020, .011]), (n, 1)), (.060, .0045, .0035), core) * (.65 + .7 * F_(40, 3, 3.))[:, None]; C = mix(base, bc, bl * (.80 + .17 * core)); R = .93 - .10 * fib + (.42 - .93) * bl * core * .8
    # ---- thickness: a back layer, joined along the rim
    ed = np.sort(np.vstack([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1); od = np.vstack([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]); u, iv, ct = np.unique(ed, axis=0, return_inverse=True, return_counts=True); b = od[ct[iv.ravel()] == 1]
    N = nrm(P); T = .0011 * (1 - .4 * r); P2 = np.vstack([P, P - N * (2 * T)[:, None]]); q2 = np.vstack([q, q[:, ::-1] + n, np.column_stack([b[:, 1], b[:, 0], b[:, 0] + n, b[:, 1] + n])])
    return P2, q2, np.vstack([C, C * .75]), np.concatenate([R, R]), np.concatenate([(1 - bl) * (1 - vest)] * 2).astype(np.float32), np.vstack([O, O]), np.concatenate([r, r])

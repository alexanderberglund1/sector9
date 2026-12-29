"""Gloved first-person hands, sculpted as signed distance fields and meshed with OpenVDB.
Works in the game's viewmodel space (origin at the trigger hand, -Z forward, +Y up, metres), with the
same grip description as gripHand() in src/weapons/models.js, so poses and animation carry over."""
import numpy as np, math
import openvdb as vdb

V = lambda *a: np.array(a, dtype=np.float64)
norm = lambda v: v / np.linalg.norm(v)
FINGER = [((.042, .026, .021), .0098), ((.046, .029, .022), .0102), ((.043, .027, .021), .0097), ((.034, .021, .019), .0088)]


def pose(g):
    """joint positions: port of gripHand()"""
    A = norm(g['A']); P = norm(g['P'] - A * g['P'].dot(A)); Q = g['Q'] - A * g['Q'].dot(A); Q = norm(Q - P * Q.dot(P))
    a, b, C, th0 = g['a'], g['b'], g['C'], g.get('th0', .9)
    at = lambda s, t, rr: C + A * s + P * math.cos(t) * (a + rr) + Q * math.sin(t) * (b + rr)
    chains, knuckles = [], []
    for f in range(4):
        L, r = FINGER[f]; s = g.get('s0', 0) + f * g.get('spread', .0215); p = [at(s, th0, r)]; knuckles.append(p[0])
        if f == 0 and g.get('index') is not None: chains.append(p + list(g['index'])); continue
        t = th0
        for j in range(3):
            q = prev = p[-1]
            while np.linalg.norm(q - prev) < L[j] and t < th0 + 4.9:
                t += .01; q = at(s + j * .002 * (f - 1.5), t, r * (1 - j * .12) + g.get('curl', 0))
            if np.linalg.norm(q - prev) < L[j] * .5: q = prev + norm(prev - p[-2]) * L[j] * .8   # out of grip: the fingertip straightens
            p.append(q)
        chains.append(p)
    K = (knuckles[0] + knuckles[3]) / 2
    T = norm(-P * math.sin(th0) * a + Q * math.cos(th0) * b); N = norm(P * math.cos(th0) * b + Q * math.sin(th0) * a)
    back = -T; W = K + back * .078 + N * .003
    span = np.linalg.norm(knuckles[0] - knuckles[3]); palmC = K + (W - K) * .55
    base = palmC - A * span * .62 + back * .012 - N * .004
    return dict(A=A, N=N, back=back, knuckles=knuckles, chains=chains, K=K, W=W, span=span, palmC=palmC, base=base, thumb=list(g['thumb']), elbow=g['elbow'], fd=norm(g['elbow'] - W), C=C)


def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def dot(X, v): return X[0] * v[0] + X[1] * v[1] + X[2] * v[2]
def sub(X, p): return [X[0] - p[0], X[1] - p[1], X[2] - p[2]]
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cone(X, a, b, r0, r1):
    """tapered capsule: distance and position along it (0..1, unclamped)"""
    ab = b - a; L2 = ab.dot(ab); pa = sub(X, a); u = dot(pa, ab) / L2; t = np.clip(u, 0, 1)
    d2 = (pa[0] - ab[0] * t) ** 2 + (pa[1] - ab[1] * t) ** 2 + (pa[2] - ab[2] * t) ** 2
    return np.sqrt(d2) - (r0 + (r1 - r0) * t), u
def ell(X, c, ax, r):
    p = sub(X, c); q = [dot(p, a) / k for a, k in zip(ax, r)]; k0 = np.sqrt(q[0]**2 + q[1]**2 + q[2]**2); k1 = np.sqrt((q[0]/r[0])**2 + (q[1]/r[1])**2 + (q[2]/r[2])**2)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def rbox(X, c, ax, half, r):
    p = sub(X, c); q = [np.abs(dot(p, a)) - (h - r) for a, h in zip(ax, half)]
    return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def wob(X, f, s=0.):
    """cheap smooth noise in -1..1"""
    x, y, z = X; return (np.sin(x*f + s + 1.7*np.sin(y*f*.7 + s*2)) + np.sin(y*f*1.1 - s + 1.3*np.sin(z*f*.8 + s)) + np.sin(z*f*.9 + s*3 + 1.5*np.sin(x*f*.6))) / 3


FAR = np.float32(.05)
def finger(X, pts, r, A, outward):
    """one gloved finger; a constant when the block is nowhere near it"""
    pts = [np.asarray(p) for p in pts]; n = len(pts) - 1; m = .012
    rad = [r * (1.03 - .055 * i) for i in range(n + 1)]; rad[-1] = r * .86
    lo, hi = np.min(pts, 0) - r - m, np.max(pts, 0) + r + m
    if any(X[k].min() > hi[k] or X[k].max() < lo[k] for k in range(3)): return FAR, FAR
    D = None; H = Wt = 0.
    for i in range(n):
        a, b = pts[i], pts[i + 1]; ax = norm(b - a); L = np.linalg.norm(b - a)
        o = outward(a, b); o = norm(o - ax * o.dot(ax)); sd = np.cross(ax, o)
        d, u = cone(X, a, b, rad[i], rad[i + 1])
        c = sub(X, a); ho = dot(c, o); hs = dot(c, sd); hr = np.sqrt(ho * ho + hs * hs) + 1e-5; co = ho / hr; cs = np.abs(hs) / hr; w = u * L
        mid = np.exp(-((w - L * .5) / (L * .34)) ** 4)
        # fleshy pad on the palm side, a padded panel on the back, a seam down each side
        d = d - .0011 * mid * sstep(.1, -.7, co)
        d = d - .0009 * mid * sstep(.55, .75, co)
        d = d + .0007 * np.exp(-((co - .30) * hr / .00062) ** 2) * sstep(-.001, .003, w) * sstep(L + .001, L - .003, w)
        if i == n - 1:   # reinforced fingertip: a stitched cap edge
            d = d + .0006 * np.exp(-((w - L * .42) / .0006) ** 2) * sstep(.2, -.1, co)
        D = d if D is None else smin(D, d, .0035)
        wt = np.exp(-np.maximum(d + r, 0) / .0016) + 1e-9; H = H + wt * (ho + r * (.05 if i < n - 1 else -.12)); Wt = Wt + wt   # the seam runs smoothly past the joints
    for i in range(1, n):   # joints: bunched creases inside, three flex ribs outside
        a, b, p = pts[i - 1], pts[i + 1], pts[i]; ax = norm(b - a); o = outward(a, b); o = norm(o - ax * o.dot(ax)); c = sub(X, p)
        w = dot(c, ax); ho = dot(c, o); hs = dot(c, np.cross(ax, o)); hr = np.sqrt(ho * ho + hs * hs) + 1e-5; co = ho / hr
        near = np.exp(-(w / .0062) ** 4) * (hr < r * 1.9)
        D = D + .00075 * near * np.cos(w * 2 * math.pi / .0031) * sstep(.25, .6, co) + .0012 * np.exp(-(w / .0011) ** 2) * sstep(-.1, -.6, co) * (hr < r * 1.9)
    return D, smax(D - .00065, H / Wt, .0007)


def sparse(fields, lo, hi, h, n=36, coarse=4, count=4):
    """evaluate only the blocks a surface passes through, in parallel, and mesh the result"""
    from concurrent.futures import ThreadPoolExecutor
    cells = np.ceil((hi - lo) / (h * n)).astype(int); grids = None; B = h * n
    axes = lambda i, m, s: np.meshgrid(*[np.float32(lo[k] + i[k] * B + np.arange(m) * s) for k in range(3)], indexing='ij', sparse=True)
    def one(i):
        c = fields(axes(i, n // coarse + 1, h * coarse)); assert not any(np.isnan(d).any() for d in c), 'NaN in the field'; near = [np.abs(d).min() < h * coarse * 1.9 for d in c]
        if not any(near): return i, None, [d.flat[0] for d in c]
        return i, fields(axes(i, n, h)), near
    grids = [vdb.FloatGrid(.05) for _ in range(count)]
    with ThreadPoolExecutor(8) as ex:
        for i, d, near in ex.map(one, list(np.ndindex(*cells))):
            for k, gr in enumerate(grids):
                if d is None:
                    if near[k] < 0: gr.copyFromArray(np.full((n, n, n), -.05, np.float32), ijk=tuple(int(q) * n for q in i))
                else: gr.copyFromArray(np.array(d[k], np.float32, order='C'), ijk=tuple(int(q) * n for q in i))
    out = []
    for gr in grids: p, t, q = gr.convertToPolygons(0.0, 0.0); out.append((p * h + lo, t, q))
    return out


def build(g, h=.00055):
    """returns [(name, material, verts, tris, quads)]"""
    J = pose(g); A, N, back, W, K, fd = J['A'], J['N'], J['back'], J['W'], J['K'], J['fd']
    pts = np.array([p for c in J['chains'] for p in c] + J['thumb'] + [J['base'], W, W + fd * .062])
    lo, hi = pts.min(0) - .034, pts.max(0) + .034
    kn = J['knuckles']
    out = lambda a, b: (lambda o: o if o.dot((a + b) / 2 - J['C']) > 0 else -o)(np.cross(b - a, A))
    p0, t0 = J['base'], J['thumb'][0]; Bx = norm(np.cross(fd, N)); Nz = norm(np.cross(Bx, fd))
    def fields(X):
        # body of the hand: metacarpals fused into a padded back, thumb and little-finger pads, wrist
        B = None
        for f in range(4):
            r = FINGER[f][1]; w = W + A * (f - 1.5) * .0085
            d, u = cone(X, kn[f] - N * .001, w, r * 1.16, .0125); B = d if B is None else smin(B, d, .011)
            d, u = cone(X, kn[f] - N * .009, w - N * .008, r * .95, .0115); B = smin(B, d, .010)
        p0, t0 = J['base'], J['thumb'][0]
        d, _ = cone(X, p0 + (W - p0) * .35 - N * .003, t0, .0165, .0128); B = smin(B, d, .013)
        d, _ = cone(X, kn[3] - N * .012 + back * .022, W - N * .008 + A * .012, .012, .013); B = smin(B, d, .010)
        Bx = norm(np.cross(fd, N)); Nz = norm(np.cross(Bx, fd)) * 1.0
        w0 = W - fd * .012; c = sub(X, w0); u = dot(c, fd); e = np.sqrt((dot(c, Bx) / 1.14) ** 2 + (dot(c, Nz) / .88) ** 2)
        rw = .0262 + .0055 * sstep(.012, .07, u)
        wr = smax(e - rw, np.maximum(-u, u - .068), .003); B = smin(B, wr, .014)
        # glove back: panel seams from between the knuckles to the wrist, soft creases where the wrist bends
        c = sub(X, K); n_ = dot(c, N); a_ = dot(c, A); b_ = dot(c, back); isback = sstep(-.002, .004, n_)
        for f in range(3):
            s0 = (f - 1) * J['span'] / 3; line = a_ - s0 * (1 - .55 * np.clip(b_ / .078, 0, 1)); B = B + .0006 * np.exp(-(line / .0007) ** 2) * isback * sstep(.022, .03, b_) * sstep(.066, .058, b_)
        cu = dot(sub(X, W), fd); B = B + .0006 * np.cos(cu * 2 * math.pi / .0078 + 2.2 * wob(X, 60, 1.)) * np.exp(-((cu - .001) / .008) ** 2)
        B = B - .0005 * wob(X, 210, 2.) - .0007 * wob(X, 95, 4.)
        fingers = leather = FAR
        for f in range(4):
            d, l = finger(X, J['chains'][f], FINGER[f][1], A, (lambda a, b: N) if (f == 0 and g.get('index') is not None) else out)
            fingers = smin(fingers, d, .0007); leather = np.minimum(leather, l)
        th, l = finger(X, [p0 + (t0 - p0) * .55] + J['thumb'], .0114, A, lambda a, b: norm((a + b) / 2 - J['C'] - A * ((a + b) / 2 - J['C']).dot(A)) + np.array([0, .35, 0]))
        D = smin(smin(B, fingers, .0055), th, .007); leather = np.minimum(leather, l)
        # leather over the palm, a stitched groove just inside its edge
        reg = smax(n_ + .0075, cu + .006, .004); pal = smax(D - .0007, reg, .0008) + .0005 * np.exp(-((reg + .0022) / .0005) ** 2)
        leather = np.minimum(leather, pal)
        # strap round the wrist: raised webbing with a tab, a rolled edge on the cuff
        band = smax(np.abs(cu - .031) - .0105, e - rw - .0022, .0012)
        tab = smax(smax(np.abs(cu - .031) - .0085, e - rw - .0042, .001), np.maximum(-dot(sub(X, W), Nz), np.abs(dot(sub(X, W), Bx) - .006) - .013), .001)
        strap = np.minimum(band, tab); roll = np.sqrt((cu - .055) ** 2 + (e - rw) ** 2) - .0021; D = smin(D, roll, .002)
        # moulded guard: follows the knuckles as a shell, split into four humps, with a ribbed plate behind it
        ph = np.clip(a_ / (J['span'] / 3), -1.5, 1.5) * 2 * math.pi                  # humps over the knuckles, grooves between
        guard = rbox(X, K + N * .0055 + back * .001, (A, N, back), (J['span'] / 2 + .0075, .0088, .0105), .0062) + .0006 * (1 + np.cos(ph))
        shell = smax(smax(guard, np.minimum(B, fingers) - .0042, .0022), -(n_ - .001), .002)
        shell = shell + .0006 * np.exp(-((b_ + .0005) / .0007) ** 2)
        pc = K + back * .036 + N * .0125
        plate = rbox(X, pc, (A, N, back), (J['span'] / 2 - .001, .0062, .0135), .004)
        plate = smax(plate, B - .0024, .0012) + .0007 * np.cos(np.clip(b_ - .036, -.011, .011) * 2 * math.pi / .0055) * sstep(-.013, -.010, b_ - .036) * sstep(.013, .010, b_ - .036)
        hard = np.minimum(shell, plate)
        for f in range(1, 4):   # short pads on the first finger bones
            ch = J['chains'][f]; a, b = ch[0], ch[1]; ax = norm(b - a); o = out(a, b); o = norm(o - ax * o.dot(ax)); m_ = a + (b - a) * .56
            hard = np.minimum(hard, ell(X, m_ + o * FINGER[f][1] * .72, (ax, o, np.cross(ax, o)), (.0098, .0048, .0058)))
        shape = np.broadcast_shapes(*(x.shape for x in X)); return [np.broadcast_to(np.float32(d), shape) for d in (D, hard, strap, leather)]
    res = []
    for m_, msh in zip(('glove', 'knuckle', 'nylon', 'palm'), sparse(fields, lo, hi, h)): res.append((m_, *msh))
    # sleeve: its own coarser field, folds bunching toward the wrist
    s0, s1 = W + fd * .045, J['elbow']; L = np.linalg.norm(s1 - s0)
    def cloth(Y):
        c = sub(Y, s0); u = dot(c, fd); x_, z_ = dot(c, Bx), dot(c, Nz); an = np.arctan2(z_, x_)
        r = .0385 + .020 * np.clip(u / L, 0, 1.1); rr = np.sqrt((x_ / 1.05) ** 2 + (z_ / .95) ** 2)
        amp = .0046 * np.exp(-np.maximum(u, 0) / .11) + .0012
        ph = u * 2 * math.pi / (.021 + .05 * np.clip(u, 0, 1)); tw = 1.5 * np.sin(an + 1.) + .9 * np.sin(2 * an + 2.3) + 1.1 * wob(Y, 34, 3.)
        fold = 1 - 2 * np.abs(np.sin((ph + tw) * .5)) ** .8
        r = r + amp * fold * (.55 + .45 * np.sin(an * 2 + u * 40)) + .0009 * wob(Y, 120, 5.)
        hem = np.exp(-((u - .006) / .0065) ** 4); r = r + .0016 * hem - .0009 * np.exp(-((u - .0145) / .0011) ** 2)
        d = smax(rr - r, np.maximum(-u, u - L), .002); d = smax(d, -np.maximum(rr - r + .0035, u - .02), .001)   # open cuff
        return [np.broadcast_to(np.float32(d), np.broadcast_shapes(*(y.shape for y in Y)))]
    res.append(('sleeve', *sparse(cloth, np.minimum(s0, s1) - .075, np.maximum(s0, s1) + .075, .0013, n=32, count=1)[0]))
    return res

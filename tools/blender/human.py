"""Tess Hollis, the last nurse of St. Aldric: a living face, theatre cap, pleated mask, gloves, stethoscope, badge.
The same kind of layered sculpt as ghoul.py (skin, eye, kit), so every later step (cloth, baking, skinning) stays the same."""
import sys, os, math, numpy as np
from sdf import *
import walker as W0, kinds
from kinds import K, KIND
G = sys.modules['ghoul']; fbm, n3, ridge = G.fbm, G.n3, G.ridge
EYE = V(.0318, 1.6915, .0868); ER = .0128; TILT = .055         # the outer corner sits a little higher
UP, LO, HW = .0052, .0043, .0134                                 # how far the lids open, half the width of the eye
def lens(x, y, s):
    """< 0 inside the opening of the lids; u along the eye"""
    u = (x - s * EYE[0]) * s; v = y - EYE[1] - TILT * u; k = np.clip(1 - (u / HW) ** 2, 0, 1); k2 = np.clip(1 - ((u + .002) / HW) ** 2, 0, 1); return np.maximum(v - UP * k2 ** .62, -(v + LO * k ** .75)), u, v

def face():
    b = Body(); A = b.add; H = 'head'
    A(ell((0, 1.724, -.014), (.0735, .0835, .0905)), .02, H); A(ell((0, 1.728, .028), (.0605, .064, .0655)), .035, H); A(ell((0, 1.674, -.045), (.056, .05, .05)), .03, H)
    b.both('cut', lambda s: ell((s * .0850, 1.712, .046), (.0120, .026, .024)), .028)
    A(ell((0, 1.664, .046), (.0560, .048, .0500)), .03, H); A(ell((0, 1.632, .062), (.0400, .037, .0385)), .028, H)
    b.both('add', lambda s: tube(curve([(s * .008, 1.7085, .0900), (s * .026, 1.7140, .0905), (s * .045, 1.7110, .0790), (s * .058, 1.7000, .0590)], 12), np.interp(np.linspace(0, 1, 12), (0, .4, 1), (.0050, .0068, .0050))), .024, H)
    b.both('add', lambda s: tube(curve([(s * .034, 1.6600, .0800), (s * .050, 1.6650, .0680), (s * .064, 1.6730, .0420), (s * .0700, 1.6790, .0120)], 12), np.linspace(.0130, .0065, 12)), .028, H)
    b.both('add', lambda s: ell((s * .0370, 1.6420, .0660), (.0190, .0230, .0210)), .026, H)                                        # full cheeks
    b.both('cut', lambda s: ell((s * .0320, 1.6900, .1120), (.0205, .0125, .0170), rot(0, s * .25, 0)), .014)                        # orbits
    b.both('add', lambda s: tube([(s * .0600, 1.668, .000), (s * .0545, 1.618, .008), (s * .0380, 1.5920, .046), (s * .0130, 1.5790, .077)], (.0085, .0105, .0105, .0115), .01), .024, H)
    A(ell((0, 1.5790, .0800), (.0165, .0125, .0120)), .018, H); b.both('add', lambda s: rc((s * .061, 1.664, .026), (s * .0530, 1.614, .018), .0095, .0100), .020, H); A(ell((0, 1.602, .032), (.041, .024, .046)), .02, H)
    # nose: narrow, straight
    A(tube(curve([(0, 1.7040, .0905), (0, 1.690, .0965), (0, 1.676, .1035), (0, 1.6655, .1100)], 10), np.interp(np.linspace(0, 1, 10), (0, .35, .7, 1), (.0068, .0052, .0058, .0062))), .011, H)
    A(ball((0, 1.6640, .1110), .0070), .007, H); b.both('add', lambda s: ell((s * .0090, 1.6605, .1035), (.0052, .0062, .0085), rot(0, s * .25, 0)), .0065, H)
    # closed lips (nobody sees them behind the mask, but the mask lies on them)
    A(tube(curve([(-.0215, 1.6130, .0860), (-.009, 1.6190, .0960), (0, 1.6180, .0980), (.009, 1.6190, .0960), (.0215, 1.6130, .0860)], 16), [.0036] * 16), .007, H); A(tube(curve([(-.0200, 1.6115, .0860), (0, 1.6060, .0960), (.0200, 1.6115, .0860)], 16), [.0044] * 16), .007, H)
    # lids: a thin shell over the ball, cut open like an almond; crease above, soft bag below
    b.both('add', lambda s: ell((s * EYE[0], EYE[1], EYE[2]), (ER + .0021,) * 3), .0100, H)
    b.both('add', lambda s: tube([(s * EYE[0] + s * u, EYE[1] + TILT * u + UP * max(0, 1 - ((u + .002) / HW) ** 2) ** .62 + .0006, EYE[2] + math.sqrt(max(0, (ER + .0010) ** 2 - u * u - (UP * max(0, 1 - (u / HW) ** 2) ** .62) ** 2)) - .0001) for u in np.linspace(-.0124, .0128, 15)], [.0009] * 15), .0032, H)
    b.both('cut', lambda s: ell((s * EYE[0], EYE[1], EYE[2]), (ER + .0002,) * 3), .0005)
    b.both('cut', lambda s: Shape(lambda x, y, z: np.maximum(np.maximum(lens(x, y, s)[0], np.abs((x - s * EYE[0])) - HW), EYE[2] + .002 - z), (s * EYE[0], EYE[1], EYE[2] + .012), .022), .0011)
    b.both('cut', lambda s: tube(curve([(s * .0180, 1.6985, .0985), (s * .0310, 1.7018, .1010), (s * .0460, 1.6975, .0900)], 10), [.0002] * 10), .0030)
    b.both('cut', lambda s: tube(curve([(s * .0170, 1.6810, .0980), (s * .0280, 1.6765, .0985), (s * .0420, 1.6780, .0900)], 10), [.0003] * 10), .0055)
    b.both('add', lambda s: ball((s * .0178, 1.6900, .0935), .0020), .0025, H)                                                       # the pink inner corner
    old = Body(); W0.head(old); b.ops += [('add', Shape(q[1].f, q[1].c, q[1].r), .006, H) for q in old.ops if q[0] == 'add' and abs(abs(q[1].c[0]) - .077) < 1e-6]        # ears
    # neck: slim, the cords only just there
    A(rc((0, 1.445, -.020), (0, 1.630, -.024), .0450, .0410), .022, 'neck'); A(tube([(0, 1.575, .012), (0, 1.535, .0210), (0, 1.466, .018)], (.0105, .0110, .0105), .006), .016, 'neck')
    b.both('add', lambda s: tube(curve([(s * .055, 1.648, -.022), (s * .045, 1.585, -.002), (s * .030, 1.520, .016), (s * .013, 1.464, .030)], 9), (.0080, .0082, .0082, .0080, .0076, .0070, .0062, .0054, .0046)), .018, 'neck')
    b.both('add', lambda s: tube([(s * .016, 1.610, -.050), (s * .034, 1.525, -.046), (s * .110, 1.458, -.032)], (.016, .021, .021), .02), .03, 'chest'); A(ell((0, 1.4600, .0200), (.030, .026, .020)), .024, 'neck')
    return b

FACE = face(); _smooth = lambda x, y, z: FACE.field(x, y, z)
def snap(p, body, off):
    """a point moved along the gradient of a body until it lies `off` above its surface"""
    p = np.array(p, float); pt = lambda q: float(body.field(*[np.float32([[[a]]]) for a in q])[0, 0, 0])
    for _ in range(6): g = np.array([pt(p + d) - pt(p - d) for d in np.eye(3) * .002]); g /= max(np.linalg.norm(g), 1e-9); p = p + g * (off - pt(p))
    return p
def rope(name, pts, body, off, n):
    """a line laid over a body: pulled straight, never closer than `off` (worked out once, then read from a file)"""
    f = os.path.join(os.environ['WORK'], name + '_line.npy')
    if os.path.exists(f) and os.path.getmtime(f) > os.path.getmtime(os.path.abspath(__file__)): return np.load(f)
    P = curve([snap(p, body, off) for p in pts], n)
    for k in range(26):
        if k < 25: P[1:-1] = P[1:-1] * .4 + (P[2:] + P[:-2]) * .3
        P = np.array([snap(p, body, off) if body.at(p[None])[0] < off or 0 < i < n - 1 and k == 25 and body.at(p[None])[0] > off + .010 else p for i, p in enumerate(P)])
    np.save(f, P); return P
def mask(x, y, z):
    """a pleated surgical mask: stretched from nose to chin, wire over the bridge, three folds"""
    a = np.abs(x); d = smin(smin(ell((0, 1.6240, .0630), (.0480, .0560, .0440)).f(x, y, z), ell((0, 1.6620, .0900), (.0165, .0220, .0245)).f(x, y, z), .030), _smooth(x, y, z) - .0022, .006)
    t = (1.6560 - y - 2.2 * a * a) / .0175; w = sstep(-.05, .15, t) * sstep(3.05, 2.85, t) * sstep(.056, .046, a); f = t - np.floor(t); d = d - (.0021 * (1 - f) * sstep(0, .06, f)) * w
    d = d - .0011 * bump(y, 1.6745 - 6.6 * a * a, .0016) * (a < .026) + .0009 * (fbm(x, y, z, 55, 3, 3.) - .5)                       # wire, small creases
    e = np.maximum(np.maximum(y - (1.6795 - 6.6 * a * a), 1.5590 + 2.5 * a * a - y), .0330 - z); d = d - .0007 * sstep(-.0060, -.0052, e); return smax(smax(d, e, .0012), -(_smooth(x, y, z) + .004), .001)
def cap(x, y, z):
    """a soft theatre cap pulled over tied-up hair: gathered into its band"""
    e = 1.7440 + .43 * (z - .085) + .004 * bump(np.abs(x), .074, .02) - y; u = np.arctan2(x, z + .015)
    p = .0016 * np.sin(u * 46 + 3 * fbm(x, y, z, 14, 2, 1.)) * sstep(-.012, -.020, e) * sstep(-.060, -.022, e) + .0034 * (fbm(x, y, z, 20, 3, 9.) - .5) * sstep(-.012, -.03, e) + .0015 * (ridge(x, y * .8, z, 30, 5., 2) - .6) * sstep(-.012, -.03, e)
    d = smin(ell((0, 1.7300, -.016), (.0835, .0920, .1005)).f(x, y, z), ell((0, 1.7360, -.082), (.0560, .0500, .0440)).f(x, y, z), .035); d = smin(d, _smooth(x, y, z) - .0026, .008)
    d = d - .0030 * sstep(-.012, -.034, e) + p; band = _smooth(x, y, z) - .0030; k = sstep(-.0125, -.0150, e); d = d * k + np.minimum(band, d + .004) * (1 - k); return smax(d, e, .0010)

BADGE = V(.088, 1.335, 0)
class Nurse(G.Walker):
    def __init__(s):
        t = Body(); W0.trunk(t); t.ops = [q for q in t.ops if q[3] != 'neck' and not (q[3] == 'chest' and q[1].c[1] > 1.52)]
        t.both('add', lambda q: ell((q * .064, 1.338, .066), (.060, .056, .050), rot(.1, q * .2, 0)), .035, 'chest'); t.ops = kinds.refit(t.ops, 'trunk'); l = Body(); W0.limbs(l); legs = lambda q: (q[3] or 'hand')[:4] in ('thig', 'shin', 'foot') or q[1].c[1] < .60
        t.ops += kinds.refit([q for q in l.ops if not legs(q)], 'arm') + kinds.refit([q for q in l.ops if legs(q)], 'leg'); W0.shoe(t); s.h = Body(); s.h.ops = t.ops + FACE.ops
        def glove(x, y, z, d): L = W0.along(x, y)[0]; return d - (.0012 * sstep(.4660, .4680, L) + .0014 * bump(L, .4690, .0022) + .0011 * sstep(.62, .47, L) * sstep(.475, .485, L) * (ridge(x, y, z, 70, 4., 2) - .5)) * (np.abs(x) > .25)
        for q in (1, -1): s.h.move(glove, W0.arm(q)[2](.58), .16)
        s.b, s.t, s.g, s.m, s.fx = Body(), Body(), Body(), Body(), Body(); s.gear = Body(); s.sh = Body(); W0.shoe(s.sh); s.sh.ops = [q for q in s.sh.ops if q[0] == 'add']; g = s.gear.add
        if KIND == 'captain': return outfit(s)
        s.kits = {'mask': Shape(mask, (0, 1.620, .070), .100), 'cap': Shape(cap, (0, 1.735, -.020), .150)}
        L = []
        for q in (1, -1):
            P = curve([snap((q * a, y, z), FACE, o) for a, y, z, o in ((.0560, 1.6560, .0370, .0012), (.0680, 1.6880, .0140, .0012), (.0730, 1.7060, -.0060, .0016), (.0760, 1.6880, -.0210, .0010), (.0690, 1.6560, -.0120, .0010), (.0600, 1.6200, .0120, .0010), (.0480, 1.5900, .0370, .0016))], 40); P = [snap(p, FACE, .0009) if 0 < i < 39 else p for i, p in enumerate(P)]; L.append(tube(P, [.0011] * 40))
            T = curve([(q * .006, 1.6700, -.1130), (q * .013, 1.6480, -.1130), (q * .012, 1.6220, -.1010), (q * .020, 1.5950, -.0930)], 9); L.append(tube(T, [.0019, .0021, .0022, .0022, .0022, .0022, .0022, .0020, .0016]))
        L.append(ball((0, 1.6720, -.1130), .0055)); s.kits['cord'] = L
        body = Body(); body.ops = list(s.h.ops); ST = rope('steth', [(.046, 1.268, .12), (.050, 1.330, .11), (.058, 1.400, .08), (.068, 1.470, .03), (.072, 1.500, -.02), (.052, 1.520, -.065), (0, 1.528, -.085), (-.052, 1.520, -.065), (-.072, 1.500, -.02), (-.068, 1.470, .03), (-.058, 1.400, .08), (-.052, 1.330, .11), (-.050, 1.255, .12)], body, .0125, 52); s.kits['steth'] = [tube(ST, [.0042] * 52)]
        n = norm(V(-.10, .05, 1)); c = ST[-1] + V(0, -.012, 0); R = axes(norm(np.cross(V(0, 1, 0), n)), norm(np.cross(n, np.cross(V(0, 1, 0), n))), n); s.kits['steel'] = [ell(c, (.0185, .0185, .0050), R), rc(ST[-1], c + V(0, .010, 0), .0050, .0058)]
        for q in (1, -1): a = ST[0]; e = a + V(q * .016, -.052, .004); s.kits['steel'] += [tube(curve([a, a + V(q * .010, -.022, .002), e], 8), [.0024] * 8)]; s.kits['cord'].append(ball(e + V(-q * .003, -.003, 0), .0052))
        b0 = snap((BADGE[0], BADGE[1], .10), body, .0125); s.bn = norm(V(.42, .02, 1)); s.bR = axes(norm(np.cross(V(0, 1, 0), s.bn)), norm(np.cross(s.bn, np.cross(V(0, 1, 0), s.bn))), s.bn); s.bc = b0; s.kits['badge'] = [box(b0, (.0165, .0250, .0012), .0010, s.bR)]; s.kits['steel'].append(box(b0 + V(0, .030, 0), (.0045, .0075, .0020), .0012, s.bR))
        for n_, q in s.kits.items():
            for sh in (q if isinstance(q, list) else [q]): g(sh, .0008, 'head' if sh.c[1] > 1.56 else 'chest')
    def layers(s, x, y, z):
        H = s.h.field(x, y, z); f9 = np.full(H.shape, 9., np.float32); g = s.gear.field(x, y, z); e = f9
        if y.max() > 1.66 and y.min() < 1.72: e = np.minimum.reduce([np.sqrt((x - q * EYE[0]) ** 2 + (y - EYE[1]) ** 2 + (z - EYE[2]) ** 2) - ER for q in (1, -1)])
        return [H, f9, f9, f9, e, np.broadcast_to(g, H.shape)]
    def field(s, x, y, z): return np.minimum.reduce(s.layers(x, y, z))
    def holes(s, x, y, z): f = np.full(np.broadcast_shapes(x.shape, y.shape, z.shape), 9., np.float32); return f, f, f
    def paint(s, P, N, at):
        x, y, z = P.T.astype(np.float32); n = len(P); lay = np.argmin(at(lambda *q: np.stack(s.layers(*q), -1), P), 1); ao = np.zeros(n, np.float32)
        for t, w in ((.002, .25), (.005, .25), (.012, .25), (.026, .25)): d = at(s.field, P + N * t); ao += w * np.clip((t - d) / t, 0, 1)
        ao = 1 - ao; cav = np.clip((at(s.field, P + N * .0012) - .0012) / .0012, -1, 1); F = lambda f, o=4, p=0.: fbm(x, y, z, f, o, p); a = np.abs(x)
        mx = lambda c, b, t: c + (np.asarray(b, np.float32) - c) * np.clip(np.asarray(t), 0, 1)[:, None]; T = lambda *c: np.tile(np.float32(c), (n, 1)); big, mid = F(9, 4, 3.), F(38, 3, 6.); pore = n3(x * 1500, y * 1500, z * 1500)
        # skin: warm brown, blood under it, tired round the eyes
        c = T(.430, .262, .178) * (.86 + .20 * mid + .12 * big)[:, None]; g = lambda c0, r: np.exp(-(((a - c0[0]) / r[0]) ** 2 + ((y - c0[1]) / r[1]) ** 2 + ((z - c0[2]) / r[2]) ** 2)); c = mx(c, (.480, .180, .125), .50 * g((.045, 1.655, .075), (.020, .018, .03)) + .4 * g((.078, 1.685, -.01), (.010, .03, .02)) + .35 * g((0, 1.664, .112), (.010, .010, .012)))
        c = mx(c, (.190, .090, .080), .62 * g((.030, 1.6785, .096), (.015, .0060, .02)) + .30 * g((.018, 1.690, .094), (.006, .009, .02))); c = mx(c, (.24, .125, .085), .5 * sstep(.62, .74, F(230, 2, 5.)) * g((.022, 1.665, .095), (.035, .016, .04)))          # shadows, freckles
        le = np.where(x > 0, 1, -1); L0, u, v = lens(x, y, le); front = z > .075; L0 = np.where(front, L0, 9.); rim = np.abs(L0); c = mx(c, (.30, .110, .090), sstep(.0022, .0004, rim) * .6 * (np.abs(u) < .0150)); lash = sstep(.0019, .0011, np.abs(L0 - .0006)) * (v > -.0004) * front * (np.abs(u) < .0146); c = mx(c, (.012, .008, .007), lash * .95); c = mx(c, (.07, .035, .028), sstep(.0010, .0003, np.abs(L0)) * (v < 0) * front * (np.abs(u) < .0138) * .6)
        wing = sstep(.0016, .0006, np.abs(v - .0011 - .34 * (u - .0125))) * (u > .0118) * (u < .0158) * front; c = mx(c, (.02, .012, .01), wing * .8 * (KIND == 'nurse'))
        t = np.clip((a - .0130) / .0385, 0, 1); by = 1.7100 + .0072 * np.sin(np.pi * np.clip(t * .82 + .08, 0, 1)) - .0050 * t; bw = .0036 * (1 - .72 * t ** 2) * sstep(-.02, .06, t); st = .5 + .5 * np.sin((a * (.55 + .5 * t) - (y - by) * (1.1 - .9 * t)) * 5200 + 5 * F(140, 2, 7.)); brow = sstep(1.12, .55, np.abs(y - by) / np.maximum(bw, 1e-5)) * (a > .0125) * (a < .0520) * (z > .05); c = mx(c, (.022, .013, .009), brow * (.50 + .48 * st))
        hl = (y > 1.640) * sstep(.036, .024, z + .10 * (y - 1.70) + .006 * (F(120, 2, 3.) - .5)) * sstep(-.002, .004, y - (1.672 + .55 * np.maximum(z + .012, 0) * 1.2 - .10 * np.maximum(-z - .03, 0))) * (a < .0745) ; hair_ = .5 + .5 * np.sin((y * .9 + z * .5) * 4200 + 7 * F(60, 2, 3.)); c = mx(c, np.float32([.018, .011, .008]), hl * (.62 + .36 * hair_))
        wr = ridge(x * .7, y * 1.5, z * .8, 90, 2., 2); rel = -.00007 * sstep(.62, .85, pore) - .00008 * sstep(.86, 1., wr) + .00022 * brow * st + .00030 * hl * hair_; rough = .47 + .12 * (F(190, 3, 1.) - .5) - .10 * g((0, 1.735, .09), (.03, .02, .03)) + .15 * brow
        c = mx(c, (.075, .055, .040), .30 * sstep(.56, .74, F(20, 4, 71.)) * sstep(1.75, 1.40, y))                                    # three nights of dust
        if KIND == 'captain':      # darker skin, grey at the temple, an old scar through the left brow
            c = c * np.float32([.50, .455, .43]); scar = np.exp(-((x - .0440 - .42 * (1.7100 - y)) / .0011) ** 2) * sstep(1.690, 1.697, y) * sstep(1.737, 1.729, y) * front; c = mx(c, (.300, .175, .125), scar * .8); rel = rel - .00025 * scar
        # nitrile gloves; clogs
        gl = (W0.along(x, y)[0] > .4668) & (a > .25) & (y > .5); gc = T(*((.028, .105, .230) if KIND == 'nurse' else (.050, .046, .034))) * (.75 + .45 * F(40, 3, 4.))[:, None]; gc = mx(gc, (.060, .015, .012), sstep(.56, .70, F(26, 4, 15.)) * .75); gc = mx(gc, (.16, .24, .33) if KIND == 'nurse' else (.12, .11, .09), sstep(.2, .7, cav) * .25); c[gl] = gc[gl]; rough = np.where(gl, .36 + .2 * F(60, 2, 2.), rough); rel = np.where(gl, .0003 * (ridge(x, y, z, 120, 6., 2) - .5), rel)
        lo = y < .135
        if lo.any(): k = np.zeros(n, bool); k[lo] = s.sh.at(P[lo]) < .0022; sc = T(*((.300, .300, .285) if KIND == 'nurse' else (.046, .034, .024))) * (.7 + .5 * F(30, 3, 2.))[:, None]; sc = mx(sc, (.050, .042, .030), sstep(.060, .008, y + .03 * (F(30, 3, 9.) - .5)) * .85 + sstep(-.1, -.5, cav) * .6); c[k] = sc[k]; rough = np.where(k, .55, rough); rel = np.where(k, 0, rel)
        # eyes: white, brown, awake
        k = lay == 4
        if k.any():
            d = (P[k] - np.stack([le[k] * EYE[0], np.full(k.sum(), EYE[1]), np.full(k.sum(), EYE[2])], 1)) / ER; gz = np.stack([-.05 * le[k], np.full(k.sum(), .0), np.ones(k.sum())], 1); gz /= np.linalg.norm(gz, axis=1, keepdims=True); ca = (d * gz).sum(1); X, Y, Z = P[k].T.astype(np.float32); m = lambda c_, b, t_: c_ + (np.asarray(b, np.float32) - c_) * np.clip(np.asarray(t_), 0, 1)[:, None]
            ec = np.tile(np.float32([.56, .52, .47]), (k.sum(), 1)); ec = m(ec, (.46, .13, .10), sstep(.88, .97, ridge(X, Y, Z, 150, 3., 3)) * sstep(.93, .75, ca) * .55 + sstep(.80, .55, ca) * .45); an = np.arctan2(d[:, 1], d[:, 0]); fi = .5 + .5 * np.sin(an * 37 + 5 * np.sin(an * 5)); ir = np.float32([.120, .052, .020]) * (.55 + .9 * fi)[:, None]; r_ = np.sqrt(np.maximum(1 - ca * ca, 0)); ir = m(ir, (.20, .10, .035), sstep(.26, .19, r_) * .5); ir = m(ir, (.012, .008, .006), sstep(.37, .455, r_) * .9)
            ec = m(ec, ir, sstep(.468, .445, r_)); ec = m(ec, (.004, .004, .004), sstep(.205, .185, r_)); ec *= (.42 + .58 * sstep(-.0002, -.0036, lens(X, Y, le[k])[0]))[:, None]; c[k] = ec; rough = np.where(k, .05, rough); rel = np.where(k, 0, rel)
        # what she wears
        k = lay == 5
        if k.any() and KIND == 'captain': c[k], rough[k], rel[k] = worn(s, P[k], cav[k])
        elif k.any():
            Q = P[k]; X, Y, Z = Q.T.astype(np.float32); names = list(s.kits); D = np.stack([np.minimum.reduce([q.f(X, Y, Z) for q in (s.kits[m_] if isinstance(s.kits[m_], list) else [s.kits[m_]])]) for m_ in names], 1); w = np.argmin(D, 1); C = np.zeros((k.sum(), 3), np.float32); R = np.full(k.sum(), .8, np.float32); E = np.zeros(k.sum(), np.float32); f = lambda q, o=3, p=0.: fbm(X, Y, Z, q, o, p); m = lambda c_, b, t_: c_ + (np.asarray(b, np.float32) - c_) * np.clip(np.asarray(t_), 0, 1)[:, None]; cv = cav[k]; aa = np.abs(X); wv = np.sin(X * 2600) * np.sin(Y * 2600)
            i = w == 0; q = np.tile(np.float32([.215, .345, .430]), (len(Q), 1)) * (.86 + .20 * f(24))[:, None]; e = np.maximum(np.maximum(Y - (1.6795 - 6.6 * aa * aa), 1.5590 + 2.5 * aa * aa - Y), .0330 - Z); q = m(q, (.40, .47, .51), sstep(-.0055, -.0045, e) * .7); q = m(q, (.10, .15, .19), sstep(-.05, -.5, cv) * .75); q = m(q, (.17, .145, .105), sstep(.50, .70, f(17, 4, 8.)) * .45 + .30 * np.exp(-(((X / .02) ** 2) + ((Y - 1.63) / .014) ** 2))); q = m(q, (.085, .012, .008), .9 * sstep(.735, .76, f(70, 2, 40.)) * sstep(.5, .6, f(13, 2, 3.))); C[i] = q[i]; R[i] = .86; E[i] = .00012 * wv[i] - .0002 * (np.sin(np.minimum(np.abs(e + .0052), .0030) * 1200) > .2)[i] * (np.abs(e + .0052) < .0012)[i]
            i = w == 1; e = 1.7440 + .43 * (Z - .085) + .004 * bump(aa, .074, .02) - Y; q = np.tile(np.float32([.030, .062, .125]), (len(Q), 1)) * (.75 + .5 * f(26, 3, 5.))[:, None]; th = np.arctan2(X, Z + .015); uu = th * .085 / .0115; vv = Y / .0115; odd = np.floor(vv) % 2; du = ((uu + odd * .5) % 1 - .5) * .0115; dv = (vv % 1 - .5) * .0115; h_ = n3(np.floor(uu + odd * .5) * 7.1 + 3, np.floor(vv) * 5.3 + 1, 0 * uu); an = np.arctan2(dv, du); fl = np.hypot(du, dv) / (.0027 + .0011 * np.cos(an * 5 + h_ * 6)); q = m(q, (.44, .40, .31), sstep(1.12, .88, fl) * .85); q = m(q, (.40, .22, .05), sstep(.42, .30, fl) * .9); q = m(q, np.float32([.040, .078, .150]), sstep(-.0135, -.0125, e) * .85); q = m(q, (.010, .016, .030), sstep(0, -.6, cv) * .55); q = m(q, (.10, .09, .07), sstep(.55, .72, f(12, 4, 31.)) * .30); C[i] = q[i]; R[i] = .88; E[i] = .00012 * wv[i] - .0003 * (np.abs(e + .0130) < .0006)[i]
            i = w == 2; q = np.tile(np.float32([.47, .47, .45]), (len(Q), 1)); q = np.where(((Z < -.05) & (Y > 1.55))[:, None], np.float32([.033, .066, .130]), q); q = np.where((Y < 1.4)[:, None], np.float32([.012, .012, .013]), q); C[i] = q[i]; R[i] = .7
            i = w == names.index('steth'); C[i] = (.105, .012, .022); R[i] = .30; i = w == names.index('steel'); C[i] = (.42, .42, .43); R[i] = .24
            i = w == names.index('badge')
            if i.any():
                q = (Q[i] - s.bc) @ s.bR; bu, bv = q[:, 0] / .0165, q[:, 1] / .0250; o = np.tile(np.float32([.60, .60, .58]), (i.sum(), 1)); o[bv > .52] = (.030, .110, .125); ph = (np.abs(bu + .42) < .40) & (np.abs(bv - .02) < .38); o[ph] = (.21, .25, .28); hd_ = ((bu + .42) / .17) ** 2 + ((bv - .10) / .17) ** 2 < 1; o[ph & hd_] = (.36, .22, .15); o[ph & ~hd_ & (((bu + .42) / .34) ** 2 + ((bv + .42) / .30) ** 2 < 1)] = (.04, .15, .16); o[ph & (((bu + .42) / .19) ** 2 + ((bv - .20) / .13) ** 2 < 1) & (bv > .18)] = (.02, .012, .01)
                for l_, w_ in ((.28, .75), (.12, .55), (-.04, .70), (-.20, .45), (-.62, .85), (-.76, .60)): o[(np.abs(bv - l_) < .035) & (bu > (.10 if l_ > -.5 else -.75)) & (bu < (.10 if l_ > -.5 else -.75) + w_ * (1 if l_ > -.5 else 1.6))] = (.06, .06, .07)
                C[i] = o; R[i] = .25
            c[k] = C; rough[k] = R; rel[k] = E
        c = c * (.34 + .66 * ao ** 1.2)[:, None]; return np.clip(c, 0, 1).astype(np.float32), np.clip(rough, .04, 1).astype(np.float32), np.asarray(rel, np.float32), lay, ao

# ------------------------------------------------------------------ Captain Mara Okoye: what a checkpoint commander wears
HC, HR = V(0, 1.717, -.012), rot(-.13, 0, 0)
def _helm(x, y, z): u, v, w = loc(HC, HR)(x, y, z); return u, v, w, (np.sqrt((u / .1130) ** 2 + (v / .1140) ** 2 + (w / .1320) ** 2 + 1e-9) - 1) * .1190
def scarf(x, y, z):
    """a dust scarf pulled up over the nose, its slack lying in folds round the neck"""
    a = np.abs(x); b = smin(smin(ell((0, 1.6220, .0610), (.0480, .0560, .0440)).f(x, y, z), ell((0, 1.6630, .0900), (.0170, .0220, .0250)).f(x, y, z), .030), _smooth(x, y, z) - .0030, .012)
    n_ = smin(rc((0, 1.480, -.010), (0, 1.560, -.006), .0740, .0650).f(x, y, z), b, .030); th = np.arctan2(x, z + .02); w = sstep(1.600, 1.560, y)
    f = np.sin((y * 1. + .020 * np.sin(th * 1.3 + .6) + .010 * fbm(x, y, z, 12, 3, 4.)) * 330); d = n_ - (.0012 + .0026 * w) * (.5 + .5 * f) * sstep(1.655, 1.60, y) - .0026 * (ridge(x * 1.4, y * .8, z, 34, 7., 2) - .5) * sstep(1.690, 1.640, y)
    e = np.maximum(y - (1.6800 - 6.6 * np.minimum(a, .042) ** 2 - .050 * sstep(.020, -.060, z)), 1.455 - y); return smax(smax(d - .0008 * bump(e, -.0045, .0016), e, .0022), -(_smooth(x, y, z) + .004), .001)
def memo(body):
    """many pieces of kit ask for the same body at the same points: work it out once per block"""
    import threading; last = threading.local(); f = body.field
    def g(x, y, z):
        k = getattr(last, 'k', None)
        if k is None or k[0] is not x or k[1] is not y or k[2] is not z: last.k = k = (x, y, z); last.d = f(x, y, z)
        return last.d
    body.field = g; return body
def outfit(s):
    tr = Body(); tr.ops = [q for q in s.h.ops if (q[3] or 'chest') in ('chest', 'spine', 'hips', 'neck') and abs(q[1].c[0]) < .16 and q[1].c[1] > .80]; memo(tr); memo(s.h); memo(FACE); T_ = lambda x, y, z: tr.field(x, y, z); H_ = lambda x, y, z: s.h.field(x, y, z); S = {}; bn = {}
    legs_ = Body(); legs_.ops = [q for q in s.h.ops if (q[3] or '')[:5] in ('thigh', 'hips')]
    def put(name, sh, bone): S.setdefault(name, []).append(sh); bn.setdefault(name, []).append(bone)
    def shell(x, y, z):        # combat helmet under a cloth cover, high over the ears
        u, v, w, d = _helm(x, y, z); edge = -(v + .010 + .034 * sstep(.05, -.05, w) * sstep(.02, .09, np.abs(u) + np.maximum(-w, 0))); brow = np.minimum(w - .045, .016 - v); op = np.maximum(edge, brow); wr = .0016 * (ridge(x, y, z, 26, 8., 3) - .5) * sstep(-.004, -.02, op); return np.minimum(smax(np.maximum(d - wr, -(d + .0080)), op, .003), np.sqrt((d + .002) ** 2 + op ** 2) - .0044)
    put('cover', Shape(shell, HC, .165), 'head')
    def lens_(x, y, z): u, v, w, d = _helm(x, y, z); q = np.sqrt(np.maximum(np.abs(u) - .050, 0) ** 2 + np.maximum(np.abs(v - .062 + .9 * u * u) - .012, 0) ** 2) - .012; return q, d, w
    def gog(k, t):
        def f(x, y, z): q, d, w = lens_(x, y, z); return smax(smax(d - t, q - k, .003), .02 - w, .002)
        return f
    put('frame', Shape(gog(.0040, .0150), (0, 1.79, .10), .11), 'head'); put('glass', Shape(gog(-.0020, .0175), (0, 1.79, .10), .11), 'head')
    def band(x, y, z): u, v, w, d = _helm(x, y, z); return smax(np.abs(d - .0015) - .0022, np.maximum(np.abs(v - .060 + .25 * np.maximum(-w, 0)) - .0095, np.minimum(.062 - np.abs(u), w - .02) * 1.), .0015)
    put('web', Shape(band, HC, .165), 'head')
    def rail(x, y, z): u, v, w, d = _helm(x, y, z); return smax(d - .0085, np.sqrt(np.maximum(np.abs(w + .012) - .040, 0) ** 2 + np.maximum(np.abs(v - .012) - .004, 0) ** 2) - .007, .002) + .0016 * bump((w + .012) % .014, .007, .0022)
    put('poly', Shape(rail, HC, .165), 'head'); sc_ = Shape(scarf, (0, 1.57, .01), .150); put('scarf', sc_, 'neck')
    fb = Body(); fb.ops = FACE.ops + [('add', sc_, .0008, 'neck')]
    for q in (1, -1): P = curve([snap((q * a, y, z), fb, .0016) for a, y, z in ((.078, 1.712, .020), (.071, 1.668, .024), (.058, 1.622, .034), (.036, 1.590, .058), (.016, 1.578, .074), (0, 1.574, .080))], 24); put('web', tube([snap(p, fb, .0018) for p in P], [.0038] * 24), 'head')
    # the plate carrier lies on her shape: a wide belt round the ribs, a thick plate in front and behind, straps over the shoulders
    def vest(x, y, z):
        d = T_(x, y, z); a = np.abs(x); cb = smax(d - .0220, np.abs(y - 1.180) - .066, .006) - .0009 * bump((y - 1.114) % .0330, .0165, .0100) * (a > .10); w = .1250 - .030 * sstep(1.33, 1.43, y)
        rg = np.sqrt(np.maximum(a - w + .022, 0) ** 2 + np.maximum(np.abs(y - 1.268) - .140, 0) ** 2) - .022; row = ((y - 1.120) / .0270) % 1; m = .0014 * sstep(.24, .30, row) * sstep(.76, .70, row) * (1 - .6 * bump((a + .5 * 0) % .038, 0, .0022)) * sstep(1.335, 1.330, y)
        pl = smax(d - .0400 - m, rg, .0120); st = smax(d - .0250, np.maximum(np.abs(a - .084) - .0230, 1.380 - y), .0060); return np.minimum(smin(pl, st, .010), smin(cb, pl, .004))
    vs = Shape(vest, (0, 1.27, 0), .285); put('vest', vs, 'chest'); vb = Body(); vb.ops = tr.ops + [('add', vs, .0008, 'chest')]
    def on(p, b, off): p = snap(p, b, off); g = np.array([float(b.at((p + d)[None])[0] - b.at((p - d)[None])[0]) for d in np.eye(3) * .010]); n = norm(V(g[0], 0, g[2])); return p, axes(norm(np.cross(V(0, 1, 0), n)), V(0, 1, 0), n)
    for x in (-.072, 0., .072): p, R = on((x, 1.168, .24), vb, .0120); put('pouch', box(p, (.0315, .0520, .0150), .0060, R), 'chest'); put('pouch', box(p + R @ V(0, .038, .0120), (.0325, .0180, .0060), .0035, R), 'chest'); put('mag', box(p + V(0, .058, 0), (.0250, .0120, .0095), .003, R), 'chest')
    p, R = on((.100, 1.345, .24), vb, .0110); put('poly', box(p, (.0210, .0440, .0135), .0045, R), 'chest'); put('poly', tube([p + V(.012, .040, 0), p + V(.018, .115, -.004), p + V(.030, .215, -.030)], (.0042, .0030, .0022)), 'chest'); put('poly', tube(curve([p + V(-.012, .040, .006), p + V(-.030, .075, 0), p + V(-.040, .060, .004), p + V(-.044, .020, .006)], 14), [.0026] * 14), 'chest')
    p, R = on((0, 1.375, .24), vb, .0030); put('patch', box(p, (.0200, .0165, .0026), .0016, R), 'chest'); [put('bar', box(p + R @ V(u, 0, .0030), (.0032, .0110, .0014), .0008, R), 'chest') for u in (-.0075, .0075)]; p, R = on((-.082, 1.372, .24), vb, .0025); put('tape', box(p, (.0330, .0095, .0020), .0012, R), 'chest')
    # field dressing round the waist, belt, holster, knee pads, boots
    def wrap(x, y, z): th = np.arctan2(x, z); h = y - 1.062 - .010 * np.sin(th + .5); return smax(T_(x, y, z) - .0170 - .0016 * (.5 + .5 * np.sin(h * 520 + 2.2 * np.sin(th * 2))) - .0060 * np.exp(-((x - .105) / .035) ** 2 - ((z - .07) / .05) ** 2), np.abs(h) - .0340 - .003 * np.sin(th * 3), .004)
    put('gauze', Shape(wrap, (0, 1.06, 0), .23), 'spine'); put('web', Shape(lambda x, y, z: smax(T_(x, y, z) - .0210, np.abs(y - .990) - .0200, .003), (0, .99, 0), .23), 'hips')
    p, R = on((.03, .990, .24), tr, .0235); put('poly', box(p, (.0200, .0230, .0050), .002, R), 'hips')
    for u, v in ((-.10, .12), (-.14, -.10), (.12, -.11)): p, R = on((u, .985, v), tr, .0300); put('pouch', box(p, (.0270, .0360, .0150), .006, R), 'hips')
    p, R = on((-.190, .800, .006), legs_, .0240); put('poly', box(p, (.0330, .0720, .0120), .0070, R), 'thighR'); put('poly', box(p + V(0, .088, 0) + R @ V(.010, 0, 0), (.0140, .0340, .0110), .005, R @ rot(0, 0, .22)), 'thighR')
    for y0 in (.765, .835): put('web', Shape(lambda x, y, z, y0=y0: np.maximum(smax(H_(x, y, z) - .0175, np.abs(y - y0) - .0100, .002), x + .030), (-.11, y0, 0), .13), 'thighR')
    for q in (1, -1):
        b_ = 'LR'[q < 0]; side = lambda x, q=q: .004 - x * q
        put('pad', Shape(lambda x, y, z, q=q, side=side: smax(H_(x, y, z) - .0210 - .0050 * bump(y, .528, .030) * bump(x, q * .112, .028), np.sqrt(((x - q * .112) / .056) ** 2 + ((y - .528) / .074) ** 2) * .060 - .060 + .060 * np.maximum(.012 - z, 0) * 20, .004), (q * .112, .528, .05), .11), 'shin' + b_)
        for y0 in (.492, .566): put('web', Shape(lambda x, y, z, y0=y0, side=side: np.maximum(smax(H_(x, y, z) - .0155, np.abs(y - y0) - .0085, .002), side(x)), (q * .112, y0, 0), .11), 'shin' + b_)
        put('boot', Shape(lambda x, y, z, q=q, side=side: np.maximum(smax(H_(x, y, z) - .0125 - .0030 * bump(y, .236, .006) - .0016 * bump(np.abs(x - q * .115), .012, .0026) * (z > 0) - .0014 * bump((y - .1) % .019, .0095, .0030) * (z > 0) * (np.abs(x - q * .115) < .014), np.maximum(y - .242, .116 - y), .009), side(x)), (q * .114, .175, -.01), .105), 'shin' + b_)
    s.kits, s.kb = S, bn
    for n_ in S:
        for sh, b_ in zip(S[n_], bn[n_]): s.gear.add(sh, .0006, b_)
CLOTHY = {'cover': ((.088, .092, .052), .90), 'web': ((.070, .064, .042), .82), 'vest': ((.060, .062, .040), .88), 'pouch': ((.066, .066, .043), .88), 'mag': ((.014, .014, .015), .42), 'poly': ((.016, .016, .017), .46), 'frame': ((.020, .020, .020), .55), 'glass': ((.010, .009, .007), .10), 'scarf': ((.205, .165, .105), .92), 'patch': ((.050, .052, .034), .88), 'bar': ((.42, .40, .34), .30), 'tape': ((.085, .082, .055), .88), 'gauze': ((.50, .46, .37), .92), 'pad': ((.030, .031, .027), .58), 'boot': ((.046, .034, .024), .56)}
def worn(s, Q, cv):
    X, Y, Z = Q.T.astype(np.float32); names = list(s.kits); D = np.stack([np.minimum.reduce([q.f(X, Y, Z) for q in s.kits[m]]) for m in names], 1); w = np.argmin(D, 1); n = len(Q); f = lambda q, o=3, p=0.: fbm(X, Y, Z, q, o, p); m = lambda c_, b, t_: c_ + (np.asarray(b, np.float32) - c_) * np.clip(np.asarray(t_), 0, 1)[:, None]
    col = np.float32([CLOTHY[q][0] for q in names])[w] * (.72 + .50 * f(24, 3, 5.))[:, None]; R = np.float32([CLOTHY[q][1] for q in names])[w]; wv = np.sin(X * 2400) * np.sin(Y * 2400) * .5 + np.sin(Z * 2400) * np.sin(Y * 2400) * .5; soft = R > .8; E = np.where(soft, .00011 * wv, 0).astype(np.float32); is_ = lambda q: w == names.index(q)
    camo = is_('cover'); c1, c2 = f(9, 3, 41.) + .10 * (f(40, 2, 5.) - .5), f(11, 3, 83.) + .10 * (f(44, 2, 9.) - .5); col = m(col, (.066, .044, .025), camo * sstep(.535, .550, c1)); col = m(col, (.024, .029, .019), camo * sstep(.575, .590, c2))
    t = is_('tape'); col = m(col, (.012, .012, .010), t * (np.abs(Y - 1.372) < .0052) * (np.abs((X + .082)) < .024) * (((X * 210) % 1 > .22) & (np.sin(X * 2900 + 1.3 * np.sin(Y * 1100)) > -.35)))      # OKOYE, too small to read
    col = m(col, np.float32(col.mean(0)) * 1.9, np.clip(sstep(.25, .8, cv), 0, 1) * np.where(soft, .35, .18)); col = m(col, (.010, .009, .007), sstep(-.05, -.6, cv) * .6); col = m(col, (.115, .092, .062), (sstep(.52, .74, f(13, 4, 31.)) * .34 + sstep(.45, .05, Y) * .40) * ~is_('glass'))      # dried mud and dust
    g = is_('gauze'); bl = np.exp(-(((X - .112) / .046) ** 2 + ((Y - 1.055) / .030) ** 2 + ((Z - .07) / .065) ** 2)) * 1.25 + .5 * (f(22, 4, 12.) - .5); col = m(col, (.150, .020, .012), g * sstep(.30, .46, bl)); col = m(col, (.055, .005, .004), g * sstep(.52, .80, bl)); R = np.where(g & (bl > .6), .45, R)
    sp = sstep(.735, .76, f(66, 2, 40.)) * np.exp(-(((X - .09) / .14) ** 2 + ((Y - 1.12) / .17) ** 2)); col = m(col, (.060, .006, .005), sp * .9); return col, R + .06 * (f(60, 2, 2.) - .5), E

class NurseHead(Nurse): lo, hi = G.Head.lo, G.Head.hi

def hair():
    """what has slipped out from under the cap: wisps at the temples and the nape"""
    if KIND == 'captain': return []      # cut short, all of it under the helmet
    r = np.random.RandomState(12); out = []; pt = lambda p: float(FACE.field(*[np.float32([[[q]]]) for q in p])[0, 0, 0])
    for i in range(66):
        s = 1 if r.rand() < .5 else -1; nape = i > 50
        p = snap((s * r.uniform(.004, .046), r.uniform(1.655, 1.668), -.085) if nape else (s * .068, r.uniform(1.716, 1.728), r.uniform(.026, .046)), FACE, .0016); L = r.uniform(.022, .040) if nape else r.uniform(.035, .085); v = V(s * .1, -1, -.35 if nape else r.uniform(-.42, .02)); bend = V(0, 0, r.uniform(-.05, .05)); P = [p]
        for j in range(11):
            v = norm(v + r.normal(0, .022, 3) + bend + V(0, -.03, 0)); q = P[-1] + v * L / 11; e = pt(q); q = snap(q, FACE, .0014) if e < .0014 else snap(q, FACE, .0045) if e > .0045 else q; P.append(q)
        out.append((np.array(P), r.uniform(.00028, .00045)))
    return out

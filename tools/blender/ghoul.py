"""The walker, second design: built in layers (bone, teeth, flesh, skin), then torn open. Every layer is a signed
distance field; the visible surface is the nearest layer, and which one it is decides how it is painted."""
import numpy as np, math, sys
from sdf import *
import kinds, functools
from kinds import K, KIND

EYE = V(.0318, 1.6915, .0868); ER = .0128; FC = K['face']; EYES = [V(s * EYE[0], EYE[1], EYE[2]) for s in FC['eyes']]; WHITE = KIND in ('screamer', 'drowned'); SEAWORN = KIND == 'drowned'
_r = np.random.RandomState(9); LAT = _r.rand(64, 64, 64).astype(np.float32)
def n3(x, y, z):
    """tiling value noise, 0..1 (the same kind the game's shader uses)"""
    i = [np.floor(q) for q in (x, y, z)]; f = [q - a for q, a in zip((x, y, z), i)]; f = [q * q * (3 - 2 * q) for q in f]; i = [a.astype(np.int32) & 63 for a in i]; j = [(a + 1) & 63 for a in i]
    m = lambda a, b, t: a + (b - a) * t
    c = lambda a, b: m(LAT[a, b, i[2]], LAT[a, b, j[2]], f[2])
    return m(m(c(i[0], i[1]), c(i[0], j[1]), f[1]), m(c(j[0], i[1]), c(j[0], j[1]), f[1]), f[0])
def fbm(x, y, z, f, o=4, p=0.):
    s = 0; a = .5; t = 0
    for k in range(o): s = s + a * n3(x * f + p + 7 * k, y * f + 3 * p + 1.7 * k, z * f - p + 5 * k); t += a; a *= .5; f *= 2.03
    return s / t
def ridge(x, y, z, f, p=0., o=2): return 1 - np.abs(fbm(x, y, z, f, o, p) * 2 - 1)

# ---- the jaw hangs open and to one side
JA, JO = FC['jaw'], V(0, 1.668, .004); JD = (JA - .235) * .085          # JD: how much further than the walker's the chin has dropped
JT = rot(0, 0, .035) @ rot(0, -.045, 0); JR = rot(JA, 0, 0) @ JT; J0 = rot(.235, 0, 0) @ JT
def more(p): return JR @ (J0.T @ (np.asarray(p, float) - JO)) + JO          # a point made for the walker's jaw, carried along by this one
def J(p): return JR @ (np.asarray(p, float) - JO) + JO
def jaw(x, y, z): q = np.stack([x - JO[0], y - JO[1], z - JO[2]]); return tuple(np.tensordot(JR.T, q, 1) + JO.reshape(3, *[1] * (q.ndim - 1)))       # world -> closed-jaw space
def jawed(sh): return Shape(lambda x, y, z: sh.f(*jaw(x, y, z)), J(sh.c), sh.r)

def arch(up, n=14):
    """tooth centres on the dental arch: (point, facing angle, index from the middle)"""
    out = []
    for i in range(n):
        t = (i - (n - 1) / 2) / ((n - 1) / 2); a = t * 1.30; w, l = (.0262, .040) if up else (.0245, .038); out.append((V(w * math.sin(a) * (1 + .06 * abs(t)), 1.6235 if up else 1.6075, .0995 - (.0 if up else .003) - l * (1 - math.cos(a)) ** .9), a * .92, abs(i - (n - 1) / 2)))
    return out

def bone():
    b = Body(); A = b.add
    A(ell((0, 1.726, -.014), (.0690, .0790, .0880)), .01, 'head'); A(ell((0, 1.735, .028), (.0565, .0600, .0610)), .03, 'head'); A(ell((0, 1.680, -.040), (.052, .048, .046)), .03, 'head')
    b.both('add', lambda s: tube(curve([(s * .004, 1.7060, .0930), (s * .024, 1.7125, .0935), (s * .043, 1.7100, .0810), (s * .0545, 1.6960, .0620)], 10), (.0070, .0072, .0074, .0072, .0068, .0064, .0060, .0056, .0054, .0052)), .012, 'head')
    b.both('add', lambda s: tube(curve([(s * .030, 1.6640, .0830), (s * .046, 1.6640, .0730), (s * .060, 1.6700, .0520), (s * .0690, 1.6765, .0250), (s * .0690, 1.6810, -.002)], 12), np.linspace(.0085, .0042, 12)), .010, 'head')
    b.both('add', lambda s: rc((s * .0545, 1.6960, .0620), (s * .0520, 1.6700, .0680), .0050, .0065), .008, 'head')
    A(ell((0, 1.6500, .0660), (.0295, .0270, .0330)), .012, 'head'); A(rc((0, 1.704, .0915), (0, 1.684, .1010), .0066, .0044), .010, 'head')                # maxilla, nose bone
    b.both('cut', lambda s: ell((s * .0325, 1.6905, .0980), (.0178, .0155, .0300), rot(0, s * .22, s * .10)), .006)
    b.both('cut', lambda s: ell((s * .0640, 1.6960, .0400), (.0100, .0260, .0230)), .012)                                                                       # temples behind the arch
    A(rc((0, 1.6900, .0400), (0, 1.6500, .0400), .022, .022), .01, 'head'); b.cut(ell((0, 1.6610, .1080), (.0098, .0160, .0200)), .005); A(box((0, 1.6600, .0900), (.0008, .015, .014), .0006), .002, 'head')
    A(tube([p - V(0, -.0095, .0035) for p, _, _ in arch(1)], [.0052] * 14), .006, 'head')
    j = lambda s, k, bn='jaw': b.ops.append(('add', jawed(s), k, bn))
    for s in (1, -1):
        j(tube(curve([(s * .0630, 1.6680, .0040), (s * .0570, 1.6350, .0040), (s * .0535, 1.6060, .0100), (s * .0400, 1.5890, .0480), (s * .0150, 1.5790, .0830)], 14), np.interp(np.linspace(0, 1, 14), (0, .3, .5, 1), (.0050, .0062, .0078, .0085))), .008)
        j(ell((s * .0560, 1.6250, .0120), (.0035, .0230, .0130), rot(-.2, 0, s * .12)), .008)
    j(ell((0, 1.5790, .0860), (.0170, .0100, .0085)), .010); j(tube([p + V(0, -.0100, -.0035) for p, _, _ in arch(0)], [.0050] * 14), .006)
    b.move(lambda x, y, z, d: d + .0005 * (fbm(x, y, z, 160, 3) - .5) + .0009 * sstep(.90, .985, ridge(x, y, z, 26, 4., 3)), (0, 1.69, 0), .16)                 # cracks and pits
    return b

def teeth():
    b = Body(); r = np.random.RandomState(21); SZ = [(.0045, .0088), (.0037, .0078), (.0041, .0100), (.0038, .0070), (.0040, .0058), (.0050, .0052), (.0050, .0048)]; LZ = [(.0030, .0074), (.0032, .0074), (.0037, .0092), (.0036, .0060), (.0038, .0056), (.0050, .0050), (.0050, .0046)]
    for up in (1, 0):
        for i, (p, a, k) in enumerate(arch(up)):
            q = r.rand(6)
            if i in ((4,) if up else (8, 3)): continue                                   # knocked out
            w, h = (SZ if up else LZ)[int(k)]; h *= .92 + .2 * q[0]; chip = q[1] * .35 if q[2] > .55 else 0; s = -1 if up else 1; R = rot((q[3] - .5) * .24 + (.10 if up else -.10), a, (q[4] - .5) * .30)
            L = loc(p, R); d = .0034 if k < 3 else .0050
            def f(x, y, z, L=L, w=w, h=h, s=s, chip=chip, d=d, sl=(q[5] - .5) * .8):
                u, v, t = L(x, y, z); v = v * s; g = np.clip((v + h) / (2 * h), 0, 1); W = w * (.70 + .30 * sstep(0, .55, g)); D = d * (1.05 - .55 * sstep(.2, 1, g)); e = np.sqrt((u / W) ** 2 * .5 + np.abs(u / W) ** 4 * .5 + (t / D) ** 2)
                side = (e - 1) * min(w, d) * .9; top = v - h * (1 - chip) + sl * u + .0006 * np.sin(u * 2600 + 1) * (chip > 0); return smax(smax(side, top, .0016), -(v + h * 1.6), .001)
            sh = Shape(f, p, h * 2.2); b.ops.append(('add', sh if up else jawed(sh), .0003, 'head' if up else 'jaw'))
    return b

def gums():
    b = Body()
    for up in (1, 0):
        q = arch(up); T = tube([p + V(0, .0068 if up else -.0068, -.0016) for p, _, _ in q], [.0043] * 14); f = lambda x, y, z, T=T: T.f(x, y, z)
        b.ops.append(('add', T if up else jawed(T), .003, None))
        for (p, a, k) in q:
            e = ell(p + V(0, .0052 if up else -.0052, .0010) , (.0034, .0040, .0036), rot(0, a, 0)); b.ops.append(('add', e if up else jawed(e), .0025, None))
    t = ell((.003, 1.5985, .064), (.0160, .0060, .031), rot(.10, .10, .10)); b.ops.append(('add', jawed(t), .004, None)); return b

def muscle():
    b = Body(); A = b.add
    b.both('add', lambda s: ell((s * .0555, 1.6400, .0300), (.0070, .0330, .0175), rot(-.42, 0, s * .16)), .008, 'jaw')                                          # masseter
    b.both('add', lambda s: ell((s * .0610, 1.7080, .0240), (.0080, .0330, .0300), rot(0, 0, s * .16)), .010, 'head')                                         # temporalis
    b.both('add', lambda s: tube(curve([(s * .049, 1.6640, .0700), (s * .040, 1.6420, .0800), (s * .031, 1.6170, .0860)], 8), [.0036] * 8), .004, 'head'); b.both('add', lambda s: ell((s * .0400, 1.6180, .0580), (.0050, .0260, .0240), rot(0, s * .55, 0)), .008, 'jaw')
    return b

def hide():
    """the skin as if it were whole: shrunk tight over the skull"""
    b = Body(); bn = bone(); infl = lambda sh, d: Shape(lambda x, y, z: sh.f(x, y, z) - d, sh.c, sh.r + d)
    for op, sh, k, tag in bn.ops:
        if op == 'add': b.ops.append(('add', infl(sh, .0034 if tag == 'head' else .0040), max(k * 1.45, .0155), tag))
        elif op == 'cut' and sh.r > .024 and abs(sh.c[0]) > .02: b.ops.append(('cut', infl(sh, -.0046), .012, None))
    A = b.add
    for op, sh, k, tag in muscle().ops: b.ops.append(('add', infl(sh, .0010), .024, tag))
    b.both('cut', lambda s: ell((s * .0560, 1.6440, .0590), (.0105, .0200, .0200), rot(0, s * .75, s * .25)), .016); b.both('cut', lambda s: ell((s * .0690, 1.6990, .0420), (.0080, .0230, .0200)), .014)   # starved hollows
    # what is left of the nose
    A(tube(curve([(0, 1.6900, .1000), (0, 1.6780, .1075), (0, 1.6660, .1125)], 7), (.0062, .0060, .0062, .0066, .0070, .0072, .0072)), .010, 'head'); A(ell((-.0085, 1.6590, .1080), (.0062, .0070, .0085), rot(0, -.25, 0)), .006, 'head'); A(ell((.0085, 1.6600, .1060), (.0050, .0058, .0070), rot(0, .25, 0)), .006, 'head')
    # lids pulled back from the living eye, slack round the empty one
    for s in FC['eyes']:
        A(tube([(s * (.0318 + .0150 * math.cos(a)), 1.6920 + (.0088 if math.sin(a) > 0 else .0098) * math.sin(a), .0965 - .0055 * math.cos(a) - .0010 * abs(math.sin(a))) for a in np.linspace(0, 2 * math.pi, 25)], [.0021] * 25), .0045, 'head'); A(ell((s * EYE[0], EYE[1], EYE[2]), (ER + .0026,) * 3), .006, 'head'); A(tube(curve([(s * .010, 1.7035, .1000), (s * .026, 1.7075, .1010), (s * .044, 1.7020, .0900)], 8), [.0034] * 8), .006, 'head')
    for s in FC['holes']: A(tube([(s * (.032 - .0170 * math.cos(a)), 1.6905 + .0130 * math.sin(a), .0960 + .0060 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 25)], [.0026] * 25), .006, 'head')
    # shrivelled lips, drawn away from the teeth
    up = curve([(-.0300, 1.6060, .0800), (-.0240, 1.6290, .0935), (-.0100, 1.6385, .1015), (0, 1.6370, .1035), (.0100, 1.6380, .1015), (.0230, 1.6260, .0940), (.0300, 1.6040, .0800)], 22); lo = curve([(-.0300, 1.6060 - JD * .5, .0800)] + [tuple(more(p)) for p in ((-.0225, 1.5760, .0800), (-.0090, 1.5640, .0835), (.002, 1.5630, .0845), (.0110, 1.5650, .0830), (.0240, 1.5780, .0790))] + [(.0300, 1.6040 - JD * .5, .0800)], 22)
    A(tube(up, [.0033] * 22), .008, 'head'); A(tube(lo, [.0036] * 22), .009, 'jaw')
    from walker import head as old                                                       # the ears were good
    o = Body(); old(o); ears = [q for q in o.ops if q[0] == 'add' and abs(abs(q[1].c[0]) - .077) < 1e-6]; b.ops += [('add', Shape(q[1].f, q[1].c, q[1].r), .006, 'head') for q in ears]
    # neck: windpipe, cords, hollow sides
    A(rc((0, 1.440, -.022), (0, 1.640, -.030), .047, .040), .02, 'neck'); A(tube([(0, 1.585, .010), (0, 1.545, .0245), (0, 1.466, .020)], (.0115, .0120, .0110), .006), .008, 'neck'); A(ell((0, 1.550, .0345), (.0080, .0110, .0075)), .006, 'neck')
    b.both('add', lambda s: tube(curve([(s * .060, 1.648, -.020), (s * .050, 1.585, .002), (s * .032, 1.520, .022), (s * .013, 1.462, .032)], 9), (.0085, .0088, .0090, .0086, .0080, .0072, .0064, .0056, .0050)), .008, 'neck')
    b.both('add', lambda s: tube([(s * .020, 1.625, -.055), (s * .045, 1.535, -.052), (s * .125, 1.470, -.034)], (.018, .027, .022), .02), .02, 'chest'); b.both('add', lambda s: tube([(s * .030, 1.440, -.018), (s * .165, 1.443, -.012)], (.050, .047)), .03, 'chest')
    b.both('add', lambda s: rc((s * .010, 1.600, .030), (s * .022, 1.530, .012), .0040, .0050), .006, 'neck'); A(ell((0, 1.395, -.014), (.142, .082, .080)), .03, 'chest')
    b.both('add', lambda s: tube(curve([(s * .014, 1.4555, .0385), (s * .062, 1.4630, .0435), (s * .115, 1.4700, .0260), (s * .165, 1.4690, -.0050)], 9), [.0078] * 9), .008, 'chest'); b.both('cut', lambda s: ell((s * .072, 1.4900, .0160), (.036, .0150, .0190), rot(0, s * .3, -s * .1)), .014); A(ell((0, 1.4680, .0390), (.0150, .0190, .0125)), .008, 'chest')          # the pit of the throat, shallow
    return b

# ---- wounds: < 0 inside, ragged
WILD = {'walker': 0., 'runner': .050, 'crawler': .026, 'boss': .040, 'brute': .024}.get(KIND, .014)          # how far a wound's edge wanders from its plain shape
def rag(x, y, z, d, f=95, a=.0050):
    if WILD and float(d.min()) < WILD: d = d + WILD * (fbm(x, y, z, 17, 3, 23.) - .5) * 1.6 * sstep(1.72, 1.44, y) + .0045 * (fbm(x, y, z, 42, 2, 61.) - .5) * 2
    return d + a * (fbm(x, y, z, f, 3, 11.) - .5) * 2 + .0012 * (n3(x * 520, y * 520, z * 520) - .5)
CHEEK = ell((.0420, 1.6100, .0640), (.0230, .0260, .0330), rot(.35, .55, 0)); CHEEK_IN = ell((.0420, 1.6060, .0660), (.0220, .0165, .0240), rot(.42, .55, 0))
SCALP = ell((-.0360, 1.7780, .0400), (.0350, .0300, .0400), rot(.2, 0, .5)); SCALP_IN = ell((-.0370, 1.7800, .0380), (.0270, .0280, .0290), rot(.2, 0, .5))
SOCKET = ell((-.0330, 1.6900, .1000), (.0165, .0125, .0330), rot(0, -.22, 0)); NOSE = ell((.0040, 1.6590, .1170), (.0115, .0145, .0150), rot(.2, 0, .30)); NOSE_IN = ell((.0015, 1.6605, .1080), (.0098, .0150, .0260))
BITE = ell((-.0560, 1.5300, .0120), (.0290, .0330, .0270), rot(0, 0, -.35)); BROW = ell((.0300, 1.7290, .0960), (.0045, .0230, .0110), rot(0, .3, -.45)); CHIN = ell((-.0230, 1.5640, .0760), (.0140, .0110, .0120))
MOUTH = [ell((0, 1.6060 - JD * .5, .0900), (.0240, .0245 + JD * .5, .0300)), ell((0, 1.6050 - JD * .4, .0560), (.0330, .0200 + JD * .4, .0420), rot(.12, 0, 0))]
SOCKETS = [ell((s * .0330, 1.6900, .1000), (.0165, .0125, .0330), rot(0, s * .22, 0)) for s in FC['holes']]
_none = lambda x, y, z: np.full(np.broadcast_shapes(np.shape(x), np.shape(y), np.shape(z)), 9., np.float32)
def lowtooth(P):
    """is this tooth in the lower jaw? (nearest dental arch)"""
    a, b = (np.array([J(p + V(0, .004, 0)) if not up else p - V(0, .004, 0) for p, _, _ in arch(up)]) for up in (0, 1)); d = lambda Q: np.min(((P[:, None] - Q[None]) ** 2).sum(-1), 1); return d(a) < d(b)

class Head:
    LAYERS = ('skin', 'flesh', 'bone', 'tooth', 'eye')
    lo, hi = V(-K['head'][0], 1.440, -.115 if KIND == 'walker' else -.10 - K['head'][2] * .4), V(K['head'][0], K['head'][1], K['head'][2])
    def __init__(s):
        s.b, s.t, s.g, s.m, s.h = bone(), teeth(), gums(), muscle(), hide(); s.h.ops = [o if o[1].c[1] > 1.56 else kinds.refit([o], 'trunk')[0] for o in s.h.ops]
        s.fw, s.fd = kinds.face(sys.modules[__name__]); s.gear = Body(); s.fx = Body()
    def holes(s, x, y, z):
        o = lambda *q: np.minimum.reduce([w.f(x, y, z) for w in q]); mo = smin(MOUTH[0].f(x, y, z), MOUTH[1].f(x, y, z), .006); shallow = rag(x, y, z, o(*s.fw)); deep = rag(x, y, z, o(*s.fd), 120, .0035)
        so = o(*SOCKETS) if SOCKETS else _none(x, y, z); return np.minimum(shallow, so + .0016 * (fbm(x, y, z, 160, 2) - .5)), np.minimum(deep, so - .0012), mo
    def hard(s, x, y, z): return s.gear.field(x, y, z) if s.gear.ops else _none(x, y, z)
    def layers(s, x, y, z):
        H = s.h.field(x, y, z); gr = s.hard(x, y, z); far = float(np.abs(H).min()) > .035
        if far: return [H] + [np.full(H.shape, 9., np.float32)] * 4 + [gr]
        wo, de, mo = s.holes(x, y, z); lift = .0016 * bump(wo, .0015, .0030)                    # torn edges curl up
        skin = smax(smax(H - lift, -wo, .0010), -mo, .0030)
        ph = (y * .93 + z * .36) if True else y; fib = np.sin((x * 1.0 + z * .5) * 2300 + 5 * fbm(x, y, z, 45, 2)) * .5 + .5
        core = H + .0034 + .0010 * (fbm(x, y, z, 130, 3, 2.) - .5) * 2 - .0008 * fib * fbm(x, y, z, 60, 2, 8.) - .0022 * bump(wo, -.014, .010) * 0
        flesh = smax(smax(smin(core, smax(s.m.field(x, y, z) - .0004 * fib, H + .0014, .001), .003), -de, .0018), -mo, .0025); flesh = smin(flesh, s.g.field(x, y, z), .0015); flesh = smin(flesh, s.strands(x, y, z), .0016)
        B = s.b.field(x, y, z); ey = _none(x, y, z)
        for EY in EYES:
         r = np.sqrt((x - EY[0]) ** 2 + (y - EY[1]) ** 2 + (z - EY[2]) ** 2); ey = np.minimum(ey, r - ER); skin = smax(skin, -np.maximum(r - ER - .0002, -9), .0006); flesh = smax(flesh, -(r - ER - .0002), .0006)
         ex = (x - EY[0]) / .0128; oy = np.where(y > EYE[1], .0062, .0072) * np.sqrt(np.clip(1 - ex * ex, 0, 1)) - .0006 * np.sin(x * 900); open_ = np.maximum(np.maximum(np.abs(y - EY[1] - .05 * (x - EY[0]) * np.sign(EY[0])) - oy, np.abs(ex) * .0128 - .0128), EY[2] - z); skin = smax(skin, -open_, .0016); flesh = smax(flesh, -open_, .0012)
        return [skin, flesh, B, s.t.field(x, y, z), ey, gr]
    def strands(s, x, y, z):
        if not hasattr(s, 'st'):
            r = np.random.RandomState(4); b = Body()
            for i, sd in [(i, sd) for sd in ((1,) if KIND in ('walker', 'boss') else (-1,) if KIND in ('riot', 'patient', 'lineman') else () if KIND in ('brute', 'crawler') else (1, -1)) for i in range(9)]:      # sinews still holding the cheek together
                t = i / 8; a = V(.0310 + .0220 * t, 1.6270 - .002 * t, .0860 - .0480 * t); c = V(.0300 + .0190 * t, 1.5850 - .001 * t, .0800 - .0450 * t) + V(0, 0, (r.rand() - .5) * .016); a, c = a * V(sd, 1, 1), more(c) * V(sd, 1, 1)
                if r.rand() < .25: continue
                m = (a + c) / 2 + V(.0015 * sd, 0, .0035 * (r.rand() - .5)); w = .0007 + .0011 * r.rand(); P = curve([a, m, c], 9); b.add(tube(P, [w * (1 + 2.0 * abs(u - .5) ** 2 * 4) for u in np.linspace(0, 1, 9)]), .0014)
            for a, c, w in () if -1 not in FC['holes'] else (((-.038, 1.7010, .0900), (-.0250, 1.6800, .0940), .0008), ((-.0400, 1.6830, .0880), (-.0300, 1.7020, .0900), .0006)): b.add(tube(curve([a, (V(*a) + V(*c)) / 2 - V(0, .003, .004), c], 7), [w] * 7), .001)
            s.st = b
        return s.st.field(x, y, z)
    def smear(s, x, y, z, F): return 0 * x
    def extra(s, P, lay, c, rough, rel, F, ao, cav): return c, rough, rel
    def field(s, x, y, z): return np.minimum.reduce(s.layers(x, y, z))
    def kit_only(s, P, m, cav):
        """the kit's paint, worked out only where there is kit: its parts are told apart by distance, which is slow"""
        n = len(P); c, r, d = np.zeros((n, 3), np.float32), np.ones(n, np.float32), np.zeros(n, np.float32)
        if m.any(): Q = P[m]; X, Y, Z = Q.T.astype(np.float32); c[m], r[m], d[m] = s.kit(Q, X, Y, Z, lambda f, o=4, p=0.: fbm(X, Y, Z, f, o, p), cav[m])
        return c, r, d
    def kit(s, P, x, y, z, F, cav):
        """worn riot gear: black nylon and polymer, grey where it has rubbed, dust in the seams"""
        n = len(P)
        if KIND == 'patient':        # gauze, hospital plastic, card
            mx = lambda a, b, t: a + (np.asarray(b, np.float32) - a) * np.clip(t, 0, 1)[:, None]; wv = np.sin(x * 2300 + z * 900) * np.sin(y * 2300); G_ = lambda c_, r_: np.exp(-(((P - np.float32(c_)) / np.float32(r_)) ** 2).sum(1)); head = y > 1.60; armL = (x > .2) & (y > .8); foot = y < .10; plast = ~(head | armL | foot); staple = head & (y > 1.750) & (x > .012) & (z > -.05) & (np.abs(y - 1.729 + .75 * x + .10 * z) > .034)
            c = np.tile(np.float32([.400, .350, .255]), (n, 1)) * (.70 + .16 * wv + .45 * F(26, 3, 2.))[:, None]; c = mx(c, (.190, .150, .075), sstep(.42, .66, F(14, 4, 9.)) * .75); c = mx(c, (.10, .075, .045), sstep(-.05, -.5, cav) * .8)
            wet = 1.25 * G_((.036, 1.690, .09), (.030, .034, .06)) + .55 * G_((-.02, 1.75, .08), (.05, .02, .06)) + 1.1 * G_(arm(1)[2](.41, .02), (.05, .055, .06)) + .5 * (F(34, 4, 5.) - .5); k_ = sstep(.34, .52, wet); core = sstep(.55, .85, wet); c = mx(c, (.110, .026, .012), k_ * .9); c = mx(c, (.075, .0045, .0035), core * .92); run_ = (x > .02) * (x < .055) * (y < 1.69) * head; ro = .92 - .55 * core
            c[plast] = (np.float32([.300, .330, .315]) * (.75 + .4 * F(20, 3, 3.))[plast][:, None]); c[plast] = mx(c[plast], np.float32([.085, .010, .006]), (sstep(.50, .66, F(38, 4, 14.)) * .85)[plast]); ro = np.where(plast, .24 + .25 * F(40, 2, 8.), ro)
            bnd = plast & (np.abs(y - arm(-1)[2](.487)[1]) < .022) & (x < -.2); pr = (np.sin(y * 2600) > .35) & (z > 0); c[bnd] = np.float32([.46, .46, .42]) * (.8 + .3 * F(50, 2, 1.))[bnd][:, None]; c[bnd & pr & (F(420, 2, 3.) > .5)] = (.03, .03, .04)
            c[staple] = (.30, .30, .29); ro = np.where(staple, .22, ro); tag = foot & (z > .162); c[foot] = (.20, .16, .10); c[tag] = np.float32([.40, .29, .145]) * (.8 + .4 * F(30, 3, 6.))[tag][:, None]; ln = tag & (np.abs(np.sin((z - .165) * 420)) > .93) & (np.abs(x - .119) < .012); c[ln] = (.05, .04, .04)
            return c.astype(np.float32), ro.astype(np.float32), (.00016 * wv * (head | armL)).astype(np.float32)
        if KIND == 'lineman':        # scuffed yellow safety helmet, black lamp and strap; the lens itself is lit in the game
            mx = lambda a, b, t: a + (np.asarray(b, np.float32) - a) * np.clip(t, 0, 1)[:, None]; u, v, w = (np.float32(q) for q in kinds.loc(kinds.HAT, kinds.HAT_R)(x, y, z)); r = np.sqrt((u / .1160) ** 2 + (v / .1080) ** 2 + (w / .1400) ** 2); LU, LV, LW = u - kinds.LAMP[0], v - kinds.LAMP[1], w - kinds.LAMP[2]; lr = np.sqrt(LU ** 2 + LV ** 2)
            lamp = (LW > -.0205) & (lr < .0340) | (LW > -.018) & (np.abs(LU) < .0135) & (np.abs(LV + .034) < .0118); band = (np.abs(v - .046 + .035 * (.15 - w)) < .0118) & ((r - 1) * .118 > .0024) & ~lamp; hat = (v > -.030) & (r < 1.36) & (r > .93) & ~lamp & ~band & (y > 1.715) & ~kinds.on_cable(x, y, z); soft = ~(lamp | band | hat); lens = lamp & (lr < .0258) & (LW > .0040)
            c = np.tile(np.float32([.530, .315, .018]), (n, 1)) * (.80 + .30 * F(26, 3, 2.))[:, None]; c = mx(c, np.float32([.60, .47, .20]), sstep(.46, .70, F(7, 3, 5.)) * .45); scr = np.maximum(sstep(.93, .985, ridge(x * .8, y * 1.9, z, 46, 9., 2)) * sstep(.46, .60, F(8, 2, 5.)), sstep(.10, .5, cav) * sstep(.45, .62, F(38, 3, 7.)) * .8); c = mx(c, (.66, .58, .38), scr * .6)
            c = mx(c, (.060, .048, .032), sstep(.50, .72, F(11, 4, 31.)) * .60 + sstep(-.05, -.5, cav) * .75); st = (np.abs(u) < .036) & (np.abs(v - .066) < .0052) & (w < 0) | (np.abs(u) < .020) & (np.abs(v - .083) < .0045) & (w < 0); c = mx(c, (.03, .03, .03), st * hat * .8 * (F(90, 2, 4.) > .42))
            k_ = 1.15 * np.exp(-(((u + .055) / .045) ** 2 + ((v - .045) / .042) ** 2 + ((w - .07) / .07) ** 2)) + .55 * (F(34, 4, 5.) - .5); wet = sstep(.36, .52, k_) * hat; c = mx(c, (.082, .010, .006), wet * .92)          # what split it
            ro = .36 + .26 * F(40, 3, 8.) + .22 * scr - .10 * wet; dk = np.float32([.020, .020, .022]) * (.7 + .6 * F(40, 3, 3.))[:, None]; d_ = ~hat; c[d_] = dk[d_]; c = mx(c, (.080, .066, .046), sstep(.50, .70, F(16, 4, 11.)) * .45 * d_); ro = np.where(d_, .62 + .2 * (F(60, 3, 4.) - .5), ro); c[lens] = (.78, .74, .62); ro = np.where(lens, .12, ro)
            return c.astype(np.float32), ro.astype(np.float32), (-.00018 * scr * hat + .00012 * np.sin(x * 2600) * np.sin(y * 2600) * soft).astype(np.float32)
        if KIND == 'drowned':        # bleached orange cover over foam, black webbing, chalky barnacles, blue-black mussels, olive kelp
            mx = lambda a, b, t: a + (np.asarray(b, np.float32) - a) * np.clip(t, 0, 1)[:, None]; names = ('vest', 'web', 'barn', 'mussel', 'weed'); D = np.stack([kinds.SEA[k].at(P) for k in names], 1); who = np.argmin(D, 1); wv = np.sin(x * 2300 + z * 700) * np.sin(y * 2300); seam = sum(bump(y, q, .0042) for q in kinds.SEAMS)
            slime = np.clip(sstep(1.42, 1.04, y + .20 * (F(10, 4, 31.) - .5) * 2) * .85 + sstep(.46, .66, F(13, 4, 8.)) * .75 + sstep(-.05, -.5, cav) * .7, 0, 1)
            V_ = np.tile(np.float32([.440, .135, .045]), (n, 1)) * (.76 + .10 * wv + .34 * F(24, 3, 2.))[:, None]; V_ = mx(V_, np.float32([.400, .165, .070]), sstep(1.10, 1.46, y + .10 * (F(8, 3, 5.) - .5) * 2) * .62); V_ = mx(V_, (.62, .58, .47), sstep(.5, .66, F(30, 3, 7.)) * sstep(.05, .45, cav) * .7); V_ = mx(V_, (.060, .070, .030), slime * .80); V_ = mx(V_, (.10, .05, .03), seam * .55)
            tape = (np.abs(y - 1.385) < .0135) & (z > 0) | (np.abs(y - 1.395) < .0135) & (z < 0); V_ = mx(V_, np.float32([.40, .42, .40]) * (.8 + .25 * (wv > 0))[:, None], tape * .85 * (F(34, 3, 77.) < .60)); foam = sstep(.965, .99, ridge(x * .8, y * 1.6, z, 17, 9., 2)) * sstep(.50, .60, F(6, 2, 5.)); V_ = mx(V_, (.40, .36, .25), foam * .5)
            W_ = np.tile(np.float32([.030, .034, .032]), (n, 1)) * (.8 + .5 * F(40, 3, 3.) + .25 * np.sin(y * 3000))[:, None]; W_ = mx(W_, (.060, .078, .034), sstep(.44, .66, F(16, 4, 11.)) * .6)
            B_ = np.tile(np.float32([.470, .450, .385]), (n, 1)) * (.62 + .62 * F(150, 3, 2.))[:, None]; B_ = mx(B_, (.155, .170, .110), sstep(.44, .68, F(34, 3, 9.)) * .6); B_ = mx(B_, (.030, .028, .024), sstep(.0, -.45, cav) * .92)
            M_ = np.tile(np.float32([.018, .022, .038]), (n, 1)) * (.6 + .9 * F(120, 3, 2.))[:, None]; M_ = mx(M_, (.145, .115, .095), sstep(.60, .78, F(60, 3, 6.)) * .6); K_ = np.tile(np.float32([.082, .078, .020]), (n, 1)) * (.5 + .95 * F(55, 3, 2.))[:, None]; K_ = mx(K_, (.030, .040, .014), sstep(.45, .68, F(22, 3, 9.)) * .8); K_ = mx(K_, (.17, .12, .035), sstep(.2, .6, cav) * .5)
            c = np.select([(who == i)[:, None] for i in range(5)], [V_, W_, B_, M_, K_]); ro = np.select([who == i for i in range(5)], [.62 - .26 * slime, np.full(n, .58), .74 + .15 * F(60, 2, 3.), .18 + .25 * F(80, 2, 5.), .16 + .20 * F(50, 2, 4.)]); re = np.select([who == 0, who == 1], [.00014 * wv + .0006 * (F(36, 3, 13.) - .5) - .0006 * foam, .00016 * np.sin(y * 3000)], .0003 * (F(190, 2, 3.) - .5))
            return c.astype(np.float32), ro.astype(np.float32), re.astype(np.float32)
        if KIND != 'riot': return np.zeros((n, 3), np.float32), np.ones(n, np.float32), np.zeros(n, np.float32)
        m = lambda a, b, t: a + (np.asarray(b, np.float32) - a) * np.clip(t, 0, 1)[:, None]; hard = np.clip(sstep(1.60, 1.63, y) + sstep(.60, .56, y), 0, 1); wv = np.sin(x * 2600) * np.sin(y * 2600) * .5 + .5
        c = np.tile(np.float32([.017, .018, .021]), (n, 1)) * (.7 + .6 * F(30, 3, 2.))[:, None]; c = m(c, (.105, .105, .108), sstep(.10, .55, cav) * sstep(.42, .62, F(40, 3, 7.)) * .8); scr = sstep(.955, .99, ridge(x * .7, y * 2.1, z, 60, 9., 2)) * sstep(.5, .62, F(9, 2, 5.)); c = m(c, (.13, .13, .13), scr * hard * .7)
        c = m(c, (.075, .062, .042), sstep(.56, .74, F(12, 4, 31.)) * .45 + sstep(-.1, -.5, cav) * .5 + sstep(.5, .1, y) * .4); return c, (.80 - .42 * hard + .14 * (F(60, 3, 4.) - .5) + .10 * scr).astype(np.float32), (.00014 * (wv - .5) * (1 - hard) - .0002 * scr * hard).astype(np.float32)

    # ---- colour, roughness and fine relief of every surface point
    def paint(s, P, N, at):
        """P, N (n, 3); at(fn, P) evaluates a field in chunks. returns colour, roughness, relief (m, along the normal)"""
        x, y, z = P.T.astype(np.float32); n = len(P); L = at(lambda *q: np.stack(s.layers(*q), -1), P); lay = np.argmin(L, 1); wo, de, mo = at(lambda *q: np.stack(s.holes(*q), -1), P).T
        ao = np.zeros(n, np.float32)
        for t, w in ((.002, .25), (.005, .25), (.012, .25), (.026, .25)): d = at(s.field, P + N * t); ao += w * np.clip((t - d) / t, 0, 1)
        ao = 1 - ao; cav = np.clip((at(s.field, P + N * .0012) - .0012) / .0012, -1, 1)            # < 0 in creases
        mix = lambda a, b, t: a + (np.asarray(b, np.float32) - a) * np.asarray(t)[:, None]; F = lambda f, o=4, p=0.: fbm(x, y, z, f, o, p)
        # skin: waxy, drained, blotched; veins under it; wrinkles pulled toward the mouth and eyes
        big, mid, fine = F(9, 4, 3.), F(38, 3, 6.), F(190, 3, 1.); c = np.tile(np.float32([.315, .285, .205]), (n, 1)) * (.62 + .66 * mid)[:, None]
        c = mix(c, (.150, .170, .105), sstep(.44, .64, big) * .80); c = mix(c, (.130, .070, .095), sstep(.48, .66, F(13, 4, 40.)) * .80); c = mix(c, (.060, .050, .032), sstep(.50, .70, F(24, 4, 70.)) * .75)
        vein = .8 * sstep(.945, .992, ridge(x + .004 * F(60, 2, 9.), y, z, 21, 17., 2)) * sstep(.50, .64, F(11, 2, 33.)); c = mix(c, (.105, .085, .130), vein * .75); c = mix(c, (.27, .10, .075), sstep(.012, .000, wo) * .75); c = mix(c, (.10, .035, .030), sstep(.0040, .0, wo) * .85)
        sock = np.exp(-(((np.abs(x) - .032) / .023) ** 2 + ((y - 1.690) / .019) ** 2) ** 1.5) * sstep(.05, .075, z); c = mix(c, (.085, .045, .050), sock * .80); lip = sstep(.0075, .001, mo) * sstep(.05, .07, z); c = mix(c, (.115, .050, .045), lip * .85)
        c = mix(c, (.075, .060, .045), sstep(-.05, -.45, cav) * .75); wr = ridge(x * .55, y * 1.9, z * .8, 88, 2., 2); wr2 = ridge(x, y * 1.2, z, 210, 5., 2); pore = n3(x * 1500, y * 1500, z * 1500)
        rel = -.00028 * sstep(.80, 1., wr) * (.3 + F(17, 2, 5.)) - .00016 * sstep(.80, .99, wr2) - .00012 * sstep(.62, .85, pore) + .00045 * vein + .0007 * (mid - .5) + .0004 * sstep(.66, .74, F(120, 2, 21.)); rough = .50 + .22 * (fine - .5) + .10 * mid
        c *= (1 - .20 * sstep(.86, .99, wr) - .22 * sstep(.62, .85, pore))[:, None]
        if SEAWORN:        # bleached by weeks of water: tallow and grey-green, marbled with black veins, slime in the folds
            c = np.tile(np.float32([.335, .350, .290]), (n, 1)) * (.66 + .55 * mid)[:, None]; c = mix(c, (.155, .205, .165), sstep(.42, .64, big) * .80); c = mix(c, (.190, .150, .185), sstep(.50, .68, F(12, 4, 40.)) * .65); c = mix(c, (.075, .100, .050), sstep(.52, .70, F(19, 4, 70.)) * .70)
            marb = sstep(.915, .985, ridge(x + .010 * F(40, 2, 9.), y * .85, z + .008 * F(40, 2, 29.), 15, 17., 3)) * sstep(.38, .58, F(7, 2, 33.)); fork = sstep(.93, .99, ridge(x, y, z, 37, 27., 2)) * sstep(.40, .60, F(7, 2, 33.)); mv = np.maximum(marb, .7 * fork); c = mix(c, (.055, .070, .075), mv * .80)
            c = mix(c, (.34, .27, .235), sstep(.014, .000, wo) * .8); c = mix(c, (.085, .070, .085), sock * .85); c = mix(c, (.120, .095, .105), lip * .8); c = mix(c, (.045, .060, .030), sstep(-.03, -.40, cav) * .80); c = mix(c, (.052, .070, .034), sstep(.55, .10, y) * sstep(.40, .62, F(16, 4, 12.)) * .7)
            rel = rel + .00040 * mv; rough = .30 + .20 * (fine - .5) + .10 * mid
        # flesh: wet, stringy, darker the deeper it lies
        k = lay == 1; fib = np.sin((x + z * .5) * 2300 + 5 * F(45, 2)) * .5 + .5; fc = np.tile(np.float32([.170, .022, .017]), (n, 1)) * (.40 + .9 * F(70, 3, 5.))[:, None]; fc = mix(fc, (.36, .15, .085), fib * sstep(.45, .7, F(50, 3, 14.)) * .55); fc = mix(fc, (.42, .33, .16), sstep(.60, .74, F(85, 3, 50.)) * .7); fc = mix(fc, (.045, .006, .005), sstep(.45, .68, F(30, 3, 90.)) * .8)
        if SEAWORN: fc = mix(fc, np.stack([.300 + .10 * fib, .205 + .06 * fib, .175 + .05 * fib], 1) * (.45 + .8 * F(70, 3, 5.))[:, None], np.full(n, .74))          # the sea has washed the blood out of it
        inside = sstep(.0, -.004, mo); fc = mix(fc, np.stack([.16 + .06 * mid, .035 + .02 * mid, .040 + .02 * mid], 1), inside * .7); nz = (1. if FC['nose'] else 0.) * sstep(.032, .016, np.sqrt((x - .003) ** 2 + (y - 1.660) ** 2 + (z - .100) ** 2)); fc = mix(fc, (.022, .010, .008), nz * .95)
        # bone: old ivory, stained in every crack; teeth: brown at the gum, worn at the edge
        bc = np.tile(np.float32([.420, .345, .215]), (n, 1)) * (.65 + .6 * mid)[:, None]; crack = sstep(.90, .985, ridge(x, y, z, 26, 4., 3)); bc = mix(bc, (.055, .018, .010), np.clip(crack + sstep(.52, .70, F(34, 4, 66.)) * .75, 0, 1)); bc = mix(bc, (.16, .07, .035), sstep(.42, .62, F(48, 3, 23.)) * .7); bc = mix(bc, (.10, .010, .007), sstep(-.011, -.001, np.maximum(wo, de)) * .75)
        q = np.stack(jaw(x, y, z), 1); lowj = np.zeros(n, bool); tk = lay == 3; lowj[tk] = lowtooth(P[tk]); h = np.where(lowj, (q[:, 1] - 1.6005) / .0135, (1.6305 - y) / .0145); tc = mix(np.tile(np.float32([.150, .085, .030]), (n, 1)), (.50, .410, .235), sstep(.0, .75, h)); tc *= (.55 + .75 * F(240, 3, 8.))[:, None]; tc = mix(tc, (.055, .025, .012), sstep(.56, .72, F(130, 3, 31.)) * .85); tc = mix(tc, (.13, .010, .008), sstep(.5, .66, F(60, 3, 77.)) * .55)
        # the eye: a clouded ball with one hard black point in it
        side = np.where(x > 0, 1, -1) if len(EYES) > 1 else np.sign(EYES[0][0]); d = (P - EYE * np.stack([side * np.ones(n), np.ones(n), np.ones(n)], 1)) / ER; g = np.stack([-.16 * side * np.ones(n), np.full(n, -.05), np.ones(n)], 1); g /= np.linalg.norm(g, axis=1, keepdims=True); ca = (d * g).sum(1); ec = np.tile(np.float32([.30, .235, .130]), (n, 1)) * (.7 + .6 * F(120, 2, 4.))[:, None]; ev = sstep(.86, .98, ridge(x, y, z, 130, 3., 3)); ec = mix(ec, (.22, .020, .012), ev * sstep(.95, .72, ca) * .9); ec = mix(ec, (.15, .025, .016), sstep(.86, .50, ca) * .85)
        ec = mix(ec, np.stack([.23 + .10 * F(300, 2, 5.), .25 + .10 * F(300, 2, 5.), .20 + .08 * F(300, 2, 5.)], 1), sstep(.845, .885, ca) * .95); ec = mix(ec, (.035, .035, .028), bump(ca, .868, .016) * .85); ec = mix(ec, (.012, .012, .011), sstep(.968, .982, ca) * .88)
        for i, (cc, ro, re) in enumerate(((None, None, None), (fc, .22 + .22 * F(150, 2, 3.), .0005 * (F(260, 2, 9.) - .5)), (bc, .48 + .2 * mid, .0004 * (F(300, 2, 9.) - .5) - .0005 * crack), (tc, .24 + .2 * F(200, 2), .00015 * (F(500, 2, 9.) - .5)), (ec, np.full(n, .05), np.zeros(n)), s.kit(P, x, y, z, F, cav) if not SEAWORN else s.kit_only(P, lay == 5, cav))):
            if i: m = lay == i; c[m] = cc[m]; rough = np.where(m, ro, rough); rel = np.where(m, re, rel)
        if WHITE: k_ = lay == 4; c[k_] = c[k_] * .35 + np.float32([.36, .38, .36]) * .75
        c, rough, rel = s.extra(P, lay, c, rough, rel, F, ao, cav)
        # blood: soaked round every wound, run down the skin from them and from the mouth, clotted black in the hollows
        th = np.arctan2(x, z + .02); near = sstep(.018, .000, wo + .010 * (F(75, 3, 44.) - .5) * 2) * .9; near = np.maximum(near, s.smear(x, y, z, F)); run = np.zeros(n, np.float32)
        for (cx, cz, y0, ww, ln) in () if y.max() < 1.40 else ((.045, .06, 1.595 - JD, .55, .16), (0, .1, 1.575 - JD, .42, .20), (-.033, .1, 1.683, .16, .12), (.004, .12, 1.655, .11, .05), (-.036, .06, 1.755, .55, .09), (.030, .1, 1.715, .10, .06), (-.056, .012, 1.515, .75, .14)):
            t0 = math.atan2(cx, cz + .02); w = .16 * (fbm(x, y, z, 14, 3, cx * 90) - .5) + .035 * (F(60, 2, 12.) - .5); u = (th - t0) + w
            for i in range(max(2, int(ww * 13))):
                g = np.random.RandomState(int(abs(cx) * 9e4 + y0 * 1e3) + i).rand(4); du = np.abs(u - (g[0] * 2 - 1) * ww); bot = y0 - ln * (.15 + 1.1 * g[1] ** 1.5); wd = .010 + .034 * g[2] ** 2; tail = sstep(bot, bot + .05, y); run = np.maximum(run, sstep(wd * (.55 + .6 * tail), wd * .25 * (.5 + tail), du) * sstep(bot - .002, bot + .008, y) * sstep(y0 + .012, y0 - .004, y))
        dry = (1. if FC['nose'] else 0.) * sstep(.026, .012, np.sqrt((x - .003) ** 2 + (y - 1.660) ** 2 + (z - .104) ** 2)); near = near * (1 - .85 * dry); run = run * (1 - .8 * dry)
        bl = np.clip(np.maximum(near, run) * (lay != 4) * np.where(lay == 3, .35, 1) * np.where(lay == 2, .55, 1), 0, 1); fresh = sstep(.40, .60, F(28, 3, 60.)); bcol = mix(np.tile(np.float32([.040, .012, .007]), (n, 1)), (.085, .0045, .0035), fresh)
        if SEAWORN: bl = bl * .30 * (lay != 5); bcol = bcol * .6
        c = c + (bcol - c) * (bl * .93)[:, None]; rough = rough + (np.where(fresh > .5, .16, .55) - rough) * bl; rel = rel + .00025 * bl
        gul = sstep(-.005, -.020, mo) * (lay != 3); c = c * (1 - .82 * gul)[:, None]; rough = np.maximum(rough, .62 * gul)          # the throat is black, not glossy
        c *= (.30 + .70 * ao ** 1.3)[:, None]
        return np.clip(c, 0, 1), np.clip(rough, .04, 1), rel, lay, ao

# ------------------------------------------------------------------ the body
import walker as W0
ARM = W0.ARM; arm = W0.arm; AL = K['al']; SHX = kinds.SHX
def armc(x, y, z, s):
    """arm coordinates on side s: along, toward the body, forward"""
    D, n, at = arm(s); o = at(0); px, py = x - o[0], y - o[1]; return (px * D[0] + py * D[1]) / AL, px * n[0] + py * n[1], z - o[2]
def ribs():
    """[(points, radius)] of the ribs, both sides, and the breastbone"""
    out = []
    for s in (1, -1):
        for i in range(9):
            y0 = 1.425 - .0335 * i; w = (.092, .112, .124, .130, .133, .133, .131, .127, .120)[i]; dz = (.070, .078, .083, .087, .089, .090, .089, .086, .082)[i]; end = (.16, .15, .15, .17, .20, .27, .42, .62, .85)[i]; P = []
            for t in np.linspace(math.pi * .97, end, 15): u = (math.pi - t) / math.pi; P.append((s * w * math.sin(t) ** .85, y0 - .060 * u ** 1.3 + .020 * sstep(.78, 1, u), -.012 - dz * math.cos(t)))
            out.append((np.array(P) * (1, 1, 1) if False else np.array([(p[0], p[1], -.012 + (-.012 - p[2]) * -1) for p in P]), np.interp(np.linspace(0, 1, 15), (0, .5, 1), (.0048, .0058, .0052))))
    return out
FLANK = [ell((-.106, 1.262, .046), (.050, .078, .060), rot(0, 0, .22)), ell((-.070, 1.195, .078), (.034, .040, .040)), ell((-.098, 1.255, .040), (.040, .058, .062), rot(0, 0, .22))]
def _body_wounds():
    a, b = Body(), Body(); A = a.add; A(FLANK[0], .01); A(FLANK[1], .02); b.add(FLANK[2], .01)
    D, n, at = arm(1); A(ell(at(.375, -.014, .010), (.021, .086, .026), axes(n, D, V(0, 0, 1))), .01); b.add(ell(at(.385, -.022, .010), (.019, .060, .021), axes(n, D, V(0, 0, 1))), .01)           # left forearm, stripped
    D, n, at = arm(-1); A(ell(at(.120, -.034, .018), (.013, .040, .020), axes(n, D, V(0, 0, 1))), .01); A(ell(at(.330, .006, .024), (.006, .036, .010), axes(n, D, V(0, 0, 1))), .004); A(ell(at(.292, -.004, .030), (.005, .030, .009), axes(n, D, V(0, 0, 1)) @ rot(0, 0, .3)), .004)
    A(ell((.085, 1.395, .085), (.040, .010, .022), rot(0, .3, .5)), .004); A(ell((.060, 1.365, .092), (.044, .008, .020), rot(0, .3, .5)), .004); A(ell((.120, 1.420, .060), (.034, .007, .020), rot(0, .5, .5)), .004)          # claw marks
    A(ell((.112, .515, .058), (.024, .030, .018)), .01); A(ell((-.118, .270, .034), (.018, .060, .024), rot(0, 0, .1)), .01); A(ell((.060, 1.300, -.105), (.046, .010, .022), rot(0, 0, -.6)), .004); A(ell((.030, 1.255, -.105), (.050, .009, .022), rot(0, 0, -.6)), .004)
    return a, b

class Walker(Head):
    lo, hi = V(-.500, -.004, -.160), V(.500, 1.825, .185)
    def __init__(s):
        Head.__init__(s); t = Body(); W0.trunk(t); t.ops = kinds.refit(t.ops, 'trunk'); l = Body(); W0.limbs(l); legs = lambda q: (q[3] or 'hand')[:4] in ('thig', 'shin', 'foot') or q[1].c[1] < .60; t.ops += kinds.refit([q for q in l.ops if not legs(q)], 'arm') + kinds.refit([q for q in l.ops if legs(q)], 'leg')
        if K['foot'] == 'shoe': W0.shoe(t)
        elif K['foot'] == 'bare': kinds.bare_feet(t)
        e = Body(); kinds.hide_extra(e, W0); s.h.ops = [q for q in t.ops] + s.h.ops + e.ops; kinds.gear(s.gear, W0, s.h); kinds.flesh_extra(s.fx, W0); s.sh = Body(); W0.shoe(s.sh); s.sh.ops = [q for q in s.sh.ops if q[0] == 'add']
        for P, r in ribs(): s.b.add(kinds.on_trunk(tube(P, r)), .003, 'chest')
        s.b.add(kinds.on_trunk(tube([(0, 1.425, .060), (0, 1.36, .074), (0, 1.285, .080)], (.011, .010, .008))), .006, 'chest')
        for sd in (1, -1):
            D, n, at = arm(sd); A = lambda sh, k: s.b.add(sh, k, 'farm'); A(tube([at(.255, -.012, -.002), at(.35, .004, .006), at(.44, .010, .003), at(.505, .012, -.001)], (.0085, .0058, .0056, .0088)), .004); A(tube([at(.250, -.022, -.006), at(.36, -.020, -.006), at(.500, -.015, -.007)], (.0095, .0056, .0052)), .004)
        kinds.bone_extra(s.b, W0); s.w, s.d = body_wounds()
    def holes(s, x, y, z):
        if y.min() > 1.50 and KIND == 'walker': return Head.holes(s, x, y, z)
        f9 = np.full(x.shape, 9., np.float32); a = s.w.field(x, y, z); d = s.d.field(x, y, z); a = rag(x, y, z, a, 80, .0065) if a.min() < .03 else a; d = rag(x, y, z, d, 110, .0040) if d.min() < .03 else d
        if y.max() > 1.42: h, e, m = Head.holes(s, x, y, z); return np.minimum(a, h), np.minimum(d, e), m
        return a, d, f9
    def layers(s, x, y, z):
        if y.min() > (1.46 if KIND == 'walker' else 1.555): return Head.layers(s, x, y, z)
        if y.max() > 1.50 and KIND != 'walker' and float(np.abs(x).max()) < K['head'][0] + .03: return s.both(x, y, z)
        H = s.h.field(x, y, z); f9 = np.full(H.shape, 9., np.float32); gr = s.hard(x, y, z); fx = s.fx.field(x, y, z) if s.fx.ops else f9; B0 = s.b.field(x, y, z) if KIND in ('runner', 'boss', 'crawler') else f9
        if float(np.abs(H).min()) > .035: return [H, fx, B0, f9, f9, gr]
        wo, de, mo = s.holes(x, y, z)
        if wo.min() > .02 and mo.min() > .02: return [H, np.minimum(H + .004, fx), B0, f9, f9, gr] if KIND != 'crawler' or y.min() > .86 else s.torn(x, y, z, [H, np.minimum(H + .004, fx), B0, f9, f9, gr])
        skin = smax(H - .0018 * bump(wo, .0015, .0032), -wo, .0010); fib = np.sin((x * 1.1 + z * .6 + y * .25) * 1700 + 6 * fbm(x, y, z, 40, 2)) * .5 + .5; flesh = smax(H + .0036 + .0013 * (fbm(x, y, z, 110, 3, 2.) - .5) * 2 - .0009 * fib, -de, .0025)
        if s.fx.ops: flesh = smin(flesh, fx, .002)
        r = [skin, flesh, s.b.field(x, y, z), f9, f9, gr]; return r if KIND != 'crawler' or y.min() > .86 else s.torn(x, y, z, r)
    def both(s, x, y, z):
        """where head and body wounds meet: the head's layers, opened by the body's wounds"""
        r = Head.layers(s, x, y, z); a = s.w.field(x, y, z)
        if a.min() < .02: d = rag(x, y, z, s.d.field(x, y, z), 110, .0040); r[0] = smax(r[0], -rag(x, y, z, a, 80, .0065), .001); r[1] = smax(np.minimum(r[1], 9.), -d, .0025)
        return r
    def torn(s, x, y, z, r):
        """nothing below the break but bone and strings of meat"""
        a, b = kinds.severed(x, y, z, sys.modules[__name__]); r[0] = smax(r[0], a, .003); f = smax(s.h.field(x, y, z) + .0036 + .004 * (fbm(x, y, z, 70, 3, 2.) - .5), b, .006); r[1] = np.minimum(np.where(a > -.02, f, r[1]), s.fx.field(x, y, z)); return r
    def extra(s, P, lay, c, rough, rel, F, ao, cav):
        """shoes: cracked black leather, scuffed to brown on the edges, mud up from the sole; dirt under the nails"""
        y = P[:, 1]; x, z = P[:, 0].astype(np.float32), P[:, 2].astype(np.float32); m = lambda a, b, t: a + (np.asarray(b, np.float32) - a) * np.clip(t, 0, 1)[:, None]
        if y.min() < .20 and K['foot'] == 'bare':
            k = lay == 0; mud = sstep(.10, .0, y + .06 * (F(20, 4, 9.) - .5)) * .85; c = np.where(k[:, None], m(c, (.030, .024, .017), mud), c)
        elif y.min() < .20 and K['foot'] == 'shoe':
            k = (lay == 0) & (y < .135); k[k] = s.sh.at(P[k]) < .0022 if k.any() else False; crk = sstep(.86, .98, ridge(x, y.astype(np.float32), z, 150, 6., 2)); l = np.tile(np.float32([.030, .024, .020]), (len(P), 1)) * (.6 + .9 * F(45, 3, 2.))[:, None]; l = m(l, (.120, .075, .045), sstep(.05, .5, cav) * .7 + sstep(.62, .78, F(26, 4, 60.)) * .5); l = m(l, (.085, .066, .042), sstep(.050, .008, y + .03 * (F(30, 3, 9.) - .5)) * .8); l *= (1 - .5 * crk)[:, None]; sole = y < .026; l[sole] *= .5
            c = np.where(k[:, None], l, c); rough = np.where(k, .46 + .30 * F(60, 3, 4.) + .3 * sstep(.05, .01, y), rough); rel = np.where(k, -.0004 * crk + .0003 * (F(90, 3, 5.) - .5), rel)
        L = W0.along(x, y)[0]; h = (np.abs(x) > .30) & (y > .5) & (y < 1.12); c = m(c, (.030, .022, .018), h * sstep(.60, .74, L + .06 * (F(40, 3, 4.) - .5)) * .85); return c, rough, rel
    def smear(s, x, y, z, F):
        """blood that ran down the chest and over the hands"""
        n = F(16, 4, 12.); L = W0.along(x, y)[0]; hand = sstep(.47, .60, L) * (np.abs(x) > .30) * (y > .5); chest = bump(x, .01, .085) * sstep(1.02, 1.40, y) * (z > 0) * (y < 1.50); return np.clip(sstep(.62, .30, n + .35 * (1 - hand)) * hand + sstep(.70, .42, n + .45 * (1 - chest)) * chest, 0, 1) * .9

class WalkerHead(Walker): lo, hi = Head.lo, Head.hi
if KIND != 'walker': _x = SHX + math.sin(ARM) * .72 * AL + .05 + (.05 if KIND == 'boss' else 0); Walker.lo, Walker.hi = V(-_x, -.004 if K['foot'] != 'none' else .34, -.17 * max(1, K['g']) - (.14 if KIND in ('boss', 'brute') else .03)), V(_x, K['head'][1], .20 * max(1, K['g'] * .92) + .06)
def body_wounds():
    r = kinds.wounds(W0, sys.modules[__name__])
    if r is None: return _body_wounds()
    a, b = Body(), Body(); [a.add(q, .01) for q in r[0]]; [b.add(q, .01) for q in r[1]]; return a, b
body_wounds.__wrapped__ = _body_wounds

def hair(seed=None, n=None):
    """lank wet strands left on the scalp: list of (points, radius)"""
    hc = K['hair']
    if not hc: return []
    n = hc['n']; long = hc.get('long', .17); r = np.random.RandomState(hc['seed']); H = Head(); out = []; pt = lambda p: float(H.h.field(*[np.float32([[[q]]]) for q in p])[0, 0, 0])
    G = lambda p, e=.002: norm(V(*[pt(p + e * V(*(np.arange(3) == i))) - pt(p - e * V(*(np.arange(3) == i))) for i in range(3)]))
    clumps = [norm(V(r.normal(), r.uniform(-.25, 1.), r.normal())) for _ in range(46)]
    for i in range(n):
        d = norm(clumps[r.randint(len(clumps))] + r.normal(0, .055, 3))
        if d[2] > (.42 if long < .2 else .62) and d[1] < .80 or d[1] < -.30: continue
        p = V(0, 1.722, -.010) + d * V(.074, .084, .092)
        for _ in range(4): p = p - G(p) * pt(p)
        w = min(q.f(*p) for q in s_) if (s_ := [SCALP] if KIND == 'walker' else H.fw) else 9
        if w < .006: continue
        L = r.uniform(.05, long); k = 11 if long < .2 else 17; pts = [p - d * .002]; v = norm(d * .45 + V(0, -.5, 0) + r.normal(0, .15, 3))
        for j in range(k):
            v = norm(v * .72 + V(0, -.42, 0) + r.normal(0, .06, 3)); q = pts[-1] + v * L / k; e = pt(q)
            if e < .0022: q = q + G(q) * (.0022 - e)
            pts.append(q)
        out.append((np.array(pts), r.uniform(.00035, .0009)))
    return out
if KIND in ('nurse', 'captain'): import human; Walker, WalkerHead, hair = human.Nurse, human.NurseHead, human.hair          # the living: the same steps, another sculpt

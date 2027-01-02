"""What makes each zombie type different. The environment variable KIND picks one; every script reads K from here.
Proportions follow VARIANTS in src/zombies/body.js (girth, arm length, arm angle), so the game skeleton fits."""
import os, math, threading, numpy as np
from sdf import *
def _k(g=1., al=1., fem=1., H=1., foot='shoe', face=None, garments=('shirt', 'trousers'), mm=1.15, budget=None, hair=None, head=(.125, 1.825, .135), fing=1.):
    return dict(g=g, al=al, fem=fem, sx=(.75 + .25 * g) * fem, ang=.46 + .16 * max(0, g - 1), H=H, foot=foot, face=face or {}, garments=garments, mm=mm, budget=budget or {'body': 17500, 'shirt': 6800, 'trousers': 5200}, hair=hair, head=head, fing=fing)
# face: jaw = how far it hangs, eyes / holes = which sides have an eye or an empty socket (+1 = its left), nose = torn off
KINDS = {
    'walker': _k(face=dict(jaw=.235, eyes=(1,), holes=(-1,), nose=True), hair=dict(n=900, seed=3)),
    'runner': _k(.82, 1.06, H=1.03, foot='bare', garments=('trousers',), budget={'body': 23500, 'trousers': 5600}, face=dict(jaw=.30, eyes=(1, -1), holes=(), nose=True), hair=dict(n=150, seed=11), fing=1.10),
    'brute': _k(1.45, 1.12, mm=1.5, budget={'body': 19500, 'shirt': 6800, 'trousers': 5200}, face=dict(jaw=.17, eyes=(-1,), holes=(), nose=False), hair=dict(n=90, seed=5), head=(.175, 1.835, .16), fing=1.32),
    'crawler': _k(.9, 1.04, foot='none', budget={'body': 20500, 'shirt': 6600, 'trousers': 3000}, face=dict(jaw=.34, eyes=(-1,), holes=(1,), nose=True), hair=dict(n=650, seed=23)),
    'screamer': _k(.78, 1.08, .86, 1.02, foot='bare', garments=('shirt',), budget={'body': 18500, 'shirt': 9500}, face=dict(jaw=.62, eyes=(1, -1), holes=(), nose=False), hair=dict(n=1500, seed=31, long=.40), head=(.135, 1.83, .15), fing=1.18),
    'riot': _k(1.1, 1.0, H=1.02, budget={'body': 25500, 'shirt': 3600, 'trousers': 4400}, face=dict(jaw=.21, eyes=(1, -1), holes=(), nose=False), hair=None, head=(.19, 1.93, .22)),
    'patient': _k(.80, 1.05, foot='bare', garments=('shirt',), budget={'body': 20500, 'shirt': 9000}, face=dict(jaw=.36, eyes=(-1,), holes=(), nose=False), hair=dict(n=130, seed=17), head=(.135, 1.83, .15), fing=1.12),
    # night-shift track worker of Line 4: hi-vis vest over a work shirt, hard hat, the cap lamp still burning (game side: capLamp in src/zombies/caplamp.js)
    'lineman': _k(1.06, 1.0, budget={'body': 22500, 'shirt': 6800, 'trousers': 5200}, face=dict(jaw=.29, eyes=(-1,), holes=(1,), nose=True), hair=None, head=(.19, 1.93, .22)),
    # weeks in the harbor basin: bloated and bleached, a foam life jacket grown over with barnacles, mussels and kelp
    'drowned': _k(1.20, 1.02, foot='bare', mm=1.25, budget={'body': 24500, 'shirt': 5600, 'trousers': 5000}, face=dict(jaw=.33, eyes=(1, -1), holes=(), nose=True), hair=dict(n=420, seed=17, long=.16), head=(.165, 1.845, .165), fing=1.16),
    # not a zombie: Tess Hollis, the nurse you bring out of St. Aldric (human.py)
    'nurse': _k(.86, 1.0, .86, .95, budget={'body': 19000, 'shirt': 6400, 'trousers': 5200}, face=dict(jaw=.235, eyes=(1, -1), holes=(), nose=False), hair=dict(n=66, seed=12), head=(.125, 1.850, .150), fing=.94),
    # the living, too: Captain Mara Okoye of Checkpoint Four, helmet, plate carrier, dust scarf, shot in the side (human.py: outfit)
    'captain': _k(.92, 1.0, .86, .99, budget={'body': 26500, 'shirt': 4600, 'trousers': 5000}, face=dict(jaw=.235, eyes=(1, -1), holes=(), nose=False), hair=None, head=(.165, 1.885, .190), fing=.97),
    'boss': _k(1.7, 1.3, foot='bare', garments=('trousers',), mm=1.7, budget={'body': 27500, 'trousers': 6200}, face=dict(jaw=.42, eyes=(-1,), holes=(1,), nose=True), hair=None, head=(.21, 1.86, .19), fing=1.25),
}
KIND = os.environ.get('KIND', 'walker'); K = KINDS[KIND]; GOWN = KIND in ('screamer', 'patient')

# ---- the walker's shapes, pushed into another build: functions from this type's space back to the walker's
_g, _sx, _f = K['g'], K['sx'], K['fem']; SHX = .19 * _sx
_ty = (.90, 1.05, 1.36, 1.45, 1.57); _tx = (_g * (1.06 if _f < 1 else 1), _g, _sx * max(1, _g * .92), _sx, 1); _tz = (_g, _g, _g, 1 + (_g - 1) * .55, 1)
def warp_trunk(x, y, z):
    wx, wz = np.interp(y, _ty, _tx).astype(np.float32), np.interp(y, _ty, _tz).astype(np.float32); m = np.minimum(np.minimum(wx, wz), 1)
    if _g < 1.2: return x / wx, y, z / wz, m
    t = np.maximum(np.abs(x) - SHX - .010, 0); e = t * t / (t + .05) * sstep(1.24, 1.36, y); return x / wx + np.sign(x) * e, y, z / wz, m * (1 - .4 * sstep(0, .04, e))          # the swollen chest must not grow shelves over the shoulders
_ly = (.10, .17, .50, .62, .93); _lw = (1, _g ** .5, _g ** .5, _g ** .7, _g ** .85)
def warp_leg(s):
    def f(x, y, z): a0 = s * np.interp(y, (.095, .52, .93), (.115, .11, .098)).astype(np.float32); a1 = s * np.interp(y, (.095, .52, .93), (.115, .11, .098 * _g ** .5)).astype(np.float32); w = np.interp(y, _ly, _lw).astype(np.float32); return a0 + (x - a1) / w, y, z / w, np.minimum(w, 1)
    return f
_al = (0, .25, .30, .5, .62); _aw = (_g ** .9, _g ** .7, _g ** .6, _g ** .5, 1 + (_g ** .5 - 1) * .6)
def warp_arm(s):
    a = K['ang']; d = (s * math.sin(a), -math.cos(a)); n = (-s * math.cos(a), -math.sin(a)); ox, oy = s * SHX, 1.44
    def f(x, y, z):
        px, py = x - ox, y - oy; l = px * d[0] + py * d[1]; i = px * n[0] + py * n[1]; w = np.interp(l / K['al'], _al, _aw).astype(np.float32); i = i / w; return ox + d[0] * l + n[0] * i, oy + d[1] * l + n[1] * i, (z + .01) / w - .01, np.minimum(w, 1)
    return f
def through(sh, w, grow, move=False):
    """a shape seen through a warp; grow(c) says where its centre goes and how much it may swell"""
    c, r = grow(sh.c, sh.r)
    if move: return Shape(lambda x, y, z, d: sh.f(*w(x, y, z)[:3], d), c, r)
    def f(x, y, z): X, Y, Z, m = w(*np.broadcast_arrays(x, y, z)); return sh.f(X, Y, Z) * m
    return Shape(f, c, r)
def _gt(c, r): t = np.linspace(c[1] - r, c[1] + r, 9); wx, wz = np.interp(t, _ty, _tx), np.interp(t, _ty, _tz); k = max(wx.max(), wz.max(), 1); w = np.interp(c[1], _ty, _tx), np.interp(c[1], _ty, _tz); return V(c[0] * w[0], c[1], c[2] * w[1]), r * k + abs(c[0]) * (wx.max() - wx.min()) + .006
def _gl(c, r): return V(c[0] + np.sign(c[0]) * .098 * (_g ** .5 - 1) * np.clip((c[1] - .52) / .41, 0, 1), c[1], c[2]), r * max(1, _g ** .85) + .012 + .04 * max(0, _g - 1)
def _ga(c, r): return V(*c), r * max(1, _g ** .9) + .008 + .05 * max(0, _g - 1)
def refit(ops, part):
    """ops of the walker's trunk ('trunk'), arms ('arm') or legs ('leg') in this type's build"""
    if KIND == 'walker': return ops
    out = []
    for op, sh, k, bn in ops:
        if part == 'trunk': w, gr = warp_trunk, _gt
        elif part == 'leg': w, gr = warp_leg(1 if sh.c[0] > 0 else -1), _gl
        else: w, gr = warp_arm(1 if sh.c[0] > 0 else -1), _ga
        out.append((op, through(sh, w, gr, op == 'move'), k, bn))
    return out
def on_trunk(sh): return sh if KIND == 'walker' else through(sh, warp_trunk, _gt)

# ------------------------------------------------------------------ what each type adds. W = walker.py, all in this type's space
def _mirror(f): return [f(1), f(-1)]
def coil(b, c, size, r, turns, seed, k=.004, bone='spine', hang=0.):
    """a heap of gut: one long tube wandering inside an ellipsoid, optionally hanging out of it"""
    q = np.random.RandomState(seed); p = np.zeros(3); v = norm(q.normal(size=3)); P = []
    for i in range(turns * 9):
        v = norm(v + q.normal(0, .55, 3) - p * 1.1 * max(0, np.linalg.norm(p) - .55)); p = p + v * .30
        if np.linalg.norm(p) > 1: p = p / np.linalg.norm(p)
        P.append(V(*c) + p * V(*size) + V(0, -hang * (i / (turns * 9)) ** 2, 0))
    P = curve(P, len(P) * 3); s = np.arange(len(P))
    for a in range(0, len(P) - 1, 8): i = slice(a, min(a + 9, len(P))); b.ops.append(('add', tube(P[i], r * (1 + .16 * np.sin(s[i] * 1.15) + .10 * np.sin(s[i] * .37))), k, bone))

def lumps(b, spots, bone='chest', k=.020):
    """tumours: a big one with smaller ones budding from it"""
    for j, (c, r) in enumerate(spots):
        q = np.random.RandomState(j + 40); b.add(ell(c, (r, r * .92, r * .96)), k + r * .35, bone)
        for _ in range(7): d = norm(q.normal(size=3) + np.sign(c[0]) * V(.5, 0, 0) + V(0, .1, 0)); e = r * q.uniform(.22, .48); b.add(ball(V(*c) + d * r * .92, e), .006 + e * .25, bone)

def bare_feet(b):
    """starved feet: heel, instep with its tendons, long splayed toes with black nails"""
    for s in (1, -1):
        A = lambda sh, k: b.ops.append(('add', sh, k, 'foot' + ('L' if s > 0 else 'R'))); X = lambda x: s * x
        A(tube([(X(.1155), .120, -.018), (X(.1155), .075, -.028), (X(.1155), .040, -.044)], (.0290, .0290, .0255), .01), .016); A(ell((X(.1155), .024, -.050), (.0255, .0225, .0270)), .012)
        A(tube([(X(.1155), .085, -.008), (X(.1180), .060, .030), (X(.1200), .036, .075)], (.0270, .0255, .0210), .01), .016); A(ell((X(.1220), .022, .092), (.0400, .0165, .0260)), .014); A(rc((X(.1320), .022, -.030), (X(.1390), .018, .070), .0150, .0140), .014)
        for t in range(5):
            x0 = .0955 + .0135 * t; z0 = .100 - .0065 * max(0, t - 1); l = (.040, .040, .036, .031, .026)[t]; r = (.0105, .0076, .0072, .0068, .0066)[t]; sp = (t - 1.4) * .0028
            A(rc((X(.1130 + .0035 * t), .052, .030), (X(x0 + .002), .030, z0 - .006), .0032, .0034), .006)                     # tendon
            A(tube([(X(x0), .022, z0 - .012), (X(x0 + sp * .6), .0230, z0 + l * .45), (X(x0 + sp), .0105, z0 + l)], (r * 1.05, r, r * .92), .002), .0045)
            A(ell((X(x0 + sp), .0105 + r * .72, z0 + l + r * .25), (r * .66, .0016, r * .80), rot(.42, 0, 0)), .0005)
        b.ops.append(('cut', Shape(lambda x, y, z: y - .0008, (X(.118), -.05, .04), .2), .003, None))

def hide_extra(b, W):
    """more flesh, straight into the skin"""
    A = b.add
    if KIND == 'brute':
        A(ell((0, 1.070, .070), (.205, .175, .165)), .09, 'spine'); A(ell((0, .960, .085), (.190, .070, .120)), .06, 'hips'); b.both('add', lambda s: ell((s * .105, 1.325, .100), (.110, .085, .062), rot(.2, s * .3, s * .15)), .04, 'chest')
        A(ell((0, 1.500, -.075), (.150, .105, .095)), .06, 'chest'); A(tube([(.080 * math.cos(a), 1.545 + .012 * math.sin(a), -.010 + .085 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 18)], [.034] * 18), .03, 'neck')          # hump, rolls of the neck
        b.both('add', lambda s: ell((s * .085, 1.476, .052), (.052, .034, .040)), .03, 'chest'); A(ell((0, 1.585, .050), (.060, .030, .045)), .025, 'jaw'); b.both('add', lambda s: ell((s * .060, 1.640, .030), (.030, .040, .045)), .025, 'jaw')
        lumps(b, [((math.cos(i * 2.39 + .5) * .17 * 1.45, 1.25 + (i % 3) * .1, -.06 - abs(math.sin(i * 2.39 + .5)) * .08), .05 + (i % 4) * .018) for i in range(3)]); lumps(b, [((.150, 1.520, .020), .062), ((.105, 1.590, -.040), .040)]); lumps(b, [((.046, 1.722, .070), .026)], 'head', .008)      # one sits over the eye
        at = W.arm(-1)[2]; lumps(b, [(at(.40, .03), .040)], 'farmR')
    if KIND in ('brute', 'boss'):
        for s in (1, -1):        # arms and legs like tree trunks, one arm the heavier
            D, n, at = W.arm(s); R = axes(n, D, V(0, 0, 1)); q = 1.12 if s < 0 else 1.; sd = 'LR'[s < 0]; at = (lambda f: lambda L, z=0., i=0.: f(L, z, i))(at)
            A(ell(at(.030, -.005, .006), (.092 * q, .080, .088 * q), R), .05, 'uarm' + sd); A(ell(at(.130, .008, .004), (.070 * q, .105, .076 * q), R), .05, 'uarm' + sd); A(ell(at(.330, .002, .0), (.062 * q, .098, .062 * q), R), .045, 'farm' + sd); A(ell(at(.455, .002, .0), (.042 * q, .070, .042 * q), R), .035, 'farm' + sd)
            A(ell((s * .125, .770, .006), (.108, .170, .112)), .06, 'thigh' + sd); A(ell((s * .118, .560, -.004), (.076, .110, .078)), .05, 'thigh' + sd); A(ell((s * .115, .330, -.018), (.068, .130, .074)), .045, 'shin' + sd)
    if KIND == 'boss':
        A(ell((0, 1.120, .040), (.215, .180, .165)), .09, 'spine'); b.both('add', lambda s: ell((s * .135, 1.375, .100), (.150, .110, .052), rot(-.1, s * .35, s * .2)), .05, 'chest')
        A(ell((0, 1.500, -.090), (.210, .130, .110)), .07, 'chest'); b.both('add', lambda s: tube([(s * .030, 1.640, -.060), (s * .110, 1.560, -.050), (s * .220, 1.470, -.030)], (.040, .062, .060), .02), .04, 'chest'); A(ell((0, 1.560, .020), (.090, .060, .070)), .04, 'neck')
        lumps(b, [((math.cos(i * 2.39 + .5) * .17 * 1.7, 1.25 + (i % 3) * .1, -.06 - abs(math.sin(i * 2.39 + .5)) * .08), .05 + (i % 4) * .018) for i in range(9)], k=.03)
        lumps(b, [((.235, 1.545, .010), .085), ((.150, 1.640, -.030), .058), ((.095, 1.700, .000), .036), ((-.150, 1.600, -.060), .050)], k=.022); at = W.arm(1)[2]                                      # its left side has run wild
        for L, i, z, r in ((.10, -.03, .04, .075), (.24, -.05, -.02, .070), (.34, -.045, .035, .062), (.44, -.030, -.030, .055), (.40, .040, .020, .040)): lumps(b, [(at(L, z, i), r)], 'uarmL' if L < .27 else 'farmL', .03)
    if KIND == 'drowned':         # blown up by the gas in it: a drum of a belly, a swollen throat and hands
        A(ell((0, 1.070, .062), (.192, .160, .158)), .08, 'spine'); A(ell((0, .965, .060), (.165, .065, .105)), .05, 'hips'); A(ell((0, 1.545, .020), (.062, .050, .050)), .03, 'neck'); b.both('add', lambda s: ell((s * .052, 1.585, .040), (.030, .034, .036)), .025, 'jaw')
        for s in (1, -1):
            D, n, at = W.arm(s); R = axes(n, D, V(0, 0, 1)); sd = 'LR'[s < 0]; A(ell(at(.400, .002, .0), (.046, .095, .046), R), .035, 'farm' + sd); A(ell(at(.545, .002, .004), (.030, .048, .046), R), .022, 'hand' + sd); A(ell((s * .116, .300, -.010), (.066, .150, .070)), .04, 'shin' + sd)
    if KIND == 'screamer':        # throat swollen with the scream
        A(ell((0, 1.545, .030), (.034, .045, .030)), .016, 'neck'); b.both('add', lambda s: tube([(s * .040, 1.610, .020), (s * .030, 1.540, .038), (s * .014, 1.470, .034)], (.0062, .0070, .0052)), .006, 'neck')

def bone_extra(b, W):
    if KIND == 'runner' or KIND == 'boss':        # finger ends worn down to spikes of bone
        for s in (1, -1):
            for j, (p, r) in enumerate(W.fingers(s)): ax = norm(p[3] - p[2]); L = (.040 if j < 4 else .028) * (1.5 if KIND == 'boss' else 1); q = p[3] + ax * L - W.arm(s)[1] * -.006; b.ops.append(('add', tube([p[2], p[3] - ax * .002, (p[3] + q) / 2 + V(0, .002, 0), q], (r * .62, r * .58, r * .36, .0007), .002), .002, 'hand' + 'LR'[s < 0]))
    if KIND == 'boss':        # spines of bone through the back and the wild shoulder
        q = np.random.RandomState(6)
        for i in range(9): c = V((q.rand() - .5) * .12, 1.10 + .055 * i, -.150 - .045 * math.sin(i / 8 * math.pi)); d = norm(V((q.rand() - .5) * .5, .25 + .3 * q.rand(), -1)); L = .10 + .07 * q.rand(); b.add(tube([c, c + d * L * .55, c + d * L + V(0, .018, 0)], (.0150, .0095, .0010)), .004, 'chest' if i > 2 else 'spine')
        for c, d, L in (((.235, 1.600, .010), (.5, 1, .1), .13), ((.290, 1.560, -.030), (1, .7, -.3), .11), ((.190, 1.640, -.030), (.1, 1, -.4), .10)): c, d = V(*c), norm(V(*d)); b.add(tube([c - d * .03, c + d * L * .6, c + d * L + V(.012, 0, 0)], (.0160, .0095, .0010)), .004, 'uarmL')
    if KIND == 'crawler':        # the spine drags behind, thigh bones snapped
        for i in range(11): t = i / 10; c = V(.012 * math.sin(i * .9), .985 - .040 * i, -.050 - .060 * t ** 2); r = .0165 * (1 - .35 * t); b.add(ell(c, (r, .0125, r * .9)), .004, 'hips'); b.add(tube([c, c + V(0, -.006, -.030 * (1 - .3 * t))], (.0060, .0032)), .003, 'hips'); [b.add(tube([c, c + V(sd * .030 * (1 - .4 * t), .002, -.004)], (.0055, .0026)), .003, 'hips') for sd in (1, -1)]
        b.add(tube([(.104, .60, .004), (.108, .44, .006), (.109, .375, .008)], (.0150, .0145, .0120)), .004, 'thighL'); b.add(tube([(-.102, .80, .002), (-.104, .64, .004), (-.103, .565, .010)], (.0150, .0140, .0085)), .004, 'thighR'); b.add(ell((0, .960, -.030), (.095, .045, .055)), .02, 'hips')

def flesh_extra(b, W):
    if KIND == 'brute': coil(b, (.030, 1.045, .205), (.066, .098, .038), .0150, 9, 3); coil(b, (.036, .955, .222), (.030, .055, .018), .0125, 4, 8, hang=.05)
    if KIND == 'crawler': coil(b, (.020, .870, .030), (.080, .075, .060), .0125, 9, 4, bone='hips', hang=.12); coil(b, (-.035, .740, -.010), (.050, .110, .040), .0105, 6, 9, bone='hips', hang=.16)
    if KIND == 'boss': coil(b, (-.110, 1.150, .180), (.070, .075, .040), .0170, 7, 12)
    if KIND == 'drowned': coil(b, (.055, .985, .165), (.036, .040, .020), .0115, 4, 21, hang=.07)
    if KIND in ('crawler',):        # strings of meat round the broken bones
        q = np.random.RandomState(3)
        for (x, y0, y1, bn) in ((.108, .47, .375, 'thighL'), (-.103, .70, .575, 'thighR')):
            for i in range(11): a = i * 2.4; r = .030 + .012 * q.rand(); c = V(x + r * math.cos(a), y0, .004 + r * math.sin(a)); e = V(x + r * .8 * math.cos(a + .4), y1 + .05 * q.rand() - .05 * q.rand(), .006 + r * .8 * math.sin(a + .4)); b.add(tube(curve([c, (c + e) / 2 + V(*q.normal(0, .006, 3)), e], 7), np.linspace(.0075, .0016, 7)), .004, bn)

def wounds(W, G):
    """(shallow, deep): skin gone, and flesh gone too. None = the walker's own"""
    E = lambda c, r, R=None: on_trunk(ell(c, r, R)); ax = lambda s: axes(W.arm(s)[1], W.arm(s)[0], V(0, 0, 1)); at = lambda s, *a: W.arm(s)[2](*a); g = K['g']
    if KIND == 'runner':
        S = [E((.060, 1.345, .075), (.115, .100, .060), rot(0, 0, -.4)), E((-.118, 1.240, .020), (.050, .120, .090)), E((.112, 1.200, .030), (.045, .080, .070)), E((-.020, 1.075, .080), (.050, .075, .040), rot(0, 0, .4)), E((-.030, 1.340, -.100), (.100, .120, .050), rot(0, 0, .3)), E((.050, 1.120, -.090), (.055, .110, .050)),
             ell(at(1, .090, .020, -.01), (.050, .105, .050), ax(1)), ell(at(1, .400, .0, -.02), (.026, .085, .032), ax(1)), ell(at(-1, .230, .012, .0), (.030, .110, .038), ax(-1)), ell((.115, .690, .050), (.050, .140, .050)), ell((-.110, .330, .010), (.040, .105, .045)), ell((.112, .230, -.040), (.030, .090, .030)), ell((-.095, .820, .040), (.045, .060, .045))]
        D = [E((-.108, 1.255, .040), (.040, .075, .062), rot(0, 0, .22)), E((.112, 1.235, .035), (.030, .050, .055)), E((0, 1.300, .098), (.014, .070, .016))]
        for s in (1, -1):
            for p, r in W.fingers(s): S.append(ball(p[3], r * 1.55)); D.append(ball(p[3] + norm(p[3] - p[2]) * .003, r * 1.35))
        return S, D
    if KIND == 'brute':
        gash = rot(0, 0, -.12); S = [ell((.030, 1.040, .235), (.078, .135, .110), gash), ell(at(1, .16, .035), (.055, .060, .045), ax(1)), ell((.150, 1.550, .070), (.036, .030, .030)), ell(at(-1, .36, .045, .02), (.022, .075, .030), ax(-1)), ell((-.115, 1.330, .180), (.070, .012, .040), rot(0, 0, .5)), ell((-.100, 1.300, .180), (.070, .011, .040), rot(0, 0, .5)), ell((-.130, 1.360, .170), (.060, .010, .040), rot(0, 0, .5)), ell((-.115, .300, .040), (.030, .060, .035))]
        return S, [ell((.030, 1.040, .250), (.064, .118, .105), gash), ell(at(1, .165, .055), (.036, .040, .030), ax(1))]
    if KIND == 'crawler':
        a, b = G.body_wounds.__wrapped__(); S = [sh for _, sh, _, _ in a.ops] + [E((0, .995, .095), (.110, .075, .070)), E((.080, 1.080, .070), (.050, .080, .050))]; return S, [sh for _, sh, _, _ in b.ops] + [E((0, .955, .085), (.092, .085, .075))]
    if KIND == 'screamer':
        S = [ell((.004, 1.525, .062), (.013, .050, .024), rot(0, 0, .12)), ell(at(1, .400, .012, .006), (.020, .085, .022), ax(1)), ell(at(-1, .380, .014, .004), (.018, .100, .020), ax(-1)), ell((.108, .420, .045), (.024, .050, .024)), ell((-.114, .250, .025), (.020, .070, .024)), ell((-.106, .600, .055), (.030, .030, .026))]
        return S, [ell((.004, 1.522, .070), (.0075, .034, .024), rot(0, 0, .12)), ell(at(1, .420, .012, .010), (.011, .050, .018), ax(1))]
    if KIND == 'riot':
        return [ell(at(1, .10, .035), (.040, .045, .035), ax(1)), ell(at(-1, .420, .010, .0), (.020, .050, .026), ax(-1)), ell((-.100, .720, .070), (.035, .060, .035)), ell((.060, 1.500, .035), (.024, .030, .028))], [ell((.062, 1.500, .040), (.014, .018, .020))]
    if KIND == 'lineman':        # bitten through the shirt into the belly, the throat opened, one forearm chewed to the bone
        S = [E((-.080, 1.095, .100), (.052, .085, .055), rot(0, 0, .25)), ell((.022, 1.505, .052), (.030, .034, .030), rot(0, 0, .3)), ell(at(1, .400, .012, .010), (.028, .095, .034), ax(1)), ell(at(-1, .330, .020, .0), (.018, .050, .026), ax(-1)), ell((-.105, .515, .062), (.032, .048, .032)), ell((.110, .330, -.030), (.026, .050, .026))]
        return S, [E((-.080, 1.090, .112), (.036, .062, .046), rot(0, 0, .25)), ell((.024, 1.503, .060), (.017, .022, .022)), ell(at(1, .410, .016, .014), (.017, .062, .026), ax(1))]
    if KIND == 'drowned':        # what the fish and crabs have been at: soft edges, fingertips gone to the bone, the belly split low under the jacket
        S = [E((.050, .985, .130), (.058, .052, .070), rot(0, 0, -.3)), ell(at(1, .410, .020, .010), (.030, .080, .040), ax(1)), ell(at(-1, .180, .030, .010), (.036, .060, .040), ax(-1)), ell((-.112, .560, .060), (.040, .070, .040)), ell((.120, .300, .030), (.030, .090, .050)), ell((-.112, .215, -.030), (.030, .050, .040)), ell((.050, 1.520, .050), (.030, .026, .030))]
        D = [E((.050, .985, .142), (.040, .034, .060), rot(0, 0, -.3)), ell(at(1, .420, .026, .016), (.020, .052, .030), ax(1)), ell((.122, .300, .040), (.016, .060, .034))]
        for s in (1, -1):
            for j, (p, r) in enumerate(W.fingers(s)):
                if (j + (s > 0)) % 2: S.append(ball(p[3], r * 1.7)); D.append(ball(p[3] + norm(p[3] - p[2]) * .003, r * 1.45))
        return S, D
    if KIND == 'patient':        # opened from the collarbones down and stapled shut again; it did not hold
        S = [E((0, 1.330, .100), (.0085, .105, .040)), E((0, 1.215, .100), (.020, .040, .040)), E((-.040, 1.428, .080), (.046, .0065, .040), rot(0, 0, -.55)), E((.040, 1.428, .080), (.046, .0065, .040), rot(0, 0, .55)), ell(at(1, .400, .010, .0), (.022, .095, .030), ax(1)), ell(at(-1, .385, .030, .0), (.012, .022, .012), ax(-1)), ell(at(-1, .130, .030, .0), (.022, .045, .026), ax(-1)),
             ell((.110, .540, .058), (.026, .034, .020)), ell((-.112, .505, .056), (.022, .026, .020)), ell((-.114, .270, .030), (.018, .085, .024)), ell((-.052, 1.525, .020), (.026, .036, .030))]
        return S, [E((0, 1.215, .108), (.011, .030, .036)), E((0, 1.340, .108), (.0032, .080, .030)), ell((-.058, 1.525, .024), (.015, .022, .022))]
    if KIND == 'boss':
        S = [E((-.085, 1.250, .075), (.082, .130, .080), rot(0, 0, .2)), E((-.060, 1.130, .100), (.070, .075, .060)), E((.075, 1.330, .090), (.060, .012, .040), rot(0, 0, .4)), E((.065, 1.300, .090), (.060, .011, .040), rot(0, 0, .4)), ell(at(-1, .150, .050, .0), (.055, .100, .050), ax(-1)), ell(at(-1, .400, .010, -.02), (.036, .100, .042), ax(-1)), ell((-.170, .680, .080), (.060, .110, .060)), E((0, 1.330, -.110), (.070, .160, .050)), ell((.300, 1.570, .070), (.045, .045, .045)), ell(at(1, .250, .060, -.05), (.040, .050, .040), ax(1)), ell((.120, .330, .050), (.036, .080, .040))]
        D = [E((-.088, 1.265, .078), (.062, .098, .075), rot(0, 0, .2)), E((-.060, 1.140, .110), (.052, .055, .055)), ell((.310, 1.575, .085), (.026, .026, .030))]
        for s in (1, -1):
            for p, r in W.fingers(s): S.append(ball(p[3], r * 1.6)); D.append(ball(p[3] + norm(p[3] - p[2]) * .004, r * 1.4))
        return S, D

def face(G):
    """(shallow, deep) wounds of the head"""
    m = lambda c, r, R, s: ell((s * c[0], c[1], c[2]), r, rot(R[0], s * R[1], s * R[2])); cheek = lambda s: m((.0420, 1.6100, .0640), (.0230, .0260, .0330), (.35, .55, 0), s); cheeki = lambda s: m((.0420, 1.6060, .0660), (.0220, .0165, .0240), (.42, .55, 0), s)
    if KIND == 'walker': return [G.CHEEK, G.SCALP, G.NOSE, G.BITE, G.BROW, G.CHIN], [G.CHEEK_IN, G.SCALP_IN, G.NOSE_IN]
    if KIND == 'runner': return [cheek(1), cheek(-1), ell((0, 1.6060, .1000), (.0370, .0330, .0300)), G.NOSE, ell((.0300, 1.7700, .0100), (.0560, .0480, .0750), rot(.1, 0, -.4)), ell((-.0560, 1.5300, .0120), (.0290, .0430, .0320)), ell((.030, 1.500, .030), (.040, .030, .030))], [cheeki(1), cheeki(-1), G.NOSE_IN, ell((.0300, 1.7850, .0300), (.0330, .0290, .0420), rot(.1, 0, -.4))]
    if KIND == 'brute': return [ell((-.020, 1.5600, .0900), (.0330, .0130, .0250), rot(0, 0, .2)), ell((-.0350, 1.7450, .0800), (.0060, .0320, .0200), rot(0, 0, .5)), m((.0480, 1.6250, .0640), (.0200, .0100, .0250), (0, .5, .5), -1), ell((-.030, 1.7900, -.010), (.030, .024, .040))], [ell((-.030, 1.8000, -.010), (.018, .024, .026))]
    if KIND == 'crawler': return [ell((.0420, 1.6500, .0680), (.0380, .0720, .0520), rot(0, .3, -.1)), ell((.0350, 1.7600, .0500), (.0420, .0420, .0420)), G.NOSE, ell((.0100, 1.5650, .0850), (.0300, .0160, .0200)), ell((-.0350, 1.5200, .0250), (.0260, .0220, .0220))], [ell((.0440, 1.6420, .0720), (.0300, .0560, .0440), rot(0, .3, -.1)), ell((.0400, 1.7650, .0520), (.0320, .0340, .0380)), G.NOSE_IN]
    if KIND == 'screamer': return [m((.0400, 1.6000, .0640), (.0170, .0360, .0330), (.35, .55, 0), 1), m((.0400, 1.6000, .0640), (.0170, .0360, .0330), (.35, .55, 0), -1), m((.0180, 1.6620, .1000), (.0026, .0300, .0120), (0, .3, .1), 1), m((.0310, 1.6600, .0920), (.0026, .0340, .0120), (0, .3, .1), 1), m((.0240, 1.6600, .0960), (.0026, .0320, .0120), (0, .3, .1), -1)], [m((.0400, 1.5960, .0680), (.0130, .0270, .0230), (.42, .55, 0), 1), m((.0400, 1.5960, .0680), (.0130, .0270, .0230), (.42, .55, 0), -1)]
    if KIND == 'riot': return [m((.0420, 1.6200, .0640), (.0260, .0330, .0330), (.35, .55, 0), -1), ell((.0200, 1.5750, .0850), (.0200, .0120, .0180)), ell((.0180, 1.6480, .1040), (.0060, .0180, .0140), rot(0, 0, .5))], [m((.0420, 1.6140, .0660), (.0220, .0210, .0240), (.42, .55, 0), -1)]
    if KIND == 'lineman': return [cheek(1), ell((.0060, 1.5980, .0980), (.0300, .0200, .0240), rot(0, 0, .35)), G.NOSE, ell((.0400, 1.7050, .0800), (.0240, .0260, .0260)), ell((-.0330, 1.5480, .0660), (.0240, .0130, .0220), rot(0, 0, -.3))], [cheeki(1), G.NOSE_IN, ell((.0400, 1.7030, .0840), (.0150, .0160, .0200))]
    if KIND == 'drowned': return [cheek(-1), ell((0, 1.6030, .1000), (.0400, .0330, .0300)), G.NOSE, ell((.0520, 1.7150, .0500), (.0200, .0240, .0300)), ell((-.0300, 1.5480, .0660), (.0260, .0140, .0240), rot(0, 0, .3))], [cheeki(-1), G.NOSE_IN, ell((.0540, 1.7150, .0560), (.0110, .0140, .0200))]
    if KIND == 'patient': return [cheek(-1), Shape(flap, (.05, 1.775, .02), .12), ell((.0180, 1.5650, .0850), (.0240, .0100, .0200)), ell((-.0200, 1.6480, .1000), (.0050, .0200, .0140), rot(0, 0, -.5))], [cheeki(-1), Shape(lambda x, y, z: flap(x, y, z) + .0022, (.05, 1.775, .02), .12)]
    if KIND == 'boss': return [cheek(1), ell((-.0400, 1.6100, .0700), (.0290, .0330, .0360)), ell((0, 1.6040, .0980), (.0370, .0330, .0300)), G.NOSE, ell((-.0300, 1.7650, .0400), (.0500, .0450, .0550), rot(.1, 0, .4)), ell((.0100, 1.5400, .0700), (.0500, .0220, .0400))], [cheeki(1), cheeki(-1), G.NOSE_IN, ell((-.0320, 1.7800, .0450), (.0340, .0320, .0400), rot(.1, 0, .4))]

def severed(x, y, z, G):
    """> 0 where the body has been torn away (skin, flesh, bone)"""
    n = G.fbm(x, y, z, 32, 3, 5.) - .5; cut = np.where(x > 0, .455, .690); return cut + .085 * n - y, cut - .030 + .060 * n - y

def flap(x, y, z):
    """a surgeon's horseshoe cut over the left temple"""
    q = np.sqrt((y - 1.772) ** 2 + ((z - .018) / 1.25) ** 2); return np.maximum(np.maximum(np.abs(q - .036) - .0030, .012 - x), 1.748 - y)
def patient_kit(b, W, h):
    """what the ward left on it: bandages, a tube in the throat, a torn drip, a wristband, a toe tag. h = the skin"""
    A = lambda sh, k, bn: b.ops.append(('add', sh, k, bn)); mem = threading.local()
    def H(x, y, z):        # many small things sit on the same patch of skin: work it out once
        m = getattr(mem, 'v', None)
        if m is None or m[0] is not x or m[1] is not y or m[2] is not z: m = mem.v = (x, y, z, h.field(x, y, z))
        return m[3]
    saw = lambda u, w: (u / w) % 1
    def on(f, c, r, t, bn, k=.0015): A(Shape(lambda x, y, z: smax(H(x, y, z) - (t(x, y, z) if callable(t) else t), f(x, y, z), .0012), c, r), k, bn)          # follows the skin at height t inside the outline f
    eye = lambda x, y, z: y - 1.729 + .75 * x + .10 * z; an = lambda x, z: np.arctan2(x, z + .01)
    on(lambda x, y, z: np.abs(eye(x, y, z)) - .0290 - .0016 * np.sin(an(x, z) * 9), (0, 1.735, 0), .19, lambda x, y, z: .0034 + .0016 * saw(eye(x, y, z) + .006 * an(x, z), .0135) + .0030 * np.exp(-(((x - .036) / .024) ** 2 + ((y - 1.692) / .020) ** 2)) * (z > 0), 'head')
    on(lambda x, y, z: np.abs(eye(x, y, z) * .8 + .022 * np.sin(an(x, z) * 1. + .6)) - .0170, (0, 1.735, 0), .19, lambda x, y, z: .0056 + .0010 * saw(eye(x, y, z), .011), 'head')
    for i in range(9):        # staples along the cut
        a = -.25 + i * (math.pi + .5) / 8; cy, cz = 1.772 + .036 * math.sin(a), .018 + 1.25 * .036 * math.cos(a); dy, dz = math.sin(a), math.cos(a)
        if cy < 1.752: continue
        on(lambda x, y, z, cy=cy, cz=cz, dy=dy, dz=dz: np.maximum(np.maximum(np.abs((y - cy) * dz - (z - cz) * dy) - .0011, np.abs((y - cy) * dy + (z - cz) * dz) - .0072), .012 - x), (.06, cy, cz), .06, .0016, 'head', .0006)
    on(lambda x, y, z: np.maximum(np.maximum(np.abs(y - 1.518) - .0125 + .10 * np.abs(x), np.abs(x) - .034), -z), (0, 1.518, .05), .06, .0036, 'neck'); on(lambda x, y, z: np.maximum(np.abs(y - 1.520 + .42 * np.minimum(z - .03, 0)) - .0050, np.abs(x) - .078), (0, 1.535, 0), .11, .0020, 'neck')          # flange and its tie
    A(tube([(0, 1.520, .030), (0, 1.518, .064), (0, 1.512, .090)], (.0098, .0098, .0094)), .0015, 'neck'); A(tube([(0, 1.5125, .086), (0, 1.5115, .092)], (.0122, .0122)), .001, 'neck'); b.ops.append(('cut', tube([(0, 1.518, .048), (0, 1.510, .108)], (.0066, .0066)), .0006, None))
    for x_, y_ in ((-.072, 1.402), (.078, 1.420)): on(lambda x, y, z, x_=x_, y_=y_: np.maximum(np.sqrt((x - x_) ** 2 + (y - y_) ** 2) - .0165, .02 - z), (x_, y_, .08), .06, .0014, 'chest', .0006); on(lambda x, y, z, x_=x_, y_=y_: np.maximum(np.sqrt((x - x_) ** 2 + (y - y_) ** 2) - .0050, .02 - z), (x_, y_, .08), .05, .0052, 'chest', .0006)          # heart monitor pads
    def arm_(s):
        D, n, at = W.arm(s); o = at(0)
        def f(x, y, z): px, py = x - o[0], y - o[1]; l = (px * D[0] + py * D[1]) / K['al']; k = px * n[0] + py * n[1]; return l, k, z - o[2]
        return f, at
    f, at = arm_(1); on(lambda x, y, z: (lambda l, k, w: np.maximum(np.abs(l - .400) - .070 - .010 * np.sin(np.arctan2(k, w) * 2 + 1), np.sqrt(k * k + w * w) - .075))(*f(x, y, z)), at(.40), .13, lambda x, y, z: (lambda l, k, w: .0030 + .0018 * saw(l + .0032 * np.arctan2(k, w), .0200))(*f(x, y, z)), 'farmL')
    g, at = arm_(-1); on(lambda x, y, z: (lambda l, k, w: np.maximum(np.abs(l - .487) - .0085, np.sqrt(k * k + w * w) - .070))(*g(x, y, z)), at(.487), .08, .0030, 'farmR')          # wristband
    for l0 in (.352, .400): on(lambda x, y, z, l0=l0: (lambda l, k, w: np.maximum(np.maximum(np.abs(l - l0 - .15 * k) - .0065, np.abs(k) - .030), -w))(*g(x, y, z)), at(l0, .03), .06, .0012, 'farmR', .0006)          # tape over the needle
    p = at(.395, .034); q = at(.345, .046); r = at(.372, .068); A(rc(p, q, .0040, .0052), .0008, 'farmR')
    A(tube(curve([q, at(.320, .062), r, r + V(-.012, -.050, .012), r + V(.006, -.105, .002), r + V(-.010, -.150, .016)], 26), [.0033] * 26), .0008, 'farmR')
    A(tube([(.0955, .034, .128), (.100, .024, .150), (.110, .010, .166)], (.0016, .0016, .0016)), .0006, 'footL'); A(tube([(.0955 + .0125 * math.cos(a), .0225 + .0125 * math.sin(a), .128) for a in np.linspace(0, 2 * math.pi, 14)], [.0016] * 14), .0006, 'footL'); A(box((.119, .0065, .190), (.0165, .0013, .0270), .001), .0005, 'footL')          # toe tag

HAT = V(0, 1.752, -.006); HAT_R = rot(-.13, 0, .055); LAMP = V(0, .046, .150)          # hat centre and tilt (pushed back, crooked), lamp in hat space
CABLE = curve([(.020, 1.800, .120), (.085, 1.812, .070), (.112, 1.795, -.010), (.095, 1.750, -.110), (.060, 1.640, -.105), (.052, 1.540, -.098), (.060, 1.440, -.128)], 40)
def on_cable(x, y, z):        # points on the lamp's cable, for its paint
    d = np.full(np.shape(x), 9., np.float32)
    for p, q in zip(np.float32(CABLE)[:-1], np.float32(CABLE)[1:]):
        e = q - p; t = np.clip(((x - p[0]) * e[0] + (y - p[1]) * e[1] + (z - p[2]) * e[2]) / float(e @ e), 0, 1); d = np.minimum(d, (x - p[0] - t * e[0]) ** 2 + (y - p[1] - t * e[1]) ** 2 + (z - p[2] - t * e[2]) ** 2)
    return d < .0048 ** 2
def hard_hat(b):
    """a ribbed safety helmet with a short peak, a miner's lamp on a rubber strap, the cable down the neck"""
    A = lambda sh, k, bn='head': b.ops.append(('add', sh, k, bn)); L = loc(HAT, HAT_R); rx, ry, rz = .1160, .1080, .1400
    def shell(x, y, z):
        u, v, w = L(x, y, z); r = np.sqrt((u / rx) ** 2 + (v / ry) ** 2 + (w / rz) ** 2) + 1e-6; d = (r - 1) * .1180
        rib = .0042 * bump(u, 0, .0095) * sstep(-.13, -.09, w) + .0026 * (bump(u, .036, .0060) + bump(u, -.036, .0060)) * sstep(.09, .04, np.abs(w))          # crown ribs
        dome = np.maximum(np.abs(d - rib * .5) - .0024 - rib * .5, -v - .002)
        a = np.arctan2(u, w); q = np.sqrt((u / rx) ** 2 + (w / rz) ** 2); peak = .060 + .235 * np.exp(-(a / .62) ** 4); e = (q - 1 - peak) * .1250; dip = v + .0040 + .055 * np.maximum(q - 1, 0) ** 1.0 * .32
        brim = np.maximum(np.maximum(np.abs(dip) - .0022, e), (.985 - q) * .125); lip = np.sqrt(e ** 2 + (dip + .0012) ** 2) - .0034
        crack = np.abs(u + .050 + .010 * np.sin(w * 95) + .20 * (v - .06)) - .0011 * sstep(.02, .06, v)          # split over the empty eye
        return np.maximum(np.minimum(smin(dome, brim, .004), lip), -np.maximum(crack, np.maximum(.025 - v, -.02 - w)))
    A(Shape(shell, HAT + V(0, .035, .02), .215), .0008)
    def strap(x, y, z):        # rubber band round the dome, with two hooks
        u, v, w = L(x, y, z); r = np.sqrt((u / rx) ** 2 + (v / ry) ** 2 + (w / rz) ** 2) + 1e-6; return np.maximum(np.abs((r - 1) * .1180 - .0046) - .0016, np.abs(v - .046 + .10 * (.15 - w) * .35) - .0110)
    A(Shape(strap, HAT + V(0, .03, 0), .19), .0006)
    def lamp(x, y, z):
        u, v, w = L(x, y, z); u, v, w = u - LAMP[0], v - LAMP[1], w - LAMP[2]; r = np.sqrt(u * u + v * v); body = smax(r - .0285, np.abs(w + .006) - .0170, .004); bez = np.maximum(np.abs(r - .0290) - .0035, np.abs(w - .0125) - .0050); fins = np.maximum(np.maximum(np.abs(u) - .0230, np.abs(v) - .0290), np.maximum(np.abs(w + .024) - .008, .0016 - np.abs(np.modf(np.abs(v * 160))[0] - .5) * .0062))
        lens = np.maximum(r - .0262, np.abs(w - .0098) - .0030); clip = np.maximum(np.maximum(np.abs(u) - .0120, np.abs(v + .034) - .010), np.abs(w + .010) - .0060); return np.minimum.reduce([np.maximum(body, -np.maximum(r - .0255, .0080 - w)), bez, fins, lens, clip])
    A(Shape(lamp, HAT + V(0, .055, .150), .065), .0010)
    A(tube(CABLE, [.0034] * 40), .0008)          # cable to the battery
    b.both('add', lambda s: tube([(s * .092, 1.742, .012), (s * .078, 1.680, .030), (s * .066, 1.622, .046)], (.0032, .0032, .0030)), .0008, 'head')          # chin strap, hanging open
def poly(x, y, z, P):
    """distance to a polyline, and how far along it (0..1) the nearest point lies"""
    d = np.full(np.broadcast_shapes(np.shape(x), np.shape(y), np.shape(z)), 9., np.float32); u = np.zeros_like(d); P = np.float32(P); n = len(P) - 1
    for i, (p, q) in enumerate(zip(P[:-1], P[1:])):
        e = q - p; t = np.clip(((x - p[0]) * e[0] + (y - p[1]) * e[1] + (z - p[2]) * e[2]) / float(e @ e + 1e-9), 0, 1); k = (x - p[0] - t * e[0]) ** 2 + (y - p[1] - t * e[1]) ** 2 + (z - p[2] - t * e[2]) ** 2; m = k < d; d = np.where(m, k, d); u = np.where(m, (i + t) / n, u)
    return np.sqrt(d), u
SEA = {}          # the drowned one's kit by material: vest, web, barn, mussel, weed (ghoul.py paints them apart)
SEAMS = (1.118, 1.212, 1.306)
def sea_kit(b, W, h):
    """a work life jacket of foam blocks, and everything that has settled on it and on him. h = the skin"""
    mem = threading.local()
    def H(x, y, z):
        m = getattr(mem, 'v', None)
        if m is None or m[0] is not x or m[1] is not y or m[2] is not z: m = mem.v = (x, y, z, np.minimum(h.field(x, y, z), 9.))
        return m[3]
    for k in ('vest', 'web', 'barn', 'mussel', 'weed'): SEA[k] = type(b)()
    def put(k, sh, sm, bn): SEA[k].ops.append(('add', sh, sm, bn)); b.ops.append(('add', sh, .0012, bn))
    sq = lambda u, v, hu, hv, r: np.sqrt(np.maximum(np.abs(u) - hu + r, 0) ** 2 + np.maximum(np.abs(v) - hv + r, 0) ** 2) + np.minimum(np.maximum(np.abs(u) - hu + r, np.abs(v) - hv + r), 0) - r
    groove = lambda y: sum(bump(y, s, .0050) for s in SEAMS)
    def front(x, y, z):        # two panels, open down the middle where it has burst its zip
        gap = .010 + .030 * sstep(1.22, 1.03, y); w = .1560 - .030 * sstep(1.32, 1.44, y); u = np.abs(x) - (gap + w) / 2; o = np.maximum(sq(u, y - 1.235, (w - gap) / 2, .205, .022), .012 - z)
        return smax(np.abs(H(x, y, z) - .027) - .0215 + .0085 * groove(y), o, .016)
    def back(x, y, z): w = .150 - .028 * sstep(1.34, 1.45, y); return smax(np.abs(H(x, y, z) - .022) - .0165 + .0065 * groove(y), np.maximum(sq(x, y - 1.270, w, .190, .025), z + .020), .014)
    def yoke(x, y, z): return smax(np.abs(H(x, y, z) - .018) - .0125, np.maximum.reduce([np.abs(np.abs(x) - .104) - .034, 1.415 - y, y - 1.512, np.abs(z) - .110]), .010)          # over the shoulders
    put('vest', Shape(front, (0, 1.235, .15), .34), .004, 'chest'); put('vest', Shape(back, (0, 1.270, -.12), .33), .004, 'chest'); put('vest', Shape(yoke, (0, 1.47, 0), .22), .004, 'chest')
    put('vest', tube(curve([(.098 * math.cos(a), 1.512 + .022 * math.sin(-a), -.022 + .092 * math.sin(a)) for a in np.linspace(math.radians(-212), math.radians(32), 20)], 30), [.0235 * min(1, .42 + .20 * min(i, 29 - i)) for i in range(30)], .004), .016, 'chest')          # the head rest, a fat roll
    for y0 in (1.165, 1.045):        # webbing round the waist and chest, buckled in front, one end hanging
        put('web', Shape(lambda x, y, z, y0=y0: np.maximum(np.abs(H(x, y, z) - np.where((np.abs(x) < .160) & (z > 0), .0500, np.where(np.abs(x) < .152, .0400, .0085)) * (1 if y0 > 1.1 else 1)) - .0022, np.maximum(np.abs(y - y0 - .02 * x) - .0165, np.abs(x) - .24)), (0, y0, 0), .30), .0008, 'spine')
        put('web', Shape(lambda x, y, z, y0=y0: np.maximum(np.maximum(np.abs(H(x, y, z) - .0550) - .0050, sq(x - .012, y - y0, .030, .0235, .006)), .03 - z), (.01, y0, .20), .10), .0008, 'spine')
    put('web', tube(curve([(.060, 1.045, .222), (.072, .985, .226), (.064, .905, .214), (.074, .850, .206)], 16), [.0062] * 16), .0008, 'hips')
    put('web', rc((-.104, 1.360, .176), (-.110, 1.318, .190), .0085, .0075), .0008, 'chest'); put('web', tube(curve([(-.092, 1.405, .160), (-.084, 1.380, .182), (-.104, 1.362, .184)], 8), [.0020] * 8), .0008, 'chest')          # whistle on its cord
    # ---- settlers: every one is dropped onto the surface and stands along its normal
    vest = SEA['vest']; fld = lambda P: np.minimum(h.at(P), vest.at(P)); q = np.random.RandomState(12)
    OFF = np.float32([(0, 0, 0)] + [s_ * 1.5e-3 * (np.arange(3) == i) for i in range(3) for s_ in (1, -1)])
    def land(P, off=0.):        # all seven samples of every point in one call: the field is slow to start, not to run
        P = np.float32(P).copy(); m = len(P)
        for _ in range(4):
            f = fld((P[None] + OFF[:, None]).reshape(-1, 3)).reshape(7, m); G = np.stack([f[1] - f[2], f[3] - f[4], f[5] - f[6]], 1); G /= np.linalg.norm(G, axis=1, keepdims=True) + 1e-9; P -= G * np.clip(f[0] - off, -.04, .04)[:, None]
        return P, G
    arm_ = lambda s, l, i=0., z=0.: W.arm(s)[2](l, i, z)
    beds = [((.105, 1.475, .050), .066, 36, .0140, 'chest'), ((-.120, 1.120, .190), .066, 30, .0125, 'spine'), ((.068, 1.745, .010), .050, 26, .0098, 'head'), ((.080, 1.300, -.170), .090, 34, .0135, 'chest'), (arm_(-1, .150, -.04, .02), .060, 22, .0115, 'uarmR'), (arm_(1, .330, -.03, .02), .045, 12, .0095, 'farmL'), ((-.130, .700, .080), .055, 13, .0110, 'thighR'), ((.120, .420, .060), .045, 10, .0095, 'shinL')]
    for c, sp, n, r0, bn in beds:
        P, N = land(V(*c) + q.normal(0, .50, (n, 3)) * sp); R = r0 * q.uniform(.55, 1.45, n) * np.where(q.rand(n) < .2, 1.3, 1)
        for p, a, r in zip(P, N, R):
            a = norm(a + q.normal(0, .16, 3)); ht = r * q.uniform(.75, 1.15); ph = q.rand() * 6
            t = norm(np.cross(a, V(.3, .9, .2))); w = np.cross(a, t)
            def barn(x, y, z, p=p, a=a, r=r, ht=ht, t=t, w=w, ph=ph):        # a ribbed volcano with a dark mouth
                dx, dy, dz = x - p[0], y - p[1], z - p[2]; l = dx * a[0] + dy * a[1] + dz * a[2]; u = dx * t[0] + dy * t[1] + dz * t[2]; v = dx * w[0] + dy * w[1] + dz * w[2]; rr = np.sqrt(u * u + v * v); th = np.arctan2(u, v); k = np.clip(l / ht, 0, 1)
                wall = rr - r * (1 - .52 * k ** .8) * (1 + .09 * np.cos(th * 6 + ph) + .03 * np.cos(th * 17)); return np.maximum(np.maximum(np.maximum(wall * .82, l - ht - r * .10 * np.cos(th * 3 + ph)), -l - .004), -np.maximum(rr - r * .30, ht * .42 - l))
            put('barn', Shape(barn, p + a * ht * .4, r * 1.25 + .002), .0006, bn)
    for c, sp, n, bn in (((.060, 1.345, .190), .034, 13, 'chest'), ((-.100, 1.480, -.040), .034, 11, 'chest'), ((-.040, 1.060, -.150), .040, 11, 'spine'), (arm_(-1, .400, -.03, 0), .030, 8, 'farmR')):          # mussels in a clump, points up
        P, N = land(V(*c) + q.normal(0, .6, (n, 3)) * sp)
        for p, a in zip(P, N):
            d = norm(a * .55 + q.normal(0, .55, 3) + V(0, .25, 0)); s_ = norm(np.cross(d, a + q.normal(0, .3, 3))); L = q.uniform(.0120, .0200); put('mussel', ell(p + d * L * .55, (L * .44, L, L * .30), axes(s_, d, np.cross(s_, d))), .0008, bn)
    def drape(pts, w, bn, seed, tail=0):        # a blade of kelp laid over him, crinkled, with a loose end
        P, N = land(curve([V(*p) for p in pts], 22), .0025); c = P.mean(0); g = np.random.RandomState(seed); ph = g.rand() * 6
        def f(x, y, z):
            d, u = poly(x, y, z, P); hw = w * (.45 + .75 * np.sin(np.pi * np.clip(u * .92 + .06, 0, 1)) ** .7) * (1 + .18 * np.sin(u * 46 + ph)); s_ = np.minimum(H(x, y, z), vest.field(x, y, z) if vest.ops else 9.); return np.maximum(np.abs(s_ - .0032 - .0030 * (.5 + .5 * np.sin(u * 70 + d * 420 + ph)) * sstep(.2, 1, d / w)) - .0019, d - hw)
        put('weed', Shape(f, c, float(np.linalg.norm(P - c, axis=1).max()) + w * 1.3 + .01), .0008, bn)
        for i in range(tail):
            a = P[-1] + V(*(g.normal(0, .35, 3) * w)); L = g.uniform(.07, .17); k = [a, a + V(g.normal(0, .008), -L * .45, .004 + g.normal(0, .006)), a + V(g.normal(0, .016), -L, g.normal(0, .010))]; put('weed', tube(curve(k, 10), np.linspace(.0052, .0014, 10) * g.uniform(.7, 1.2), .001), .002, bn)
    drape([(.150, 1.430, -.080), (.115, 1.510, .000), (.110, 1.440, .140), (.085, 1.300, .200), (.100, 1.140, .220)], .0190, 'chest', 1, 4); drape([(.140, 1.440, -.060), (.075, 1.520, .030), (.035, 1.400, .170), (.030, 1.250, .200)], .0130, 'chest', 2, 3)
    drape([(-.050, 1.500, -.090), (-.110, 1.400, -.170), (-.070, 1.220, -.170), (-.110, 1.050, -.160)], .0200, 'chest', 3, 5); drape([(.030, 1.815, .060), (.055, 1.800, -.020), (.090, 1.720, -.040), (.085, 1.640, -.030)], .0130, 'head', 4, 3); drape([(-.010, 1.820, .050), (-.050, 1.800, .010), (-.086, 1.730, .010), (-.082, 1.650, .010)], .0095, 'head', 5, 3)
    for s, l0, sd in ((1, .060, 6), (1, .300, 7), (-1, .250, 8)): drape([arm_(s, l0, -.06, .02), arm_(s, l0 + .03, 0, .07), arm_(s, l0 + .07, .05, .02)], .0120, ('uarm' if l0 < .2 else 'farm') + 'LR'[s < 0], sd, 4)
    drape([(-.150, 1.030, .120), (-.135, .930, .130), (-.120, .800, .100), (-.130, .690, .090)], .0170, 'thighR', 9, 3)
    for u in (-.155, -.128, .140): a, _ = land([V(u, .985, .16 - .9 * abs(u) ** 1.6)], .006); L = q.uniform(.10, .20); put('weed', tube(curve([a[0], a[0] + V(q.normal(0, .01), -L * .5, .006), a[0] + V(q.normal(0, .02), -L, .002)], 10), np.linspace(.0062, .0014, 10), .001), .002, 'hips')
def tor_(c, n, D, r, w=.0016):
    f = loc(c, axes(n, D, V(0, 0, 1)))
    def g(x, y, z): u, v, t = f(x, y, z); return np.maximum(np.abs(np.sqrt((v / 1.2) ** 2 + t * t) - r * .72) - w, np.abs(u) - .06)
    return Shape(g, c, .07)
def gear(b, W, h=None):
    """the riot officer's kit, as hard shapes with their own layer"""
    if KIND == 'patient': return patient_kit(b, W, h)
    if KIND == 'lineman': return hard_hat(b)
    if KIND == 'drowned': return sea_kit(b, W, h)
    if KIND != 'riot': return
    A = lambda sh, k, bn: b.ops.append(('add', sh, k, bn)); X = lambda sh, k=.002: b.ops.append(('cut', sh, k, None))
    H = V(0, 1.722, -.012); R = rot(-.16, 0, 0); L = loc(H, R)
    def shell(x, y, z):        # helmet: a thick shell, open below and in front, with a rolled rim
        u, v, w = L(x, y, z); r = np.sqrt((u / .1290) ** 2 + (v / .1240) ** 2 + (w / .1460) ** 2) + 1e-6; d = (r - 1) * .1330; s = np.abs(d + .0030) - .0036; edge = -(v + .040 + .055 * sstep(.02, -.06, w)); brow = np.minimum(w - .020, .052 - v); op = np.maximum(edge, np.minimum(brow, np.abs(u) * -1 + .9)); rim = np.sqrt((d + .001) ** 2 + op ** 2) - .0058
        ridge = d - .0020 * bump(u, 0, .016) - .0018 * (bump(u, .052, .004) + bump(u, -.052, .004)); s = np.maximum(ridge, -(d + .0066)); return np.minimum(smax(s, op, .002), rim)
    A(Shape(shell, H, .165), .001, 'head')
    def visor(x, y, z):        # flipped up over the brow, one side shattered
        q = loc(V(0, 1.722, 0), rot(-1.02, 0, 0))(x, y, z); u, v, w = q; r = np.sqrt(u * u + w * w / 1.16) ; s = np.abs(r - .1480) - .0018; e = np.maximum(np.abs(v - .030) - .062, .030 - w); jag = u * .8 + v * .55 - .092 + .016 * np.abs(np.modf(np.abs(v * 31 + u * 17))[0] - .5) * 2; return np.maximum(np.maximum(s, e), jag)
    A(Shape(visor, (0, 1.80, .06), .20), .0008, 'head'); b.both('add', lambda s: rc((s * .128, 1.722, 0), (s * .150, 1.722, 0), .017, .015), .002, 'head')
    A(Shape(lambda x, y, z: np.maximum(np.maximum(np.abs(np.sqrt(x * x + (z + .012) ** 2) - (.128 + (1.60 - y) * .20)) - .0045, np.abs(y - 1.605) - .052), z + .035), (0, 1.60, -.10), .17), .002, 'head')           # neck curtain
    b.both('add', lambda s: tube([(s * .112, 1.690, .020), (s * .080, 1.610, .045), (s * .030, 1.560, .085)], (.0052, .0050, .0050)), .001, 'head')                                # chin strap
    sx, g = K['sx'], K['g']
    def plate(z0, y0, hw, hh, bend, front, seams):
        def f(x, y, z):
            zz = z - z0 + front * bend * x * x; t = np.abs(zz) - .0150; w = hw * (1 - .22 * sstep(y0 + hh * .35, y0 + hh, y)); q = np.sqrt(np.maximum(np.abs(x) - w + .03, 0) ** 2 + np.maximum(np.abs(y - y0) - hh + .03, 0) ** 2) - .03; d = smax(t, q, .010)
            for s_ in seams: d = d + .0042 * bump(y, s_, .0040) + .0008 * bump(np.abs(y - s_), .010, .002)
            return d + .0030 * bump(np.abs(x), w * .42, .0030) * (y < y0 + hh * .2)
        return f
    A(Shape(plate(.142, 1.285, .165, .175, 1.9, 1, (1.20, 1.285, 1.37)), (0, 1.285, .12), .27), .004, 'chest'); A(Shape(plate(-.130, 1.290, .160, .180, 1.6, -1, (1.20, 1.30)), (0, 1.290, -.11), .27), .004, 'chest')
    b.both('add', lambda s: tube(curve([(s * .100, 1.420, .118), (s * .105, 1.492, .060), (s * .105, 1.500, -.030), (s * .100, 1.430, -.112)], 12), [.0190] * 12), .008, 'chest')                                            # shoulder straps
    A(Shape(lambda x, y, z: smax(smax(np.abs(np.sqrt((x / .192) ** 2 + ((z - .004) / .142) ** 2) - 1) * .160 - .0065, np.abs(y - 1.225) - .072, .006), .110 - np.abs(x), .004) + .0038 * (bump(y, 1.188, .0035) + bump(y, 1.225, .0035) + bump(y, 1.262, .0035)), (0, 1.225, 0), .23), .003, 'chest')          # side band
    A(tube([(.092 * math.cos(a), 1.488 + .010 * math.sin(a), -.008 + .078 * math.sin(a)) for a in np.linspace(math.radians(-245), math.radians(65), 22)], [.0185] * 22), .006, 'chest')                                         # collar
    for i, (x, w) in enumerate(((-.085, .034), (0, .030), (.080, .036))): A(box((x, 1.150, .160 - 1.9 * x * x), (w, .040, .018), .008), .002, 'chest'); X(box((x, 1.172, .178 - 1.9 * x * x), (w * 1.1, .0012, .004), .0006), .001)              # pouches
    A(box((.075, 1.395, .142), (.024, .034, .015), .006), .002, 'chest'); A(tube([(.092, 1.425, .142), (.094, 1.500, .120)], (.0045, .0030)), .001, 'chest')                                                                          # radio
    for s in (1, -1):
        D, n, at = W.arm(s); bn = 'LR'[s < 0]
        for i in range(3): c = at(.010 + .038 * i, 0., -.012); A(Shape(lambda x, y, z, c=c, i=i, D=D, n=n: (lambda l, k, w: np.maximum(np.maximum(np.abs(np.sqrt((k / .074) ** 2 + (w / .078) ** 2 + (l / .085) ** 2) - 1) * .072 - .0050, l - .034), k - .020))((x - c[0]) * D[0] + (y - c[1]) * D[1], (x - c[0]) * n[0] + (y - c[1]) * n[1], z - c[2]), c, .10), .002, 'uarm' + bn)     # shoulder shells
        A(ell(at(.268, -.012, -.022), (.034, .056, .046), axes(n, D, V(0, 0, 1))), .004, 'farm' + bn); A(ell(at(.268, -.014, -.046), (.018, .032, .026), axes(n, D, V(0, 0, 1))), .003, 'farm' + bn); X(tor_(at(.268, -.012, -.022), n, D, .041), .002)
        for l_ in (.225, .315): A(tube([at(l_, .052 * math.sin(a), .052 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 16)], [.0062] * 16), .002, 'farm' + bn)
        lx = s * .112
        def shin(x, y, z, lx=lx): r = np.sqrt((x - lx) ** 2 + (z + .004) ** 2); d = np.maximum(np.maximum(np.abs(r - .0640 - .012 * sstep(.20, .44, y)) - .0055, np.abs(y - .300) - .155), .012 - z); return d - .0045 * bump(x, lx, .010) + .0040 * (bump(y, .22, .004) + bump(y, .38, .004))
        A(Shape(shin, (lx, .30, .05), .20), .002, 'shin' + bn); A(ell((lx, .528, .058), (.058, .060, .034)), .004, 'shin' + bn); A(ell((lx, .528, .078), (.036, .040, .024)), .003, 'shin' + bn)
        for y in (.20, .40): A(tube([(lx + .064 * math.cos(a), y, -.004 + .066 * math.sin(a)) for a in np.linspace(math.pi, 2 * math.pi, 14)], [.0062] * 14), .002, 'shin' + bn)
        tx = s * .108
        def thigh(x, y, z, tx=tx, s=s): a = np.arctan2((x - tx) * s, z); r = np.sqrt((x - tx) ** 2 + (z + .002) ** 2); q = np.sqrt(np.maximum(np.abs(a - .25) - .72, 0) ** 2 * .008 + np.maximum(np.abs(y - .740) - .085, 0) ** 2) - .020; d = smax(np.abs(r - .094 - .05 * (y - .74)) - .0085, q, .006); return d + .0040 * (bump(y, .700, .0035) + bump(y, .780, .0035)) - .0020 * bump(q, -.012, .003)
        A(Shape(thigh, (tx, .74, .04), .19), .002, 'thigh' + bn)
        for y in (.690, .790): A(tube([(tx + .093 * math.cos(a), y, -.002 + .095 * math.sin(a)) for a in np.linspace(math.pi * .95, 2.05 * math.pi, 14)], [.0075] * 14), .002, 'thigh' + bn)
    A(Shape(lambda x, y, z: np.maximum(np.abs(np.sqrt((x / .186) ** 2 + (z / .140) ** 2) - 1) * .150 - .0060, np.abs(y - .995) - .024), (0, .995, 0), .20), .002, 'hips')                    # duty belt
    for x, w, h in ((.105, .028, .034), (-.100, .024, .030), (.055, .018, .026)): A(box((x, .985, .125 - .9 * x * x), (w, h, .018), .006), .002, 'hips')
    A(box((-.186, .940, .0), (.018, .070, .034), .010), .003, 'hips')

# ------------------------------------------------------------------ clothes
def skirt(b):
    if GOWN: b.add(tube([(0, 1.05, 0), (0, .80, .004), (0, .42, .012)], (.150, .172, .205), .03), .08)
def tear(what, x, y, z, L, th, rg, around, noise, E, W):
    """True where cloth is missing. E(c, r, k, R) = a ragged hole; None = the walker's tears"""
    right, left = x < -SHX - .01, x > SHX + .01; n1 = noise(np.sin(th) * 2.6, np.cos(th) * 2.6, y * 1.5, 1.7, 3, 3.) - .5; col = y > W.collar(x, z)
    leg = noise((np.abs(x) - .115) * 30, z * 30, np.where(x < 0, -7., 7.), 1.1, 3, 4.) - .5
    if what == 'shirt':
        if KIND == 'brute':
            neck = np.sqrt((x / (.142 + .03 * n1)) ** 2 + ((z - .02) / .150) ** 2); out = ((y > 1.375) & (neck < 1)) | (y > 1.62) | (y < .935 + .20 * n1); out |= (np.abs(x) > .235 + .03 * n1) & (y > 1.30) | (left | right) & (L > .030); d = np.minimum.reduce([E((.030, 1.040, .230), (.100, .160, .13)), E((-.115, 1.330, .185), (.080, .015, .06), .15, rot(0, 0, .5)), E((-.100, 1.300, .185), (.080, .013, .06), .15, rot(0, 0, .5)), E((.180, 1.180, -.02), (.05, .07, .09)), E((-.060, 1.250, -.17), (.080, .060, .07)), E((.150, 1.480, .02), (.075, .070, .09))]); return out | (d < 0)
        if KIND == 'crawler':
            out = col | (y < .960 + .24 * n1); out |= left & (L > .20 + .34 * (around(L) - .45)); out |= right & (L > .42 + .30 * (around(L, 2.6, 8.) - .45)); d = np.minimum.reduce([E((-.095, 1.235, .070), (.060, .095, .08)), E((.075, 1.120, .09), (.05, .09, .06)), E((.040, 1.370, .10), (.05, .05, .05)), E((.040, 1.300, -.11), (.08, .012, .06), .12, rot(0, 0, .5)), E((.030, 1.265, -.11), (.08, .012, .06), .12, rot(0, 0, .5)), E((-.060, 1.150, -.09), (.05, .06, .05))]); return out | (d < 0)
        if KIND == 'screamer':
            out = (y > W.collar(x, z) - .020 * (z > 0)) | (y < .520 + .16 * n1 + .04 * np.sin(th)); out |= (left | right) & (L > .205 + .10 * (around(L) - .45)) & ((y > 1.08) | (np.abs(x) > .27)); out |= (np.abs(x + .006 * np.sin(y * 9)) < .007 + .030 * sstep(1.40, 1.15, y)) & (z < -.02) & (y > 1.07)   # tied at the back below that
            d = np.minimum.reduce([E((.085, 1.120, .10), (.025, .05, .06)), E((-.120, .560, .14), (.035, .09, .10)), E((.170, .560, -.05), (.05, .09, .09)), E((-.070, 1.250, -.08), (.04, .05, .05))]); return out | (d < 0)
        if KIND == 'patient':
            out = (y > W.collar(x, z) - .016 * (z > 0)) | (y < .555 + .10 * n1 - .05 * np.sin(th + .8)); out |= (left | right) & (L > .235 + .09 * (around(L, 2.3, 4.) - .45)) & ((y > 1.08) | (np.abs(x) > .27)); out |= (np.abs(x - .010 + .005 * np.sin(y * 11)) < .006 + .022 * sstep(1.42, 1.20, y)) & (z < -.02) & (y > 1.10)
            d = np.minimum.reduce([E((.004, 1.300, .10), (.026, .110, .07)), E((.120, .600, .12), (.040, .100, .10)), E((-.160, .600, -.08), (.045, .080, .08)), E((-.130, 1.440, .03), (.030, .035, .05)), E((-.090, 1.030, .09), (.045, .012, .06), .12, rot(0, 0, .4))]); return out | (d < 0)
        if KIND == 'nurse':        # a scrub top: V-neck, short sleeves, straight hem
            ax = np.abs(x); return (y > 1.478 + .075 * sstep(.052, .100, ax)) | ((z > 0) & (y > 1.392 + 1.30 * ax)) | (y < .862) | ((left | right) & (L > .190))
        if KIND == 'captain': return col | (y < .930) | ((left | right) & (L > .480))
        if KIND == 'lineman':
            out = col | (y < .905 + .05 * n1); out |= (left | right) & (L > .455 + .10 * (around(L) - .45)); d = np.minimum.reduce([E((-.085, 1.105, .10), (.045, .080, .08)), E(W.arm(1)[2](.30, .03), (.03, .06, .04)), E((.105, 1.330, .10), (.045, .012, .05), .12, rot(0, 0, .5)), E((.04, 1.15, -.11), (.05, .012, .06), .12, rot(0, 0, -.4))]); return out | (d < 0)
        if KIND == 'drowned':
            out = col | (y < .900 + .10 * n1); out |= left & (L > .300 + .22 * (around(L) - .45)); out |= right & (L > .150 + .16 * (around(L, 2.4, 6.) - .45)); d = np.minimum.reduce([E((.050, .975, .15), (.070, .060, .08)), E(W.arm(1)[2](.16, .04), (.035, .05, .04)), E((.150, 1.05, -.05), (.04, .07, .06))]); return out | (d < 0)
        if KIND == 'riot':
            out = col | (y < .955); out |= (left | right) & (L > .500); d = np.minimum.reduce([E(W.arm(1)[2](.10, .045), (.045, .05, .04)), E(W.arm(-1)[2](.42, .02), (.03, .06, .035)), E(W.arm(1)[2](.40, -.02), (.02, .04, .03))]); return out | (d < 0)
    else:
        w = y > .995
        if KIND == 'nurse': return w | (y < .078)
        if KIND == 'captain': return w | (y < .190)
        if KIND == 'runner': return w | (y < np.where(x < 0, .600, .470) + .30 * leg) | (np.minimum.reduce([E((.115, .700, .06), (.05, .09, .05)), E((-.095, .830, .06), (.05, .05, .05)), E((-.11, .74, -.07), (.04, .07, .05))]) < 0)
        if KIND == 'brute': return (y > .975) | (y < np.where(x < 0, .330, .098) + np.where(x < 0, .30, .08) * leg) | (np.minimum.reduce([E((.14, .52, .09), (.05, .05, .05)), E((-.15, .72, .09), (.05, .015, .06), .15, rot(0, 0, .3)), E((.17, .85, -.05), (.03, .05, .05))]) < 0)
        if KIND == 'crawler': return (y > .985) | (y < np.where(x < 0, .740, .560) + .20 * leg) | ((y > .90) & (z > .02) & (np.abs(x) < .075 + .05 * leg)) | (E((.12, .74, .05), (.04, .06, .04)) < 0)
        if KIND == 'lineman': return w | (y < np.where(x < 0, .100, .150) + .05 * leg) | (np.minimum.reduce([E((-.105, .520, .07), (.04, .06, .05)), E((.125, .700, .06), (.05, .014, .05), .15, rot(0, 0, .3)), E((.11, .33, -.04), (.03, .06, .04))]) < 0)
        if KIND == 'riot': return w | (y < .100) | (np.minimum.reduce([E((-.100, .720, .08), (.05, .08, .05)), E((.13, .62, -.05), (.03, .05, .04))]) < 0)
        if KIND == 'drowned': return (y > .985) | (y < np.where(x < 0, .430, .190) + .26 * leg) | (np.minimum.reduce([E((-.120, .590, .08), (.05, .08, .05)), E((.140, .640, .04), (.04, .07, .05)), E((.11, .36, -.06), (.03, .08, .05))]) < 0)
        if KIND == 'boss': return (y > .985) | (y < np.where(x < 0, .420, .250) + .34 * leg) | (np.minimum.reduce([E((-.17, .68, .09), (.08, .13, .08)), E((.15, .54, .10), (.06, .05, .05)), E((.19, .80, -.04), (.04, .07, .06)), E((-.10, .60, -.11), (.05, .08, .05))]) < 0)
LOOK = {'shirt': (.300, .285, .250), 'trousers': (.040, .038, .040)} if KIND != 'nurse' else {'shirt': (.030, .150, .160), 'trousers': (.026, .132, .142)}
if KIND == 'captain': LOOK = {'shirt': (.088, .092, .052), 'trousers': (.088, .092, .052)}
if KIND == 'lineman': LOOK = {'shirt': (.052, .062, .080), 'trousers': (.040, .046, .058)}
if KIND == 'drowned': LOOK = {'shirt': (.060, .078, .088), 'trousers': (.046, .050, .036)}
def stains(g):
    """blood on the cloth: (centre, size, strength)"""
    if g == 'shirt': return {'brute': [((.03, 1.04, .24), (.13, .20, .14), 1.2), ((-.11, 1.32, .18), (.10, .09, .08), .9), ((0, 1.44, .10), (.10, .14, .10), 1.), ((.03, .92, .2), (.09, .12, .1), 1.), ((-.05, 1.25, -.17), (.11, .11, .07), .8)],
        'crawler': [((0, 1.00, .08), (.16, .12, .14), 1.2), ((-.095, 1.235, .07), (.09, .14, .1), 1.1), ((.04, 1.36, .1), (.09, .13, .08), 1.), ((.03, 1.28, -.11), (.10, .09, .06), .8), ((.08, 1.45, .02), (.07, .08, .08), .9)],
        'screamer': [((0, 1.38, .09), (.075, .20, .09), 1.15), ((.02, 1.14, .10), (.06, .18, .08), .9), ((-.11, .80, .10), (.08, .14, .09), .95), ((.10, .64, .06), (.10, .08, .12), .8), ((.0, 1.30, -.08), (.05, .12, .05), .6)],
        'patient': [((.004, 1.26, .10), (.075, .15, .09), 1.15), ((0, 1.44, .08), (.06, .06, .06), .9), ((-.13, 1.42, .03), (.07, .08, .08), 1.), ((.06, .98, .10), (.07, .09, .08), .7), ((.10, .62, .12), (.09, .09, .10), .85), ((-.04, .84, -.12), (.10, .13, .07), .75)],
        'nurse': [((-.10, 1.02, .10), (.055, .075, .06), .80), ((.12, 1.16, .08), (.030, .045, .05), .70)],
        'captain': [((.115, 1.04, .07), (.060, .085, .08), 1.05), ((.30, 1.16, .02), (.045, .06, .05), .55)],
        'lineman': [((-.085, 1.08, .10), (.085, .13, .09), 1.15), ((.005, 1.42, .09), (.075, .10, .08), 1.05), ((.05, 1.28, .11), (.05, .10, .06), .75), ((.04, 1.17, -.11), (.09, .08, .06), .8), ((.32, 1.12, .02), (.07, .08, .07), .9)],
        'drowned': [((.05, .96, .16), (.07, .07, .08), .62), ((.30, 1.16, .02), (.05, .06, .06), .55)],
        'riot': [((.24, 1.36, .03), (.08, .09, .08), 1.), ((-.36, 1.06, .02), (.07, .09, .07), 1.), ((.06, 1.47, .05), (.08, .07, .08), 1.1)]}[KIND]
    return {'runner': [((.115, .70, .06), (.08, .13, .08), 1.05), ((-.09, .90, .06), (.10, .10, .09), .95), ((-.11, .64, 0), (.09, .08, .09), .9), ((.11, .52, 0), (.08, .07, .08), .8)],
        'brute': [((.05, .93, .15), (.14, .10, .12), 1.1), ((-.12, .36, .03), (.08, .10, .08), 1.), ((.14, .52, .09), (.07, .09, .06), .9), ((.02, .80, .13), (.07, .12, .07), .85)],
        'crawler': [((.11, .60, .02), (.10, .10, .10), 1.2), ((-.10, .78, .02), (.10, .10, .10), 1.2), ((0, .95, .08), (.13, .07, .09), 1.2)],
        'nurse': [((-.12, .66, .08), (.045, .09, .06), .75)],
        'captain': [((.120, .90, .07), (.055, .110, .08), 1.05), ((.125, .70, .06), (.035, .09, .05), .75)],
        'lineman': [((-.105, .52, .07), (.07, .10, .07), 1.), ((-.09, .88, .08), (.09, .10, .08), .95), ((.12, .70, .05), (.06, .08, .06), .8)],
        'drowned': [((.05, .92, .14), (.07, .08, .08), .62), ((-.12, .58, .08), (.05, .06, .05), .6)],
        'riot': [((-.10, .72, .08), (.08, .12, .07), 1.), ((.13, .62, -.05), (.06, .08, .06), .8)],
        'boss': [((-.17, .68, .09), (.12, .17, .12), 1.1), ((-.05, .95, .12), (.16, .08, .10), 1.05), ((.13, .34, .05), (.08, .12, .08), .9), ((.15, .55, .09), (.08, .09, .08), .9)]}[KIND]

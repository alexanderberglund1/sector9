"""Pump shotgun: blued steel and walnut. hand_parts.py -- shotgun body / pump, then this."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('shotgun', .9); B = 'blued'
# receiver: machined steel with a rounded top, flat sides, port and loading gate
r = h.prof('rec', B, [(.0600, .0120, .002), (.0600, .0560, .010), (.0480, .0720, .008), (-.1530, .0720, .003), (-.1620, .0640, .004), (-.1620, .0000, .003), (-.1520, -.0050, .004), (-.0060, -.0050, .003), (.0020, .0040, .004)], .0480, R=.003)
t = h.prism('c', B, h.fillet([(-.0240, -.0100, 0), (.0240, -.0100, 0), (.0240, .0540, .014), (.0130, .0722, .008), (-.0130, .0722, .008), (-.0240, .0540, .014)], .002, 7), -.2, .1, 'z'); h.boolean(r, t, 'INTERSECT'); h.bevel(r, .0012, 3, 32)
h.boolean(r, h.prof('c', 'cavity', [(-.0170, .0370, .004), (-.0170, .0600, .004), (-.0940, .0600, .004), (-.0940, .0370, .004)], .0240, .0220)); h.boolean(r, h.prism('c', 'cavity', h.fillet([(-.0135, -.1400, .010), (.0135, -.1400, .010), (.0135, -.0420, .006), (-.0135, -.0420, .006)], .004), -.02, .0080, 'z')) if False else None
h.boolean(r, h.box('c', 'cavity', .0270, .0200, .0960, 0, -.0040, -.0900)); h.boolean(r, multi('cavity', [(.0006, .0007, .1700, sx * .0240, .0085, -.0560) for sx in (-1, 1)])); g.bev(r, .0004, 2, 'body', 'receiver', 45)
b = h.cyl('bolt', 'steel', .0125, .0740, .0090, .0490, -.0545, seg=44); h.boolean(b, multi('cavity', [(.004, .0026, .0400, .0208, .0530, -.0420), (.006, .0220, .0013, .0200, .0490, -.0820)])); g.bev(b, .0006, 2, 'body', 'bolt')
q = h.prof('ext', 'steel', [(-.0700, .0470, .001), (-.0700, .0510, .001), (-.0905, .0510, .001), (-.0905, .0470, .001)], .0018, .0212); g.bev(q, .0004, 2, 'body', 'extractor')
g.bev(h.box('lift', 'steel', .0240, .0020, .0860, 0, -.0010, -.0900), .0008, 2, 'body', 'lifter')
q = h.cyl('saf', 'steel', .0042, .0030, 0, .0725, .0320, 'y', seg=28); g.bev(q, .0006, 2, 'body', 'safety', handle=.5)
g.pin(.0030, -.0200, .0238, .0030); g.pin(.0030, .0320, .0238, .0030)
g.text('HALVARD  MODEL 87', .0066, -.0241, .0420, -.0600); g.text('12 GA  2 3/4 IN', .0044, -.0241, .0330, -.0600); g.text('S9 SECURITY', .0046, .0241, .0215, -.0600)
# barrel, ventilated rib on posts, bead, magazine tube, clamp
b = h.lathe('bar', B, [(.0093, -.1500), (.0093, -.6780), (.0100, -.6800), (.0112, -.6800), (.0120, -.6785), (.0122, -.2300), (.0138, -.2100), (.0140, -.1500)], 0, .0580, 56); g.done(b, 'body', 'barrel'); g.done(h.cyl('bore', 'cavity', .0094, .001, 0, .0580, -.6300), 'body', 'bore')
q = h.box('rib', B, .0078, .0024, .5040, 0, .0733, -.4180); h.boolean(q, multi('cavity', [(.0060, .0008, .0009, 0, .0745, -.1700 - i * .0030) for i in range(150)])) if False else None; g.bev(q, .0005, 2, 'body', 'rib'); g.done(multi(B, [(.0044, .0050, .0060, 0, .0705, -.1750 - i * .0360) for i in range(14)]), 'body', 'ribposts')
q = multi(B, [(.0060, .0007, .0011, 0, .0747, -.1700 - i * .0060) for i in range(80)]); g.done(q, 'body', 'ribserration')
g.done(h.cyl('bs', B, .0016, .0030, 0, .0750, -.6650, 'y', seg=16), 'body', 'beadstem'); g.done(ball('steel', .0030, 0, .0770, -.6650), 'body', 'bead')
b = h.lathe('tube', B, [(.0001, -.1500), (.0001, -.5790), (.0105, -.5790), (.0110, -.5780), (.0110, -.1500)], 0, .0260, 44); g.done(b, 'body', 'magtube')
q = gear(B, .0132, .0008, 30, .0170, 0, .0260, -.5880); g.bev(q, .0004, 2, 'body', 'magcap'); g.done(h.lathe('capend', B, [(.0001, -.5960), (.0001, -.6060), (.0060, -.6055), (.0108, -.6010), (.0112, -.5960)], 0, .0260, 40), 'body', 'magcapend')
q = h.prism('clamp', B, h.fillet([(-.0085, .0120, .006), (.0085, .0120, .006), (.0150, .0260, .007), (.0100, .0410, .006), (.0155, .0580, .008), (.0095, .0720, .006), (-.0095, .0720, .006), (-.0155, .0580, .008), (-.0100, .0410, .006), (-.0150, .0260, .007)], .004, 6), -.5700, -.5520, 'z'); g.bev(q, .0012, 3, 'body', 'clamp'); g.pin(.0415, -.5610, .0098, .0030)
g.bev(h.cyl('stud', 'steel', .0032, .0080, 0, .0100, -.5610, 'y', seg=20), .0006, 2, 'body', 'stud'); g.done(torus('steel', .0085, .0015, Matrix.Translation((0, .0010, -.5610)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'swivel')
# guard and trigger
a = h.prof('guard', B, [(.0300, .0020, .001), (-.0620, .0020, .001), (-.0665, -.0080, .006), (-.0600, -.0300, .010), (-.0100, -.0345, .010), (.0100, -.0160, .006), (.0300, -.0100, .004)], .0180); h.bevel(a, .0024, 3); h.boolean(a, h.prof('c', B, [(-.0560, -.0040, .003), (-.0590, -.0120, .006), (-.0530, -.0255, .008), (-.0130, -.0290, .008), (.0000, -.0130, .006), (.0000, -.0040, .003)], .06)); g.bev(a, .0008, 3, 'body', 'guard', 42); g.trigger('steel', -.0235, -.0015, -.0205)
# walnut stock: comb, wrist, pistol-grip swell; checkering cut into the wrist
pts = [(.0580, .0640, .003), (.1000, .0580, .03), (.2000, .0480, .04), (.3400, .0370, .004), (.3400, -.0790, .004), (.3000, -.0750, .03), (.1500, -.0430, .05), (.0850, -.0300, .03), (.0560, -.0430, .010), (.0360, -.0400, .008), (.0230, -.0200, .012), (.0300, .0000, .006), (.0580, .0080, .003)]
import hands
def dist2(poly):
    """signed distance to the (z, y) profile, negative inside"""
    P = np.array([(p[0], p[1]) for p in h.fillet(poly, .004, 6)], np.float32); A, D = P, np.roll(P, -1, 0) - P
    def f(z, y):
        best = np.full(np.broadcast_shapes(z.shape, y.shape), 1e9, np.float32); ins = np.zeros(best.shape, bool)
        for (az, ay), (dz, dy) in zip(A, D):
            L = dz * dz + dy * dy
            if L < 1e-14: continue
            pz, py = z - az, y - ay; t = np.clip((pz * dz + py * dy) / L, 0, 1); best = np.minimum(best, (pz - dz * t) ** 2 + (py - dy * t) ** 2)
            if abs(dy) > 1e-9: ins ^= ((ay > y) != (ay + dy > y)) & (z < az + dz * (y - ay) / dy)
        return np.where(ins, -1, 1) * np.sqrt(best)
    return f
body = dist2(pts); reg = dist2([(.0310, -.0330, .004), (.0290, -.0130, .005), (.0480, .0080, .006), (.1000, .0120, .006), (.1120, -.0050, .006), (.0800, -.0190, .008), (.0560, -.0340, .005)])
def wood(X):
    s_ = -body(X[2], X[1]); R, W = .0235, .0205; W = W * (1 - .13 * hands.sstep(.16, .06, X[2])); q = np.maximum(R - s_, 0); return (np.sqrt((X[0] / W) ** 2 + (q / R) ** 2) - 1) * W * .9
def checker(X):
    u, v = X[2] * .84 + X[1] * .55, X[2] * .84 - X[1] * .55; gr = lambda t: np.exp(-((np.mod(t, .0030) - .0015) / .00042) ** 2)
    d = np.maximum(wood(X) - .0006 + .0006 * np.maximum(gr(u), gr(v)), reg(X[2], X[1])); return np.maximum(d, .006 - np.abs(X[0]))
# grain follows the taper of the stock
top = lambda z: .0640 - (max(z, .058) - .058) * .0950; bot = lambda z: -.0300 - (min(max(z, .085), .34) - .085) * .1900; yc = lambda z: (top(z) + bot(z)) / 2; hh_ = lambda z: (top(z) - bot(z)) / 2
lo, hi = np.array([-.026, -.084, .018]), np.array([.026, .070, .345])
sp = lambda fn, a, b_, hh: hands.sparse(lambda X: [np.broadcast_to(np.float32(fn(X)), np.broadcast_shapes(*(x.shape for x in X)))], a, b_, hh, n=32, count=1)[0]
o = c.from_arrays('body.stock', 'wood', *sp(wood, lo, hi, .0009), 12000); c.finish_attr(o, .9, .5); c.grain_uv(o, yc, .0205, hh_)
o = c.from_arrays('body.checker', 'wood', *sp(checker, np.array([-.026, -.038, .024]), np.array([.026, .016, .118]), .00042), 16000, smooth=0); c.finish_attr(o, .9, .8); c.grain_uv(o, yc, .0205, hh_)
q = h.prof('pad', 'rubber', [(.3420, .0370, .003), (.3420, -.0790, .003), (.3580, -.0800, .008), (.3620, -.0200, .05), (.3580, .0390, .008)], .0410); h.bevel(q, .0125, 7); h.boolean(q, multi('rubber', [(.05, .0060, .0070, 0, -.0620 + i * .0145, .3510) for i in range(7)])); g.bev(q, .0005, 2, 'body', 'pad', 45, wear=.1); q = h.prof('sp', 'polymer', [(.3390, .0372, .003), (.3390, -.0792, .003), (.3422, -.0792, .003), (.3422, .0372, .003)], .0400); h.boolean(q, h.prism('c', 'polymer', [(math.copysign(abs(math.cos(t)) ** .75, math.cos(t)) * .0205, -.021 + math.copysign(abs(math.sin(t)) ** .62, math.sin(t)) * .0580) for t in [i * PI / 24 for i in range(48)]], .3, .4, 'z'), 'INTERSECT'); g.done(q, 'body', 'spacer')
g.bev(h.cyl('stud', 'steel', .0032, .0100, 0, -.0740, .2850, 'y', seg=20), .0006, 2, 'body', 'stud2'); g.done(torus('steel', .0085, .0015, Matrix.Translation((0, -.0850, .2850)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'swivel2')
# pump: grooved walnut over a steel sleeve, twin action bars
pr = [(.0118, -.2450), (.0118, -.4180), (.0200, -.4180), (.0240, -.4150), (.0256, -.4080), (.0258, -.3960)]
for i in range(9): z = -.3900 + i * .0145; pr += [(.0258, z - .0032), (.0238, z - .0018), (.0232, z), (.0238, z + .0018), (.0258, z + .0032)]
pr += [(.0258, -.2650), (.0248, -.2520), (.0215, -.2450)]
p = h.lathe('pump', 'wood', pr, 0, .0300, 56); xf(p, Matrix.Translation((0, .03, 0)) @ Matrix.Diagonal((1.04, .94, 1, 1)) @ Matrix.Translation((0, -.03, 0))); p = g.done(p, 'pump', 'forend', .7, sharp=60); c.grain_uv(p, lambda z: .03, .025, lambda z: .025, 1)
for sx in (-1, 1): q = h.box('bar', B, .0030, .0085, .1500, sx * .0165, .0330, -.1950); g.bev(q, .0006, 2, 'pump', 'actionbar')
g.bev(h.lathe('ring', B, [(.0112, -.4180), (.0112, -.4260), (.0180, -.4260), (.0195, -.4245), (.0195, -.4180)], 0, .0290, 44), .0005, 2, 'pump', 'pumpnut')
# the shell that goes in: ribbed hull, crimp, brass head with a primer
s = h.lathe('hull', 'shell', [(.0001, -.0240), (.0050, -.0235), (.0085, -.0250), (.0097, -.0238), (.0097, .0190), (.0001, .0190)], 0, 0, 36); h.boolean(s, multi('shell', [(.0008, .03, .0002, math.cos(a * PI / 3) * .004, math.sin(a * PI / 3) * .004, -.0240, 0, 0, a * PI / 3) for a in range(6)])) if False else None; g.done(s, 'shellIn', 'hull', wear=.2)
s = h.lathe('head', 'brass', [(.0001, .0170), (.0100, .0170), (.0100, .0275), (.0109, .0280), (.0109, .0298), (.0100, .0302), (.0040, .0302), (.0036, .0296), (.0001, .0296)], 0, 0, 40); g.done(s, 'shellIn', 'head', wear=.3)
g.finish((('body', 'shotgun_body'), ('pump', 'shotgun_pump')), [((-.80, .25, .05), (0, 0, -.12), 48), ((.68, .26, -.42), (0, 0, -.12), 48), ((-.20, .28, .50), (0, .02, -.05), 45), ((.45, -.28, -.70), (0, 0, -.2), 50)])

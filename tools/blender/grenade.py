"""Fragmentation grenade: 'grenade' (the thrown one) and 'throw' (left hand, with the pin ring). hand_parts.py -- throw body, then this with each name."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
hand = 'throw' in ARGS; g = Gun('throw' if hand else 'grenade', .6); P = 'parkerized'; Y = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
N = 40 if hand else 24
def lat(m, pr, name, bev=.0004, **k): o = h.lathe('l', m, [(r, y) for r, y in pr], 0, 0, N); xf(o, Y); return g.bev(o, bev, 2, 'body', name, 42, **k)
body = [(.0001, -.0405)] + [(.0332 * math.sin(a) ** .86, -.0010 - .0395 * math.cos(a)) for a in [PI * (.10 + i * .0425) for i in range(19)]] + [(.0118, .0385), (.0001, .0385)]
o = h.lathe('b', P, body, 0, 0, N); xf(o, Y)
if hand:   # segmented casing
    for y in (-.0225, -.0085, .0055, .0195): r = .0332 * (max(0, 1 - ((y + .001) / .0395) ** 2)) ** .43; h.boolean(o, xf(torus(P, r + .0004, .0011, None, N, 6), Matrix.Translation((0, y, 0)) @ Matrix.Rotation(PI / 2, 4, 'X')))
    for i in range(8): h.boolean(o, multi(P, [(.0022, .0560, .0040, 0, -.0010, .0345)]) if False else xf(h.box('c', P, .0020, .0520, .0060, 0, -.0010, .0340), Matrix.Rotation(i * PI / 4, 4, 'Y')))
g.bev(o, .0005, 2, 'body', 'casing', 42, handle=.4)
lat('steel', [(.0001, .0380), (.0128, .0380), (.0132, .0400), (.0120, .0440), (.0118, .0520), (.0096, .0560), (.0001, .0560)], 'fuze'); o = gear('steel', .0136, .0008, 24, .0050, 0, .0415, 0, 'y'); g.bev(o, .0003, 2, 'body', 'collar')
o = h.prism('sp', 'steel', h.fillet([(-.0060, .0575, .001), (.0120, .0575, .002), (.0270, .0530, .006), (.0355, .0360, .012), (.0372, .0000, .02), (.0330, -.0270, .006), (.0318, -.0268, 0), (.0357, .0000, .02), (.0340, .0350, .012), (.0262, .0515, .005), (.0118, .0560, .002), (-.0060, .0560, .001)], .001), -.0058, .0058, 'z'); g.bev(o, .0004, 2, 'body', 'spoon', 45)
o = h.lathe('band', 'tan', [(.0245, .0245), (.0262, .0240), (.0276, .0205), (.0262, .0200)], 0, 0, N); xf(o, Y); g.done(o, 'body', 'band')
g.done(h.cyl('pin', 'steel', .0011, .0290, 0, .0500, 0, 'z', seg=14), 'body', 'pin'); 
if hand: g.done(torus('steel', .0100, .0011, Matrix.Translation((-.0060, .0560, .0150)) @ Matrix.Rotation(.35, 4, 'Z') @ Matrix.Rotation(PI / 2, 4, 'X'), 40, 8), 'body', 'ring')
sh = [((-.18, .10, .16), (0, 0, 0), 55), ((.18, .10, -.12), (0, 0, 0), 55), ((0, .2, .16), (0, 0, 0), 50), ((-.1, -.14, -.18), (0, 0, 0), 50)]
g.finish((('body', 'throw_body'),) if hand else (), sh)

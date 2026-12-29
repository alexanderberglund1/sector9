"""Assault rifle: AR pattern with an M-LOK handguard, foregrip and holographic sight. hand_parts.py -- rifle body / lhand, then this."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('rifle', .42); P = 'parkerized'
# upper receiver: flat top, rounded shoulders, forged step above the lower
u = h.prism('up', P, h.fillet([(-.0215, .0360, .001), (.0215, .0360, .001), (.0250, .0430, .003), (.0250, .0690, .008), (.0150, .0830, .006), (.0125, .0860, 0), (-.0125, .0860, 0), (-.0150, .0830, .006), (-.0250, .0690, .008), (-.0250, .0430, .003)], .002, 6), -.2320, .0700, 'z')
h.boolean(u, h.prof('c', P, [(.0800, .0320, 0), (.0800, .0560, 0), (.0680, .0480, .006), (.0620, .0320, 0)], .08)); h.bevel(u, .0012, 3, 32)
h.boolean(u, h.prof('c', 'cavity', [(-.0240, .0500, .003), (-.0240, .0700, .003), (-.0950, .0700, .003), (-.0950, .0500, .003)], .0220, .0230))
for sx in (-1, 1): h.boolean(u, h.prof('c', P, [(-.1080, .0440, .003), (-.1080, .0580, .006), (-.2220, .0580, .003), (-.2220, .0440, .003)], .0018, sx * .0250))
h.boolean(u, h.cyl('c', 'cavity', .0125, .02, 0, .0580, .0700)); g.bev(u, .0004, 2, 'body', 'upper', 42)
# bolt carrier in the port, dust cover hanging open on its hinge, brass deflector, forward assist
b = h.cyl('bc', 'steel', .0122, .0690, .0092, .0600, -.0595, seg=40); h.boolean(b, multi('cavity', [(.004, .0030, .0240, .0210, .0660, -.0450), (.006, .0200, .0014, .0200, .0600, -.0830)] + [(.004, .0012, .0060, .0208, .0560 + i * .0030, -.0890) for i in range(4)])); g.bev(b, .0005, 2, 'body', 'carrier')
d = h.box('dc', P, .0016, .0190, .0680, 0, -.0098, 0); h.bevel(d, .0005, 2); h.boolean(d, multi(P, [(.0010, .0110, .0560, -.0008, -.0100, 0)])); xf(d, Matrix.Translation((.0262, .0478, -.0595)) @ Matrix.Rotation(.42, 4, 'Z')); g.bev(d, .0002, 2, 'body', 'dustcover', 45)
g.done(h.cyl('hr', 'steel', .0012, .0760, .0262, .0480, -.0595, seg=16), 'body', 'hinge')
f = h.prism('def', P, h.fillet([(.0230, .0480, 0), (.0230, .0730, 0), (.0290, .0690, .003), (.0335, .0560, .004), (.0300, .0480, .002)], .002), -.0040, .0220, 'z'); h.boolean(f, h.box('c', P, .03, .05, .02, .0330, .06, -.0070, ry=.75)); g.bev(f, .0012, 3, 'body', 'deflector')
f = h.cyl('fa', P, .0078, .0300, .0235, .0660, .0420, seg=36); xf(f, Matrix.Rotation(0, 4, 'Y')); h.bevel(f, .0010, 3); g.done(f, 'body', 'assist'); f = gear('steel', .0070, .0006, 20, .0090, .0235, .0660, .0600); g.bev(f, .0004, 2, 'body', 'assistbtn')
# charging handle with an extended latch
k = h.prism('ch', P, h.fillet([(-.0260, .0700, .003), (.0215, .0700, .003), (.0215, .0790, .003), (-.0260, .0800, .004)], .002), 0, .0100, 'z'); xf(k, Matrix(((1, 0, 0, 0), (0, 0, 1, .0770), (0, 1, 0, 0), (0, 0, 0, 1)))); h.bevel(k, .0014, 3); h.boolean(k, multi('cavity', [(.0008, .0200, .0050, -.0240 + i * .0018, .0800, .0815) for i in range(5)])); g.bev(k, .0003, 2, 'body', 'charging', 45, handle=.6)
g.bev(h.box('chs', P, .0115, .0060, .0300, 0, .0800, .0600), .0008, 2, 'body', 'chargerod')
# lower receiver: flared magazine well, fence round the release, real trigger guard
l = h.prof('low', P, [(.0600, .0368, .001), (-.1690, .0368, .001), (-.1700, .0040, .004), (-.1640, -.0270, .003), (-.0720, -.0270, .004), (-.0690, -.0080, .004), (-.0660, -.0280, .007), (-.0560, -.0345, .005), (-.0040, -.0345, .004), (.0020, -.0300, .003), (.0320, -.0280, .003), (.0330, -.0060, .006), (.0600, .0080, .008)], .0400); h.bevel(l, .0026, 4)
h.boolean(l, h.prof('c', P, [(-.0585, -.0060, .003), (-.0600, -.0210, .006), (-.0530, -.0290, .005), (-.0070, -.0290, .004), (-.0030, -.0060, .003)], .06)); h.boolean(l, h.box('c', 'cavity', .0285, .0600, .0660, 0, -.0200, -.1160, rx=.06))
for sx in (-1, 1): h.boolean(l, h.prof('c', P, [(-.0780, -.0180, .003), (-.0780, .0240, .004), (-.1600, .0240, .004), (-.1570, -.0180, .003)], .0016, sx * .0200))
h.boolean(l, multi('cavity', [(.06, .0007, .2300, 0, .0366, -.0550)])); g.bev(l, .0005, 2, 'body', 'lower', 42)
w = h.prof('flare', P, [(-.0760, -.0200, .003), (-.0740, -.0290, .002), (-.1650, -.0290, .002), (-.1630, -.0200, .003)], .0440); h.boolean(w, h.box('c', 'cavity', .0295, .05, .0680, 0, -.0250, -.1190)); g.bev(w, .0012, 3, 'body', 'wellflare')
for sx in (-1, 1): w = h.prof('lugs', P, [(-.1300, .0220, .004), (-.1300, .0390, .004), (-.1600, .0390, .004), (-.1600, .0220, .004)], .0060, sx * .0200); g.bev(w, .0010, 3, 'body', 'pivotlug')
g.pin(.0300, -.1450, .0232, .0034); g.pin(.0290, .0440, .0202, .0034); g.pin(.0010, -.0350, .0202, .0024); g.pin(.0010, -.0090, .0202, .0024); g.pin(-.0300, -.0590, .0200, .0018)
q = h.prof('bcatch', 'steel', [(-.0600, .0050, .002), (-.0600, .0110, .003), (-.0660, .0260, .004), (-.0740, .0260, .004), (-.0740, .0140, .003), (-.0670, .0050, .002)], .0032, -.0212); h.boolean(q, multi('cavity', [(.0014, .0007, .0070, -.0230, .0160 + i * .0020, -.0700) for i in range(4)])); g.bev(q, .0006, 2, 'body', 'boltcatch', handle=.4)
for sx in (-1, 1):
    q = h.cyl('sel', 'steel', .0062, .0030, sx * .0208, .0150, .0130, 'x', seg=36); g.bev(q, .0005, 2, 'body', 'selhub'); q = h.prof('lev', 'steel', [(.0150, .0185, .002), (.0150, .0115, .002), (-.0060, .0135, .0025), (-.0060, .0178, .0025)], .0026, sx * .0226); h.boolean(q, multi('cavity', [(.0012, .0080, .0006, sx * .0239, .0156, -.0045 + i * .0016) for i in range(4)])); g.bev(q, .0005, 2, 'body', 'sellever', handle=.5)
q = gear('steel', .0050, .0005, 16, .0044, .0215, .0060, -.0660, 'x'); g.bev(q, .0004, 2, 'body', 'magrel', handle=.4); q = h.prof('fence', P, [(-.0560, -.0040, .003), (-.0560, .0160, .004), (-.0770, .0160, .004), (-.0770, .0130, .001), (-.0590, .0130, .001), (-.0590, -.0040, .001)], .0040, .0205); g.bev(q, .0008, 2, 'body', 'fence')
for i, z in enumerate((-.0110, .0040, .0290)): g.done(h.cyl('m', 'dot' if i == 0 else 'steel', .0012, .0004, -.02005, .0255 if i else .0150, z - (.0020 if i == 0 else 0), 'x', seg=16), 'body', 'mark', 0, 0)
g.text('HALVARD ARMS  H-15', .0066, -.0193, .0060, -.1190); g.text('CAL 5.56   SN 04417', .0042, -.0193, -.0040, -.1190); g.text('PROPERTY OF S9', .0046, .0193, .0040, -.1190)
# handguard: hollow octagon, slots cut right through so the barrel shows
o = lambda r: [(math.cos(PI / 8 + i * PI / 4) * r, .058 + math.sin(PI / 8 + i * PI / 4) * r) for i in range(8)]
f = h.prism('hg', 'polymer', h.fillet([(*p, .004) for p in o(.0330)]), -.5300, -.2320, 'z'); h.boolean(f, h.prism('c', 'cavity', o(.0285), -.6, -.2, 'z'))
h.boolean(f, h.box('c', 'polymer', .2, .0600, .0600, 0, .0180, -.5500, rx=.55)); cut = []
for i in range(6):
    z = -.2640 - i * .0470
    for a in (0, PI, -PI / 4, -3 * PI / 4, PI / 4, 3 * PI / 4):
        if i == 5 and a < 0: continue
        cut.append((.0200, .0074, .0330, math.cos(a) * .0310, .058 + math.sin(a) * .0310, z, 0, 0, a))
for q in cut: h.boolean(f, h.box('c', 'cavity', *q)) if False else None
for a in (0, PI, -PI / 4, -3 * PI / 4, PI / 4, 3 * PI / 4): h.boolean(f, multi('polymer', [q for q in cut if q[8] == a]))
g.bev(f, .0010, 3, 'body', 'handguard', 40, handle=.4); g.bev(h.lathe('nut', P, [(.0200, -.2300), (.0200, -.2420), (.0318, -.2420), (.0326, -.2400), (.0326, -.2320), (.0318, -.2300)], 0, .0580), .0004, 2, 'body', 'barrelnut')
g.rail(P, .0660, -.2310, .0990, base=.0130); g.rail(P, -.2330, -.5260, .0990, base=.0130, name='rail2')
g.done(torus('steel', .0085, .0016, Matrix.Translation((-.0385, .0510, -.2500)) @ Matrix.Rotation(.5, 4, 'Z')), 'body', 'sling'); g.bev(h.cyl('cup', 'steel', .0056, .0060, -.0335, .0580, -.2500, 'x', seg=28), .0006, 2, 'body', 'slingcup')
# barrel, gas block, brake with real ports
b = h.lathe('bar', 'blued', [(.0034, -.2300), (.0034, -.6700), (.0085, -.6700), (.0085, -.5500), (.0100, -.5480), (.0100, -.2300)], 0, .0580); g.done(b, 'body', 'barrel')
b = h.prof('gb', P, [(-.4700, .0440, .002), (-.4700, .0760, .003), (-.5000, .0760, .003), (-.5000, .0440, .002)], .0220); h.boolean(b, h.cyl('c', P, .0098, .2, 0, .058, -.48)); g.bev(b, .0010, 2, 'body', 'gasblock'); g.done(rod('steel', (0, .0720, -.2300), (0, .0720, -.4750), .0032), 'body', 'gastube')
m = h.lathe('brake', P, [(.0046, -.6560), (.0046, -.7100), (.0070, -.7165), (.0128, -.7165), (.0152, -.7145), (.0158, -.7120), (.0158, -.6660), (.0140, -.6580), (.0110, -.6560)], 0, .0580, 48)
h.boolean(m, multi('cavity', [(.05, .0110, .0068, 0, .0580, -.6760 - i * .0125) for i in range(3)])); h.boolean(m, multi('cavity', [(.0070, .02, .0030, 0, .0720, -.6810 - i * .0125) for i in range(2)] + [(.0100, .0016, .0100, sx * .0150, .0580, -.6610) for sx in (-1, 1)])); g.bev(m, .0005, 2, 'body', 'brake', 42); g.done(h.cyl('bore', 'cavity', .0046, .001, 0, .0580, -.6600), 'body', 'bore')
g.bev(h.lathe('wash', 'steel', [(.0085, -.6500), (.0085, -.6560), (.0125, -.6560), (.0125, -.6500)], 0, .0580), .0004, 2, 'body', 'crush')
# grip and trigger
g.grip(-.0150, -.0980, (.0020, .0145), (.0370, .0520), .0150); g.trigger('steel', -.0255, -.0050, -.0255)
# buffer tube, castle nut, collapsible stock
b = h.cyl('buf', P, .0148, .2100, 0, .0500, .1700, seg=44); h.boolean(b, multi('cavity', [(.0060, .0040, .0060, 0, .0355, .1150 + i * .0250) for i in range(5)])); g.bev(b, .0008, 2, 'body', 'buffer', 40)
n = gear(P, .0190, .0022, 8, .0090, 0, .0500, .0745, duty=.75); g.bev(n, .0005, 2, 'body', 'castle'); g.bev(h.prof('plate', P, [(.0680, .0280, .003), (.0680, .0700, .006), (.0712, .0700, .006), (.0712, .0280, .003)], .0360), .0006, 2, 'body', 'endplate')
s = h.prof('st', 'tan', [(.1150, .0720, .006), (.2700, .0760, .010), (.2860, .0740, .003), (.2860, -.0260, .003), (.2720, -.0330, .008), (.2050, -.0080, .024), (.1420, .0180, .014), (.1150, .0260, .006)], .0440, R=.004); h.bevel(s, .0100, 6)
h.boolean(s, h.prof('c', 'tan', [(.2100, .0060, .006), (.2100, .0200, .006), (.2600, .0180, .006), (.2620, -.0120, .008)], .08)); h.boolean(s, h.cyl('c', 'cavity', .0152, .10, 0, .0500, .1000, seg=44))
for sx in (-1, 1): h.boolean(s, h.prof('c', 'tan', [(.1500, .0330, .005), (.1500, .0660, .006), (.2580, .0690, .006), (.2600, .0330, .008)], .0022, sx * .0220)); h.boolean(s, h.cyl('c', 'cavity', .0048, .008, sx * .0215, .0060, .1880, 'x', seg=28))
g.bev(s, .0008, 3, 'body', 'stock', 42, handle=.3); s = h.prof('cheek', 'tan', [(.1380, .0700, .003), (.1420, .0810, .008), (.2440, .0840, .010), (.2580, .0720, .004)], .0310); h.bevel(s, .0068, 5); h.boolean(s, multi('tan', [(.04, .0016, .0022, 0, .0848, .1660 + i * .0080, .03) for i in range(9)])); g.bev(s, .0004, 2, 'body', 'cheek', 45, handle=.6)
for i in range(3):
    for sx in (-1, 1): q = h.box('rib', 'tan', .0016, .0022, .0800, sx * .0214, .0420 + i * .0080, .2050); g.bev(q, .0006, 2, 'body', 'rib')
s = h.prof('lever', P, [(.1500, .0180, .002), (.1500, .0230, .002), (.1950, .0110, .003), (.1920, .0060, .002)], .0140); g.bev(s, .0010, 2, 'body', 'stocklever', handle=.4)
s = h.prof('pad', 'rubber', [(.2850, .0745, .003), (.2850, -.0270, .003), (.3000, -.0330, .006), (.3040, .0200, .04), (.3000, .0760, .006)], .0460); h.bevel(s, .0052, 5); h.boolean(s, multi('rubber', [(.0500, .0024, .0060, 0, -.0230 + i * .0076, .3035) for i in range(13)])); g.bev(s, .0004, 2, 'body', 'buttpad', 45, wear=.1)
# foregrip
f = h.lathe('fg', 'polymer', [(.0001, .0200), (.0165, .0200), (.0172, .0160)] + [(.0150 + .0014 * abs(math.sin(k * PI / 2)), .0120 - k * .0060) for k in range(11)] + [(.0168, -.0540), (.0168, -.0600), (.0150, -.0625), (.0001, -.0625)], 0, 0, 44); xf(f, Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, -.3800), (0, 0, 0, 1)))); g.done(f, 'body', 'foregrip', .7, sharp=50); g.bev(h.box('fgb', 'polymer', .0240, .0080, .0480, 0, .0230, -.3800), .0016, 3, 'body', 'fgbase')
# holographic sight: sight line y 0.130 through both windows
b = h.prof('base', 'polymer', [(-.0180, .0960, .002), (-.0200, .1050, .002), (-.1050, .1050, .002), (-.1080, .0960, .002)], .0350); h.bevel(b, .0016, 3); g.done(b, 'body', 'sightbase'); q = gear('steel', .0070, .0007, 20, .0060, -.0215, .0980, -.0550, 'x'); g.bev(q, .0004, 2, 'body', 'knob'); g.screw(-.0248, .0980, -.0550, 'x', .0030, side=-1)
q = h.cyl('bat', 'polymer', .0082, .0340, 0, .1000, -.1090, 'x', seg=36); g.bev(q, .0012, 3, 'body', 'battery'); q = gear('steel', .0074, .0005, 24, .0050, .0190, .1000, -.1090, 'x'); g.bev(q, .0004, 2, 'body', 'batcap')
s = h.prof('house', 'polymer', [(-.0220, .1040, .002), (-.0240, .1480, .006), (-.0300, .1545, .004), (-.1010, .1545, .004), (-.1030, .1040, .002)], .0440); h.boolean(s, h.prism('c', 'polymer', h.fillet([(-.0168, .1090, .003), (.0168, .1090, .003), (.0168, .1470, .004), (-.0168, .1470, .004)], .003), -.2, .1, 'z'))
h.boolean(s, h.prof('c', 'polymer', [(-.0420, .1130, .005), (-.0420, .1430, .006), (-.0860, .1430, .006), (-.0860, .1130, .005)], .08)); h.bevel(s, .0014, 3, 32); h.boolean(s, multi('polymer', [(.0300, .0020, .0040, 0, .1548, -.0420 - i * .0085) for i in range(6)])); g.bev(s, .0004, 2, 'body', 'housing', 45)
for sx in (-1, 1): q = h.prof('guard', 'polymer', [(-.0330, .1050, .002), (-.0330, .1120, .003), (-.0950, .1120, .003), (-.0950, .1050, .002)], .0040, sx * .0215); g.bev(q, .0010, 3, 'body', 'skirt')
for z in (-.0440, -.0580): q = h.box('btn', 'rubber', .0050, .0075, .0090, .0228, .1190, z); g.bev(q, .0018, 3, 'body', 'button', wear=.1)
g.done(h.box('led', 'led', .0008, .0016, .0016, .0224, .1300, -.0360), 'body', 'led', 0, 0)
g.done(h.box('glass', 'holoGlass', .0336, .0380, .0015, 0, .1280, -.0940), 'body', 'window', 0, 0); g.done(h.box('coat', 'coat', .0336, .0380, .0008, 0, .1280, -.0915), 'body', 'coat', 0, 0)
g.done(torus('dot', .0055, .00028, Matrix.Translation((0, .13, -.0932)), 48, 6), 'body', 'ring', 0, 0); g.done(ball('dot', .0006, 0, .13, -.0932, seg=12), 'body', 'reticle', 0, 0)
# curved magazine with a window strip
arc = lambda t, off: (-.1150 - .0010 * t * 10 - .034 * t * t + off * math.cos(t * .45), .0120 - .1600 * t + off * math.sin(t * .45) * -1)
prof = [arc(i / 12, .0310) for i in range(13)] + [arc(i / 12, -.0310) for i in range(12, -1, -1)]
mg = h.prism('mag', 'polymer', prof, -.0132, .0132); h.bevel(mg, .0032, 4, 40)
for sx in (-1, 1):
    for off in (-.0165, .0165): h.boolean(mg, h.prism('c', 'polymer', [arc(.30 + i / 16, off - .0040) for i in range(11)] + [arc(.30 + i / 16, off + .0040) for i in range(10, -1, -1)], sx * .0132 - .0010, sx * .0132 + .0010))
    h.boolean(mg, h.prism('c', 'cavity', [arc(.34 + i / 20, -.0016) for i in range(11)] + [arc(.34 + i / 20, .0016) for i in range(10, -1, -1)], sx * .0132 - .0008, sx * .0132 + .0010))
g.bev(mg, .0004, 2, 'mag', 'body', 45); e = arc(1, 0); bp = h.box('bp', 'polymer', .0300, .0130, .0720, 0, 0, 0); h.bevel(bp, .0028, 4); h.boolean(bp, multi('cavity', [(.05, .0010, .0380, 0, -.0010 - i * .0028, 0) for i in range(2)])); xf(bp, Matrix.Translation((0, e[1] - .0030, e[0])) @ Matrix.Rotation(.45, 4, 'X')); g.bev(bp, .0003, 2, 'mag', 'floor', 45)
for x in (-.0036, .0036): g.done(h.lathe('rd', 'brass', [(.0001, -.0930), (.0001, -.1360), (.0045, -.1360), (.0046, -.0930)], x, .0145 - abs(x)), 'mag', 'round')
g.finish((('body', 'rifle_body'), ('lhand', 'rifle_lhand')), [((-.80, .25, .05), (0, .02, -.18), 48), ((.68, .26, -.42), (0, .02, -.18), 48), ((-.17, .28, .46), (0, .05, -.1), 45), ((.45, -.28, -.70), (0, .01, -.22), 50)])

"""Single-shot 40 mm grenade launcher, breaks open like a shotgun: fat dark barrel, ribbed forend, walnut stock, ladder sight.
hand_parts.py -- launcher body / lhand / load, then this.
Moving parts: barrels (hinge at y .014, z -.128; forend and sights go with them), latch, case0 (chamber), fresh0, lhand, loadhand."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('launcher', .5); P = 'parkerized'; M = 'gunmetal'; S = 'steel'; CY, ZB, SY = .0560, -.0520, .1160
# ---------------------------------------------------------------- receiver: milled block, standing breech, cheeks beside the barrel
f = h.prof('rec', P, [(.0440, .0040, .006), (.0440, .0480, .010), (.0240, .0660, .012), (.0040, .0800, .010), (ZB, .0850, .004), (ZB, .0400, .002), (-.1160, .0400, .004), (-.1420, .0280, .010), (-.1420, .0040, .008), (-.0900, -.0030, .008), (.0200, -.0040, .008)], .0560, R=.004)
t = h.prism('c', P, h.fillet([(-.0190, -.0100, 0), (.0190, -.0100, 0), (.0268, .0160, .012), (.0275, .0540, .014), (.0150, .0860, .012), (-.0150, .0860, .012), (-.0275, .0540, .014), (-.0268, .0160, .012)], .004, 7), -.2, .1, 'z'); h.boolean(f, t, 'INTERSECT'); h.bevel(f, .0016, 3, 34)
h.boolean(f, h.cyl('c', P, .0252, .080, 0, CY, ZB - .0402, seg=64)); h.boolean(f, h.box('c', 'cavity', .0200, .0340, .0560, 0, .0240, -.0960)); h.boolean(f, h.cyl('c', 'cavity', .0022, .006, 0, CY, ZB, seg=18))
for sx in (-1, 1): h.boolean(f, h.prof('c', P, [(.0300, .0120, .005), (.0280, .0400, .008), (-.0060, .0540, .008), (-.0340, .0540, .006), (-.0340, .0120, .005)], .0012, sx * .0272))
g.bev(f, .0005, 2, 'body', 'receiver', 44)
g.pin(.0140, -.1280, .0246, .0062); g.pin(.0200, .0180, .0258, .0030); g.pin(.0080, -.0560, .0235, .0028)
q = h.prof('tang', P, [(.0300, .0540, .002), (.0320, .0610, .004), (.0940, .0480, .003), (.0940, .0430, .002)], .0140); g.bev(q, .0012, 3, 'body', 'tang'); g.screw(0, .0472, .0840, 'y', .0034)
q = h.box('sf', S, .0100, .0046, .0140, 0, .0606, .0480, .2); h.boolean(q, multi('cavity', [(.0120, .0009, .0009, 0, .0632 - i * .0005, .0432 + i * .0024) for i in range(5)])); g.bev(q, .0009, 2, 'body', 'safety', 45, handle=.7)
# barrel latch (moves): thumb lever on top of the breech
q = h.prism('lv', M, h.fillet([(-.0075, -.0280, .004), (.0075, -.0280, .004), (.0058, -.0020, .004), (.0082, .0180, .005), (.0000, .0270, .005), (-.0082, .0180, .005), (-.0058, -.0020, .004)], .003, 6), 0, .0060, 'z'); xf(q, Matrix(((1, 0, 0, 0), (0, 0, 1, .0800), (0, 1, 0, 0), (0, 0, 0, 1)))); h.bevel(q, .0014, 3)
xf(q, Matrix.Translation((0, .084, -.004)) @ Matrix.Rotation(.24, 4, 'X') @ Matrix.Translation((0, -.084, .004))); h.boolean(q, multi('cavity', [(.0170, .0010, .0008, 0, .0826 - i * .0005, .0090 + i * .0024, .24) for i in range(6)])); g.bev(q, .0004, 2, 'latch', 'latch', 45, handle=.7)
q = h.cyl('lp', S, .0046, .0030, 0, .0862, -.0190, 'y', seg=28); xf(q, Matrix.Translation((0, .0004, 0))); g.bev(q, .0005, 2, 'latch', 'latchpin')
# guard and trigger
q = h.prof('guard', P, [(.0460, -.0030, .001), (-.0560, -.0010, .001), (-.0610, -.0100, .005), (-.0580, -.0340, .010), (-.0080, -.0380, .010), (.0060, -.0210, .006), (.0520, -.0110, .003), (.0560, -.0060, .002)], .0170); h.boolean(q, h.prof('c', P, [(-.0540, -.0040, .003), (-.0550, -.0150, .006), (-.0510, -.0300, .008), (-.0120, -.0333, .008), (.0010, -.0170, .006), (.0030, -.0060, .003)], .05)); g.bev(q, .0018, 3, 'body', 'guard', 42); g.trigger(S, -.0240, -.0020, -.0250, .0072)
# ---------------------------------------------------------------- walnut stock, rubber pad
top = lambda z: .0500 - max(0, z - .05) * .075; bot = lambda z: -.0100 - max(0, z - .09) * .26
walnut([(.0420, .0500, .003), (.0900, .0460, .03), (.1500, .0430, .03), (.3300, .0350, .004), (.3300, -.0830, .004), (.2950, -.0780, .03), (.1600, -.0390, .05), (.0920, -.0240, .03), (.0640, -.0290, .012), (.0450, -.0180, .010), (.0420, .0040, .003)], W=.0225, R=.0250, wrist=(.17, .05, .18), check=[(.0560, -.0210, .005), (.0520, .0060, .006), (.0640, .0220, .006), (.1080, .0190, .006), (.1220, .0030, .006), (.0900, -.0150, .008)], grain=(top, bot))
q = h.prof('pad', 'rubber', [(.3290, .0355, .004), (.3290, -.0835, .004), (.3510, -.0850, .007), (.3530, -.0250, .05), (.3510, .0370, .007)], .0430); h.bevel(q, .0048, 5); h.boolean(q, multi('rubber', [(.05, .0026, .0060, 0, -.0720 + i * .0084, .3525) for i in range(13)])); g.bev(q, .0005, 2, 'body', 'pad', 45, wear=.1)
q = h.prof('spacer', M, [(.3270, .0358, .004), (.3270, -.0838, .004), (.3300, -.0838, .004), (.3300, .0358, .004)], .0440); h.bevel(q, .0010, 2); g.done(q, 'body', 'spacer')
g.done(torus(S, .0110, .0018, Matrix.Translation((0, -.0830, .2700)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'swivel'); g.bev(h.cyl('stud', S, .0036, .0110, 0, -.0710, .2700, 'y', seg=22), .0006, 2, 'body', 'stud')
# ---------------------------------------------------------------- barrel: 40 mm bore, chamber swell, muzzle collar
b = h.lathe('bar', P, [(.0196, ZB - .0800), (.0196, -.4160), (.0204, -.4200), (.0238, -.4200), (.0250, -.4186), (.0250, -.3990), (.0238, -.3975), (.0232, -.3900), (.0232, -.1550), (.0246, -.1450), (.0248, ZB - .0014), (.0242, ZB), (.0216, ZB), (.0216, ZB - .0026), (.0204, ZB - .0030), (.0204, ZB - .0790)], 0, CY, 72); g.done(b, 'barrels', 'barrel')
g.done(h.cyl('bore', 'cavity', .0200, .001, 0, CY, -.3300, seg=48), 'barrels', 'bore')
L = []
for i in range(6):   # rifling
    a = i * PI / 3; L.append((.0050, .0009, .0850, .0193 * math.cos(a), CY + .0193 * math.sin(a), -.3760, 0, 0, a + PI / 2))
g.done(multi(P, L), 'barrels', 'rifling', 0)
for z in (-.1500, -.3700): g.bev(h.lathe('band', M, [(.0228, z), (.0258, z), (.0262, z - .0010), (.0262, z - .0070), (.0258, z - .0080), (.0228, z - .0080)], 0, CY, 64), .0004, 2, 'barrels', 'band')
k = h.prof('lump', S, [(-.0720, .0380, .002), (-.0720, .0160, .003), (-.0840, .0110, .004), (-.0960, .0130, .003), (-.1000, .0220, .003), (-.1140, .0220, .004), (-.1200, .0380, .002)], .0180); g.bev(k, .0010, 2, 'barrels', 'lump', 45)
k = h.prism('ej', S, h.fillet([(-.0120, .0310, .003), (.0120, .0310, .003), (.0090, .0365, .003), (-.0090, .0365, .003)], .002), ZB - .0040, ZB + .0002, 'z'); g.bev(k, .0004, 2, 'barrels', 'ejector')
# forend: walnut, deep cross grooves underneath
def fr(k):
    z = -.1480 - k * .1960; tip = max(0, (k - .90) / .10); w = .0300 * (1 - .05 * k) * (1 - .22 * tip ** 2); y1 = .0640; y0 = .0175 + .0050 * k ** 2 + .0090 * tip ** 2
    for q in range(8):
        d = (z + .1800 + q * .0165) / .0026
        if abs(d) < 1: s_ = .0022 * (1 - d * d); w -= s_; y0 += s_
    n = 60; e = 2.5; out = []
    for i in range(n): t = 2 * PI * i / n; C, Q = math.cos(t), math.sin(t); out.append((w * abs(C) ** (2 / e) * (1 if C >= 0 else -1), (y0 + y1) / 2 + (y1 - y0) / 2 * abs(Q) ** (2 / e) * (1 if Q >= 0 else -1), z))
    return out
w = h.loft('fe', 'wood', [fr(i / 170) for i in range(171)]); h.boolean(w, h.box('c', 'wood', .2, .04, .5, 0, .0790, -.23)); h.boolean(w, h.cyl('c', 'wood', .0229, .3, 0, CY, -.23, seg=64)); h.bevel(w, .0010, 2, 55); g.done(w, 'barrels', 'forend', .8, sharp=50); o = next(o for o in bpy.data.objects if o.name.startswith('barrels.forend')); c.grain_uv(o, lambda z: .040, .030, lambda z: .024, 1)
q = h.prism('fi', P, h.fillet([(-.0255, .0120, .009), (.0255, .0120, .009), (.0305, .0380, .010), (.0300, .0580, .003), (-.0300, .0580, .003), (-.0305, .0380, .010)], .004, 7), -.1490, -.1435, 'z'); h.boolean(q, h.cyl('c', P, .0230, .1, 0, CY, -.14, seg=64)); g.bev(q, .0012, 3, 'barrels', 'foreiron', 42)
# ---------------------------------------------------------------- sights: ladder standing up on its base, blade between two ears
q = h.prof('rb', P, [(-.1700, .0740, .002), (-.1700, .0850, .003), (-.2300, .0850, .003), (-.2360, .0740, .002)], .0250); h.boolean(q, h.cyl('c', P, .0231, .2, 0, CY, -.2, seg=64)); h.bevel(q, .0016, 3); h.boolean(q, multi('cavity', [(.0140, .0060, .0440, 0, .0850, -.2060)])); g.bev(q, .0004, 2, 'barrels', 'sightbase', 45)
q = h.prism('ld', M, h.fillet([(-.0150, .0830, .001), (.0150, .0830, .001), (.0150, .1330, .004), (-.0150, .1330, .004)], .002, 6), -.1850, -.1818, 'z'); h.boolean(q, h.prism('c', M, h.fillet([(-.0108, .0900, .002), (.0108, .0900, .002), (.0108, .1290, .003), (-.0108, .1290, .003)], .002, 6), -.3, .1, 'z')); h.boolean(q, multi('cavity', [(.0026 if i % 2 else .0040, .0005, .0006, sx * .0130, .0930 + i * .0036, -.1818) for sx in (-1, 1) for i in range(10)])); g.bev(q, .0005, 2, 'barrels', 'ladder', 45)
q = h.box('br', S, .0330, .0062, .0052, 0, SY - .0040, -.1834); h.boolean(q, h.prism('c', 'cavity', [(-.0027, SY + .002), (.0027, SY + .002), (.0027, SY - .0040), (-.0027, SY - .0040)], -.3, 0, 'z')); g.bev(q, .0006, 2, 'barrels', 'slider', 45, handle=.5)
for sx in (-1, 1): g.done(h.cyl('d', 'tritium', .0009, .0006, sx * .0055, SY - .0034, -.1806, seg=16), 'barrels', 'dot', 0, 0); q = gear(S, .0042, .0004, 16, .0040, sx * .0180, SY - .0040, -.1834, 'x'); g.bev(q, .0003, 2, 'barrels', 'knob')
g.bev(h.cyl('hp', S, .0026, .0340, 0, .0850, -.1834, 'x', seg=22), .0005, 2, 'barrels', 'ladderpin')
q = h.prof('fb', P, [(-.3820, .0740, .002), (-.3860, .0860, .003), (-.4020, .0860, .003), (-.4060, .0740, .002)], .0180); h.boolean(q, h.cyl('c', P, .0236, .1, 0, CY, -.39, seg=64)); h.bevel(q, .0014, 3); g.bev(q, .0004, 2, 'barrels', 'frontbase', 45)
q = h.prof('bl', S, [(-.3880, .0850, .001), (-.3900, SY, .0008), (-.3930, SY, .001), (-.4000, .0850, .001)], .0022); g.bev(q, .0004, 2, 'barrels', 'blade'); g.done(h.cyl('d', 'tritium', .0009, .0006, 0, SY - .0024, -.3896, seg=16), 'barrels', 'dot', 0, 0)
for sx in (-1, 1): q = h.prof('ear', P, [(-.3840, .0840, .002), (-.3880, .1180, .005), (-.3980, .1180, .005), (-.4030, .0840, .002)], .0026, sx * .0084); g.bev(q, .0008, 2, 'barrels', 'ear', 45)
# ---------------------------------------------------------------- 40 mm rounds: fired case in the chamber, a live one for the hand
def case(part): 
    g.done(h.lathe('cs', 'steel', [(.0001, ZB - .0440), (.0180, ZB - .0440), (.0198, ZB - .0450), (.0200, ZB - .0430), (.0200, ZB - .0026), (.0213, ZB - .0022), (.0213, ZB - .0006), (.0205, ZB - .0001), (.0060, ZB - .0001), (.0055, ZB - .0010), (.0001, ZB - .0010)], 0, CY, 56), part, 'case', wear=.3)
    g.done(h.lathe('pr', 'brass', [(.0001, ZB - .0009), (.0046, ZB - .0009), (.0046, ZB - .0002), (.0001, ZB - .0001)], 0, CY, 28), part, 'primer', wear=0)
case('case0'); case('fresh0')
g.done(h.lathe('bd', P, [(.0190, ZB - .0420), (.0194, ZB - .0440), (.0196, ZB - .0600), (.0190, ZB - .0620)], 0, CY, 48), 'fresh0', 'band', wear=.2); g.done(h.lathe('og', 'brass', [(.0190, ZB - .0615), (.0192, ZB - .0660), (.0184, ZB - .0740), (.0160, ZB - .0810), (.0120, ZB - .0862), (.0060, ZB - .0890), (.0001, ZB - .0896)], 0, CY, 48), 'fresh0', 'ogive', wear=.2)
g.text('HALVARD ARMS', .0056, -.02655, .0420, -.0080); g.text('M-79  40 MM', .0050, -.02655, .0330, -.0080); g.text('SN 790318', .0040, .02655, .0360, -.0080)
print('modelled', round(time.time() - g.t, 1), 's')
if 'nohands' not in ARGS:
    H = f'{OUT}/hand_launcher_load_'
    for n in HANDTRIS: z = dict(np.load(H + n + '.npz')); z['v'] = z['v'] + np.float32([0, CY, ZB + .0060]); np.savez(f'{OUT}/hand_launcher_loadat_{n}.npz', **z)
g.finish((('body', 'launcher_body'), ('lhand', 'launcher_lhand'), ('loadhand', 'launcher_loadat')) if 'nohands' not in ARGS else (), [((-.72, .25, .05), (0, .0, -.10), 48), ((.50, .22, -.32), (0, .02, -.08), 48), ((-.17, .28, .46), (0, .03, -.1), 45), ((.45, -.24, -.66), (0, .01, -.18), 50)])

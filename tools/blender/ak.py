"""Battle rifle: stamped receiver, milled carrier, walnut furniture, curved steel magazine. hand_parts.py -- ak body / lhand, then this.
Moving parts: mag, lhand, carrier (bolt carrier with its handle, runs back with every shot)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('ak', .75); P = 'parkerized'; B = 'blued'; BY, GY, SY = .0445, .0700, .1035
# ---------------------------------------------------------------- receiver: folded sheet, rails turned in at the top, trunnion rivets
r = h.prof('rec', P, [(.0720, .0010, .002), (.0720, .0500, .002), (-.1560, .0500, .001), (-.1560, .0070, .002), (-.1520, -.0030, .003), (-.0760, -.0030, .002), (.0400, -.0030, .004)], .0345); h.bevel(r, .0016, 3, 40)
for sx in (-1, 1):
    h.boolean(r, h.prof('c', P, [(-.0880, .0060, .004), (-.0880, .0250, .005), (-.1370, .0250, .005), (-.1370, .0060, .004)], .0024, sx * .0172)); h.boolean(r, multi(P, [(.0010, .0012, .2200, sx * .0172, .0420, -.0420)]))
h.boolean(r, h.box('c', 'cavity', .0262, .0300, .0700, 0, .0040, -.1180)); g.bev(r, .0004, 2, 'body', 'receiver', 45)
for y, z in ((.0360, -.1440), (.0140, -.1480), (.0360, -.1280), (.0390, .0560), (.0150, .0600), (.0040, -.0660), (.0040, .0300)): 
    for sx in (-1, 1): q = ball('steel' if z == -.1280 else P, .0030, sx * .0172, y, z, .42, 1, 1, 18); g.done(q, 'body', 'rivet', wear=.6)
g.pin(.0200, -.0180, .0174, .0026); g.pin(.0200, .0080, .0174, .0026)
# dust cover: rolled sheet with pressed ribs, cut away on the right for the handle
k = h.prism('cover', P, h.fillet([(-.0172, .0490, .001), (.0172, .0490, .001), (.0172, .0610, .010), (.0085, .0770, .008), (-.0085, .0770, .008), (-.0172, .0610, .010)], .002, 8), -.1130, .0690, 'z')
h.boolean(k, h.prof('c', 'cavity', [(-.0050, .0470, 0), (-.0050, .0585, .003), (-.0800, .0640, .004), (-.1160, .0640, 0), (-.1160, .0470, 0)], .0200, .0190)); h.bevel(k, .0010, 3, 35)
ribs = []
for i in range(5):
    z = .0560 - i * .0230; q = h.prism('rib', P, h.fillet([(-.0181, .0560, .001), (-.0181, .0615, .010), (-.0090, .0781, .008), (.0090, .0781, .008), (.0181, .0615, .010), (.0181, .0600, .001)], .002, 8), z - .0030, z + .0030, 'z'); h.bevel(q, .0010, 3, 35); g.done(q, 'body', 'coverrib')
g.done(k, 'body', 'cover'); q = h.box('btn', 'gunmetal', .0090, .0110, .0050, 0, .0590, .0700); g.bev(q, .0012, 3, 'body', 'coverbutton')
q = h.box('port', 'cavity', .0300, .0100, .1000, 0, .0540, -.0600); g.done(q, 'body', 'inside', 0, 0)
# carrier (moves): bright bar in the port with its hooked handle
q = h.prof('car', 'steel', [(-.0050, .0500, .001), (-.0050, .0600, .002), (-.1080, .0620, .002), (-.1080, .0500, .001)], .0100, .0128); h.boolean(q, multi('cavity', [(.004, .0050, .0260, .0180, .0545, -.0500)])); g.bev(q, .0007, 3, 'carrier', 'carrier')
q = h.prism('han', 'steel', h.fillet([(.0150, -.0920, .002), (.0320, -.0940, .004), (.0425, -.0890, .004), (.0425, -.0810, .003), (.0330, -.0830, .004), (.0150, -.0760, .003)], .003, 5), -.0052, .0052, 'z'); xf(q, Matrix(((1, 0, 0, 0), (0, 0, 1, .0560), (0, 1, 0, 0), (0, 0, 0, 1)))); g.bev(q, .0018, 4, 'carrier', 'handle', handle=.8)
# selector: the long pressed lever on the right
q = h.prof('sel', 'steel', [(.0140, .0140, .006), (.0140, .0290, .006), (-.0100, .0330, .004), (-.0720, .0440, .002), (-.0740, .0390, .002), (-.0120, .0240, .006), (-.0020, .0140, .006)], .0016, .0184); g.bev(q, .0005, 2, 'body', 'selector', handle=.5); g.bev(h.cyl('sb', 'steel', .0050, .0040, .0190, .0215, .0060, 'x', seg=30), .0008, 2, 'body', 'selboss'); q = h.box('st', 'steel', .0050, .0040, .0060, .0205, .0412, -.0690); g.bev(q, .0010, 2, 'body', 'seltab', handle=.6)
# ---------------------------------------------------------------- trigger guard, trigger, magazine catch
q = h.prof('tg', P, [(.0120, -.0020, .001), (-.0740, -.0020, .001), (-.0740, -.0060, .002), (-.0640, -.0100, .004), (-.0600, -.0300, .007), (-.0080, -.0310, .007), (-.0010, -.0120, .004), (.0120, -.0060, .002)], .0130)
h.boolean(q, h.prof('c', P, [(-.0590, -.0045, .002), (-.0570, -.0275, .006), (-.0095, -.0285, .006), (-.0030, -.0045, .002)], .05)); g.bev(q, .0008, 2, 'body', 'guard', 40); g.trigger('steel', -.0240, -.0010, -.0235, .0072)
q = h.prof('mc', 'steel', [(-.0730, -.0020, .001), (-.0800, -.0020, .001), (-.0790, -.0240, .002), (-.0730, -.0280, .002), (-.0700, -.0200, .003)], .0120); g.bev(q, .0010, 3, 'body', 'magcatch', handle=.6)
# ---------------------------------------------------------------- magazine: stamped steel, stiffening ribs along the curve
def arc(t, off):
    a = .10 + t * .56; R = .335; z0, y0 = -.1180 - R * math.cos(.10) * 0, .0060; y = y0 - R * (math.sin(a) - math.sin(.10)); z = z0 - R * (math.cos(.10) - math.cos(a)); return z + off * math.cos(a), y - off * math.sin(a) * -1 * -1
n = 18; hw = lambda t: .0318 - .0012 * t
m = h.prism('mag', 'gunmetal', [arc(i / n, hw(i / n)) for i in range(n + 1)] + [arc(i / n, -hw(i / n)) for i in range(n, -1, -1)], -.0116, .0116); h.bevel(m, .0026, 4, 40); g.done(m, 'mag', 'body', sharp=45)
for off, w in ((-.0195, .0052), (-.0050, .0040), (.0070, .0040), (.0200, .0052)):
    q = h.prism('rib', 'gunmetal', [arc(.16 + i * .045, off - w / 2) for i in range(17)] + [arc(.16 + i * .045, off + w / 2) for i in range(16, -1, -1)], -.0132, .0132); h.bevel(q, .0011, 3, 40); g.done(q, 'mag', 'rib', sharp=50)
q = h.prism('spine', 'gunmetal', [arc(.10 + i * .055, .0300) for i in range(17)] + [arc(.10 + i * .055, .0338) for i in range(16, -1, -1)], -.0050, .0050); g.bev(q, .0012, 3, 'mag', 'spine', 45)
e, e2 = arc(1., 0), arc(.985, 0); q = h.box('fl', 'gunmetal', .0262, .0050, .0680, 0, 0, 0); h.bevel(q, .0014, 3); xf(q, Matrix.Translation((0, e[1] - .0012, e[0])) @ Matrix.Rotation(.66, 4, 'X')); g.done(q, 'mag', 'floor')
for x in (-.0036, .0036): g.done(h.lathe('rd', 'brass', [(.0001, -.0960), (.0001, -.1290), (.0050, -.1290), (.0056, -.0960)], x, .0100 - abs(x)), 'mag', 'round'); g.done(h.lathe('bl', 'parkerized', [(.0001, -.1290), (.0001, -.1470), (.0018, -.1450), (.0039, -.1290)], x, .0100 - abs(x)), 'mag', 'bullet')
# ---------------------------------------------------------------- sights, trunnion block, barrel group
q = h.prof('rsb', P, [(-.1120, .0400, .001), (-.1120, .0790, .003), (-.1300, .0850, .004), (-.1720, .0850, .004), (-.1780, .0780, .003), (-.1780, .0560, .003), (-.1560, .0400, .002)], .0270); h.bevel(q, .0022, 3); h.boolean(q, multi('cavity', [(.0150, .0080, .0480, 0, .0860, -.1420)])); g.bev(q, .0004, 2, 'body', 'rearblock', 45)
q = h.prof('leaf', 'steel', [(-.1180, .0905, .001), (-.1180, .0940, .001), (-.1720, .0890, .001), (-.1720, .0855, .001)], .0132); h.boolean(q, multi('cavity', [(.0140, .0006, .0006, 0, .0922 - i * .00046, -.1290 - i * .0050) for i in range(8)])); g.bev(q, .0005, 2, 'body', 'leaf', 45)
q = h.box('slide', 'steel', .0190, .0070, .0080, 0, .0900, -.1420); h.boolean(q, multi('cavity', [(.0016, .0050, .0006, sx * .0096, .0900, -.1420 + j * .0016) for sx in (-1, 1) for j in range(-2, 3)])); g.bev(q, .0007, 2, 'body', 'sightslide', 45, handle=.6)
q = h.box('notch', 'gunmetal', .0164, .0120, .0032, 0, SY - .0060, -.1190); h.boolean(q, h.prism('c', 'cavity', [(-.0029, SY + .001), (.0029, SY + .001), (.0029, SY - .0046), (0, SY - .0068), (-.0029, SY - .0046)], -.2, 0, 'z')); g.bev(q, .0003, 2, 'body', 'notch', 45, wear=.3)
for sx in (-1, 1): g.done(h.cyl('d', 'tritium', .0009, .0006, sx * .0056, SY - .0034, -.1172, seg=16), 'body', 'dot', 0, 0)
b = h.lathe('bar', B, [(.0040, -.1500), (.0040, -.6300), (.0074, -.6300), (.0074, -.4400), (.0082, -.4300), (.0086, -.2000), (.0110, -.1800), (.0110, -.1500)], 0, BY, 44); g.done(b, 'body', 'barrel')
# gas block leans back into the tube
q = h.prof('gb', P, [(-.3980, .0600, .002), (-.3980, .0790, .004), (-.4160, .0790, .004), (-.4460, .0540, .006), (-.4460, .0350, .004), (-.4060, .0350, .004)], .0200); h.bevel(q, .0040, 4, 40); g.bev(q, .0005, 2, 'body', 'gasblock', 45)
q = h.lathe('gt', P, [(.0001, -.1760), (.0098, -.1760), (.0098, -.3990), (.0001, -.3990)], 0, GY, 36); h.boolean(q, multi('cavity', [(.0260, .0042, .0042, 0, GY, -.3650 - i * .0080, .785) for i in range(3)])); g.bev(q, .0004, 2, 'body', 'gastube', 40)
for z in (-.1800, -.3500): q = h.lathe('fer', P, [(.0090, z), (.0128, z), (.0132, z - .0010), (.0132, z - .0050), (.0128, z - .0060), (.0090, z - .0060)], 0, GY, 36); g.done(q, 'body', 'ferrule')
q = h.prof('fs', P, [(-.5480, .0330, .003), (-.5480, .0560, .003), (-.5560, .0600, .004), (-.5640, .0840, .003), (-.5880, .0840, .003), (-.5880, .0330, .003)], .0190); h.boolean(q, h.prof('c', P, [(-.5695, .0590, .003), (-.5715, .0780, .003), (-.5820, .0780, .003), (-.5820, .0590, .003)], .05)); h.bevel(q, .0026, 3, 40); g.bev(q, .0004, 2, 'body', 'frontbase', 45)
q = h.prism('hood', P, h.fillet([(-.0110, .0820, .002), (.0110, .0820, .002), (.0150, .0960, .006), (.0128, .1150, .004), (-.0128, .1150, .004), (-.0150, .0960, .006)], .003, 6), -.5820, -.5700, 'z')
h.boolean(q, h.cyl('c', P, .0110, .1, 0, .0990, -.576, seg=48)); h.boolean(q, h.box('c', P, .0150, .0200, .1, 0, .1130, -.576)); g.bev(q, .0006, 2, 'body', 'hood', 45)
q = h.lathe('post', 'gunmetal', [(.0001, .0850), (.0022, .0850), (.0022, .0930), (.0017, .0940), (.0017, SY), (.0001, SY)], 0, 0, 24); xf(q, Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, -.5760), (0, 0, 0, 1)))); g.done(q, 'body', 'post', wear=.2); g.done(h.cyl('d', 'tritium', .0012, .0006, 0, SY - .0020, -.5741, seg=16), 'body', 'dot', 0, 0)
# slant brake, cleaning rod, bayonet lug
m = h.lathe('brk', P, [(.0052, -.6100), (.0052, -.6620), (.0112, -.6620), (.0122, -.6605), (.0122, -.6180), (.0114, -.6100)], 0, BY, 44); h.boolean(m, h.box('c', P, .06, .06, .05, 0, BY + .0225, -.6700, rx=-.62)); g.bev(m, .0008, 3, 'body', 'brake', 42); g.done(h.cyl('bore', 'cavity', .0053, .001, 0, BY, -.6200), 'body', 'bore')
g.done(rod('steel', (0, .0270, -.3300), (0, .0270, -.6000), .0026), 'body', 'rod'); g.done(h.lathe('rt', 'steel', [(.0001, -.5980), (.0036, -.5980), (.0036, -.6060), (.0001, -.6070)], 0, .0270, 20), 'body', 'rodtip')
# ---------------------------------------------------------------- walnut: lower and upper handguard, stock
def oval(k, z0, z1, w, y0, y1, bulge, e=2.9, n=52):
    z = z0 + (z1 - z0) * k; s = 1 + bulge * math.sin(PI * min(1, max(0, (k - .10) / .75))) ** 2; cy, ry = (y0 + y1) / 2, (y1 - y0) / 2; out = []
    for i in range(n): t = 2 * PI * i / n; C, S = math.cos(t), math.sin(t); out.append((w * s * abs(C) ** (2 / e) * (1 if C >= 0 else -1), cy + (ry * s if S < 0 else ry) * abs(S) ** (2 / e) * (1 if S >= 0 else -1), z))
    return out
f = h.loft('hg', 'wood', [oval(i / 40, -.1780, -.3380, .0205, .0165, .0565, .13) for i in range(41)]); h.bevel(f, .0016, 3, 50); h.boolean(f, multi('wood', [(.012, .0052, .0900, sx * .0290, .0480, -.2560) for sx in (-1, 1)])); g.done(f, 'body', 'handguard', .8, sharp=50)
o = next(o for o in bpy.data.objects if o.name.startswith('body.handguard')); c.grain_uv(o, lambda z: .036, .022, lambda z: .022, 1)
f = h.loft('uh', 'wood', [oval(i / 24, -.1870, -.3490, .0150, .0600, .0860, .05, 2.2) for i in range(25)]); h.bevel(f, .0014, 3, 50); g.done(f, 'body', 'upperguard', .5, sharp=50); o = next(o for o in bpy.data.objects if o.name.startswith('body.upperguard')); c.grain_uv(o, lambda z: .072, .015, lambda z: .014, 1)
q = h.loft('cap', P, [oval(i / 6, -.3370, -.3460, .0212, .0155, .0575, 0) for i in range(7)]); g.bev(q, .0014, 3, 'body', 'guardcap', 45); q = h.prof('rl', P, [(-.1560, .0150, .002), (-.1560, .0580, .003), (-.1790, .0580, .003), (-.1790, .0150, .002)], .0380); g.bev(q, .0020, 3, 'body', 'retainer', 40)
top = lambda z: .0470 - max(0, z - .07) * .020; bot = lambda z: .0050 - max(0, z - .10) * .295
walnut([(.0700, .0480, .002), (.1500, .0460, .03), (.3150, .0420, .004), (.3150, -.0640, .004), (.2950, -.0610, .02), (.1700, -.0170, .05), (.1050, .0030, .03), (.0700, .0050, .002)], W=.0190, R=.0200, wrist=(.17, .07, .14), grain=(top, bot))
q = h.prof('butt', 'steel', [(.3140, .0425, .004), (.3140, -.0645, .004), (.3190, -.0650, .004), (.3205, -.0100, .05), (.3190, .0430, .004)], .0330); h.bevel(q, .0022, 3); h.boolean(q, multi('cavity', [(.0300, .0010, .0020, 0, -.0500 + i * .0120, .3210) for i in range(8)])); g.bev(q, .0004, 2, 'body', 'buttplate', 45)
for y in (.0300, -.0500): g.screw(0, y, .3205, 'z', .0036, t=.0009)
q = h.prof('tang', P, [(.0600, .0440, .001), (.0600, .0500, .001), (.1040, .0480, .002), (.1040, .0440, .001)], .0110); g.bev(q, .0006, 2, 'body', 'tang'); g.screw(0, .0485, .0920, 'y', .0032)
g.done(torus('steel', .0090, .0016, Matrix.Translation((-.0195, -.0080, .2450)) @ Matrix.Rotation(.2, 4, 'Z')), 'body', 'sling'); g.done(torus('steel', .0085, .0015, Matrix.Translation((-.0150, .0500, -.4260)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'sling2')
# pistol grip
g.grip(-.0040, -.0930, (.0070, .0230), (.0400, .0560), .0140, grooves=False)
g.text('HALVARD ARMS  K-47', .0060, -.01735, .0330, -.0100); g.text('7.62   SN 0471165', .0042, -.01735, .0245, -.0100); g.text('AUTO', .0034, .01735, .0455, -.0430); g.text('S', .0034, .01735, .0315, -.0800)
print('modelled', round(time.time() - g.t, 1), 's')
g.finish((('body', 'ak_body'), ('lhand', 'ak_lhand')) if 'nohands' not in ARGS else (), [((-.80, .25, .05), (0, .0, -.16), 48), ((.68, .26, -.42), (0, .0, -.16), 48), ((-.17, .28, .46), (0, .05, -.1), 45), ((.45, -.28, -.70), (0, .01, -.22), 50)])

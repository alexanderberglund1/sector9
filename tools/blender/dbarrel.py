"""Side-by-side 12 gauge: case-hardened action, blued barrels with a solid rib, walnut. hand_parts.py -- dbarrel body / lhand / load, then this.
Moving parts: barrels (hinge at y .022, z -.115; forend, rib and ejector go with them), latch (top lever), case0/1 (chambers, right and left), fresh0/1, lhand, loadhand."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('dbarrel', .9); B = 'blued'; S = 'steel'; H = 'hardened'; CX, CY, ZB = .0125, .0555, -.0550
# ---------------------------------------------------------------- action body: standing breech, water table, round hinge knuckle
f = h.prof('act', H, [(.0420, .0120, .004), (.0420, .0560, .008), (.0200, .0680, .010), (-.0380, .0728, .006), (ZB, .0718, .002), (ZB, .0425, .002), (-.1130, .0425, .003), (-.1260, .0330, .009), (-.1240, .0060, .006), (-.0900, .0000, .006), (.0100, -.0010, .006)], .0520, R=.004)
t = h.prism('c', H, h.fillet([(-.0180, -.0100, 0), (.0180, -.0100, 0), (.0252, .0180, .012), (.0258, .0560, .010), (.0140, .0765, .012), (-.0140, .0765, .012), (-.0258, .0560, .010), (-.0252, .0180, .012)], .004, 7), -.2, .1, 'z'); h.boolean(f, t, 'INTERSECT'); h.bevel(f, .0014, 3, 34)
h.boolean(f, h.box('c', 'cavity', .0140, .0300, .0440, 0, .0290, -.0850))   # slots for the barrel lumps
for sx in (-1, 1): h.boolean(f, h.cyl('c', 'cavity', .0014, .006, sx * CX, CY, ZB, seg=16)); h.boolean(f, h.cyl('c', S, .0128, .02, sx * CX, .0620, -.0650, seg=40))
g.bev(f, .0004, 2, 'body', 'action', 44)
o = next(o for o in bpy.data.objects if o.name.startswith('body.action'))
for sx in (-1, 1): engrave(g, o, sx, [(.0300, -.0470, .0390, .0112), (-.0560, -.1080, .0205, .0062)])
for y, z in ((.0200, .0280), (.0480, -.0400), (.0140, -.0500)): g.pin(y, z, .0246 if y < .03 else .0252, .0030)
g.pin(.0170, -.1130, .0236, .0052)   # the hinge pin
# top lever (moves), safety on the tang
q = h.prism('lv', 'parkerized', h.fillet([(-.0060, -.0260, .004), (.0060, -.0260, .004), (.0050, .0050, .004), (.0070, .0260, .005), (.0000, .0350, .004), (-.0070, .0260, .005), (-.0050, .0050, .004)], .003, 6), 0, .0056, 'z'); xf(q, Matrix(((1, 0, 0, 0), (0, 0, 1, .0702), (0, 1, 0, 0), (0, 0, 0, 1)))); h.bevel(q, .0012, 3); xf(q, Matrix.Translation((0, .072, 0)) @ Matrix.Rotation(.12, 4, 'X') @ Matrix.Translation((0, -.072, 0))); h.boolean(q, multi('cavity', [(.0140, .0010, .0007, 0, .0722 - i * .00024, .0200 + i * .0020, .12) for i in range(5)])); g.bev(q, .0003, 2, 'latch', 'toplever', 45, handle=.7)
q = h.prof('tang', 'parkerized', [(.0300, .0540, .002), (.0300, .0640, .004), (.0900, .0520, .003), (.0900, .0480, .002)], .0130); g.bev(q, .0010, 3, 'body', 'tang'); q = h.box('sf', B, .0070, .0040, .0120, 0, .0620, .0530, .2); h.boolean(q, multi('cavity', [(.0090, .0008, .0008, 0, .0642 - i * .0004, .0490 + i * .0020) for i in range(5)])); g.bev(q, .0008, 2, 'body', 'safety', 45, handle=.7); g.screw(0, .0510, .0820, 'y', .0032)
# guard and two triggers
q = h.prof('guard', B, [(.0500, .0010, .001), (-.0560, .0040, .001), (-.0600, -.0060, .005), (-.0560, -.0290, .010), (-.0080, -.0330, .010), (.0060, -.0170, .006), (.0560, -.0090, .003), (.0600, -.0040, .002)], .0150); h.boolean(q, h.prof('c', B, [(-.0540, .0000, .003), (-.0535, -.0120, .006), (-.0490, -.0250, .008), (-.0120, -.0285, .008), (.0010, -.0130, .006), (.0030, -.0030, .003)], .05)); g.bev(q, .0016, 3, 'body', 'guard', 42); g.trigger(S, -.0215, .0020, -.0195, .0058); g.trigger(S, -.0395, .0020, -.0190, .0054)
# ---------------------------------------------------------------- walnut stock with a straight comb, chequered wrist
top = lambda z: .0560 - max(0, z - .05) * .085; bot = lambda z: -.0080 - max(0, z - .09) * .245
walnut([(.0400, .0560, .003), (.0900, .0530, .03), (.1500, .0480, .03), (.3450, .0330, .004), (.3450, -.0800, .004), (.3050, -.0760, .03), (.1600, -.0370, .05), (.0920, -.0220, .03), (.0640, -.0270, .012), (.0430, -.0160, .010), (.0400, .0100, .003)], W=.0205, R=.0230, wrist=(.17, .05, .14), check=[(.0560, -.0200, .005), (.0520, .0080, .006), (.0640, .0260, .006), (.1080, .0230, .006), (.1220, .0060, .006), (.0900, -.0130, .008)], grain=(top, bot))
q = h.prof('butt', 'steel', [(.3440, .0335, .004), (.3440, -.0805, .004), (.3490, -.0815, .005), (.3500, -.0240, .05), (.3490, .0350, .005)], .0370); h.bevel(q, .0030, 4); h.boolean(q, multi('cavity', [(.0260, .0010, .0020, 0, -.0640 + i * .0090, .3500) for i in range(11)])); g.bev(q, .0004, 2, 'body', 'buttplate', 45)
for y in (.0210, -.0690): g.screw(0, y, .3500, 'z', .0036, t=.0009)
# ---------------------------------------------------------------- barrels (hinged)
for sx in (-1, 1):
    b = h.lathe('bar', B, [(.0094, ZB - .0700), (.0092, -.6600), (.0098, -.6612), (.0108, -.6612), (.0114, -.6600), (.0113, -.4000), (.0120, -.1700), (.0136, -.1000), (.0140, ZB - .0010), (.0137, ZB), (.0112, ZB), (.0112, ZB - .0022), (.0104, ZB - .0024), (.0103, ZB - .0690)], sx * CX, CY, 56); g.done(b, 'barrels', 'barrel')
    g.done(h.cyl('bore', 'cavity', .0100, .001, sx * CX, CY, -.4200), 'barrels', 'bore')
k = h.prof('rib', B, [(ZB - .0010, .0600, 0), (ZB - .0010, .0716, .001), (-.6590, .0690, .001), (-.6590, .0600, 0)], .0092); h.boolean(k, multi('cavity', [(.0066, .0007, .0011, 0, .0717 - (z_ + .056) * -.0043, z_) for z_ in [-.0640 - i * .0040 for i in range(140)]])); g.bev(k, .0005, 2, 'barrels', 'rib', 50)
k = h.prof('under', B, [(-.1200, .0420, 0), (-.1200, .0500, 0), (-.6580, .0500, 0), (-.6580, .0440, 0)], .0100); g.done(k, 'barrels', 'underrib')
g.done(h.cyl('bs', B, .0016, .0090, 0, .0745, -.6500, 'y', seg=16), 'barrels', 'beadstem'); g.done(ball('brass', .0032, 0, .0800, -.6500), 'barrels', 'bead')
k = h.prof('lump', S, [(-.0660, .0480, .002), (-.0660, .0240, .003), (-.0760, .0180, .004), (-.0860, .0200, .003), (-.0880, .0280, .003), (-.1020, .0280, .004), (-.1060, .0200, .003), (-.1120, .0480, .002)], .0130); g.bev(k, .0008, 2, 'barrels', 'lumps', 45)
k = h.prism('ej', S, h.fillet([(-.0100, .0400, .003), (.0100, .0400, .003), (.0060, .0480, .003), (.0000, .0530, .002), (-.0060, .0480, .003)], .002), ZB - .0040, ZB + .0002, 'z'); g.bev(k, .0004, 2, 'barrels', 'ejector')
# forend: splinter widened into a beavertail, chequered flanks, steel iron and tip
def fr(k):
    z = -.1290 - k * .2150; w = .0275 * (1 - .13 * k ** 2) * (1 - .35 * max(0, (k - .93) / .07) ** 2); y1 = .0600; y0 = .0165 + .0090 * k ** 2 + .0100 * max(0, (k - .93) / .07) ** 2; n = 60; e = 2.6; out = []
    for i in range(n): t = 2 * PI * i / n; C, Q = math.cos(t), math.sin(t); out.append((w * abs(C) ** (2 / e) * (1 if C >= 0 else -1), (y0 + y1) / 2 + (y1 - y0) / 2 * abs(Q) ** (2 / e) * (1 if Q >= 0 else -1), z))
    return out
w = h.loft('fe', 'wood', [fr(i / 60) for i in range(61)]); h.boolean(w, h.box('c', 'wood', .2, .04, .4, 0, .0800, -.23)); h.bevel(w, .0014, 3, 50); g.done(w, 'barrels', 'forend', .8, sharp=50); o = next(o for o in bpy.data.objects if o.name.startswith('barrels.forend')); c.grain_uv(o, lambda z: .038, .027, lambda z: .022, 1)
q = h.prism('fi', H, h.fillet([(-.0240, .0110, .008), (.0240, .0110, .008), (.0280, .0360, .010), (.0270, .0590, .003), (-.0270, .0590, .003), (-.0280, .0360, .010)], .004, 7), -.1305, -.1262, 'z'); h.boolean(q, h.box('c', S, .0600, .0300, .1, 0, .0730, -.12)); g.bev(q, .0012, 3, 'barrels', 'foreiron', 42)
q = h.prof('fl', S, [(-.2300, .0150, .001), (-.2300, .0220, .001), (-.2620, .0230, .001), (-.2620, .0160, .001)], .0120); g.bev(q, .0014, 3, 'barrels', 'forelatch', 45)
# ---------------------------------------------------------------- shells: spent ones in the chambers, fresh ones in the hand
for i, sx in ((0, 1), (1, -1)):
    for part in (f'case{i}', f'fresh{i}'):
        s = h.lathe('hull', 'shell', [(.0001, ZB - .0600), (.0050, ZB - .0600), (.0085, ZB - .0625), (.0098, ZB - .0610), (.0100, ZB - .0150), (.0001, ZB - .0150)], sx * CX, CY, 36); g.done(s, part, 'hull', wear=.2)
        s = h.lathe('head', 'brass', [(.0001, ZB - .0160), (.0102, ZB - .0160), (.0102, ZB - .0024), (.0110, ZB - .0020), (.0110, ZB - .0006), (.0102, ZB - .0002), (.0036, ZB - .0002), (.0032, ZB - .0008), (.0001, ZB - .0008)], sx * CX, CY, 40); g.done(s, part, 'head', wear=.3)
        s = h.lathe('pr', S, [(.0001, ZB - .0007), (.0030, ZB - .0007), (.0030, ZB - .0003), (.0001, ZB - .0002)], sx * CX, CY, 24); g.done(s, part, 'primer', wear=0)
print('modelled', round(time.time() - g.t, 1), 's')
if 'nohands' not in ARGS:
    P = f'{OUT}/hand_dbarrel_load_'
    for n in HANDTRIS: z = dict(np.load(P + n + '.npz')); z['v'] = z['v'] + np.float32([0, CY, ZB + .0060]); np.savez(f'{OUT}/hand_dbarrel_loadat_{n}.npz', **z)
g.finish((('body', 'dbarrel_body'), ('lhand', 'dbarrel_lhand'), ('loadhand', 'dbarrel_loadat')) if 'nohands' not in ARGS else (), [((-.80, .25, .05), (0, .0, -.12), 48), ((.50, .22, -.32), (0, .02, -.08), 48), ((-.17, .28, .46), (0, .03, -.1), 45), ((.45, -.28, -.70), (0, .01, -.22), 50)])

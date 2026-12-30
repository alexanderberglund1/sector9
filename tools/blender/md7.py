"""Field medic's SMG: pale worn shell, straight magazine ahead of the guard, tube red dot, and an injector: a vial of serum on the left side feeding a needle tube under the barrel.
hand_parts.py -- md7 body / lhand, then this. Moving parts: mag, lhand, fluid (the serum, scaled along z from its rear end)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('md7', .55); W = 'medshell'; P = 'polymer'; M = 'gunmetal'; S = 'steel'; BY, SY, VX, VY = .0520, .1180, -.0330, .0600
# ---------------------------------------------------------------- upper shell: pale moulded housing with a dark spine
r = h.prof('up', W, [(.0720, .0300, .004), (.0720, .0700, .010), (.0560, .0800, .008), (-.1600, .0800, .006), (-.1780, .0720, .008), (-.1780, .0320, .006), (-.0600, .0300, .003)], .0460, R=.004)
t = h.prism('c', W, h.fillet([(-.0215, .02, 0), (.0215, .02, 0), (.0230, .0460, .006), (.0205, .0680, .012), (.0120, .0805, .006), (-.0120, .0805, .006), (-.0205, .0680, .012), (-.0230, .0460, .006)], .004, 6), -.25, .1, 'z'); h.boolean(r, t, 'INTERSECT'); h.bevel(r, .0022, 3, 32)
for sx in (-1, 1): h.boolean(r, h.prof('c', W, [(.0620, .0370, .002), (.0620, .0400, .002), (-.1720, .0400, .002), (-.1720, .0370, .002)], .0018, sx * .0228))
h.boolean(r, h.prof('c', 'cavity', [(-.0060, .0520, .002), (-.0060, .0680, .003), (-.0580, .0680, .003), (-.0580, .0520, .002)], .0200, .0200))
for i in range(4): h.boolean(r, h.prof('c', 'cavity', [(-.1040 - i * .0170, .0500, .002), (-.0990 - i * .0170, .0660, .002), (-.1060 - i * .0170, .0660, .002), (-.1110 - i * .0170, .0500, .002)], .0060, .0215))
h.boolean(r, h.cyl('c', W, .0135, .1300, VX, VY, -.0830, seg=48)); g.bev(r, .0005, 2, 'body', 'shell', 45, handle=.25)
q = h.prism('pf', M, h.fillet([(-.0054, .0510, .002), (-.0054, .0690, .003), (-.0586, .0690, .003), (-.0586, .0510, .002)], .002), .0190, .0226); h.boolean(q, h.prof('c', M, [(-.0074, .0530, .002), (-.0074, .0670, .002), (-.0566, .0670, .002), (-.0566, .0530, .002)], .0200, .0200)); g.bev(q, .0005, 2, 'body', 'portframe', 45, wear=.6)
b = h.box('bolt', S, .0130, .0135, .0540, .0125, .0600, -.0330); h.boolean(b, multi('cavity', [(.004, .0016, .0360, .0190, .0630, -.0290), (.004, .0110, .0012, .0190, .0600, -.0520)])); g.bev(b, .0008, 2, 'body', 'bolt')
q = h.prof('sp', P, [(.0700, .0740, .002), (.0560, .0830, .003), (-.1640, .0830, .003), (-.1740, .0760, .002)], .0170); g.bev(q, .0016, 3, 'body', 'spine', 45); g.rail(M, .0420, -.1560, .0900, base=.0090)
# ---------------------------------------------------------------- lower: dark polymer, magazine well, guard, controls
l = h.prof('low', P, [(.0700, .0320, .003), (-.1360, .0320, .003), (-.1420, .0120, .004), (-.1380, -.0300, .003), (-.0760, -.0300, .003), (-.0720, .0000, .004), (-.0660, -.0290, .007), (-.0560, -.0350, .005), (-.0060, -.0350, .004), (.0020, -.0260, .003), (.0340, -.0220, .003), (.0420, .0040, .008), (.0700, .0120, .006)], .0380); h.bevel(l, .0026, 4)
h.boolean(l, h.prof('c', P, [(-.0590, -.0040, .004), (-.0600, -.0200, .006), (-.0530, -.0292, .006), (-.0080, -.0292, .005), (-.0030, -.0040, .003)], .06)); h.boolean(l, h.box('c', 'cavity', .0260, .0600, .0440, 0, -.0200, -.1075))
for sx in (-1, 1): h.boolean(l, multi(P, [(.0020, .0320, .0022, sx * .0190, -.0020, -.0860 - i * .0062) for i in range(8)]))
g.bev(l, .0005, 2, 'body', 'lower', 42, handle=.2); w = h.prof('flare', P, [(-.0780, -.0230, .003), (-.0760, -.0330, .002), (-.1400, -.0330, .002), (-.1370, -.0230, .003)], .0420); h.boolean(w, h.box('c', 'cavity', .0268, .05, .0452, 0, -.0280, -.1075)); g.bev(w, .0012, 3, 'body', 'wellflare')
g.trigger(P, -.0245, -.0030, -.0240, .0070); g.pin(.0180, -.0720, .0190); g.pin(.0180, .0480, .0190); g.pin(.0020, -.0200, .0190, .0018)
for sx in (-1, 1):
    g.bev(h.cyl('s', S, .0062, .0030, sx * .0198, .0170, .0140, 'x', seg=36), .0005, 2, 'body', 'selhub'); q = h.prof('sl', S, [(.0160, .0202, .002), (.0160, .0138, .002), (-.0030, .0152, .0025), (-.0030, .0190, .0025)], .0028, sx * .0216); h.boolean(q, multi('cavity', [(.0012, .0080, .0006, sx * .0230, .0170, -.0014 + i * .0016) for i in range(4)])); g.bev(q, .0005, 2, 'body', 'sellever', handle=.5)
q = h.prof('mr', S, [(-.0700, .0060, .002), (-.0700, -.0220, .003), (-.0745, -.0260, .002), (-.0755, .0060, .002)], .0160); g.bev(q, .0010, 3, 'body', 'magrel', handle=.5)
for i, z in enumerate((-.0060, .0060, .0290)): g.done(h.cyl('m', 'dot' if i == 0 else S, .0011, .0004, -.0191, .0265 if i else .0170, z - (.0020 if i == 0 else 0), 'x', seg=16), 'body', 'mark', 0, 0)
g.grip(-.0130, -.0960, (.0030, .0150), (.0400, .0540), .0152)
# ---------------------------------------------------------------- handguard, barrel, muzzle
f = h.prism('hg', P, h.fillet([(-.0170, .0060, .008), (.0170, .0060, .008), (.0245, .0260, .008), (.0230, .0660, .010), (.0110, .0800, .006), (-.0110, .0800, .006), (-.0230, .0660, .010), (-.0245, .0260, .008)], .004, 7), -.3160, -.1400, 'z'); h.boolean(f, h.cyl('c', 'cavity', .0165, .3, 0, BY, -.3000, seg=48)); h.boolean(f, h.box('c', 'cavity', .0170, .0240, .2, 0, .0230, -.2800))
for sx in (-1, 1):
    h.boolean(f, multi(P, [(.0100, .0070, .0200, sx * .0240, .0600, -.2010 - i * .0290) for i in range(4)])); h.boolean(f, multi(P, [(.0030, .0200, .0030, sx * .0236, .0300, -.1900 - i * .0088, .25) for i in range(13)]))
g.bev(f, .0012, 3, 'body', 'handguard', 40, handle=.4)
b = h.lathe('bar', M, [(.0046, -.1800), (.0046, -.3500), (.0098, -.3500), (.0098, -.3020), (.0115, -.3000), (.0115, -.1800)], 0, BY, 44); g.done(b, 'body', 'barrel')
m = h.lathe('comp', M, [(.0050, -.3300), (.0050, -.3860), (.0076, -.3900), (.0138, -.3900), (.0150, -.3885), (.0150, -.3420), (.0135, -.3360), (.0105, -.3340)], 0, BY, 48); h.boolean(m, multi('cavity', [(.05, .0048, .0100, 0, BY, -.3560 - i * .0160, 0, 0, a * PI / 3) for i in range(2) for a in range(3)])); g.bev(m, .0005, 2, 'body', 'compensator', 42); g.done(h.cyl('bore', 'cavity', .0050, .001, 0, BY, -.3400), 'body', 'bore')
# ---------------------------------------------------------------- the injector: needle tube below the barrel, hose, vial in its cradle
n = h.lathe('nt', S, [(.0014, -.2600), (.0014, -.3720), (.0024, -.3740), (.0042, -.3660), (.0062, -.3400), (.0088, -.3360), (.0092, -.3180), (.0092, -.2600)], 0, .0230, 36); h.boolean(n, multi('cavity', [(.0200, .0012, .0012, 0, .0230 + .0090 * math.sin(a), -.3240 - 0 * a, 0, 0, a) for a in (PI / 2,)])); g.bev(n, .0004, 2, 'body', 'needle', 42)
q = h.prof('nb', M, [(-.3080, .0120, .003), (-.3080, .0350, .003), (-.3260, .0350, .003), (-.3300, .0140, .004)], .0230); h.bevel(q, .0020, 3); g.bev(q, .0004, 2, 'body', 'needleblock', 45)
for z in (-.0200, -.1460):   # caps with knurled rims, held by saddles
    g.bev(h.lathe('cap', S, [(.0001, z + .0090), (.0100, z + .0090), (.0122, z + .0070), (.0122, z - .0070), (.0100, z - .0090), (.0001, z - .0090)], VX, VY, 44), .0005, 2, 'body', 'vialcap', 42); q = gear(M, .0130, .0007, 26, .0070, VX, VY, z); g.bev(q, .0003, 2, 'body', 'vialrim', handle=.4)
    q = h.prof('sd', M, [(z + .0050, VY - .0120, .003), (z + .0050, VY + .0120, .003), (z - .0050, VY + .0120, .003), (z - .0050, VY - .0120, .003)], .0150, VX + .0110); g.bev(q, .0012, 3, 'body', 'saddle', 45)
g.done(h.lathe('vg', 'coat', [(.0106, -.0280), (.0106, -.1380), (.0098, -.1380), (.0098, -.0280)], VX, VY, 48), 'body', 'vialglass', 0, 0)
g.done(h.lathe('vf', 'serum', [(.0001, -.0290), (.0092, -.0290), (.0092, -.1370), (.0001, -.1370)], VX, VY, 40), 'fluid', 'serum', 0, 0)
for a in (PI * .75, PI * 1.25): x, y = VX + .0125 * math.cos(a), VY + .0125 * math.sin(a); g.done(rod(S, (x, y, -.0240), (x, y, -.1420), .0011, 12), 'body', 'cage')
for i in range(5): g.done(h.box('tk', 'dot' if i == 0 else S, .0004, .0050 if i % 2 == 0 else .0030, .0007, VX - .0112, VY, -.0400 - i * .0215), 'body', 'tick', 0, 0)
from mathutils import Vector as Vec
pts = [Vec((VX, VY, -.1540)), Vec((VX - .0010, VY - .0010, -.1700)), Vec((-.0300, .0500, -.1860)), Vec((-.0285, .0300, -.2020)), Vec((-.0275, .0160, -.2300)), Vec((-.0262, .0120, -.2700)), Vec((-.0200, .0140, -.3020)), Vec((-.0100, .0200, -.3120))]
cu = bpy.data.curves.new('hose', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 4; cu.bevel_depth = .0024; cu.bevel_resolution = 5; cu.resolution_u = 12
for p, v in zip(sp.points, pts): p.co = (*v, 1)
o = bpy.data.objects.new('hose', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); o = bpy.data.objects.new('hose', me); bpy.context.collection.objects.link(o); me.materials.clear(); me.materials.append(c.mat('rubber')); g.done(o, 'body', 'hose', wear=.1, sharp=60)
g.bev(h.cyl('hn', S, .0038, .0090, VX, VY, -.1580, 'z', seg=6), .0005, 2, 'body', 'hosenut')
# ---------------------------------------------------------------- magazine: straight, translucent-dark, with a witness strip
q = h.prof('mag', P, [(-.0880, .0140, .001), (-.1270, .0140, .001), (-.1290, -.1500, .003), (-.0900, -.1500, .003)], .0240); h.bevel(q, .0030, 4)
h.boolean(q, multi(P, [(.0016, .1100, .0036, sx * .0120, -.0850, z) for sx in (-1, 1) for z in (-.0970, -.1200)])); h.boolean(q, multi('cavity', [(.0016, .0060, .0050, sx * .0120, -.0480 - i * .0150, -.1085) for sx in (-1, 1) for i in range(6)])); g.bev(q, .0004, 2, 'mag', 'tube', 45)
q = h.prof('mb', P, [(-.1315, -.1470, .002), (-.0860, -.1470, .002), (-.0880, -.1590, .004), (-.1330, -.1590, .004)], .0290); h.bevel(q, .0026, 4); g.bev(q, .0003, 2, 'mag', 'base', 45); g.done(h.lathe('rd', 'brass', [(.0001, -.0930), (.0001, -.1180), (.0046, -.1180), (.0047, -.0930)], 0, .0160, 28), 'mag', 'round')
# ---------------------------------------------------------------- folding stock: two struts and a padded butt
for y in (.0580, .0260): q = rod(M, (0, y, .0680), (0, y - (.0040 if y > .04 else .0200), .2360), .0062, 28); g.bev(q, .0006, 2, 'body', 'strut', 60, wear=.6)
q = h.prof('hi', M, [(.0680, .0140, .004), (.0680, .0720, .005), (.0830, .0680, .006), (.0830, .0180, .005)], .0330); h.bevel(q, .0022, 3); g.bev(q, .0004, 2, 'body', 'hinge', 45); g.pin(.0430, .0770, .0168, .0036)
q = h.prof('bt', W, [(.2260, .0740, .008), (.2260, -.0420, .010), (.2440, -.0560, .008), (.2520, .0100, .04), (.2460, .0800, .008)], .0340); h.bevel(q, .0040, 5, 35); h.boolean(q, h.prof('c', W, [(.2330, .0420, .004), (.2330, -.0200, .005), (.2430, -.0240, .004), (.2450, .0420, .004)], .06)); g.bev(q, .0006, 2, 'body', 'butt', 45, handle=.4)
q = h.prof('bp', 'rubber', [(.2435, .0770, .004), (.2435, -.0545, .004), (.2540, -.0560, .006), (.2600, .0100, .04), (.2550, .0800, .006)], .0350); h.bevel(q, .0042, 5); h.boolean(q, multi('rubber', [(.05, .0022, .0060, 0, -.0460 + i * .0082, .2600) for i in range(15)])); g.bev(q, .0004, 2, 'body', 'pad', 45, wear=.1)
# ---------------------------------------------------------------- tube red dot: sight line y .118
q = h.prof('mt', M, [(-.0020, .0870, .001), (-.0060, .1040, .003), (-.0460, .1040, .003), (-.0500, .0870, .001)], .0190); h.bevel(q, .0014, 3); g.bev(q, .0004, 2, 'body', 'sightmount', 45); g.screw(-.0100, .0940, -.0150, 'x', .0034, side=-1); g.screw(-.0100, .0940, -.0370, 'x', .0034, side=-1)
q = h.lathe('tb', M, [(.0142, .0020), (.0160, .0020), (.0166, .0010), (.0166, -.0100), (.0154, -.0120), (.0154, -.0420), (.0170, -.0445), (.0170, -.0600), (.0162, -.0610), (.0142, -.0610)], 0, SY, 64); g.bev(q, .0004, 2, 'body', 'sighttube', 42)
q = gear(S, .0062, .0005, 20, .0070, .0190, SY, -.0270, 'x'); g.bev(q, .0004, 2, 'body', 'dial', handle=.4); q = gear(S, .0056, .0005, 18, .0060, 0, SY + .0180, -.0270, 'y'); g.bev(q, .0004, 2, 'body', 'dialtop', handle=.4)
g.done(h.lathe('ln', 'cavity', [(.0137, .0012), (.0143, .0012), (.0143, -.0602), (.0137, -.0602)], 0, SY, 64), 'body', 'liner', 0, 0)
g.done(h.cyl('gl', 'holoGlass', .0141, .0010, 0, SY, -.0540, seg=48), 'body', 'window', 0, 0); g.done(h.cyl('ct', 'coat', .0141, .0006, 0, SY, -.0570, seg=48), 'body', 'coat', 0, 0); g.done(ball('dot', .00055, 0, SY, -.0520, seg=12), 'body', 'reticle', 0, 0)
# ---------------------------------------------------------------- markings
g.text('MD-7', .0110, .0234, .0480, -.0830, m='cavity'); g.text('FIELD MEDICAL', .0052, .0234, .0425, .0250, m='cavity'); g.text('HALVARD  9 MM', .0046, -.0236, .0430, .0280, m='cavity'); g.text('SERUM 4', .0044, -.0236, .0436, -.0100, m='cavity')
for w_, h_ in ((.0048, .0150), (.0150, .0048)): g.done(h.box('cr', 'shell', .0008, h_, w_, .0170, .0180, .2370), 'body', 'cross', 0, 0); g.done(h.box('cr', 'shell', .0008, h_, w_, .0233, .0560, .0420), 'body', 'cross', 0, 0)
g.done(torus(S, .0075, .0015, Matrix.Translation((-.0200, .0300, .0760)) @ Matrix.Rotation(.3, 4, 'Z')), 'body', 'sling')
print('modelled', round(time.time() - g.t, 1), 's')
g.finish((('body', 'md7_body'), ('lhand', 'md7_lhand')) if 'nohands' not in ARGS else (), [((-.60, .20, .10), (0, .0, -.06), 48), ((.56, .22, -.30), (0, .0, -.06), 48), ((-.16, .26, .42), (0, .04, -.08), 45), ((-.40, .10, -.50), (0, .02, -.14), 50)])

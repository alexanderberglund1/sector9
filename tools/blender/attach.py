"""Upgrade parts bought at the supply terminal, one file for every gun: attach.py -- [noprev].
Every part is modelled at its own origin; ATTACH in src/weapons/attach.js says where it sits on each gun.
sup, comp, choke: on the barrel axis, back edge at z 0, front along -Z. sight: base at y 0, dot at y .026. riser: 20 mm tall block under it, stretched to fit.
ext: magazine foot, top at y 0, 30 mm wide and 50 mm deep, scaled to the magazine. saddle: shell carrier on the left of the receiver, plate at x 0."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('attach', .45); P = 'parkerized'; M = 'gunmetal'; S = 'steel'
# ---------------------------------------------------------------- suppressor: 165 mm can, knurled back collar, shallow bands, stepped front cap
q = h.lathe('can', P, [(.0125, 0), (.0168, 0), (.0176, -.0010), (.0176, -.0200), (.0168, -.0212), (.0168, -.0236), (.0185, -.0250), (.0185, -.0560), (.0179, -.0566), (.0179, -.0596), (.0185, -.0602), (.0185, -.0930), (.0179, -.0936), (.0179, -.0966), (.0185, -.0972), (.0185, -.1300), (.0179, -.1306), (.0179, -.1336), (.0185, -.1342), (.0185, -.1600), (.0172, -.1622), (.0110, -.1622), (.0098, -.1606), (.0060, -.1606), (.0060, -.1300), (.0125, -.1300)], 0, 0, 72)
h.boolean(q, multi('cavity', [(.0030, .0016, .0090, .0170 * math.cos(a), .0170 * math.sin(a), -.1580, 0, 0, a + PI / 2) for a in [i * PI / 3 for i in range(6)]])); g.bev(q, .0004, 2, 'sup', 'can', 40, handle=.3)
q = gear(P, .0182, .0007, 44, .0150, 0, 0, -.0106); h.boolean(q, h.cyl('c', P, .0160, .05, 0, 0, -.01, seg=48)); g.bev(q, .0003, 1, 'sup', 'collar', 50, handle=.6)
g.done(h.cyl('bore', 'cavity', .0061, .0010, 0, 0, -.1500, seg=32), 'sup', 'bore', 0, 0)
g.text('HALVARD  QUIET', .0050, -.01842, -.0022, -.0790, m='cavity', part='sup')
# ---------------------------------------------------------------- compensator: squared block, three ports on top, two on each side
q = h.prism('cp', M, h.fillet([(-.0150, -.0150, .005), (.0150, -.0150, .005), (.0150, .0110, .005), (.0095, .0160, .004), (-.0095, .0160, .004), (-.0150, .0110, .005)], .004, 7), -.0620, 0, 'z'); h.boolean(q, h.cyl('c', 'cavity', .0072, .2, 0, 0, -.03, seg=40))
h.boolean(q, multi('cavity', [(.0150, .0200, .0060, 0, .0140, -.0220 - i * .0125, .30) for i in range(3)])); h.boolean(q, multi('cavity', [(.0600, .0075, .0060, 0, .0005, -.0270 - i * .0140, 0, 0, 0) for i in range(2)]))
h.boolean(q, multi(M, [(.0400, .0012, .0012, 0, -.0150, -.0080 - i * .0030) for i in range(4)])); h.bevel(q, .0011, 3, 40); g.done(q, 'comp', 'block', .2)
g.done(h.lathe('ln', 'cavity', [(.0068, -.0010), (.0074, -.0010), (.0074, -.0600), (.0068, -.0600)], 0, 0, 40), 'comp', 'liner', 0, 0); q = h.lathe('cr', S, [(.0070, -.0600), (.0096, -.0600), (.0104, -.0612), (.0104, -.0634), (.0092, -.0644), (.0070, -.0644)], 0, 0, 48); g.bev(q, .0004, 2, 'comp', 'crown', 42)
for sx in (-1, 1): g.screw(sx * .0150, -.0070, -.0100, 'x', .0026, 'comp', side=sx)
# ---------------------------------------------------------------- choke: knurled ring screwed on the muzzle, notched front
q = h.lathe('ck', S, [(.0098, 0), (.0136, 0), (.0142, -.0008), (.0142, -.0060), (.0134, -.0070), (.0134, -.0330), (.0128, -.0344), (.0104, -.0344), (.0098, -.0330)], 0, 0, 64); h.boolean(q, multi('cavity', [(.0040, .0022, .0060, .0118 * math.cos(a), .0118 * math.sin(a), -.0335, 0, 0, a) for a in [i * PI / 2 + PI / 4 for i in range(4)]])); g.bev(q, .0004, 2, 'choke', 'ring', 42)
q = gear(P, .0145, .0006, 40, .0160, 0, 0, -.0180); h.boolean(q, h.cyl('c', P, .0128, .05, 0, 0, -.018, seg=48)); g.bev(q, .0003, 1, 'choke', 'knurl', 50, handle=.5)
# ---------------------------------------------------------------- small open red dot: base, thick window frame, side wings; line at y .026
q = h.prof('sb', M, [(.0230, .0000, .001), (.0230, .0060, .002), (-.0190, .0085, .003), (-.0230, .0070, .002), (-.0230, .0000, .001)], .0270); h.bevel(q, .0014, 3); h.boolean(q, h.box('c', 'cavity', .0120, .0030, .0060, 0, .0072, .0120)); g.bev(q, .0004, 2, 'sight', 'base', 45)
q = h.prism('sf', M, h.fillet([(-.0175, .0050, .002), (.0175, .0050, .002), (.0185, .0420, .009), (-.0185, .0420, .009)], .002, 8), -.0210, -.0110, 'z'); h.boolean(q, h.prism('c', M, h.fillet([(-.0148, .0100, .004), (.0148, .0100, .004), (.0155, .0392, .0075), (-.0155, .0392, .0075)], .003, 8), -.1, .1, 'z')); g.bev(q, .0008, 3, 'sight', 'frame', 42)
for sx in (-1, 1):
    q = h.prof('sw', M, [(.0180, .0055, .001), (.0100, .0140, .004), (-.0120, .0330, .008), (-.0120, .0055, .001)], .0026, sx * .0146); g.bev(q, .0007, 2, 'sight', 'wing', 45); q = gear(S, .0042, .0004, 16, .0030, sx * .0160, .0100, .0040, 'x'); g.bev(q, .0003, 2, 'sight', 'knob', handle=.4)
g.done(h.cyl('em', 'dot', .0008, .0006, 0, .0088, .0120, 'y', seg=12), 'sight', 'emitter', 0, 0)
g.done(h.box('gl', 'holoGlass', .0304, .0290, .0010, 0, .0246, -.0165), 'sight', 'window', 0, 0); g.done(h.box('ct', 'coat', .0304, .0290, .0006, 0, .0246, -.0185), 'sight', 'coat', 0, 0); g.done(ball('dot', .00085, 0, .0260, -.0162, seg=12), 'sight', 'reticle', 0, 0)
# riser: 20 mm, a lightening cut through the side
q = h.prof('ri', P, [(.0220, 0, .001), (.0205, .0200, .001), (-.0215, .0200, .001), (-.0230, 0, .001)], .0230); h.boolean(q, h.prof('c', 'cavity', [(.0130, .0055, .003), (.0130, .0145, .003), (-.0140, .0145, .003), (-.0140, .0055, .003)], .1)); h.bevel(q, .0010, 2); g.done(q, 'riser', 'block')
for z in (-.0180, .0170):
    for sx in (-1, 1): g.screw(sx * .0115, .0100, z, 'x', .0022, 'riser', side=sx)
# ---------------------------------------------------------------- magazine foot: ribbed sleeve and a steel-lipped base plate
q = h.prism('ex', 'polymer', h.fillet([(-.0158, -.0265, .004), (.0158, -.0265, .004), (.0158, .0265, .004), (-.0158, .0265, .004)], .004, 7), -.0340, .0050, 'z'); xf(q, Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))); bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(q.data); bm.free()
h.boolean(q, multi('cavity', [(.0600, .0016, .0400, sx * .0455, -.0070 - i * .0050, 0) for i in range(4) for sx in (-1, 1)])); h.bevel(q, .0007, 2, 45); g.done(q, 'ext', 'sleeve', .5)
q = h.prof('ft', M, [(.0285, -.0320, .002), (.0285, -.0395, .003), (-.0300, -.0395, .003), (-.0300, -.0320, .002)], .0340); g.bev(q, .0014, 3, 'ext', 'foot', 42, handle=.4)
g.text('+', .0100, .0159, -.0305, .0, m='steel', part='ext')
# ---------------------------------------------------------------- shell saddle: steel plate, elastic loops, five shells nose down
q = h.prof('pl', P, [(.0480, .0250, .004), (.0480, -.0160, .004), (-.0660, -.0160, .004), (-.0660, .0250, .004)], .0030, -.0015); g.bev(q, .0008, 2, 'saddle', 'plate', 42)
q = h.prof('lp', 'nylon', [(.0470, .0070, .002), (.0470, -.0090, .002), (-.0650, -.0090, .002), (-.0650, .0070, .002)], .0240, -.0145, R=.002); h.bevel(q, .0050, 4, 40); h.boolean(q, multi('nylon', [(.0200, .0300, .0014, -.0280, 0, .0245 - i * .0222) for i in range(4)])); g.done(q, 'saddle', 'loops', 0, .2)
for i in range(5):
    z = .0355 - i * .0222; g.done(h.lathe('sh', 'shell', [(.0001, .0), (.0098, .0), (.0098, .0420), (.0092, .0450), (.0001, .0450)], 0, 0, 32), 'saddle', f'hull{i}', wear=.2); o = [o for o in bpy.data.objects if o.name.startswith(f'saddle.hull{i}')][0]
    g.done(h.lathe('br', 'brass', [(.0001, -.0002), (.0030, -.0002), (.0031, -.0010), (.0034, -.0010), (.0036, .0002), (.0040, -.0010), (.0104, -.0010), (.0108, -.0002), (.0108, .0008), (.0099, .0014), (.0099, .0064), (.0102, .0068), (.0102, .0076), (.0001, .0076)], 0, 0, 40), 'saddle', f'brass{i}', wear=.2); p = [o for o in bpy.data.objects if o.name.startswith(f'saddle.brass{i}')][0]
    R = Matrix.Translation((-.0135, .0270, z)) @ Matrix.Rotation(PI / 2, 4, 'X')
    for k in (o, p): xf(k, R)
for z in (-.0600, .0420): g.screw(-.0030, .0190, z, 'x', .0032, 'saddle', side=-1)
print('modelled', round(time.time() - g.t, 1), 's'); g.finish()
if 'noprev' not in ARGS:   # side by side for the pictures only: the file is already written
    at = dict(sup=(0, .06, .06), comp=(0, .015, .06), choke=(0, .015, -.02), sight=(0, .02, -.10), riser=(0, -.03, -.10), ext=(0, .0, -.17), saddle=(0, -.05, .04))
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.split('.')[0] in at: xf(o, Matrix.Translation(at[o.name.split('.')[0]]))
    c.previews(OUT, [('attach_0', (-.42, .12, -.06), (0, 0, -.06), 48), ('attach_1', (.38, .16, .16), (0, 0, -.06), 48), ('attach_2', (-.16, .13, -.34), (0, .01, -.08), 48), ('attach_3', (-.02, .10, .34), (0, .0, -.06), 48)], exposure=1.8)

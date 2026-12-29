"""The pistol. In Blender, headless: first hand_parts.py for pistol body and pistol lhand, then this file. WORK = folder for intermediates."""
import sys, os, time, math; sys.path.insert(0, os.path.dirname(__file__))
import common as c, hard as h, hands
from hands import V, norm
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('WORK') or HERE + '/work'; os.makedirs(OUT, exist_ok=True); args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; t0 = time.time(); c.reset()
WEAR = .65; parts = []
def done(ob, part, name, handle=0., wear=WEAR, sharp=38): parts.append(h.finish(ob, part, wear, handle, name, sharp)); return ob
# ---------------------------------------------------------------- slide: x +-0.015, top y 0.064, z 0.022 .. -0.172
sec = [(-.0150, .0312, 0), (.0150, .0312, 0), (.0150, .0545, .0012), (.0112, .0640, .0022), (-.0112, .0640, .0022), (-.0150, .0545, .0012)]
s = h.prism('slide', 'gunmetal', h.fillet(sec, .001, 4), -.172, .022, 'z')
nose = h.prism('n', 'gunmetal', h.fillet([(-.1722, .0300, 0), (.05, .0300, 0), (.05, .08, 0), (-.150, .08, 0), (-.150, .0652, 0), (-.1722, .0575, .003)], .001), -.03, .03); h.boolean(s, nose, 'INTERSECT')
for sx in (-1, 1):   # relief along the nose, holster taper
    h.boolean(s, h.box('c', 'gunmetal', .02, .05, .09, sx * .0243, .04, -.1965, ry=sx * .13))
h.bevel(s, .0011, 3)
for sx in (-1, 1):
    for i in range(8): h.boolean(s, h.box('c', 'cavity', .0032, .0290, .0019, sx * .0156, .0450, .0150 - i * .0040, rx=-.30))
    for i in range(5): h.boolean(s, h.box('c', 'cavity', .0032, .0215, .0019, sx * .0152, .0445, -.1270 - i * .0040, rx=-.30))
    h.boolean(s, h.box('c', 'gunmetal', .0016, .0034, .1000, sx * .0152, .0345, -.0650))     # long flute above the frame rail
h.boolean(s, h.prism('c', 'cavity', h.fillet([(-.0495, .0480, .0012), (-.0495, .0700, 0), (-.0905, .0700, 0), (-.0905, .0480, .0025)], .001), -.0040, .0170))   # ejection port, opened over the top
h.boolean(s, h.cyl('c', 'cavity', .0081, .05, 0, .0470, -.170)); h.boolean(s, h.cyl('c', 'cavity', .0046, .05, 0, .0352, -.170))
h.boolean(s, h.box('c', 'gunmetal', .040, .0032, .0115, 0, .0636, .0120)); h.boolean(s, h.box('c', 'gunmetal', .0040, .0030, .0085, 0, .0634, -.1580))   # sight cuts
h.boolean(s, h.box('c', 'cavity', .0235, .0008, .0008, 0, .0365, .0220)); h.boolean(s, h.box('c', 'cavity', .0008, .0215, .0008, -.0108, .0470, .0220)); h.boolean(s, h.box('c', 'cavity', .0008, .0215, .0008, .0108, .0470, .0220))   # back plate outline
h.bevel(s, .00028, 2, 42); done(s, 'slide', 'slide')
# engraving, left side
def text(tx, size, x, y, z, side, m, part, depth=.0004):
    import bpy; cu = bpy.data.curves.new('t', 'FONT'); cu.body = tx; cu.size = size; cu.extrude = depth; cu.align_x = 'CENTER'; cu.resolution_u = 2; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
    o.matrix_world = c.Matrix.Translation((x, y, z)) @ c.Matrix.Rotation(-math.pi / 2 if side < 0 else math.pi / 2, 4, 'Y'); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); bpy.data.objects.remove(o); ob = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(ob); me.materials.clear(); me.materials.append(c.mat(m)); done(ob, part, 'text_' + tx[:3], 0, 0)
text('S9  COMPACT SERVICE', .0050, -.01478, .0500, -.0700, -1, 'steel', 'slide'); text('9x19  MRW 0417', .0034, -.01478, .0440, -.0700, -1, 'steel', 'slide')
# barrel: tilted-lug hood in the port, crowned muzzle with a real bore
b = h.lathe('barrel', 'steel', [(.0046, -.1100), (.0046, -.1745), (.0056, -.1752), (.0066, -.1752), (.0073, -.1744), (.0073, -.1100)], 0, .0470); done(b, 'slide', 'barrel', sharp=50)
d = h.cyl('bore', 'cavity', .0047, .001, 0, .0470, -.1400); done(d, 'slide', 'bore')
hd = h.prism('hood', 'steel', h.fillet([(-.0085, .0440, 0), (.0100, .0440, 0), (.0136, .0530, .001), (.0101, .0628, .0018), (-.0085, .0628, .001)], .001), -.0893, -.0600, 'z'); h.bevel(hd, .0006, 2); h.boolean(hd, h.box('c', 'cavity', .0060, .004, .0065, .001, .0640, -.0610)); done(hd, 'slide', 'hood')
bf = h.box('breech', 'steel', .0170, .0140, .0095, .0045, .0540, -.0552); h.bevel(bf, .0005, 2); done(bf, 'slide', 'breech')
ex = h.prof('extractor', 'steel', [(-.0500, .0500, .0008), (-.0500, .0535, .0008), (-.0290, .0530, .0014), (-.0290, .0505, .0014)], .0022, .0146); h.bevel(ex, .0004, 2); done(ex, 'slide', 'extractor')
g = h.lathe('guide', 'steel', [(.0012, -.1500), (.0012, -.1718), (.0030, -.1722), (.0036, -.1712), (.0036, -.1500)], 0, .0352); done(g, 'slide', 'guide')
# sights: tops at y 0.073, 4.7 mm notch
f = h.prof('front', 'gunmetal', [(-.1530, .0620, 0), (-.1552, .0730, .0003), (-.1600, .0730, .0006), (-.1625, .0620, 0)], .0034, R=.0002); h.bevel(f, .00018, 2); done(f, 'slide', 'fsight')
r = h.prism('rear', 'gunmetal', h.fillet([(-.0112, .0622, 0), (.0112, .0622, 0), (.0100, .0730, .0006), (-.0100, .0730, .0006)], .0003), .0065, .0172, 'z'); h.boolean(r, h.box('c', 'gunmetal', .0047, .0060, .03, 0, .0712, .012)); h.boolean(r, h.box('c', 'gunmetal', .04, .008, .012, 0, .0763, .0025, rx=.5)); h.bevel(r, .00020, 2); done(r, 'slide', 'rsight')
for x, z in ((0, -.15395), (-.0061, .01735), (.0061, .01735)):
    done(h.cyl('ring', 'steel', .0014, .0006, x, .0703, z, seg=24), 'slide', 'ring'); done(h.cyl('dot', 'tritium', .0010, .0009, x, .0703, z, seg=20), 'slide', 'dot')
# ---------------------------------------------------------------- frame
fr = [(.0300, .0305, .001), (-.1660, .0305, .001), (-.1685, .0140, .0045), (-.0640, .0105, .003), (-.0672, -.0105, .0065), (-.0600, -.0212, .0045), (-.0100, -.0215, .004), (-.0010, -.0265, .004), (.0100, -.0300, .003),
      (.0360, -.0300, .003), (.0385, -.0030, .008), (.0505, .0165, .0045), (.0480, .0262, .004)]
a = h.prof('frame', 'polymer', fr, .0276); h.bevel(a, .0032, 4)
h.boolean(a, h.prof('c', 'polymer', [(-.0585, .0042, .003), (-.0600, -.0095, .006), (-.0540, -.0158, .004), (-.0100, -.0160, .005), (-.0035, .0042, .003)], .06))
for i in range(3): h.boolean(a, h.box('c', 'cavity', .040, .0034, .0052, 0, .0128, -.0900 - i * .0190))   # rail slots
for sx in (-1, 1): h.boolean(a, h.box('c', 'cavity', .0022, .0026, .0700, sx * .0143, .0178, -.1140)); h.boolean(a, h.prof('c', 'polymer', [(-.0560, .0215, .003), (-.0560, .0275, .003), (-.0100, .0275, .003), (-.0100, .0215, .003)], .0012, sx * .0140))
h.bevel(a, .00045, 3, 42); done(a, 'body', 'frame', .15)
# grip: superellipse sections along the raked axis, palm swell, finger grooves
def ring(k, grow=0., n=56, e=2.9):
    y = -.004 - k * .0905; zf = -.0010 + k * .0190; zb = .0425 + k * .0275; bump = math.exp(-((k - .42) / .30) ** 2)
    zf -= .0016 * bump; zf += .0017 * (math.cos((k - .10) / .245 * 2 * math.pi) * -.5 + .5) * h.np.clip((k - .10) / .05, 0, 1) * h.np.clip((.86 - k) / .05, 0, 1); zb += .0032 * math.exp(-((k - .50) / .26) ** 2) - .004 * math.exp(-(k / .13) ** 2)
    w = .0143 + .0011 * bump + 0.0012 * h.np.clip((k - .9) / .1, 0, 1); cz, rz = (zf + zb) / 2, (zb - zf) / 2 + grow; w += grow; out = []
    for i in range(n):
        t = 2 * math.pi * i / n; C, S = math.cos(t), math.sin(t); out.append((w * abs(C) ** (2 / e) * (1 if C >= 0 else -1), y + .26 * (cz + rz * S - .03), cz + rz * abs(S) ** (2 / e) * (1 if S >= 0 else -1)))
    return out
gk = [i / 60 for i in range(61)]
gr = h.loft('grip', 'polymer', [ring(k) for k in gk]); h.boolean(gr, h.prof('c', 'cavity', [(.0275, -.075, 0), (.0275, -.12, 0), (.0645, -.12, 0), (.0645, -.075, 0)], .0205)); h.bevel(gr, .0005, 2, 55); done(gr, 'body', 'grip', .5, sharp=50)
pn = h.loft('panel', 'grip', [ring(k, .00055) for k in gk[4:55]]); side = [(.0085, -.0180, .006), (.0170, -.0790, .005), (.0555, -.0790, .006), (.0430, -.0220, .008)]; h.boolean(pn, h.prof('c', 'grip', side, .06), 'INTERSECT')
h.bevel(pn, .0003, 2, 60); done(pn, 'body', 'panel', .8, sharp=50)
for zc, nm, th in ((0, 'strapF', -1), (.06, 'strapB', 1)):
    q = h.loft('strap', 'grip', [ring(k, .0005) for k in gk[8:52]]); h.boolean(q, h.box('c', 'grip', .0165, .2, .046, 0, -.05, .0040 if th < 0 else .0610, rx=0 if th < 0 else 0), 'INTERSECT'); done(q, 'body', nm, .8, sharp=50)
# controls
t = h.prof('trigger', 'polymer', [(-.0215, .0065, 0), (-.0255, .0065, 0), (-.0282, -.0010, .004), (-.0300, -.0098, .003), (-.0276, -.0132, .0012), (-.0246, -.0098, .003), (-.0230, -.0010, .004)], .0074, R=.001); h.bevel(t, .0011, 3); h.boolean(t, h.box('c', 'cavity', .0031, .0150, .0080, 0, -.0035, -.0300)); h.bevel(t, .0002, 2, 45); done(t, 'body', 'trigger', .6)
t = h.prof('safety', 'steel', [(-.0240, .0030, 0), (-.0272, .0030, .001), (-.0306, -.0065, .003), (-.0291, -.0108, .001), (-.0262, -.0070, .002)], .0022, R=.001); h.bevel(t, .0005, 2); done(t, 'body', 'safety', .6)
st = h.prof('stop', 'gunmetal', [(-.0480, .0232, .0015), (-.0480, .0272, .0012), (-.0280, .0285, .002), (-.0200, .0272, .002), (-.0200, .0240, .0015), (-.0340, .0232, .002)], .0026, -.0150); h.bevel(st, .0005, 2)
for i in range(4): h.boolean(st, h.box('c', 'cavity', .0016, .0070, .0007, -.0163, .0260, -.0215 - i * .0017))
done(st, 'body', 'stop', .4)
for sx in (-1, 1):
    k = h.prof('takedown', 'gunmetal', [(-.0730, .0205, .0014), (-.0730, .0245, .0014), (-.0610, .0245, .0014), (-.0610, .0205, .0014)], .0020, sx * .0143); h.bevel(k, .0005, 2); [h.boolean(k, h.box('c', 'cavity', .001, .0007, .0090, sx * .0154, .0215 + i * .0010, -.0670)) for i in range(3)]; done(k, 'body', 'takedown', .3)
    for y, z in ((.0180, -.0080), (.0125, -.0625), (.0065, .0290)): p = h.cyl('pin', 'steel', .0019, .0012, sx * .0140, y, z, 'x', seg=24); h.bevel(p, .0003, 2); done(p, 'body', 'pin')
mr = h.prof('magrel', 'polymer', [(-.0030, -.0125, .002), (-.0030, -.0025, .002), (.0065, -.0025, .002), (.0065, -.0125, .002)], .0040, -.0145); h.bevel(mr, .0009, 3); [h.boolean(mr, h.box('c', 'cavity', .0012, .0009, .0066, -.0165, -.0045 - i * .0019, .0018)) for i in range(4)]; done(mr, 'body', 'magrel', .5)
pl = h.prof('plate', 'steel', [(-.1030, .0225, .0008), (-.1030, .0268, .0008), (-.0800, .0268, .0008), (-.0800, .0225, .0008)], .0008, .0139); h.bevel(pl, .0002, 2); done(pl, 'body', 'serial'); text('MC 71 2204', .0030, .01438, .0236, -.0915, 1, 'cavity', 'body', .0002)
# ---------------------------------------------------------------- magazine
mg = h.prof('mag', 'steel', [(.0330, .0100, .002), (.0085, .0060, .002), (.0265, -.0960, 0), (.0600, -.0960, 0), (.0370, .0060, .002)], .0195); h.bevel(mg, .0016, 3)
for i in range(5): h.boolean(mg, h.cyl('c', 'cavity', .0011, .03, .0098, -.030 - i * .0135, .0415 + i * .0032, 'x', seg=16))
h.bevel(mg, .0002, 2, 50); done(mg, 'mag', 'tube')
bp = h.prof('base', 'polymer', [(.0205, -.0962, .001), (.0170, -.1010, .002), (.0195, -.1075, .003), (.0700, -.1075, .003), (.0735, -.1015, .003), (.0705, -.0962, .001)], .0312); h.bevel(bp, .0022, 4); [h.boolean(bp, h.box('c', 'cavity', .05, .0009, .0400, 0, -.1000 - i * .0024, .0455)) for i in range(2)]; h.boolean(bp, h.cyl('c', 'cavity', .0022, .006, 0, -.1070, .0460, 'y', seg=24)); h.bevel(bp, .00025, 2, 45); done(bp, 'mag', 'base')
rd = h.lathe('round', 'brass', [(.0001, .0110), (.0001, .0290), (.0048, .0290), (.0049, .0110)], 0, .0122); done(rd, 'mag', 'round')
print('gun', round(time.time() - t0, 1), 's', sum(c.tris().values()))
import bpy
if 'gun' not in args:   # hands sculpted by hand_parts.py in parallel
    import numpy as np
    for part in ('body', 'lhand'):
        for m in ('glove', 'palm', 'knuckle', 'nylon', 'sleeve'):
            z = np.load(f'{OUT}/hand_pistol_{part}_{m}.npz'); ob = c.from_arrays(f'{part}.{m}', m, z['v'], z['t'], z['q'], dict(glove=17000, palm=6500, knuckle=3000, nylon=1800, sleeve=6500)[m]); c.finish_attr(ob, 0, .3 if m != 'sleeve' else 0)
    import pack; print('packed', pack.pack(os.path.join(HERE, '../../public/models/pistol.bin'), [o for o in bpy.data.objects if o.type == 'MESH']))
print('all', round(time.time() - t0, 1), 's', sum(c.tris().values()), 'tris')
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/pistol_gun.blend')
if 'noprev' not in args: c.previews(OUT, [('g_left', (-.36, .04, -.05), (0, -.012, -.06), 55), ('g_right', (.30, .12, -.20), (0, -.005, -.06), 55), ('g_back', (-.09, .17, .24), (0, .01, -.05), 55), ('g_under', (.2, -.12, -.30), (0, -.01, -.05), 55)], exposure=1.8)

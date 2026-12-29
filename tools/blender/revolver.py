"""Six-shot .44 magnum: stainless frame, vented rib, full underlug, walnut stocks. hand_parts.py -- revolver body / lhand / load, then this.
Moving parts: crane (swings out about its hinge), cyl (turns), star (ejector and rod), cases, bullets, hammer, loader (speedloader with six rounds)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('revolver', .34); S = 'steel'; BY, CY, CR, HY = .0520, .0372, .0148, .0190; Z0, Z1 = -.0275, -.0715
ang = [PI / 2 + i * PI / 3 for i in range(6)]
def at(a, r=CR): return r * math.cos(a), CY + r * math.sin(a)
# ---------------------------------------------------------------- frame
f = h.prof('frame', S, [(-.0885, .0125, .002), (-.0640, .0108, .006), (-.0615, -.0110, .013), (-.0480, -.0212, .012), (-.0130, -.0212, .008), (.0050, -.0120, .004), (.0060, -.0300, .002), (.0190, -.0300, .002), (.0180, -.0020, .006), (.0222, .0150, .008), (.0256, .0305, .006),
    (.0170, .0465, .010), (-.0060, .0560, .004), (-.0085, .0692, .0016), (-.0800, .0692, .003), (-.0885, .0640, .004)], .0158)
h.bevel(f, .0022, 4, 40)
r = h.lathe('ring', S, [(.0050, -.0735), (.0118, -.0735), (.0126, -.0745), (.0126, -.0872), (.0116, -.0885), (.0050, -.0885)], 0, BY, 56); h.boolean(f, r, 'UNION')
s = h.lathe('shield', S, [(.0010, -.0250), (.0204, -.0250), (.0210, -.0242), (.0210, -.0205), (.0202, -.0180), (.0180, -.0158), (.0145, -.0140), (.0100, -.0128), (.0010, -.0124)], 0, CY, 64); h.boolean(s, h.box('c', S, .06, .02, .06, 0, .0680, -.02)); h.boolean(s, h.box('c', S, .06, .02, .06, 0, .0060, -.02)); h.boolean(f, s, 'UNION')
h.boolean(f, h.prof('c', S, [(-.0735, .0138, .002), (-.0735, .0612, .0015), (-.0252, .0612, .0015), (-.0252, .0138, .003)], .08))                              # cylinder window
h.boolean(f, h.box('c', S, .06, .0300, .0300, 0, .0276, -.0885)); h.boolean(f, h.prof('c', S, [(-.0565, .0078, .003), (-.0550, -.0085, .009), (-.0450, -.0168, .007), (-.0140, -.0168, .006), (-.0065, .0078, .003)], .06))   # crane seat, guard
h.boolean(f, h.box('c', 'cavity', .0086, .0500, .0400, 0, .0640, .0120)); h.boolean(f, h.box('c', 'cavity', .0072, .0080, .0170, 0, .0090, -.0250))        # hammer and trigger slots
g.bev(f, .0007, 3, 'body', 'frame', 40)
fp = h.lathe('bush', S, [(.0010, -.0254), (.0034, -.0254), (.0034, -.0240), (.0010, -.0240)], 0, BY, 32); h.boolean(fp, h.cyl('c', 'cavity', .0011, .01, 0, BY, -.0254, seg=16)); g.done(fp, 'body', 'bushing')
# side plate, screws, cylinder release
p = h.prof('plate', S, [(-.0030, .0480, .004), (.0170, .0390, .006), (.0205, .0200, .006), (.0170, .0060, .004), (-.0180, .0085, .004), (-.0195, .0125, .002), (-.0100, .0240, .008)], .0007, .0080); g.bev(p, .00025, 2, 'body', 'sideplate')
for y, z in ((.0130, -.0120), (.0400, .0030), (.0130, .0130)): g.screw(.0083, y, z, 'x', .0026, side=1)
t = h.prof('latch', S, [(-.0105, .0318, .002), (-.0105, .0395, .002), (.0055, .0405, .003), (.0075, .0335, .003)], .0046, -.0098); h.bevel(t, .0010, 3); h.boolean(t, multi('cavity', [(.0012, .012, .0006, -.0121, .036, .0058 - i * .0014, .3) for i in range(7)])); g.bev(t, .0002, 2, 'body', 'latch', 45)
# ---------------------------------------------------------------- barrel, underlug, vented rib
b = h.lathe('barrel', S, [(.0056, -.0722), (.0056, -.2238), (.0066, -.2252), (.0088, -.2252), (.0104, -.2242), (.0110, -.2225), (.0112, -.0880), (.0100, -.0722)], 0, BY, 64)
u = h.prism('lug', S, h.fillet([(-.0062, .0268, .005), (.0062, .0268, .005), (.0092, .0360, .006), (.0098, .0500, .004), (-.0098, .0500, .004), (-.0092, .0360, .006)], .004, 6), -.2215, -.0888, 'z')
h.boolean(u, h.prof('c', S, [(-.2300, .0200, 0), (-.2300, .0410, .002), (-.2205, .0400, .006), (-.2080, .0200, 0)], .06)); h.bevel(u, .0010, 3, 40)
h.boolean(u, h.cyl('c', 'cavity', .0050, .0620, 0, CY, -.1160, seg=36)); h.boolean(u, h.box('c', 'cavity', .0200, .0100, .0590, -.0100, CY, -.1145)); h.boolean(u, h.cyl('c', S, .0093, .30, 0, BY, -.15, seg=48)); g.bev(u, .0005, 2, 'body', 'underlug', 42)
g.bev(b, .0004, 2, 'body', 'barrel', 42); g.done(h.cyl('bore', 'cavity', .0057, .001, 0, BY, -.1500), 'body', 'bore')
for i in range(6): a = i * PI / 3; g.done(xf(h.box('land', 'cavity', .0009, .0012, .0700, .0053, 0, -.1880), Matrix.Translation((0, BY, 0)) @ Matrix.Rotation(a, 4, 'Z')), 'body', 'rifling')
v = h.prof('rib', S, [(-.0800, .0610, 0), (-.0800, .0692, .001), (-.2215, .0692, .002), (-.2235, .0610, 0)], .0084); h.bevel(v, .0006, 2, 40)
for i in range(5): h.boolean(v, h.prof('c', S, [(-.0960 - i * .0245, .0632, .0011), (-.0960 - i * .0245, .0664, .0011), (-.1125 - i * .0245, .0664, .0011), (-.1125 - i * .0245, .0632, .0011)], .03))
h.boolean(v, multi('cavity', [(.0056, .0005, .0007, 0, .0693, -.0900 - i * .0022) for i in range(50)])); g.bev(v, .0003, 2, 'body', 'rib', 42)
# sights: tops at y 0.0790
q = h.prof('front', 'gunmetal', [(-.2030, .0685, 0), (-.2090, .0790, .0008), (-.2125, .0790, .0006), (-.2190, .0685, .001)], .0034, R=.0003); h.bevel(q, .0002, 2); h.boolean(q, multi('cavity', [(.01, .0004, .0009, 0, .0700 + i * .0013, -.2036 - i * .00074, -.5) for i in range(3)])); g.done(q, 'body', 'fsight')
g.done(h.cyl('d', 'tritium', .0011, .0012, 0, .0762, -.2071, seg=20), 'body', 'dot')
q = h.prof('rear', 'gunmetal', [(-.0430, .0688, 0), (-.0430, .0712, .0008), (-.0180, .0728, .001), (-.0100, .0728, .0008), (-.0100, .0688, 0)], .0104); h.boolean(q, h.cyl('c', 'cavity', .0018, .0020, 0, .0724, -.0380, 'y', seg=16)); g.bev(q, .0005, 2, 'body', 'rearbase')
q = h.prism('blade', 'gunmetal', h.fillet([(-.0084, .0715, .0004), (.0084, .0715, .0004), (.0080, .0790, .0008), (-.0080, .0790, .0008)], .0004), -.0150, -.0118, 'z'); h.boolean(q, h.box('c', 'gunmetal', .0040, .0062, .03, 0, .0785, -.0134)); g.bev(q, .0002, 2, 'body', 'rblade')
for x in (-.0052, .0052): g.done(h.cyl('d', 'tritium', .0009, .0008, x, .0765, -.0117, seg=18), 'body', 'dot')
g.screw(.0088, .0745, -.0145, 'x', .0019, side=1)
g.text('HALVARD ARMS', .0056, -.0111, .0500, -.1550); g.text('.44 MAGNUM', .0060, .0111, .0498, -.1550); g.text('SN 44-0716', .0030, -.0080, .0150, .0000)
# trigger: grooved, wide target shoe
t = h.prof('trigger', S, [(-.0215, .0110, 0), (-.0290, .0110, 0), (-.0305, .0010, .005), (-.0315, -.0085, .003), (-.0286, -.0135, .0012), (-.0262, -.0095, .003), (-.0245, .0010, .005)], .0066, R=.001); h.bevel(t, .0010, 3); h.boolean(t, multi('cavity', [(.0005, .0200, .0014, -.0018 + i * .0012, -.0010, -.0316) for i in range(4)])); g.done(t, 'body', 'trigger', .5)
# ---------------------------------------------------------------- walnut target stocks
K = [i / 70 for i in range(71)]
def ring(k, grow=0., n=60, e=2.5):
    sm = lambda a, b: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (k - a) / (b - a)))); y = .0085 - k * .1080
    zf = -.0045 + k * .0245 - .0026 * math.exp(-((k - .20) / .06) ** 2) + .0014 * math.cos((k - .30) / .215 * 2 * PI) * sm(.2, .32) * (1 - sm(.80, .9)); zb = .0215 + .0205 * sm(0, .34) + .0265 * sm(.22, 1.0) + .0020 * math.exp(-((k - .5) / .2) ** 2)
    w = .0112 + .0040 * sm(0, .30) + .0012 * math.exp(-((k - .45) / .25) ** 2) + .0022 * sm(.7, 1) + grow; cz, rz = (zf + zb) / 2, (zb - zf) / 2 + grow; out = []
    for i in range(n): t = 2 * PI * i / n; C, Q = math.cos(t), math.sin(t); out.append((w * abs(C) ** (2 / e) * (1 if C >= 0 else -1), y + .24 * rz * Q, cz + rz * abs(Q) ** (2 / e) * (1 if Q >= 0 else -1)))
    return out
w = h.loft('stock', 'wood', [ring(k) for k in K]); h.boolean(w, h.box('c', 'wood', .0162, .0420, .08, 0, .0090, -.0360)); h.bevel(w, .0011, 3, 50); g.done(w, 'body', 'stocks', .55, sharp=55)
o = next(o for o in bpy.data.objects if o.name.startswith('body.stocks')); uv = o.data.uv_layers['UVMap'].data   # figure runs down the grip
for p in o.data.polygons:
    for li in p.loop_indices:
        x, y, z = o.data.vertices[o.data.loops[li].vertex_index].co; side = p.normal.x if abs(p.normal.x) > .4 else 0; uv[li].uv = ((-y * .95 + z * .30) * 9, (z * .95 + y * .30 + (abs(x) if not side else .0145) * 1.2 + (.31 if x > 0 else 0)) * 9)
for sx in (-1, 1): m = h.cyl('med', 'brass', .0050, .0016, sx * .0152, -.0085, .0165, 'x', seg=36); h.boolean(m, h.cyl('c', 'brass', .0038, .0010, sx * .0160, -.0085, .0165, 'x', seg=36)); g.bev(m, .0003, 2, 'body', 'medallion')
g.screw(-.0163, -.0450, .0300, 'x', .0032, side=-1)
# ---------------------------------------------------------------- crane
k = h.prism('crane', S, h.fillet([(-.0078, .0128, .004), (.0078, .0128, .004), (.0078, .0300, .003), (.0070, .0424, .003), (-.0070, .0424, .003), (-.0078, .0300, .003)], .003), -.0884, -.0738, 'z')
h.boolean(k, h.cyl('c', S, .0128, .06, 0, BY, -.0800, seg=56)); h.boolean(k, h.cyl('c', 'cavity', .0040, .06, 0, CY, -.0800, seg=36)); g.bev(k, .0008, 3, 'crane', 'yoke', 40)
g.bev(h.lathe('hinge', S, [(.0010, -.0890), (.0040, -.0890), (.0040, -.0860), (.0010, -.0860)], 0, HY, 32), .0003, 2, 'crane', 'hinge'); g.done(h.lathe('arbor', S, [(.0032, -.0745), (.0068, -.0745), (.0068, -.0700), (.0032, -.0700)], 0, CY, 40), 'crane', 'arbor')
# ---------------------------------------------------------------- cylinder
y = h.lathe('cyl', S, [(.0030, Z0 - .0012), (.0205, Z0 - .0012), (.0216, Z0 - .0012), (.0222, Z0 - .0020), (.0222, Z1 + .0030), (.0204, Z1), (.0030, Z1)], 0, CY, 96)
for a in ang:
    x_, y_ = at(a + PI / 6, .0262); c_ = h.cyl('c', S, .0068, .0400, x_, y_, -.0650, seg=40); h.boolean(c_, ball(S, .0068, x_, y_, -.0450, 1, 1, 1.3, 32), 'UNION'); h.boolean(y, c_)
    n_ = h.box('c', 'cavity', .0040, .0050, .0052, 0, 0, 0); xf(n_, Matrix.Translation((0, CY, -.0345)) @ Matrix.Rotation(a + .10, 4, 'Z') @ Matrix.Translation((.0232, 0, 0))); h.boolean(y, n_)
for a in ang: x_, y_ = at(a); h.boolean(y, h.cyl('c', 'cavity', .0058, .08, x_, y_, -.05, seg=36))
g.bev(y, .00045, 2, 'cyl', 'cylinder', 38); g.done(h.lathe('gasring', S, [(.0032, Z1 - .0008), (.0074, Z1 - .0008), (.0074, Z1 + .0010), (.0032, Z1 + .0010)], 0, CY, 40), 'cyl', 'gasring')
# ejector star with its rod
e = h.lathe('star', S, [(.0005, Z0 - .0016), (.0128, Z0 - .0016), (.0128, Z0 + .0002), (.0005, Z0 + .0002)], 0, CY, 72)
for a in ang: x_, y_ = at(a); h.boolean(e, h.cyl('c', S, .0060, .02, x_, y_, Z0, seg=36))
h.bevel(e, .0002, 2, 40); g.done(e, 'star', 'star'); g.bev(gear(S, .0046, .0016, 6, .0018, 0, CY, Z0 + .0009, duty=.45), .0002, 2, 'star', 'ratchet'); g.done(h.lathe('rod', S, [(.0004, Z0), (.0022, Z0), (.0022, -.1290), (.0004, -.1290)], 0, CY, 28), 'star', 'rod')
g.bev(gear(S, .0034, .0004, 22, .0100, 0, CY, -.1330), .0003, 2, 'star', 'rodtip')
# cartridges: brass with primers, copper noses; the same six again in the speedloader
def cartridges(part, bpart, zr, lead=True):
    for a in ang:
        x_, y_ = at(a); q = h.lathe('case', 'brass', [(.0004, zr), (.0061, zr), (.0065, zr - .0003), (.0065, zr - .0013), (.0058, zr - .0017), (.0058, zr - .0022), (.0056, zr - .0026), (.0056, zr - .0322), (.0050, zr - .0325), (.0050, zr - .0290), (.0004, zr - .0290)], x_, y_, 32); g.done(q, part, 'case')
        q = h.lathe('primer', S, [(.0002, zr + .00012), (.0022, zr + .00012), (.0026, zr - .0001), (.0026, zr - .0010), (.0002, zr - .0010)], x_, y_, 24); g.done(q, part, 'primer', wear=0)
        if lead: q = h.lathe('bullet', 'shell', [(.0002, zr - .0300), (.0053, zr - .0300), (.0053, zr - .0350), (.0047, zr - .0382), (.0034, zr - .0402), (.0002, zr - .0406)], x_, y_, 28); o = g.done(q, bpart, 'bullet', wear=0); o.data.materials.clear(); o.data.materials.append(c.mat('parkerized'))
cartridges('cases', 'bullets', Z0 + .0006); cartridges('fresh', 'fresh', Z0 + .0006)
q = h.lathe('loader', 'polymer', [(.0010, Z0 - .0040), (.0070, Z0 - .0040), (.0080, Z0 + .0004), (.0212, Z0 + .0004), (.0218, Z0 + .0012), (.0218, Z0 + .0062), (.0205, Z0 + .0076), (.0165, Z0 + .0084), (.0160, Z0 + .0190), (.0150, Z0 + .0200), (.0010, Z0 + .0200)], 0, CY, 64)
h.boolean(q, multi('polymer', [(.0030, .0030, .0090, .0165 * math.cos(i * PI / 6), CY + .0165 * math.sin(i * PI / 6), Z0 + .0140, 0, 0, i * PI / 6) for i in range(12)])); g.bev(q, .0005, 2, 'loader', 'loader', 40)
g.bev(gear(S, .0082, .0007, 26, .0090, 0, CY, Z0 + .0245), .0004, 2, 'loader', 'knob')
# ---------------------------------------------------------------- hammer: wide checkered spur
m = h.prof('hammer', S, [(-.0050, .0290, .003), (-.0076, .0400, .004), (-.0082, .0575, .0012), (-.0030, .0600, .002), (.0050, .0585, .005), (.0140, .0655, .005), (.0205, .0668, .0015), (.0195, .0620, .003), (.0100, .0520, .010), (.0065, .0400, .006), (.0050, .0290, .003)], .0072); h.bevel(m, .0008, 3)
g.bev(m, .0002, 2, 'hammer', 'hammer', 45); m = h.prof('spur', S, [(.0105, .0632, .002), (.0150, .0668, .003), (.0210, .0678, .001), (.0205, .0638, .002), (.0150, .0615, .003)], .0112); h.bevel(m, .0008, 3); h.boolean(m, multi('cavity', [(.02, .0005, .0006, 0, .0668 + i * .0002, .0145 + i * .0011) for i in range(6)])); g.bev(m, .0002, 2, 'hammer', 'spur', 45)
print('modelled', round(time.time() - g.t, 1), 's')
# the loading hand is sculpted round the origin: put it behind the cylinder
if 'nohands' not in ARGS:
    P = f'{OUT}/hand_revolver_load_'
    for n in HANDTRIS: z = dict(np.load(P + n + '.npz')); z['v'] = z['v'] + np.float32([0, CY, Z0 + .0120]); np.savez(f'{OUT}/hand_revolver_loadat_{n}.npz', **z)
g.finish([('body', 'revolver_body'), ('lhand', 'revolver_lhand'), ('loadhand', 'revolver_loadat')] if 'nohands' not in ARGS else (), [((-.34, .10, .02), (0, .01, -.08), 50), ((.30, .12, -.24), (0, .01, -.08), 50), ((-.10, .17, .22), (0, .03, -.06), 50), ((-.2, -.02, -.34), (0, .03, -.09), 50)])

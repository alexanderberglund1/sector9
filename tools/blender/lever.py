"""Lever-action rifle: blued octagon barrel over a tube magazine, brass receiver, walnut. hand_parts.py -- lever rhand / lhand / load, then this.
Moving parts: lever (pivot y -.004, z -.052), rhand (rides in the loop), bolt (runs back over the wrist), hammer, lhand, loadhand + fresh0 (one cartridge at the gate)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('lever', .85); B = 'blued'; S = 'steel'; R = 'brass'; BY, TY, SY = .0555, .0290, .0895
# ---------------------------------------------------------------- receiver: brass, flat sides, open on top for the bolt
f = h.prof('rec', R, [(.0420, .0080, .006), (.0420, .0440, .004), (.0300, .0560, .008), (.0060, .0700, .004), (-.1230, .0700, .003), (-.1230, .0120, .003), (-.1100, .0040, .008), (.0200, .0000, .010)], .0360, R=.004); h.bevel(f, .0030, 4, 34)
h.boolean(f, h.box('c', 'cavity', .0170, .0300, .1080, 0, .0660, -.0480)); h.boolean(f, h.box('c', 'cavity', .0140, .0400, .0500, 0, .0560, .0260)); h.boolean(f, h.box('c', 'cavity', .0130, .0200, .0900, 0, .0030, -.0200))
h.boolean(f, h.prof('c', R, [(-.0300, .0110, .006), (-.0300, .0290, .008), (-.0880, .0290, .008), (-.0880, .0110, .006)], .0016, .0180))   # gate recess
h.boolean(f, h.prof('c', R, [(.0240, .0350, .003), (.0120, .0480, .004), (-.1140, .0480, .003), (-.1140, .0350, .003)], .0010, -.0181))
g.bev(f, .0005, 2, 'body', 'receiver', 44)
q = h.prof('gate', S, [(-.0340, .0140, .005), (-.0340, .0260, .006), (-.0840, .0260, .004), (-.0840, .0140, .004)], .0024, .0168); h.bevel(q, .0008, 2); h.boolean(q, h.cyl('c', S, .0100, .0040, .0200, .0200, -.0760, 'x', seg=36)); g.bev(q, .0004, 2, 'body', 'gate', 45, handle=.8); g.screw(.0180, .0200, -.0385, 'x', .0024)
g.pin(-.0040 + .0120, -.0520, .0177, .0036); g.pin(.0220, .0260, .0176, .0034); g.pin(.0420, -.0960, .0177, .0028); g.pin(.0180, -.1130, .0177, .0028)
q = h.prof('tang', R, [(.0360, .0380, .002), (.0360, .0480, .003), (.1000, .0300, .002), (.1000, .0260, .002)], .0140); g.bev(q, .0010, 3, 'body', 'tang'); g.screw(0, .0330, .0880, 'y', .0034); g.screw(0, .0400, .0600, 'y', .0026)
o = next(o for o in bpy.data.objects if o.name.startswith('body.receiver'))
engrave(g, o, -1, [(.0290, -.1160, .0215, .0082)]); engrave(g, o, 1, [(.0120, -.1160, .0480, .0080), (.0290, -.0230, .0210, .0078)])
g.text('HALVARD ARMS   .30-30', .0062, -.0178, .0390, -.0500, m='cavity')
# ---------------------------------------------------------------- bolt (moves) and hammer (moves)
q = h.prof('bolt', S, [(.0060, .0530, .002), (.0060, .0640, .003), (-.0960, .0690, .002), (-.0960, .0530, .001)], .0150); h.bevel(q, .0014, 3); h.boolean(q, multi('cavity', [(.0040, .0016, .0500, 0, .0688, -.0640), (.003, .0030, .0700, .0078, .0600, -.0560)])); g.bev(q, .0004, 2, 'bolt', 'bolt', 45, handle=.3)
q = h.prof('ext', S, [(-.0400, .0660, .001), (-.0400, .0694, .001), (-.0950, .0714, .001), (-.0950, .0686, .001)], .0042); g.bev(q, .0005, 2, 'bolt', 'extractor')
m = h.prof('hammer', S, [(.0190, .0180, .004), (.0160, .0400, .005), (.0100, .0560, .002), (.0110, .0640, .003), (.0200, .0650, .005), (.0300, .0720, .005), (.0400, .0735, .0015), (.0390, .0685, .003), (.0310, .0590, .010), (.0320, .0400, .006), (.0330, .0180, .004)], .0090); h.bevel(m, .0012, 3); g.bev(m, .0003, 2, 'hammer', 'hammer', 45)
m = h.prof('spur', S, [(.0290, .0705, .003), (.0400, .0742, .001), (.0395, .0702, .002), (.0320, .0665, .003)], .0126); h.bevel(m, .0009, 3); h.boolean(m, multi('cavity', [(.02, .0005, .0007, 0, .0722 + i * .0004, .0300 + i * .0016, -.3) for i in range(6)])); g.bev(m, .0002, 2, 'hammer', 'spur', 45, handle=.8)
# ---------------------------------------------------------------- lever: trigger bow running into a big finger loop
def stroke(name, pts, r, part):
    """a round bar along a smooth closed or open line in the side plane"""
    from mathutils import Vector
    P = [Vector((0, y, z)) for z, y in pts]; Q = []
    for i in range(len(P) - 1):
        a, b_, c_, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(8): t = k / 8; Q.append(.5 * ((2 * b_) + (c_ - a) * t + (2 * a - 5 * b_ + 4 * c_ - d) * t * t + (3 * b_ - a - 3 * c_ + d) * t ** 3))
    Q.append(P[-1]); rings = []
    for i, p in enumerate(Q):
        T = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); N = Vector((0, -T.z, T.y)); rings.append([tuple(p + Vector((1, 0, 0)) * math.cos(a) * r * 1.55 + N * math.sin(a) * r) for a in [j * PI / 9 for j in range(18)]])
    q = h.loft(name, S, rings); g.done(q, part, name, .5, sharp=50)
stroke('bow', [(-.0580, -.0030), (-.0610, -.0140), (-.0560, -.0270), (-.0400, -.0320), (-.0240, -.0300), (-.0130, -.0230), (-.0080, -.0130)], .0030, 'lever')
stroke('loop', [(-.0130, -.0230), (-.0120, -.0380), (-.0040, -.0540), (.0120, -.0650), (.0340, -.0700), (.0560, -.0660), (.0700, -.0540), (.0740, -.0400), (.0680, -.0300), (.0560, -.0250), (.0380, -.0215), (.0200, -.0160), (.0050, -.0100), (-.0100, -.0090)], .0032, 'lever')
q = h.prof('lb', S, [(.0100, .0010, .002), (.0100, -.0080, .003), (-.0200, -.0085, .003), (-.0480, -.0040, .003), (-.0600, -.0060, .003), (-.0600, .0080, .004), (-.0400, .0080, .004)], .0110); g.bev(q, .0012, 3, 'lever', 'leverbar', 42); g.trigger(S, -.0270, .0000, -.0215, .0064)
# ---------------------------------------------------------------- walnut stock, brass butt plate
top = lambda z: .0400 - max(0, z - .05) * .125; bot = lambda z: -.0040 - max(0, z - .07) * .25
walnut([(.0400, .0430, .003), (.0900, .0310, .03), (.1500, .0230, .03), (.3450, .0050, .004), (.3450, -.0960, .004), (.3050, -.0830, .03), (.1600, -.0370, .05), (.1000, -.0220, .03), (.0600, -.0080, .02), (.0400, .0000, .003)], W=.0190, R=.0210, wrist=(.18, .06, .12), grain=(top, bot))
q = h.prof('butt', R, [(.3440, .0055, .004), (.3440, -.0965, .004), (.3500, -.0990, .005), (.3475, -.0450, .05), (.3510, .0080, .005)], .0350); h.bevel(q, .0030, 4); g.bev(q, .0004, 2, 'body', 'buttplate', 45)
for y in (-.0100, -.0830): g.screw(0, y, .3492, 'z', .0036, t=.0009)
# ---------------------------------------------------------------- octagon barrel, tube, bands, forend
def octa(r, z0, z1, cy, part='body', name='barrel', bore=None):
    a = [(r / math.cos(PI / 8) * math.cos(PI / 8 + i * PI / 4), cy + r / math.cos(PI / 8) * math.sin(PI / 8 + i * PI / 4)) for i in range(8)]; o = h.prism('oct', B, a, z1, z0, 'z')
    if bore: h.boolean(o, h.cyl('c', 'cavity', bore, .06, 0, cy, z1, seg=36))
    g.bev(o, .0009, 3, part, name, 40)
octa(.0112, -.1200, -.6200, BY, bore=.0062); g.done(h.cyl('bore', 'cavity', .0060, .001, 0, BY, -.5930), 'body', 'bore')
b = h.lathe('tube', B, [(.0001, -.1200), (.0092, -.1200), (.0092, -.5900), (.0084, -.5920), (.0060, -.5925), (.0001, -.5925)], 0, TY, 44); g.done(b, 'body', 'tube'); q = h.lathe('cap', R, [(.0001, -.5830), (.0100, -.5830), (.0104, -.5840), (.0104, -.5920), (.0094, -.5940), (.0001, -.5940)], 0, TY, 44); h.boolean(q, multi('cavity', [(.0160, .0018, .0030, 0, TY, -.5940)])); g.bev(q, .0004, 2, 'body', 'tubecap', 45)
for z, w in ((-.4000, .0120), (-.5560, .0090)):
    a = h.fillet([(-.0142, .0550, .006), (-.0142, .0480, .003), (-.0122, .0290, .008), (-.0080, .0180, .006), (.0080, .0180, .006), (.0122, .0290, .008), (.0142, .0480, .003), (.0142, .0550, .006), (.0080, .0692, .005), (-.0080, .0692, .005)], .004, 6); q = h.prism('band', R, a, z - w, z, 'z'); g.bev(q, .0012, 3, 'body', 'band', 45); g.screw(.0126, .0380, z - w / 2, 'x', .0026)
def fr(k):
    z = -.1235 - k * .2700; s_ = 1 + .05 * math.sin(PI * k); w = .0195 * s_; y1 = .0585; y0 = .0135 - .0014 * math.sin(PI * k); n = 56; e = 2.7; out = []
    for i in range(n): t = 2 * PI * i / n; C_, Q = math.cos(t), math.sin(t); out.append((w * abs(C_) ** (2 / e) * (1 if C_ >= 0 else -1), (y0 + y1) / 2 + (y1 - y0) / 2 * abs(Q) ** (2 / e) * (1 if Q >= 0 else -1), z))
    return out
w = h.loft('fe', 'wood', [fr(i / 50) for i in range(51)]); h.boolean(w, h.box('c', 'wood', .2, .04, .5, 0, .0745, -.23)); h.bevel(w, .0014, 3, 50); g.done(w, 'body', 'forend', .8, sharp=50); o = next(o for o in bpy.data.objects if o.name.startswith('body.forend')); c.grain_uv(o, lambda z: .035, .021, lambda z: .022, 1)
q = h.prism('fcap', R, [(x * 1.03, .036 + (y - .036) * 1.03) for x, y, _ in fr(1)], -.4000, -.3900, 'z'); h.boolean(q, h.box('c', R, .2, .04, .1, 0, .0755, -.395)); g.bev(q, .0014, 3, 'body', 'forecap', 45)
# ---------------------------------------------------------------- sights: buckhorn on the barrel, gold bead in front
q = h.prof('rs', B, [(-.1500, .0660, .001), (-.1500, .0740, .002), (-.2000, .0690, .002), (-.2060, .0660, .001)], .0120); g.bev(q, .0008, 2, 'body', 'rearbase', 45)
q = h.prism('bh', B, h.fillet([(-.0060, .0700, .002), (.0060, .0700, .002), (.0112, .0850, .005), (.0098, .0975, .003), (-.0098, .0975, .003), (-.0112, .0850, .005)], .0010, 6), -.1580, -.1550, 'z')
h.boolean(q, h.prism('c', B, [(.0072 * math.cos(a), .0940 + .0066 * math.sin(a)) for a in [i * PI / 20 for i in range(40)]], -.2, 0, 'z')); h.boolean(q, h.box('c', B, .0105, .0100, .1, 0, .0985, -.156)); h.boolean(q, h.prism('c', B, [(-.0022, .0890), (.0022, .0890), (.0014, SY - .0030), (-.0014, SY - .0030)], -.2, 0, 'z')); g.bev(q, .0005, 2, 'body', 'buckhorn', 45, wear=.5)
for sx in (-1, 1): g.done(h.cyl('d', 'tritium', .0008, .0006, sx * .0046, .0842, -.1548, seg=16), 'body', 'dot', 0, 0)
q = h.prof('fs', B, [(-.5880, .0660, .001), (-.5920, .0730, .003), (-.6010, .0864, .002), (-.6060, .0864, .002), (-.6110, .0660, .001)], .0046); g.bev(q, .0007, 2, 'body', 'frontbase', 45); g.done(rod(R, (0, SY - .0012, -.6000), (0, SY - .0012, -.6066), .0021), 'body', 'beadrod'); g.done(ball('tritium', .0014, 0, SY - .0012, -.5996, 1, 1, .6), 'body', 'dot', 0, 0)
g.done(torus(S, .0100, .0016, Matrix.Translation((-.0200, .0100, .0300)) @ Matrix.Rotation(.2, 4, 'Z')), 'body', 'saddlering'); g.bev(h.cyl('rs', S, .0034, .0040, -.0190, .0200, .0300, 'x', seg=22), .0005, 2, 'body', 'ringstud')
# ---------------------------------------------------------------- one cartridge at the gate, nose along gateDir
from mathutils import Vector
d = Vector((-.28, .05, -.96)).normalized(); X = Vector((0, 1, 0)).cross(-d).normalized(); T = Matrix.Translation((.026, .020, -.060)) @ Matrix((X, (-d).cross(X), -d)).transposed().to_4x4()   # upright, so the arm comes from below
q = h.lathe('cs', R, [(.0001, -.0200), (.0058, -.0200), (.0064, -.0195), (.0066, .0180), (.0058, .0184), (.0058, .0190), (.0074, .0194), (.0074, .0208), (.0001, .0208)], 0, 0, 32); xf(q, T); g.done(q, 'fresh0', 'case', wear=.2)
q = h.lathe('bl', 'parkerized', [(.0001, -.0200), (.0057, -.0200), (.0057, -.0260), (.0048, -.0320), (.0030, -.0345), (.0001, -.0348)], 0, 0, 28); xf(q, T); g.done(q, 'fresh0', 'bullet', wear=0)
print('modelled', round(time.time() - g.t, 1), 's')
if 'nohands' not in ARGS:
    H = f'{OUT}/hand_lever_load_'; A = np.array(T, np.float32)
    for n in HANDTRIS: z = dict(np.load(H + n + '.npz')); z['v'] = z['v'] @ A[:3, :3].T + A[:3, 3]; np.savez(f'{OUT}/hand_lever_loadat_{n}.npz', **z)
g.finish((('rhand', 'lever_rhand'), ('lhand', 'lever_lhand'), ('loadhand', 'lever_loadat')) if 'nohands' not in ARGS else (), [((-.75, .22, .05), (0, .0, -.10), 48), ((.45, .20, -.30), (0, .02, -.04), 48), ((-.17, .28, .46), (0, .03, -.1), 45), ((.45, -.26, -.66), (0, .01, -.20), 50)])

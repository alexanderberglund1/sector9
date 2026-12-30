"""Six-shot 40 mm launcher: a drum of six chambers that turns after every shot, short fat barrel, front grip, tube stock, small reflex sight.
hand_parts.py -- m32 lhand (right hand: r203 body, loading hand: launcher load), then this.
Moving parts: cyl (drum, turns about y .030), r0..r5 (the round in each chamber, turn with it), fresh0, lhand, loadhand. Rounds go in from behind through the port at 7 o'clock."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('m32', .55); P = 'parkerized'; M = 'gunmetal'; S = 'steel'; AY, CR, ZR, ZF = .0300, .0440, -.0750, -.1900; BY, TOP, SY = AY + CR, .1100, .1360
at = lambda a, r=CR: (r * math.cos(a), AY + r * math.sin(a)); PORT = PI * 7 / 6; PX, PY = at(PORT)
# ---------------------------------------------------------------- rear frame: grip block, round recoil plate with the loading port
f = h.prof('rec', P, [(.0560, .0020, .006), (.0560, .0560, .012), (.0200, .0660, .012), (-.0560, .0720, .004), (-.0560, -.0060, .003), (-.0400, -.0140, .004), (.0360, -.0140, .008)], .0360, R=.004); h.bevel(f, .0050, 4, 40)
for sx in (-1, 1): h.boolean(f, h.prof('c', P, [(.0420, .0120, .004), (.0420, .0440, .006), (-.0380, .0520, .005), (-.0380, .0060, .004)], .0024, sx * .0180))
g.bev(f, .0005, 2, 'body', 'receiver', 45)
q = h.lathe('pl', P, [(.0001, -.0560), (.0500, -.0560), (.0660, -.0600), (.0690, -.0630), (.0690, -.0725), (.0680, -.0735), (.0001, -.0735)], 0, AY, 112)
h.boolean(q, h.cyl('c', 'cavity', .0222, .06, PX, PY, -.065, seg=64)); a_ = Matrix.Translation((PX, PY, 0)) @ Matrix.Rotation(PORT, 4, 'Z'); h.boolean(q, xf(h.box('c', 'cavity', .0800, .0400, .0600, .0400, 0, -.0650), a_))
h.boolean(q, multi('cavity', [(.0030, .0140, .0060, *at(a, .0610), -.0560, 0, 0, a) for a in (PI * .16, PI * .33, PI * .67, PI * .84, -PI * .12, -PI * .30)])); g.bev(q, .0010, 3, 'body', 'recoilplate', 40)
q = torus(S, .0232, .0014, Matrix.Translation((PX, PY, -.0572)), 56); h.boolean(q, xf(h.box('c', S, .0600, .0390, .0400, .0360, 0, -.0580), a_)); g.done(q, 'body', 'portring', wear=.8)
# top strap over the drum, front plate, axle
q = h.prof('ts', P, [(.0060, .0640, .004), (.0060, .0820, .010), (-.0420, .1030, .010), (-.2050, .1030, .004), (-.2050, .0900, .003), (-.1935, .0900, .002), (-.1935, .0985, .002), (-.0740, .0985, .002), (-.0740, .0640, .002)], .0300); h.bevel(q, .0030, 4, 40)
for i in range(4): h.boolean(q, h.prism('c', 'cavity', h.fillet([(-.0055, -.0930 - i * .0270), (.0055, -.0930 - i * .0270), (.0055, -.1090 - i * .0270), (-.0055, -.1090 - i * .0270)], .0040, 7), .0900, .1200, 'y') if False else h.box('c', 'cavity', .0110, .0400, .0150, 0, .1000, -.0980 - i * .0270))
g.bev(q, .0005, 2, 'body', 'strap', 45); g.rail(M, -.0300, -.2000, TOP, base=.0085)
q = h.lathe('fp', P, [(.0001, -.1925), (.0560, -.1925), (.0580, -.1940), (.0580, -.2000), (.0400, -.2050), (.0001, -.2050)], 0, AY, 96); h.boolean(q, multi('cavity', [(.0040, .0040, .02, *at(a, .0480), -.2000) for a in (0, -PI / 4, -PI / 2, -PI * 3 / 4, PI)])); g.bev(q, .0008, 3, 'body', 'frontplate', 40)
g.bev(h.lathe('ax', S, [(.0001, -.2040), (.0095, -.2040), (.0095, -.2110), (.0080, -.2125), (.0001, -.2125)], 0, AY, 40), .0005, 2, 'body', 'axlecap', 42); g.screw(0, AY, -.2125, 'z', .0050, side=-1)
# ---------------------------------------------------------------- barrel, muzzle collar, clamp and front grip
b = h.lathe('bar', M, [(.0202, -.1935), (.0202, -.3500), (.0212, -.3535), (.0236, -.3535), (.0250, -.3520), (.0250, -.3330), (.0238, -.3315), (.0232, -.3240), (.0232, -.2160), (.0262, -.2120), (.0262, -.1935)], 0, BY, 72); g.bev(b, .0004, 2, 'body', 'barrel', 42); g.done(h.cyl('bore', 'cavity', .0201, .001, 0, BY, -.2300, seg=48), 'body', 'bore')
g.done(multi(P, [(.0050, .0009, .1000, .0197 * math.cos(i * PI / 3), BY + .0197 * math.sin(i * PI / 3), -.3000, 0, 0, i * PI / 3 + PI / 2) for i in range(6)]), 'body', 'rifling', 0)
q = h.prism('cl', P, h.fillet([(-.0150, .0400, .003), (.0150, .0400, .003), (.0190, .0480, .004), (.0290, .0620, .010), (.0290, .0880, .012), (.0140, .1010, .006), (-.0140, .1010, .006), (-.0290, .0880, .012), (-.0290, .0620, .010), (-.0190, .0480, .004)], .004, 7), -.2900, -.2340, 'z'); h.boolean(q, h.cyl('c', P, .0231, .2, 0, BY, -.26, seg=64))
h.boolean(q, multi('cavity', [(.0700, .0022, .0440, 0, .0740, -.2620)])); g.bev(q, .0012, 3, 'body', 'clamp', 40)
for z in (-.2460, -.2780):
    for sx in (-1, 1): g.screw(sx * .0275, .0560 + .012, z, 'x', .0032, side=sx)
w = h.loft('fg', 'polymer', [[((.0140 + .0014 * math.sin(k * 7.8) ** 2 + (.0018 if k > .94 else 0)) * math.copysign(abs(math.cos(t)) ** .8, math.cos(t)), .0420 - k * .0980, -.2620 - k * .0050 + (.0168 + .0012 * math.sin(k * 7.8) ** 2 + (.0018 if k > .94 else 0)) * math.copysign(abs(math.sin(t)) ** .8, math.sin(t))) for t in [i * PI / 28 for i in range(56)]] for k in [j / 48 for j in range(49)]])
h.bevel(w, .0010, 3, 50); h.boolean(w, multi('polymer', [(.06, .0014, .0030, 0, .0260 - i * .0076, -.2812) for i in range(9)])); g.done(w, 'body', 'foregrip', .7, sharp=50)
# ---------------------------------------------------------------- drum: six chambers, flutes between them, ratchet and scalloped ends
y = h.lathe('drum', P, [(.0060, ZR), (.0630, ZR), (.0652, ZR - .0022), (.0652, ZR - .0160), (.0640, ZR - .0175), (.0640, ZR - .0215), (.0652, ZR - .0230), (.0652, ZF + .0060), (.0630, ZF), (.0060, ZF)], 0, AY, 120)
for i in range(6):
    a = PI / 2 + i * PI / 3; x_, y_ = at(a + PI / 6, .0700); c_ = h.cyl('c', P, .0150, .0700, x_, y_, -.1540, seg=48); h.boolean(c_, ball(P, .0150, x_, y_, -.1190, 1, 1, 1.1, 36), 'UNION'); h.boolean(y, c_)
for i in range(6): x_, y_ = at(PI / 2 + i * PI / 3); h.boolean(y, h.cyl('c', 'cavity', .0207, .2, x_, y_, -.13, seg=56))
g.bev(y, .0006, 2, 'cyl', 'drum', 40)
for i in range(6):   # numbers on the lands
    a = PI / 2 + i * PI / 3; q = h.lathe('lip', S, [(.0207, ZR + .0003), (.0219, ZR + .0003), (.0219, ZR - .0010), (.0207, ZR - .0010)], *at(a), 48); g.done(q, 'cyl', 'lip', wear=.8)
g.bev(h.lathe('hub', S, [(.0055, ZR + .0010), (.0150, ZR + .0010), (.0150, ZR - .0010), (.0055, ZR - .0010)], 0, AY, 6), .0004, 2, 'cyl', 'ratchet')
def rnd_(x, y_, part, z=ZR, whole=False):
    g.done(h.lathe('cs', S, [(.0001, z - .0440), (.0180, z - .0440), (.0198, z - .0450), (.0200, z - .0430), (.0200, z - .0026), (.0206, z - .0022), (.0206, z - .0006), (.0201, z - .0001), (.0060, z - .0001), (.0055, z - .0010), (.0001, z - .0010)], x, y_, 44), part, 'case', wear=.3)
    g.done(h.lathe('pr', 'brass', [(.0001, z - .0009), (.0046, z - .0009), (.0046, z - .0002), (.0001, z - .0001)], x, y_, 24), part, 'primer', wear=0)
    if whole or True: g.done(h.lathe('og', 'brass', [(.0194, z - .0440), (.0196, z - .0600), (.0192, z - .0660), (.0184, z - .0740), (.0160, z - .0810), (.0120, z - .0862), (.0060, z - .0890), (.0001, z - .0896)], x, y_, 44), part, 'ogive', wear=.2)
for i in range(6): rnd_(*at(PI / 2 + i * PI / 3), f'r{i}')
rnd_(PX, PY, 'fresh0')
# ---------------------------------------------------------------- grip, guard, trigger, controls
g.grip(-.0150, -.0980, (.0020, .0145), (.0370, .0520), .0150); g.trigger(S, -.0255, -.0050, -.0255)
q = h.prof('tg', P, [(.0060, -.0110, .001), (-.0560, -.0050, .001), (-.0600, -.0150, .006), (-.0550, -.0360, .010), (-.0100, -.0400, .010), (.0050, -.0320, .004)], .0150); h.boolean(q, h.prof('c', P, [(-.0520, -.0060, .002), (-.0550, -.0170, .006), (-.0500, -.0320, .008), (-.0120, -.0355, .008), (-.0015, -.0270, .004), (-.0015, -.0060, .002)], .05)); g.bev(q, .0016, 3, 'body', 'guard', 42)
for sx in (-1, 1): g.bev(h.cyl('s', S, .0062, .0030, sx * .0185, .0060, .0200, 'x', seg=36), .0005, 2, 'body', 'safehub'); q = h.prof('sl', S, [(.0220, .0092, .002), (.0220, .0028, .002), (.0020, .0042, .0025), (.0020, .0080, .0025)], .0028, sx * .0204); g.bev(q, .0005, 2, 'body', 'safelever', handle=.5)
for y0, z0 in ((.0480, .0450), (.0560, -.0100), (.0000, .0420), (-.0020, -.0480)): g.pin(y0, z0, .0184, .0030)
# ---------------------------------------------------------------- tube stock with a cheek pad and a thick rubber butt
g.bev(h.lathe('tb', M, [(.0001, .0540), (.0170, .0540), (.0170, .0640), (.0145, .0650), (.0145, .2720), (.0001, .2720)], 0, .0330, 48), .0006, 2, 'body', 'stocktube', 42)
q = h.prof('cp', 'polymer', [(.0980, .0340, .004), (.0980, .0520, .006), (.1080, .0600, .008), (.2480, .0600, .008), (.2600, .0500, .006), (.2600, .0340, .004)], .0360); h.boolean(q, h.cyl('c', 'polymer', .0147, .4, 0, .0330, .2, seg=48)); h.bevel(q, .0050, 5, 35); g.bev(q, .0005, 2, 'body', 'cheek', 45, handle=.5)
q = h.prof('bt', 'polymer', [(.2560, .0560, .006), (.2560, .0120, .008), (.2700, -.0480, .008), (.2980, -.0520, .004), (.2980, .0600, .004)], .0340); h.boolean(q, h.prof('c', 'polymer', [(.2720, .0060, .005), (.2790, -.0340, .005), (.2880, -.0340, .004), (.2880, .0060, .005)], .05)); h.bevel(q, .0050, 4, 40); g.bev(q, .0005, 2, 'body', 'butt', 45, handle=.3)
q = h.prof('bp', 'rubber', [(.2970, .0610, .004), (.2970, -.0530, .004), (.3170, -.0540, .007), (.3190, .0050, .05), (.3170, .0620, .007)], .0420); h.bevel(q, .0050, 5); h.boolean(q, multi('rubber', [(.05, .0026, .0060, 0, -.0400 + i * .0086, .3185) for i in range(11)])); g.bev(q, .0005, 2, 'body', 'pad', 45, wear=.1)
g.done(torus(S, .0100, .0017, Matrix.Translation((0, .0110, .0860)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'swivel')
# ---------------------------------------------------------------- reflex sight on the strap: dot at y .136
z0 = -.0900; q = h.prof('sb', M, [(z0 + .0230, TOP - .0025, .001), (z0 + .0230, TOP + .0060, .002), (z0 - .0190, TOP + .0085, .003), (z0 - .0230, TOP + .0070, .002), (z0 - .0230, TOP - .0025, .001)], .0270); h.bevel(q, .0014, 3); g.bev(q, .0004, 2, 'body', 'sightbase', 45)
q = h.prism('sf', M, h.fillet([(-.0185, TOP + .0050, .002), (.0185, TOP + .0050, .002), (.0195, TOP + .0440, .010), (-.0195, TOP + .0440, .010)], .002, 8), z0 - .0230, z0 - .0110, 'z'); h.boolean(q, h.prism('c', M, h.fillet([(-.0156, TOP + .0100, .004), (.0156, TOP + .0100, .004), (.0163, TOP + .0410, .008), (-.0163, TOP + .0410, .008)], .003, 8), -.3, .1, 'z')); g.bev(q, .0009, 3, 'body', 'sightframe', 42)
for sx in (-1, 1): q = h.prof('sw', M, [(z0 + .0180, TOP + .0055, .001), (z0 + .0100, TOP + .0140, .004), (z0 - .0120, TOP + .0340, .008), (z0 - .0120, TOP + .0055, .001)], .0028, sx * .0154); g.bev(q, .0007, 2, 'body', 'sightwing', 45)
g.done(h.box('gl', 'holoGlass', .0320, .0310, .0010, 0, TOP + .0255, z0 - .0170), 'body', 'window', 0, 0); g.done(h.box('ct', 'coat', .0320, .0310, .0006, 0, TOP + .0255, z0 - .0190), 'body', 'coat', 0, 0); g.done(ball('dot', .00085, 0, SY, z0 - .0165, seg=12), 'body', 'reticle', 0, 0)
g.text('HALVARD ARMS', .0062, -.01845, .0360, .0060); g.text('M-32  40 MM', .0056, -.01845, .0260, .0060); g.text('SN 320044', .0042, .01845, .0300, .0040)
print('modelled', round(time.time() - g.t, 1), 's')
if 'nohands' not in ARGS:
    for n in HANDTRIS: z = dict(np.load(f'{OUT}/hand_launcher_load_{n}.npz')); z['v'] = z['v'] + np.float32([PX, PY, ZR + .0060]); np.savez(f'{OUT}/hand_m32_loadat_{n}.npz', **z)
g.finish((('body', 'r203_body'), ('lhand', 'm32_lhand'), ('loadhand', 'm32_loadat')) if 'nohands' not in ARGS else (), [((-.72, .26, .10), (0, .02, -.03), 48), ((.62, .22, -.42), (0, .02, -.06), 48), ((-.26, .22, .42), (0, .03, -.06), 45), ((-.45, -.20, -.62), (0, .02, -.10), 50)])

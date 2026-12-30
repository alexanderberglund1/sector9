"""Service rifle with a 40 mm tube under the barrel: carrying handle with a peep sight, round handguard, fixed stock. Shares the lower receiver and the magazine with rifle.py.
hand_parts.py -- r203 body / lhand (the loading hand is the launcher's), then this.
Moving parts: mag, tube (the launcher's barrel, slides forward), lhand and case0 (go with the tube), fresh0, loadhand."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('r203', .6); P = 'parkerized'; M = 'gunmetal'; S = 'steel'; BY, TY, TZ, SY = .0580, -.0030, -.1950, .1300
SRC = open(os.path.join(HERE, 'rifle.py'), encoding='utf8').read().split('\n')
def part(a, b, swap=()):
    i = next(k for k, l in enumerate(SRC) if l.startswith(a)); j = next(k for k, l in enumerate(SRC) if k > i and l.startswith(b)); s = '\n'.join(SRC[i:j])
    for x, y in swap: assert x in s, x; s = s.replace(x, y)
    exec(s, globals())
part('# upper receiver', 'k = h.prism(\'ch\''); part('k = h.prism(\'ch\'', '# lower receiver'); part('# lower receiver', '# handguard', [('HALVARD ARMS  H-15', 'HALVARD ARMS  H-12'), ('CAL 5.56   SN 04417', 'CAL 5.56   SN 00203')])
# ---------------------------------------------------------------- carrying handle: a bridge over the receiver, peep sight at the back
q = h.prof('ch', P, [(.0660, .0840, .001), (.0660, .1080, .006), (.0560, .1230, .005), (.0220, .1230, .006), (.0060, .1150, .010), (-.1060, .1150, .010), (-.1300, .1080, .008), (-.1420, .0840, .002)], .0170); h.boolean(q, h.prof('c', P, [(.0440, .0800, 0), (.0400, .0980, .008), (.0200, .1030, .008), (-.0960, .1030, .010), (-.1130, .0960, .008), (-.1180, .0800, 0)], .08)); h.bevel(q, .0030, 4)
h.boolean(q, multi('cavity', [(.0050, .0100, .1200, 0, .1180, -.0480)])); h.boolean(q, h.box('c', P, .0110, .0200, .0300, 0, .1240, .0400)); g.bev(q, .0005, 2, 'body', 'handle', 42, handle=.6); h_ = h.box('cb', P, .0200, .0050, .1900, 0, .0860, -.0380); g.bev(h_, .0010, 2, 'body', 'handlebase')
for sx in (-1, 1): q = h.prof('se', P, [(.0600, .1200, .002), (.0580, .1400, .005), (.0300, .1400, .005), (.0240, .1200, .002)], .0032, sx * .0112); g.bev(q, .0009, 2, 'body', 'sightear', 45)
q = h.prism('pp', P, h.fillet([(-.0058, .1190, .001), (.0058, .1190, .001), (.0058, .1356, .0055), (-.0058, .1356, .0055)], .002, 7), .0410, .0432, 'z'); h.boolean(q, h.cyl('c', 'cavity', .0038, .02, 0, SY, .0420, seg=32)); g.bev(q, .0005, 2, 'body', 'peep', 45)
q = gear(S, .0070, .0006, 20, .0060, .0165, .1290, .0440, 'x'); g.bev(q, .0004, 2, 'body', 'windage', handle=.4); q = gear(S, .0082, .0006, 24, .0050, 0, .1180, .0400, 'y'); g.bev(q, .0004, 2, 'body', 'elevation', handle=.4)
# ---------------------------------------------------------------- round handguard with cooling holes, delta ring, barrel, front sight tower, birdcage
f = h.lathe('hg', 'polymer', [(.0215, -.2420), (.0262, -.2420), (.0282, -.2440), (.0282, -.2520), (.0262, -.2560), (.0250, -.4700), (.0232, -.4740), (.0215, -.4740)], 0, .0620, 72); h.boolean(f, multi('cavity', [(.0100, .0050, .0100, .0240 * math.cos(a), .0620 + .0240 * math.sin(a), -.2760 - i * .0220, 0, 0, a) for i in range(9) for a in (PI * .25, PI * .5, PI * .75)]))
h.boolean(f, multi('polymer', [(.0024, .0016, .2050, .0256 * math.cos(a), .0620 + .0256 * math.sin(a), -.3640, 0, 0, a) for a in [PI * (i / 14) - PI * .15 for i in range(19)] if min(abs(a - PI * k) for k in (.25, .5, .75)) > .16])); h.boolean(f, h.box('c', 'polymer', .1, .0200, .4, 0, .0310, -.36)); g.bev(f, .0006, 2, 'body', 'handguard', 42, handle=.4)
g.bev(h.lathe('delta', P, [(.0200, -.2300), (.0250, -.2300), (.0300, -.2400), (.0300, -.2440), (.0200, -.2440)], 0, .0620, 60), .0006, 2, 'body', 'deltaring', 42); g.bev(h.lathe('hc', P, [(.0100, -.4720), (.0246, -.4720), (.0246, -.4770), (.0225, -.4790), (.0100, -.4790)], 0, .0620, 60), .0005, 2, 'body', 'handcap', 42)
g.done(h.lathe('bar', P, [(.0034, -.2300), (.0034, -.6500), (.0082, -.6500), (.0082, -.5400), (.0094, -.5380), (.0094, -.2300)], 0, BY, 44), 'body', 'barrel')
m = h.lathe('cage', S, [(.0050, -.6380), (.0050, -.6830), (.0076, -.6870), (.0104, -.6870), (.0114, -.6850), (.0114, -.6420), (.0098, -.6380)], 0, BY, 44); h.boolean(m, multi('cavity', [(.0120, .0028, .0260, .0114 * math.cos(a), BY + .0114 * math.sin(a), -.6650, 0, 0, a) for a in [PI * (.1 + .2 * i) for i in range(5)]])); g.bev(m, .0004, 2, 'body', 'birdcage', 42); g.done(h.cyl('bore', 'cavity', .0050, .001, 0, BY, -.6420), 'body', 'bore')
q = h.prof('tw', P, [(-.4860, .0480, .003), (-.4860, .0720, .003), (-.5060, .1160, .003), (-.5180, .1160, .003), (-.5240, .0480, .004)], .0150); h.boolean(q, h.prof('c', P, [(-.5000, .0760, .003), (-.5100, .1010, .003), (-.5150, .1010, .003), (-.5180, .0760, .003)], .05)); h.boolean(q, h.cyl('c', P, .0092, .2, 0, BY, -.5000)); h.bevel(q, .0014, 3); g.bev(q, .0004, 2, 'body', 'tower', 45)
for sx in (-1, 1): q = h.prof('fe', P, [(-.5050, .1130, .002), (-.5060, .1360, .004), (-.5160, .1360, .004), (-.5190, .1130, .002)], .0024, sx * .0082); g.bev(q, .0007, 2, 'body', 'frontear', 45)
g.done(h.cyl('fp', S, .0011, .0170, 0, SY - .0085, -.5110, 'y', seg=18), 'body', 'post'); g.done(h.cyl('d', 'tritium', .0009, .0008, 0, SY - .0016, -.5096, seg=16), 'body', 'postdot', 0, 0); g.done(rod(S, (0, .0780, -.2300), (0, .0780, -.4900), .0030), 'body', 'gastube')
# ---------------------------------------------------------------- the launcher: breech block with its own trigger, hanger, sliding tube
q = h.prof('br', M, [(-.1720, .0260, .002), (-.1720, -.0260, .006), (-.1800, -.0300, .004), (TZ, -.0300, .003), (TZ, .0300, .003), (-.1800, .0320, .003)], .0500); t = h.prism('c', M, h.fillet([(-.0250, -.0100, .012), (-.0140, -.0310, .008), (.0140, -.0310, .008), (.0250, -.0100, .012), (.0240, .0340, .004), (-.0240, .0340, .004)], .004, 7), -.3, 0, 'z'); h.boolean(q, t, 'INTERSECT'); h.bevel(q, .0014, 3); h.boolean(q, h.cyl('c', 'cavity', .0022, .006, 0, TY, TZ, seg=18)); h.boolean(q, h.cyl('c', S, .0212, .0024, 0, TY, TZ, seg=56)); g.bev(q, .0004, 2, 'body', 'breech', 44)
q = h.prof('hr', M, [(-.1720, .0290, .002), (-.1720, .0400, .003), (-.4680, .0400, .003), (-.4680, .0310, .003), (-.4500, .0250, .003), (-.3300, .0250, .002), (-.3200, .0290, .002)], .0180); h.bevel(q, .0016, 3); g.bev(q, .0004, 2, 'body', 'hanger', 45, wear=.8)
g.bev(h.lathe('hb', M, [(.0130, -.4580), (.0170, -.4580), (.0170, -.4680), (.0130, -.4680)], 0, BY - .0010, 48), .0008, 2, 'body', 'clamp', 42)
q = h.prof('gg', M, [(-.1660, -.0220, .003), (-.1660, -.0300, .003), (-.1720, -.0480, .008), (-.1960, -.0480, .008), (-.2010, -.0290, .003), (-.1960, -.0240, .003)], .0130); h.boolean(q, h.prof('c', M, [(-.1715, -.0290, .003), (-.1745, -.0440, .006), (-.1930, -.0440, .006), (-.1960, -.0290, .003)], .05)); g.bev(q, .0014, 3, 'body', 'tubeguard', 42); g.trigger(S, -.1840, -.0280, -.0425, .0060)
b = h.lathe('tb', P, [(.0205, TZ - .0002), (.0232, TZ - .0002), (.0238, TZ - .0014), (.0238, TZ - .0300), (.0226, TZ - .0320), (.0226, -.4600), (.0236, -.4620), (.0240, -.4720), (.0230, -.4740), (.0196, -.4740), (.0196, TZ - .0900), (.0205, TZ - .0880)], 0, TY, 72); g.done(b, 'tube', 'tube')
g.done(multi(P, [(.0050, .0009, .0850, .0193 * math.cos(i * PI / 3), TY + .0193 * math.sin(i * PI / 3), -.4300, 0, 0, i * PI / 3 + PI / 2) for i in range(6)]), 'tube', 'rifling', 0); g.done(h.cyl('bo', 'cavity', .0200, .001, 0, TY, -.3900, seg=48), 'tube', 'tubebore')
f = h.lathe('sl', 'polymer', [(.0220, -.2480), (.0255, -.2480), (.0268, -.2500)] + [(.0268 - (.0018 if (i % 4) in (1, 2) else 0), -.2520 - i * .0042) for i in range(40)] + [(.0268, -.4210), (.0255, -.4230), (.0220, -.4230)], 0, TY, 72); h.boolean(f, h.box('c', 'polymer', .1, .0300, .4, 0, TY + .0390, -.34)); g.bev(f, .0005, 2, 'tube', 'sleeve', 42, handle=.7)
q = h.prof('la', S, [(-.2060, .0100, .002), (-.2060, .0180, .003), (-.2280, .0190, .003), (-.2280, .0110, .002)], .0060, -.0250); h.boolean(q, multi('cavity', [(.0014, .0070, .0007, -.0281, .0146, -.2090 - i * .0020) for i in range(8)])); g.bev(q, .0008, 2, 'body', 'tubelatch', 45, handle=.6)
# leaf sight lying on the handguard
q = h.box('lf', M, .0170, .0030, .0480, 0, .0900, -.2860); h.boolean(q, multi('cavity', [(.0090, .0080, .0340, 0, .0900, -.2840)])); g.bev(q, .0007, 2, 'body', 'leaf', 45, wear=.8); g.bev(h.box('lb', M, .0220, .0050, .0100, 0, .0890, -.2620), .0010, 2, 'body', 'leafbase')
# ---------------------------------------------------------------- 40 mm rounds: the fired case sits in the tube, a live one comes in the hand
def case(pt):
    Z = TZ - .0010; g.done(h.lathe('cs', S, [(.0001, Z - .0440), (.0180, Z - .0440), (.0192, Z - .0450), (.0194, Z - .0430), (.0194, Z - .0026), (.0204, Z - .0022), (.0204, Z - .0006), (.0198, Z - .0001), (.0060, Z - .0001), (.0055, Z - .0010), (.0001, Z - .0010)], 0, TY, 56), pt, 'case', wear=.3); g.done(h.lathe('pr', 'brass', [(.0001, Z - .0009), (.0046, Z - .0009), (.0046, Z - .0002), (.0001, Z - .0001)], 0, TY, 28), pt, 'primer', wear=0)
case('case0'); case('fresh0'); Z = TZ - .0010
g.done(h.lathe('bd', P, [(.0186, Z - .0420), (.0190, Z - .0440), (.0192, Z - .0600), (.0186, Z - .0620)], 0, TY, 48), 'fresh0', 'band', wear=.2); g.done(h.lathe('og', 'brass', [(.0186, Z - .0615), (.0188, Z - .0660), (.0180, Z - .0740), (.0158, Z - .0810), (.0118, Z - .0862), (.0060, Z - .0890), (.0001, Z - .0896)], 0, TY, 48), 'fresh0', 'ogive', wear=.2)
# ---------------------------------------------------------------- grip, trigger, fixed stock
g.grip(-.0150, -.0980, (.0020, .0145), (.0370, .0520), .0150); g.trigger(S, -.0255, -.0050, -.0255)
q = h.prof('st', 'polymer', [(.0600, .0330, .003), (.0600, .0690, .008), (.0780, .0720, .010), (.3000, .0700, .004), (.3000, -.0560, .004), (.2820, -.0560, .008), (.1120, .0180, .020), (.0760, .0260, .008)], .0400, R=.004); h.bevel(q, .0100, 6)
for sx in (-1, 1): h.boolean(q, multi('polymer', [(.0016, .0012, .1250, sx * .0200, .0560 - i * .0090, .2150, -.0 - i * .02) for i in range(4)]))
h.boolean(q, multi('polymer', [(.06, .0014, .0014, 0, .0720, .0900 + i * .0060) for i in range(4)])); g.bev(q, .0007, 3, 'body', 'stock', 42, handle=.4)
q = h.prof('bp', S, [(.2995, .0690, .003), (.2995, -.0550, .003), (.3060, -.0560, .004), (.3080, .0100, .05), (.3060, .0700, .004)], .0370); h.bevel(q, .0030, 4); h.boolean(q, multi('cavity', [(.0240, .0010, .0020, 0, -.0420 + i * .0090, .3075) for i in range(12)])); g.bev(q, .0004, 2, 'body', 'buttplate', 45)
g.done(torus(S, .0100, .0017, Matrix.Translation((0, -.0540, .2700)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'swivel')
part('# curved magazine', 'g.finish')
g.text('LOADED?  LOOK.', .0040, -.0203, .0480, .1700, m='tan')
print('modelled', round(time.time() - g.t, 1), 's')
if 'nohands' not in ARGS:
    for n in HANDTRIS: z = dict(np.load(f'{OUT}/hand_launcher_load_{n}.npz')); z['v'] = z['v'] + np.float32([0, TY, TZ + .0050]); np.savez(f'{OUT}/hand_r203_loadat_{n}.npz', **z)
g.finish((('body', 'r203_body'), ('lhand', 'r203_lhand'), ('loadhand', 'r203_loadat')) if 'nohands' not in ARGS else (), [((-.80, .25, .05), (0, .02, -.18), 48), ((.68, .26, -.42), (0, .02, -.18), 48), ((-.17, .28, .46), (0, .05, -.1), 45), ((-.45, -.22, -.70), (0, .01, -.22), 50)])

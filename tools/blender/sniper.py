"""Bolt-action marksman rifle in a chassis, with a scope. hand_parts.py -- sniper body / lhand, then this."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('sniper', .3); B = 'blued'; G = 'gunmetal'; SY = .115
# receiver and barrel
r = h.cyl('rec', B, .0205, .2440, 0, .0450, -.0700, seg=64); h.boolean(r, h.box('c', B, .05, .02, .3, 0, .0705, -.07)); h.bevel(r, .0016, 3); h.boolean(r, h.prof('c', 'cavity', [(-.0010, .0430, .003), (-.0010, .0620, .003), (-.0720, .0620, .003), (-.0720, .0430, .003)], .0300, .0200)); h.boolean(r, h.cyl('c', 'cavity', .0126, .1200, 0, .0450, .0200, seg=44)); h.boolean(r, multi('cavity', [(.0300, .0110, .0130, .0200, .0450, .0310)])); g.bev(r, .0004, 2, 'body', 'receiver', 45)
b = h.lathe('bar', B, [(.0045, -.1900), (.0045, -.7480), (.0092, -.7480), (.0100, -.4400), (.0122, -.2300), (.0160, -.2050), (.0162, -.1900)], 0, .0450, 60)
for a in range(6): h.boolean(b, h.prof('c', B, [(-.2900, -.003, .003), (-.2900, .003, .003), (-.6900, .003, .003), (-.6900, -.003, .003)], .0034) if False else xf(h.box('c', B, .0034, .0042, .3900, .0113, 0, -.4900), Matrix.Translation((0, .045, 0)) @ Matrix.Rotation(a * PI / 3 + PI / 6, 4, 'Z')))
g.bev(b, .0005, 2, 'body', 'barrel', 42)
m = h.lathe('brake', B, [(.0052, -.7420), (.0052, -.7900), (.0080, -.7960), (.0150, -.7960), (.0168, -.7935), (.0168, -.7560), (.0150, -.7460), (.0110, -.7420)], 0, .0450, 48)
for i in range(3): h.boolean(m, multi('cavity', [(.06, .0120, .0072, 0, .0450, -.7600 - i * .0125, 0, 0)]))
h.boolean(m, multi(B, [(.05, .004, .06, 0, .0450 + s_ * .0170, -.7700) for s_ in (-1, 1)])); g.bev(m, .0005, 2, 'body', 'brake', 42); g.done(h.cyl('bore', 'cavity', .0052, .001, 0, .0450, -.7450), 'body', 'bore'); g.bev(h.lathe('lug', 'steel', [(.0160, -.1905), (.0160, -.1980), (.0230, -.1980), (.0230, -.1905)], 0, .0450, 48), .0005, 2, 'body', 'recoillug')
# chassis forend: faceted, slotted, with an accessory rail
f = h.prism('fore', 'polymer', h.fillet([(-.0130, -.0310, .004), (.0130, -.0310, .004), (.0250, -.0160, .006), (.0260, .0200, .005), (.0220, .0330, .003), (-.0220, .0330, .003), (-.0260, .0200, .005), (-.0250, -.0160, .006)], .004, 5), -.4300, -.0600, 'z')
h.boolean(f, h.prof('c', 'polymer', [(-.3900, -.06, 0), (-.4320, -.0130, .02), (-.46, .0, 0), (-.46, -.06, 0)], .1)); h.bevel(f, .0016, 3, 28); h.boolean(f, h.cyl('c', 'cavity', .0145, .5, 0, .0450, -.3500, seg=48))
for sx in (-1, 1):
    for i in range(6): h.boolean(f, h.prof('c', 'polymer', [(-.1480 - i * .0460, -.0040, .0036), (-.1480 - i * .0460, .0036, .0036), (-.1820 - i * .0460, .0036, .0036), (-.1820 - i * .0460, -.0040, .0036)], .0070, sx * .0250))
    h.boolean(f, h.prof('c', 'polymer', [(-.1300, .0140, .003), (-.1300, .0220, .003), (-.4100, .0220, .003), (-.4100, .0140, .003)], .0014, sx * .0258))
g.bev(f, .0005, 2, 'body', 'forend', 42, handle=.4); g.rail(G, 0, -.0900, 0, name='bottomrail'); o = bpy.data.objects[-1] if False else [o for o in bpy.data.objects if o.name.startswith('body.bottomrail')][0]; xf(o, Matrix.Translation((0, -.0370, -.3080)) @ Matrix.Rotation(PI, 4, 'Z') @ Matrix.Translation((0, 0, 0)))
q = h.cyl('stud', 'steel', .0042, .0110, 0, -.0300, -.4060, 'y', seg=24); g.bev(q, .0006, 2, 'body', 'stud'); g.done(torus('steel', .0090, .0016, Matrix.Translation((0, -.0420, -.4060)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'swivel')
# action body, trigger guard, grip
a = h.prof('act', 'polymer', [(.0420, .0320, .003), (-.0640, .0320, .001), (-.0640, -.0130, .001), (-.0500, -.0130, .002), (.0420, -.0130, .004)], .0460); h.bevel(a, .0040, 4); h.boolean(a, h.cyl('c', 'cavity', .0203, .3, 0, .0450, -.05, seg=60)); h.boolean(a, h.box('c', 'cavity', .05, .0200, .0180, .0300, .0320, .0300)); g.bev(a, .0006, 2, 'body', 'action', 42)
a = h.prof('gu', 'polymer', [(.0300, -.0100, .001), (-.1320, -.0100, .001), (-.1320, -.0200, .003), (-.0640, -.0220, .003), (-.0600, -.0330, .006), (-.0060, -.0345, .005), (.0060, -.0280, .004), (.0300, -.0280, .004)], .0300); h.bevel(a, .0028, 3); h.boolean(a, h.prof('c', 'polymer', [(-.0520, -.0130, .003), (-.0540, -.0220, .005), (-.0480, -.0290, .004), (-.0080, -.0300, .004), (-.0030, -.0130, .003)], .06)); h.boolean(a, h.box('c', 'cavity', .0320 - .004, .05, .0760, 0, -.0200, -.0920)); g.bev(a, .0006, 2, 'body', 'guard', 42)
g.grip(-.0200, -.1020, (.0060, .0205), (.0440, .0590), .0155); g.trigger('steel', -.0240, -.0110, -.0275)
# skeleton stock with an adjustable cheek and pad
s = h.prof('st', 'polymer', [(.0300, .0320, .003), (.3280, .0320, .004), (.3280, -.0720, .004), (.3020, -.0730, .006), (.2250, -.0400, .02), (.1300, -.0330, .03), (.0640, -.0180, .010), (.0300, -.0130, .003)], .0440, R=.004); h.bevel(s, .0075, 5)
h.boolean(s, h.prof('c', 'polymer', [(.0800, .0140, .008), (.1080, .0170, .006), (.1900, .0170, .010), (.1700, -.0170, .014), (.0980, -.0120, .010)], .08)); h.boolean(s, h.prof('c', 'polymer', [(.2180, .0170, .008), (.3050, .0170, .008), (.3050, -.0480, .008), (.2850, -.0500, .010), (.2050, -.0150, .010)], .08))
for sx in (-1, 1): h.boolean(s, h.prof('c', 'polymer', [(.0480, .0220, .002), (.0480, .0260, .002), (.3150, .0260, .002), (.3150, .0220, .002)], .0014, sx * .0220))
g.bev(s, .0010, 3, 'body', 'stock', 42, handle=.3); s = h.prof('cheek', 'polymer', [(.1180, .0400, .004), (.1220, .0650, .010), (.2540, .0680, .012), (.2620, .0400, .004)], .0380); h.bevel(s, .0085, 6); h.boolean(s, multi('polymer', [(.05, .0018, .0024, 0, .0690, .1600 + i * .0085, .02) for i in range(9)])); g.bev(s, .0004, 2, 'body', 'cheek', 45, handle=.6)
for z in (.1500, .2300): g.bev(gear('steel', .0062, .0006, 22, .0050, 0, .0350, z, 'y'), .0003, 2, 'body', 'cheekwheel'); g.done(h.cyl('p', 'steel', .0036, .0220, 0, .0360, z, 'y', seg=24), 'body', 'cheekpost')
s = h.prof('pad', 'rubber', [(.3270, .0330, .003), (.3270, -.0730, .003), (.3430, -.0750, .008), (.3510, -.0200, .05), (.3430, .0360, .008)], .0470); h.bevel(s, .0065, 5); h.boolean(s, multi('rubber', [(.0520, .0024, .0060, 0, -.0660 + i * .0084, .3490) for i in range(12)])); g.bev(s, .0004, 2, 'body', 'pad', 45, wear=.1)
g.done(torus('steel', .0085, .0016, Matrix.Translation((0, -.0800, .2950)) @ Matrix.Rotation(PI / 2, 4, 'Y')), 'body', 'loop'); g.bev(h.cyl('l', 'steel', .0034, .0100, 0, -.0700, .2950, 'y', seg=20), .0005, 2, 'body', 'loopstud')
g.pin(-.0050, -.0550, .0232, .0030); g.pin(-.0050, .0220, .0232, .0030); g.pin(.0200, .0220, .0228, .0026); g.text('HALVARD ARMS  LR-3', .0064, -.0232, .0100, -.0250); g.text('.308 WIN   SN 00093', .0042, -.0232, .0010, -.0250); g.text('S9 PERIMETER', .0050, .0262, .0080, -.1050)
# scope rail, rings
g.rail(G, .0320, -.1800, .0740, name='toprail')
for z in (-.1350, -.0050):
    q = h.prism('ring', G, h.fillet([(-.0140, .0705, .002), (.0140, .0705, .002), (.0135, .0900, .006), (.0215, SY - .0040, .003), (.0235, SY - .0040, .001), (.0235, SY + .0040, .001), (.0205, SY + .0040, .002), (.0150, SY + .0165, .008), (0, SY + .0215, .012), (-.0150, SY + .0165, .008), (-.0205, SY + .0040, .002), (-.0235, SY + .0040, .001), (-.0235, SY - .0040, .001), (-.0215, SY - .0040, .003), (-.0135, .0900, .006)], .002), z - .0090, z + .0090, 'z')
    h.boolean(q, h.cyl('c', G, .0155, .1, 0, SY, z, seg=56)); h.boolean(q, multi('cavity', [(.06, .0007, .03, 0, SY, z)])); g.bev(q, .0007, 2, 'body', 'ring', 42)
    for sx in (-1, 1):
        for dz in (-.0048, .0048): g.screw(sx * .0222, SY + .0042, z + dz, 'y', .0019, side=1, t=.0010)
    g.screw(.0140, .0745, z, 'x', .0042, side=1); g.screw(-.0140, .0745, z, 'x', .0036, side=-1)
# scope: hollow at both ends so the glass sits inside
T = [(.0001, .0660), (.0188, .0660), (.0190, .0750), (.0205, .0765), (.0216, .0745), (.0218, .0460), (.0205, .0410), (.0168, .0320), (.0166, .0190), (.0162, .0180), (.0155, -.0020), (.0155, -.1600), (.0180, -.1680), (.0252, -.1990), (.0262, -.2030), (.0262, -.2370), (.0258, -.2380), (.0266, -.2390), (.0266, -.2690), (.0258, -.2705), (.0244, -.2700), (.0242, -.2400), (.0001, -.2400)]
s = h.lathe('scope', G, T, 0, SY, 72); g.bev(s, .0004, 2, 'body', 'scope', 42); q = gear(G, .0186, .0008, 40, .0150, 0, SY, .0105); g.bev(q, .0003, 2, 'body', 'power', handle=.5); g.bev(h.box('fin', G, .0030, .0070, .0110, 0, SY + .0205, .0105), .0010, 3, 'body', 'powerfin')
q = gear('rubber', .0226, .0008, 44, .0180, 0, SY, .0600); h.boolean(q, h.cyl('c', 'rubber', .0212, .05, 0, SY, .06, seg=56)); g.done(q, 'body', 'eyecup', .3, .1)
g.done(h.cyl('gl', 'glass', .0189, .0008, 0, SY, .0668, seg=48), 'body', 'eyelens', 0, 0); g.done(h.cyl('gl', 'glass', .0243, .0008, 0, SY, -.2408, seg=56), 'body', 'objective', 0, 0); g.done(h.cyl('gl', 'coat', .0243, .0005, 0, SY, -.2416, seg=56), 'body', 'coating', 0, 0)
q = h.prism('sad', G, h.fillet([(-.0180, SY - .0120, .006), (.0180, SY - .0120, .006), (.0180, SY + .0120, .006), (.0120, SY + .0180, .004), (-.0120, SY + .0180, .004), (-.0180, SY + .0120, .006)], .004), -.0880, -.0520, 'z'); g.bev(q, .0022, 4, 'body', 'saddle')
for ax, p, r_, hh in (('y', (0, SY + .0180, -.07), .0122, .0170), ('x', (.0180, SY, -.07), .0112, .0145), ('x', (-.0180, SY, -.07), .0104, .0120)):
    d = (0, 1, 0) if ax == 'y' else (1 if p[0] > 0 else -1, 0, 0); at = lambda t: tuple(p[i] + d[i] * t for i in range(3))
    g.bev(h.cyl('col', G, r_ * .92, .0050, *at(.0015), ax, seg=40), .0004, 2, 'body', 'turretbase'); q = gear(G, r_, .0009, 30, hh, *at(.0050 + hh / 2), ax); g.bev(q, .0004, 2, 'body', 'turret', handle=.4); g.bev(h.cyl('top', G, r_ * .84, .0020, *at(.0060 + hh), ax, seg=36), .0006, 2, 'body', 'turrettop'); g.screw(*at(.0070 + hh), ax, .0026, side=1 if ax == 'y' or p[0] > 0 else -1, t=.0008)
    if ax == 'y': g.done(multi('steel', [(.0004, .0016, .0003, math.sin(a) * r_ * .925, p[1] + .0030, -.07 + math.cos(a) * r_ * .925, 0, a) for a in [i * PI / 16 for i in range(32)]]), 'body', 'ticks', 0, 0)
# flip-up eyepiece cap, standing open
q = h.cyl('cap', 'polymer', .0222, .0034, 0, 0, 0, seg=48); h.bevel(q, .0008, 2); h.boolean(q, h.cyl('c', 'polymer', .0196, .0030, 0, 0, .0012, seg=48)); xf(q, Matrix.Translation((0, SY + .0412, .0690)) @ Matrix.Rotation(-.36, 4, 'X')); g.done(q, 'body', 'flipcap'); g.bev(h.box('hin', 'polymer', .0110, .0060, .0070, 0, SY + .0205, .0750), .0012, 2, 'body', 'caphinge')
# bolt: fluted body, shroud, swept handle with a knurled knob
b = h.cyl('bolt', 'steel', .0120, .0980, 0, .0450, .0000, seg=48); h.boolean(b, multi('cavity', [xf_ for xf_ in [(.0022, .0022, .0600, math.cos(a) * .0122, .045 + math.sin(a) * .0122, -.0060, 0, 0, a) for a in [i * PI / 3 + .3 for i in range(6)]]])); g.bev(b, .0005, 2, 'bolt', 'boltbody', 42)
q = h.lathe('shr', B, [(.0001, .0460), (.0125, .0460), (.0128, .0480), (.0128, .0580), (.0100, .0660), (.0045, .0690), (.0001, .0690)], 0, .0450, 44); g.bev(q, .0004, 2, 'bolt', 'shroud'); g.done(h.cyl('cock', 'dot', .0022, .0006, 0, .0450, .0692, seg=20), 'bolt', 'cocked', 0, 0)
g.done(rod('steel', (.0080, .0450, .0310), (.0360, .0400, .0330), .0050, 28), 'bolt', 'handleroot'); g.done(rod('steel', (.0360, .0400, .0330), (.0560, .0330, .0350), .0044, 28), 'bolt', 'handlearm'); g.done(ball('steel', .0052, .0360, .0400, .0330), 'bolt', 'elbow')
k = gear('polymer', .0098, .0008, 20, .0200, 0, 0, 0); h.bevel(k, .0020, 3, 60); from mathutils import Vector as Ve; dr = Ve((.0200, -.0070, .0020)); xf(k, Matrix.Translation((.0620, .0310, .0356)) @ dr.to_track_quat('Z', 'Y').to_matrix().to_4x4()); g.done(k, 'bolt', 'knob', .7)
# magazine
mg = h.prof('mag', 'polymer', [(-.0560, -.0080, .001), (-.1270, -.0080, .001), (-.1290, -.0620, .003), (-.0530, -.0620, .003)], .0280); h.bevel(mg, .0028, 4)
for sx in (-1, 1): h.boolean(mg, multi('polymer', [(.0016, .0300, .0060, sx * .0140, -.0400, -.0700 - i * .0140) for i in range(4)]))
g.bev(mg, .0005, 2, 'mag', 'box', 45); q = h.prof('fl', 'steel', [(-.0490, -.0610, .001), (-.1320, -.0610, .001), (-.1330, -.0680, .003), (-.0480, -.0680, .003)], .0310); g.bev(q, .0014, 3, 'mag', 'floor'); g.done(h.lathe('rd', 'brass', [(.0001, -.0590), (.0001, -.1080), (.0058, -.1080), (.0060, -.0590)], 0, -.0060), 'mag', 'round')
g.finish((('body', 'sniper_body'), ('lhand', 'sniper_lhand')), [((-.85, .28, .05), (0, .02, -.18), 48), ((.72, .30, -.42), (0, .02, -.18), 48), ((-.20, .32, .50), (0, .06, -.05), 45), ((.45, -.28, -.75), (0, .02, -.25), 50)])

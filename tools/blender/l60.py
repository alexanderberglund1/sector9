"""Belt-fed 7.62 light machine gun: stamped receiver with a hinged feed cover, soft ammunition box on its left, heavy fluted barrel under a vented heat shield, carrying handle, folded bipod, reflex sight on the cover.
No hands of its own: right hand is the R-203's, support hand is the R-203's moved up to this forend.
Moving parts: cover (hinge at its front), mag (the box), b0..b8 (the last nine rounds of the belt, b0 in the feedway), lhand, carrier (bolt with the charging handle)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('l60', .6); P = 'parkerized'; M = 'gunmetal'; S = 'steel'; BY, FY, TOP = .0500, .0270, .1060; SY = TOP + .0270
BELT = [(-.0215, .0712), (-.0342, .0706), (-.0462, .0662), (-.0552, .0575), (-.0598, .0460), (-.0602, .0336), (-.0578, .0214), (-.0544, .0095), (-.0506, -.0022)]; BZ = -.1000
# ---------------------------------------------------------------- receiver: a long stamped box, open on top where the cover sits
r = h.prof('rec', P, [(.0700, .0060, .005), (.0700, .0820, .006), (.0360, .0820, .003), (.0330, .0700, .002), (-.2240, .0700, .002), (-.2280, .0060, .004), (.0560, -.0080, .006)], .0460); h.bevel(r, .0030, 4, 40)
h.boolean(r, h.box('c', 'cavity', .0330, .0200, .2200, 0, .0640, -.0860)); h.boolean(r, h.box('c', 'cavity', .0600, .0165, .0760, -.0300, .0712, BZ))   # the trough under the cover, the feedway on the left
h.boolean(r, h.prof('c', 'cavity', [(-.0520, .0420, .003), (-.0520, .0630, .003), (-.1380, .0630, .003), (-.1380, .0420, .003)], .0200, .0210))
for sx in (-1, 1):   # pressed stiffening ribs along both sides, rivets
    h.boolean(r, h.prof('c', P, [(.0500, .0130, .003), (.0500, .0180, .003), (-.2100, .0180, .003), (-.2100, .0130, .003)], .0024, sx * .0234)); h.boolean(r, h.prof('c', P, [(.0500, .0260, .003), (.0500, .0310, .003), (-.2100, .0310, .003), (-.2100, .0260, .003)], .0024, sx * .0234))
g.bev(r, .0005, 2, 'body', 'receiver', 45)
for y, z in ((.0070, .0450), (.0070, -.0600), (.0070, -.1500), (.0070, -.2120), (.0390, .0560), (.0390, -.2120), (.0620, .0560)): g.pin(y, z, .0232, .0027)
q = h.prof('pf', S, [(-.0505, .0405, .003), (-.0505, .0645, .003), (-.1395, .0645, .003), (-.1395, .0405, .003)], .0016, .0234); h.boolean(q, h.prof('c', S, [(-.0530, .0425, .003), (-.0530, .0625, .003), (-.1370, .0625, .003), (-.1370, .0425, .003)], .0200, .0230)); g.bev(q, .0005, 2, 'body', 'portframe', 45, wear=.7)
# feed tray: a bright lip on the left, guide ribs across it
q = h.prism('tray', S, h.fillet([(-.0420, .0620, .002), (.0160, .0620, .001), (.0160, .0642, .0004), (-.0230, .0642, .001), (-.0360, .0622, .003), (-.0420, .0580, .002)], .001, 5), BZ - .0365, BZ + .0365, 'z'); h.boolean(q, multi('cavity', [(.0220, .0030, .0110, .0030, .0642, BZ - .0100)])); g.bev(q, .0006, 2, 'body', 'tray', 45, handle=.6)
for dz in (-.0385, .0385): g.bev(h.box('tg', S, .0180, .0150, .0030, -.0310, .0700, BZ + dz), .0012, 3, 'body', 'feedguide')
# bolt behind the port (moves), charging handle on the right in its slot
b = h.box('bolt', S, .0160, .0190, .0800, .0130, .0525, -.0950); h.boolean(b, multi('cavity', [(.0040, .0022, .0540, .0210, .0575, -.0930), (.0040, .0180, .0014, .0210, .0525, -.1190), (.0040, .0070, .0100, .0210, .0480, -.1240)])); g.bev(b, .0010, 3, 'carrier', 'bolt')
k = h.lathe('bh', S, [(.0001, .0000), (.0042, .0000), (.0042, .0170), (.0066, .0190), (.0074, .0230), (.0074, .0350), (.0060, .0376), (.0001, .0380)], 0, 0, 36); xf(k, Matrix(((0, 0, 1, .0180), (0, 1, 0, .0525), (-1, 0, 0, -.0660), (0, 0, 0, 1)))); g.bev(k, .0005, 2, 'carrier', 'handle', handle=.8)
# ---------------------------------------------------------------- feed cover: a stamped lid with a raised spine; pawls and a spring underneath, latch at the back
v = h.prism('cov', P, h.fillet([(-.0250, .0790, .001), (.0235, .0790, .001), (.0235, .0850, .004), (.0150, .0965, .005), (-.0150, .0965, .005), (-.0250, .0850, .004)], .004, 6), -.2260, .0320, 'z'); h.boolean(v, h.box('c', 'cavity', .0400, .0100, .2300, 0, .0800, -.0970)); h.bevel(v, .0022, 4, 40)
h.boolean(v, multi(P, [(.0050, .0030, .1500, sx * .0085, .0968, -.1050) for sx in (-1, 1)])); h.boolean(v, multi(P, [(.0300, .0030, .0040, 0, .0968, .0180 - i * .0080) for i in range(3)])); g.bev(v, .0006, 2, 'cover', 'lid', 45, handle=.35)
q = h.prism('covl', P, h.fillet([(-.0420, .0778, .001), (-.0230, .0778, .001), (-.0230, .0850, .002), (-.0340, .0836, .004), (-.0420, .0800, .002)], .001, 4), BZ - .0365, BZ + .0365, 'z'); g.bev(q, .0008, 3, 'cover', 'lip', 45)
g.bev(multi(S, [(.0240, .0034, .0100, -.0020, .0790, BZ + dz) for dz in (-.0240, .0060, .0260)]), .0007, 2, 'cover', 'pawls'); g.bev(h.box('pa', S, .0060, .0040, .1700, .0070, .0800, -.1060), .0008, 2, 'cover', 'feedarm')
for sx in (-1, 1): q = h.cyl('cl', S, .0058, .0070, sx * .0235, .0850, .0230, 'x', seg=36); h.boolean(q, multi('cavity', [(.0080, .0008, .0120, sx * .0272, .0850 + o, .0230) for o in (-.0030, 0, .0030)])); g.bev(q, .0008, 2, 'cover', 'latch', handle=.8)
g.bev(h.cyl('hp', S, .0042, .0540, 0, .0780, -.2240, 'x', seg=32), .0008, 2, 'body', 'hingepin')
for sx in (-1, 1): q = h.prof('he', P, [(-.2160, .0640, .001), (-.2160, .0780, .005), (-.2240, .0842, .006), (-.2320, .0780, .005), (-.2320, .0640, .001)], .0040, sx * .0265); g.bev(q, .0010, 3, 'body', 'hingeear', 45)
# ---------------------------------------------------------------- lower: trigger housing, guard, grip, safety
q = h.prof('lo', 'polymer', [(.0540, .0060, .003), (-.0660, .0060, .003), (-.0700, -.0070, .003), (.0440, -.0140, .005), (.0560, -.0040, .005)], .0340); h.bevel(q, .0036, 4, 40); g.bev(q, .0006, 2, 'body', 'lower', 45, handle=.3)
g.grip(-.0100, -.0980, (.0020, .0145), (.0370, .0520), .0150); g.trigger(S, -.0255, -.0050, -.0255)
q = h.prof('tg', P, [(.0060, -.0080, .001), (-.0640, -.0040, .001), (-.0680, -.0240, .005), (-.0560, -.0370, .008), (-.0100, -.0400, .010), (.0050, -.0320, .004)], .0130); h.boolean(q, h.prof('c', P, [(-.0520, -.0040, .002), (-.0570, -.0170, .006), (-.0505, -.0335, .008), (-.0120, -.0365, .008), (-.0010, -.0270, .004), (-.0010, -.0040, .002)], .05)); g.bev(q, .0012, 3, 'body', 'guard', 42)
g.bev(h.cyl('sf', S, .0046, .0400, 0, .0000, .0060, 'x', seg=32), .0008, 2, 'body', 'safety', handle=.6)
# ---------------------------------------------------------------- box: a stiff nylon pouch on a bracket, its flap open where the belt comes out
q = h.prism('mb', 'nylon', h.fillet([(-.0800, -.0060, .004), (-.0100, -.0060, .004), (-.0060, -.0300, .006), (-.0060, -.1060, .012), (-.0160, -.1180, .010), (-.0760, -.1180, .010), (-.0860, -.1060, .012), (-.0860, -.0300, .010)], .006, 7), BZ - .0480, BZ + .0320, 'z'); h.bevel(q, .0060, 5, 40); h.boolean(q, h.box('c', 'cavity', .0300, .0300, .0660, -.0520, -.0060, BZ)); g.bev(q, .0006, 2, 'mag', 'pouch', 45, wear=.25)
q = h.prism('mr', P, h.fillet([(-.0830, -.0050, .001), (-.0070, -.0050, .001), (-.0070, .0010, .001), (-.0830, .0010, .001)], .001, 3), BZ - .0450, BZ + .0300, 'z'); h.boolean(q, h.box('c', 'cavity', .0330, .0300, .0680, -.0520, -.0020, BZ)); g.bev(q, .0009, 2, 'mag', 'frame', 45, handle=.4)
g.bev(multi('nylon', [(.0026, .0860, .0120, -.0872, -.0600, BZ + dz) for dz in (-.0300, .0140)]), .0008, 2, 'mag', 'straps', wear=.2); g.bev(multi(P, [(.0040, .0140, .0160, -.0880, -.0420, BZ + dz) for dz in (-.0300, .0140)]), .0012, 3, 'mag', 'buckles')
g.bev(multi('nylon', [(.0720, .0030, .0030, -.0460, -.0240 - i * .0310, BZ + .0325) for i in range(3)]), .0008, 2, 'mag', 'seams', wear=.2)
q = h.prof('mh', P, [(BZ + .0200, .0000, .001), (BZ + .0160, .0160, .003), (BZ - .0300, .0160, .003), (BZ - .0340, .0000, .001)], .0040, -.0260); g.bev(q, .0010, 3, 'mag', 'hook', 45)
g.text('7.62 x 51', .0110, -.0864, -.0790, BZ - .0080, 'tan', 'mag'); g.text('100 LINKED', .0080, -.0864, -.0930, BZ - .0080, 'tan', 'mag')
# ---------------------------------------------------------------- belt: cartridge, copper nose, black link round its neck, one part each
for i, (x, y) in enumerate(BELT):
    z0 = BZ + .0340; n = f'b{i}'
    g.done(h.lathe('ca', 'brass', [(.0001, z0), (.0056, z0), (.0058, z0 - .0008), (.0058, z0 - .0022), (.0049, z0 - .0030), (.0049, z0 - .0040), (.0058, z0 - .0052), (.0055, z0 - .0410), (.0041, z0 - .0470), (.0040, z0 - .0520), (.0001, z0 - .0520)], x, y, 26), n, 'case', wear=.3)
    g.done(h.lathe('bu', 'brass', [(.0001, z0 - .0510), (.0037, z0 - .0510), (.0037, z0 - .0560), (.0030, z0 - .0640), (.0017, z0 - .0700), (.0001, z0 - .0724)], x, y, 22), n, 'bullet', wear=.3)
    g.done(h.cyl('pr', S, .0022, .0006, x, y, z0 + .0001, seg=18), n, 'primer', wear=.2)
    q = h.lathe('li', M, [(.0057, z0 - .0120), (.0067, z0 - .0120), (.0067, z0 - .0340), (.0057, z0 - .0340)], x, y, 26); h.boolean(q, h.box('c', M, .03, .03, .0070, x, y + .0160, z0 - .0230)); g.done(q, n, 'link', wear=.5)
    if i < len(BELT) - 1:   # the loop that reaches over to the next round
        nx, ny = BELT[i + 1]; a = math.atan2(ny - y, nx - x); o = h.box('lo', M, .0090, .0016, .0080, (x + nx) / 2 - math.sin(a) * .0052, (y + ny) / 2 + math.cos(a) * .0052, z0 - .0230, 0, 0, a); g.bev(o, .0004, 2, n, 'loop', wear=.5)
# ---------------------------------------------------------------- forend: round-bellied polymer with cooling slots; heat shield over the barrel
f = h.lathe('fe', 'polymer', [(.0010, -.2270), (.0262, -.2270), (.0272, -.2320), (.0272, -.4020), (.0250, -.4080), (.0010, -.4080)], 0, FY + .0030, 72); h.boolean(f, h.box('c', 'cavity', .0360, .0500, .1700, 0, .0580, -.3180))
for sx in (-1, 1): h.boolean(f, multi('polymer', [(.0050, .0026, .1500, sx * .0268, FY - .0060 + j * .0078, -.3170) for j in range(3)]))
h.boolean(f, multi('polymer', [(.0500, .0040, .0030, 0, FY - .0250, -.2500 - i * .0085) for i in range(17)])); g.bev(f, .0009, 3, 'body', 'forend', 45, handle=.5)
q = h.lathe('hs', P, [(.0172, -.2300), (.0190, -.2300), (.0190, -.4560), (.0172, -.4560)], 0, BY + .0020, 72); h.boolean(q, h.box('c', P, .06, .05, .30, 0, BY - .0270, -.34))
for a in (-.95, -.32, .32, .95): h.boolean(q, multi('cavity', [(.0066, .0200, .0150, math.sin(a) * .0180, BY + .0020 + math.cos(a) * .0180, -.2480 - i * .0240, 0, 0, -a) for i in range(9)]))
g.bev(q, .0005, 2, 'body', 'heatshield', 45)
for z in (-.2400, -.4460): g.bev(h.lathe('bd', M, [(.0180, z + .004), (.0200, z + .004), (.0200, z - .004), (.0180, z - .004)], 0, BY + .0020, 60), .0008, 2, 'body', 'band')
# ---------------------------------------------------------------- heavy fluted barrel, gas tube and block, birdcage
b = h.lathe('bar', M, [(.0042, -.2000), (.0042, -.6460), (.0092, -.6460), (.0092, -.5600), (.0112, -.5560), (.0126, -.5200), (.0126, -.2000)], 0, BY, 60)
for i in range(8): a = i * PI / 4 + .39; h.boolean(b, h.cyl('c', M, .0022, .0560, math.cos(a) * .0134, BY + math.sin(a) * .0134, -.4900, seg=14))
g.done(b, 'body', 'barrel')
g.done(h.cyl('gt', M, .0078, .1500, 0, BY - .0250, -.4700, seg=36), 'body', 'gastube'); q = h.prof('gb', M, [(-.5300, .0150, .003), (-.5300, .0640, .004), (-.5620, .0640, .006), (-.5700, .0460, .005), (-.5700, .0150, .003)], .0270); h.bevel(q, .0030, 3); g.bev(q, .0005, 2, 'body', 'gasblock', 45)
q = gear(S, .0080, .0008, 18, .0080, 0, BY - .0250, -.5740); g.bev(q, .0005, 2, 'body', 'gasplug', handle=.5)
m = h.lathe('fh', S, [(.0052, -.6300), (.0118, -.6300), (.0126, -.6320), (.0126, -.6400), (.0112, -.6430), (.0112, -.6860), (.0100, -.6880), (.0062, -.6880)], 0, BY, 52)
for i in range(6): a = i * PI / 3 + PI / 6; h.boolean(m, h.box('c', 'cavity', .0100, .0038, .0330, math.cos(a) * .0110, BY + math.sin(a) * .0110, -.6670, 0, 0, a))
g.bev(m, .0005, 2, 'body', 'birdcage', 42); g.done(h.cyl('bore', 'cavity', .0050, .001, 0, BY, -.6420), 'body', 'bore')
# carrying handle, laid over to the right
for z in (-.2560, -.3560): g.done(rod(M, (.0120, BY + .0140, z), (.0440, BY + .0300, z), .0036, 18), 'body', 'handlearm')
g.bev(h.lathe('ch', 'polymer', [(.0001, -.2440), (.0070, -.2440), (.0092, -.2480), (.0092, -.3640), (.0070, -.3680), (.0001, -.3680)], .0455, BY + .0308, 36), .0010, 3, 'body', 'carryhandle', handle=.7)
# bipod folded forward under the barrel
g.bev(h.box('bh', M, .0440, .0120, .0180, 0, .0080, -.4260), .0026, 3, 'body', 'bipodhead')
for sx in (-1, 1):
    g.done(rod(M, (sx * .0170, .0080, -.4300), (sx * .0150, .0120, -.6000), .0050, 24), 'body', 'bipodleg'); g.done(rod(S, (sx * .0150, .0120, -.5960), (sx * .0146, .0130, -.6340), .0036, 20), 'body', 'bipodinner'); g.bev(gear(M, .0062, .0006, 16, .0080, sx * .0150, .0120, -.5960), .0005, 2, 'body', 'bipodcollar')
    q = h.prof('bf', P, [(-.6320, .0060, .002), (-.6320, .0190, .003), (-.6400, .0200, .002), (-.6420, .0050, .002)], .0150, sx * .0146); g.bev(q, .0014, 3, 'body', 'bipodfoot', 45)
# ---------------------------------------------------------------- sight: a wide reflex sight on the feed cover, high enough that the gun stays low in the picture; the irons lie folded
Z0 = -.0560; g.rail(M, -.0120, -.1120, TOP, 'cover', w=.0100, base=.0100)
q = h.prof('sb', M, [(Z0 + .0300, TOP - .0030, .001), (Z0 + .0300, TOP + .0026, .002), (Z0 + .0240, TOP + .0050, .003), (Z0 - .0150, TOP + .0070, .003), (Z0 - .0200, TOP + .0060, .002), (Z0 - .0200, TOP - .0030, .001)], .0270); h.bevel(q, .0016, 3); g.bev(q, .0005, 2, 'cover', 'sightbase', 45)
W0, W1, H0, H1 = .0272, .0248, TOP + .0040, TOP + .0490   # frame: outer and inner half width, bottom and top
q = h.prism('sf', 'polymer', h.fillet([(-W0 + .0020, H0, .002), (W0 - .0020, H0, .002), (W0, H0 + .0100, .006), (W0, H1, .009), (-W0, H1, .009), (-W0, H0 + .0100, .006)], .002, 8), Z0 - .0200, Z0 - .0060, 'z')
h.boolean(q, h.prism('c', 'polymer', h.fillet([(-W1, H0 + .0060, .004), (W1, H0 + .0060, .004), (W1, H1 - .0026, .007), (-W1, H1 - .0026, .007)], .003, 8), -.3, .1, 'z')); g.bev(q, .0007, 3, 'cover', 'sightframe', 42, handle=.35)
for sx in (-1, 1):   # cheeks that guard the frame, falling away towards the eye
    q = h.prof('ck', 'polymer', [(Z0 - .0080, H0, .001), (Z0 - .0080, H1 - .0140, .003), (Z0 - .0020, H1 - .0160, .005), (Z0 + .0160, H0 + .0060, .005), (Z0 + .0180, H0, .001)], .0022, sx * (W0 - .0012)); g.bev(q, .0006, 2, 'cover', 'sightcheek', 45, handle=.35)
    g.screw(sx * .0135, TOP + .0005, Z0 + .0180, 'x', .0034, 'cover', side=sx)
q = h.box('em', M, .0130, .0062, .0120, 0, TOP + .0056, Z0 + .0170); h.boolean(q, h.box('c', 'cavity', .0060, .0030, .0040, 0, TOP + .0070, Z0 + .0105)); g.bev(q, .0010, 3, 'cover', 'emitter', 45)
q = gear(S, .0062, .0006, 20, .0070, .0172, TOP + .0010, Z0 + .0040, 'x'); g.bev(q, .0005, 2, 'cover', 'sightknob', handle=.7)
g.done(h.box('gl', 'holoGlass', W1 * 2, H1 - H0 - .0080, .0010, 0, SY, Z0 - .0140), 'cover', 'window', 0, 0)
g.done(ball('dot', .00090, 0, SY, Z0 - .0134, seg=14), 'cover', 'reticle', 0, 0); g.done(torus('dot', .0068, .00020, Matrix.Translation((0, SY, Z0 - .0134)), 56, 8), 'cover', 'reticlering', 0, 0)
q = h.prof('rb', M, [(.0640, .0800, .001), (.0620, .0880, .003), (.0420, .0880, .003), (.0390, .0800, .001)], .0300); g.bev(q, .0014, 3, 'body', 'irons', 45)
q = h.prof('ft', M, [(-.5340, .0620, .002), (-.5390, .0790, .004), (-.5590, .0790, .004), (-.5640, .0620, .002)], .0120); g.bev(q, .0012, 3, 'body', 'fronttower', 45); g.bev(h.box('fl', M, .0060, .0040, .0260, 0, .0800, -.5440), .0008, 2, 'body', 'frontleaf', handle=.5)
# ---------------------------------------------------------------- stock: buffer tube in a polymer shell, pad, folding shoulder rest
q = h.prof('st', 'polymer', [(.0680, .0760, .005), (.0680, .0100, .006), (.1100, .0060, .02), (.1700, -.0180, .020), (.2560, -.0480, .010), (.2800, -.0490, .004), (.2800, .0700, .005), (.1100, .0780, .010)], .0360); h.bevel(q, .0070, 5, 40); h.boolean(q, h.prof('c', 'polymer', [(.1660, .0240, .007), (.1700, .0060, .007), (.2560, -.0240, .007), (.2560, .0240, .007)], .06))
for sx in (-1, 1): h.boolean(q, h.prof('c', 'polymer', [(.0860, .0440, .004), (.0860, .0560, .004), (.2600, .0560, .004), (.2600, .0440, .004)], .0030, sx * .0180))
g.bev(q, .0007, 2, 'body', 'stock', 45, handle=.4)
q = h.prof('bp', 'rubber', [(.2790, .0720, .004), (.2790, -.0510, .004), (.2960, -.0520, .007), (.2990, .0100, .05), (.2960, .0730, .007)], .0410); h.bevel(q, .0050, 5); h.boolean(q, multi('rubber', [(.05, .0026, .0060, 0, -.0380 + i * .0088, .2985) for i in range(12)])); g.bev(q, .0005, 2, 'body', 'pad', 45, wear=.1)
q = h.prof('sr', M, [(.2860, .0730, .001), (.2860, .0790, .003), (.2200, .0800, .003), (.2200, .0760, .001)], .0260); g.bev(q, .0010, 3, 'body', 'shoulderrest', 45)
g.done(torus(S, .0100, .0017, Matrix.Translation((-.0240, .0300, .0560)) @ Matrix.Rotation(.2, 4, 'Z')), 'body', 'swivel'); g.done(torus(S, .0090, .0016, Matrix.Translation((-.0290, .0220, -.2400)) @ Matrix.Rotation(.3, 4, 'Z')), 'body', 'swivel2')
g.text('HALVARD ARMS  L-60', .0060, -.0231, .0490, .0200); g.text('7.62 x 51   SN 600417', .0042, -.0231, .0420, .0200); g.text('OPEN COVER WITH BOLT TO THE REAR', .0030, .0236, .0745, -.0300)
print('modelled', round(time.time() - g.t, 1), 's')
if 'nohands' not in ARGS:
    for n in HANDTRIS: z = dict(np.load(f'{OUT}/hand_r203_lhand_{n}.npz')); z['v'] = z['v'] + np.float32([0, FY + .0050, .0260]); np.savez(f'{OUT}/hand_l60_lhandat_{n}.npz', **z)
g.finish((('body', 'r203_body'), ('lhand', 'l60_lhandat')) if 'nohands' not in ARGS else (), [((-.80, .30, .05), (0, .0, -.14), 46), ((.68, .26, -.42), (0, .0, -.14), 46), ((-.30, .32, .30), (-.02, .05, -.10), 60), ((-.50, .02, -.62), (0, .0, -.20), 46)])

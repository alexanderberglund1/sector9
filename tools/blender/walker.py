"""The walker, sculpted: anatomy (skin) and the clothes over it, in the game's rest pose (body.js: BONES, armAngle).
Face landmarks sit where zmaterial.js paints them: eyes (+-.032, 1.692, .094) r .0135, mouth y 1.61, nostrils y 1.655."""
import numpy as np, math
from sdf import *
from kinds import K, SHX

EYE = V(.032, 1.692, .094); ER = .0135; ARM = K['ang']
def arm(s):
    d = V(s * math.sin(ARM), -math.cos(ARM), 0); n = V(-s * math.cos(ARM), -math.sin(ARM), 0); sh = V(s * SHX, 1.44, -.01)
    return d, n, (lambda L, z=0., i=0.: sh + d * L * K['al'] + n * i + V(0, 0, z))     # along the arm, forward, toward the body
# fingers: z at the knuckle, length, radius, how far each joint curls
FING = [(.0255, .078, .0088, (.30, .40, .32)), (.0085, .088, .0092, (.36, .52, .40)), (-.0085, .083, .0088, (.42, .60, .46)), (-.0245, .066, .0077, (.50, .62, .52))]
def fingers(s):
    """joint chains of the hand: [(points, radius)], thumb last"""
    d, n, at = arm(s); out = []
    for i, (z, L, r, curl) in enumerate(FING):
        p = at(.602 - .0035 * abs(i - 1.2) ** 1.4, z, -.002); q = norm(d + V(0, 0, z * 1.9)); ax = norm(np.cross(q, n)); pts = [p]
        for f, c in zip((.45, .30, .25), curl): q = q * math.cos(c) + np.cross(ax, q) * math.sin(c); p = p + q * L * f * K['fing']; pts.append(p)
        out.append((pts, r))
    p = at(.535, .026, .010); q = norm(d * .62 + V(0, 0, .72) + n * .34); ax = norm(np.cross(q, n)); pts = [p]
    for f, c in zip((.036, .032, .025), (0., .30, .35)): q = q * math.cos(c) + np.cross(ax, q) * math.sin(c); p = p + q * f * K['fing']; pts.append(p)
    out.append((pts, .0100)); return out


def head(b):
    A = b.add
    # skull: braincase, forehead, temples
    A(ell((0, 1.722, -.014), (.0745, .084, .091)), .02, 'head'); A(ell((0, 1.728, .030), (.0620, .066, .066)), .035, 'head'); A(ell((0, 1.672, -.045), (.058, .05, .05)), .03, 'head')
    b.both('cut', lambda s: ell((s * .0840, 1.716, .046), (.0130, .028, .026)), .025)
    # face mass, then the bones felt through it: brow, cheekbone
    A(ell((0, 1.664, .048), (.0560, .046, .050)), .03, 'head'); A(ell((0, 1.640, .068), (.0370, .032, .0385)), .025, 'head')
    b.both('add', lambda s: tube(curve([(s * .006, 1.7070, .0985), (s * .026, 1.7135, .0985), (s * .045, 1.7120, .0850), (s * .060, 1.6990, .0610)], 12), np.interp(np.linspace(0, 1, 12), (0, .4, 1), (.0085, .0100, .0060))), .020, 'head')
    b.both('add', lambda s: tube(curve([(s * .036, 1.6640, .0830), (s * .053, 1.6690, .0680), (s * .066, 1.6750, .0420), (s * .0720, 1.6800, .0120)], 12), np.linspace(.0135, .0065, 12)), .024, 'head')
    b.both('cut', lambda s: ell((s * .0335, 1.6905, .1190), (.0225, .0140, .0190), rot(0, s * .25, 0)), .012)                                # orbits
    # lower jaw: ramus, angle, body, chin
    b.both('add', lambda s: tube([(s * .062, 1.668, .000), (s * .0575, 1.616, .006), (s * .042, 1.590, .046), (s * .016, 1.576, .080)], (.0090, .0115, .0110, .0120), .01), .020, 'jaw')
    A(ell((0, 1.5750, .0850), (.0215, .0130, .0125)), .016, 'jaw'); b.both('add', lambda s: ball((s * .0080, 1.5720, .0920), .0058), .012, 'jaw')
    b.both('add', lambda s: rc((s * .063, 1.664, .026), (s * .0555, 1.612, .016), .0095, .0100), .018, 'jaw'); A(ell((0, 1.600, .034), (.043, .024, .046)), .02, 'jaw')
    b.both('add', lambda s: ell((s * .0420, 1.6300, .0600), (.0130, .0300, .0260), rot(0, s * .5, 0)), .022, 'jaw')                           # cheek
    b.both('cut', lambda s: ell((s * .0670, 1.6370, .0640), (.0120, .0190, .0240), rot(0, s * .75, s * .20)), .022)                          # and its hollow
    # nose
    A(tube(curve([(0, 1.7030, .0980), (0, 1.690, .1060), (0, 1.676, .1150), (0, 1.664, .1230)], 10), np.interp(np.linspace(0, 1, 10), (0, .35, .7, 1), (.0085, .0064, .0076, .0080))), .012, 'head')
    A(ball((0, 1.6625, .1245), .0082), .007, 'head'); b.both('add', lambda s: ell((s * .0108, 1.6595, .1150), (.0058, .0070, .0095), rot(0, s * .25, 0)), .0065, 'head')
    A(rc((0, 1.6545, .1190), (0, 1.6450, .1060), .0040, .0055), .008, 'head')                                                                 # septum
    b.both('cut', lambda s: ell((s * .0062, 1.6530, .1175), (.0034, .0060, .0050), rot(.5, 0, s * .35)), .0025)
    # mouth hanging open: cavity, thin drawn-back lips, gums, tongue
    A(ell((0, 1.6385, .083), (.0300, .0160, .0215)), .016, 'head'); A(ell((0, 1.5890, .079), (.0270, .0125, .0175)), .014, 'jaw')
    b.cut(ell((0, 1.6120, .101), (.0215, .0155, .030)), .006); b.cut(ell((0, 1.6120, .062), (.0215, .0125, .030)), .005)
    up = curve([(-.0245, 1.6100, .0885), (-.0170, 1.6235, .0995), (-.0055, 1.6288, .1055), (0, 1.6275, .1062), (.0055, 1.6288, .1055), (.0170, 1.6235, .0995), (.0245, 1.6100, .0885)], 24)
    lo = curve([(-.0245, 1.6100, .0885), (-.0178, 1.5990, .0950), (-.0075, 1.5948, .1005), (0, 1.5945, .1015), (.0075, 1.5948, .1005), (.0178, 1.5990, .0950), (.0245, 1.6100, .0885)], 24)
    t = np.linspace(-1, 1, 24); A(tube(up, .0017 + .0015 * (1 - t * t)), .0055, 'head'); A(tube(lo, .0018 + .0021 * (1 - t * t)), .0060, 'jaw')
    arc = lambda y, z, w, n=16: [(w * math.sin(a), y, z - .026 + .026 * math.cos(a)) for a in np.linspace(-1.25, 1.25, n)]
    A(tube(arc(1.6325, .0990, .0225), [.0042] * 16), .003, 'head'); A(tube(arc(1.5950, .0945, .0215), [.0038] * 16), .003, 'jaw')
    A(ell((.002, 1.5990, .072), (.0150, .0060, .025), rot(.12, 0, .08)), .004, 'jaw')
    # folds: nose to mouth corner and on down, under the lower lip, philtrum
    b.both('cut', lambda s: tube(curve([(s * .0180, 1.6610, .1080), (s * .0265, 1.6480, .1010), (s * .0325, 1.6290, .0930), (s * .0335, 1.6080, .0860), (s * .0290, 1.5870, .0850)], 14), np.interp(np.linspace(0, 1, 14), (0, .5, 1), (.0012, .0022, .0010))), .010)
    b.cut(rc((-.011, 1.5845, .0985), (.011, 1.5845, .0985), .0016, .0016), .008); b.cut(rc((0, 1.6460, .1145), (0, 1.6340, .1110), .0016, .0022), .006)
    # eyelids: a skin shell round the eyeball with an almond opening; the upper lid hangs, the lower one sags
    def lid(s):
        c = V(s * EYE[0], EYE[1], EYE[2]); R = rot(0, s * .16, -s * .06)
        def f(x, y, z):
            u, v, w = loc(c, R)(x, y, z); r = np.sqrt(u * u + v * v + w * w); k = np.clip(1 - (u / .0122) ** 2, 0, 1)
            shell = np.abs(r - ER - .0011) - .00115
            hole = np.maximum(v - (.0034 * k ** .7), -(v + .0046 * k ** .8)); hole = np.maximum(hole, np.maximum(np.abs(u) - .0122, -w))
            return smax(shell, -hole, .0010)
        return Shape(f, c, ER + .004)
    b.both('add', lid, .0085, 'head')
    b.both('cut', lambda s: ell((s * EYE[0], EYE[1], EYE[2]), (ER + .0002,) * 3), .0006)
    def almond(s):      # keep the blend from closing the opening
        c = V(s * EYE[0], EYE[1], EYE[2]); R = rot(0, s * .16, -s * .06)
        def f(x, y, z): u, v, w = loc(c, R)(x, y, z); k = np.clip(1 - (u / .0122) ** 2, 0, 1); return np.maximum(np.maximum(v - .0034 * k ** .7, -(v + .0046 * k ** .8)), np.maximum(np.abs(u) - .0122, np.maximum(.004 - w, w - .024)))
        return Shape(f, c + R @ V(0, 0, .014), .020)
    b.both('cut', almond, .0010)
    b.both('cut', lambda s: tube(curve([(s * .0165, 1.6830, .1060), (s * .0270, 1.6735, .1060), (s * .0410, 1.6720, .0975), (s * .0520, 1.6780, .0820)], 12), np.interp(np.linspace(0, 1, 12), (0, .4, 1), (.0008, .0014, .0006))), .0075)   # hollow under the bag of the eye
    b.both('cut', lambda s: tube(curve([(s * .0180, 1.7050, .1065), (s * .0320, 1.7098, .1080), (s * .0470, 1.7040, .0950)], 10), [.0002] * 10), .0035)                      # crease over the lid
    # ears: rim, inner fold, bowl, lobe
    def ear(s):
        c = V(s * .0770, 1.6810, -.006); R = rot(0, 0, -s * .12) @ rot(0, s * .30, 0) @ rot(-.20, 0, 0)
        def f(x, y, z):
            a, v, u = loc(c, R)(x, y, z); a = a * s; w = .0150 + .0022 * np.clip(v / .03, -1, 1); e = np.sqrt((u / w) ** 2 + (v / .0285) ** 2) + 1e-6; q = (e - 1) * .0165
            plate = smax(np.abs(a - .0028 * sstep(.4, 1., e) + .0010) - .0014, q, .002)
            rim = np.sqrt((q + .0010) ** 2 + (a - .0036) ** 2) - (.0009 + .0014 * sstep(-.022, .004, v) * sstep(.0165, .004, u + .3 * v))
            e2 = np.sqrt(((u + .0035) / (w * .50)) ** 2 + ((v + .0025) / .0150) ** 2); anti = np.sqrt(((e2 - 1) * .0085) ** 2 + (a - .0030) ** 2) - (.0007 + .0014 * sstep(.004, -.004, u))
            lobe = np.sqrt(((u - .0005) * .95) ** 2 + ((v + .0245) * .85) ** 2 + ((a - .0008) * 1.8) ** 2) - .0062; tragus = np.sqrt((u - .0095) ** 2 + ((v + .0045) * .7) ** 2 + (a - .0015) ** 2) - .0028
            return smin(smin(smin(smin(plate, rim, .0018), anti, .0022), lobe, .005), tragus, .003)
        return Shape(f, c, .036)
    b.both('add', ear, .0050, 'head'); b.both('cut', lambda s: ell((s * .0785, 1.6775, .0010), (.0060, .0042, .0034)), .003)
    # forehead furrows and a frown, crow's feet, cracked lips
    def brow(x, y, z, d): return d + (.0007 * np.sin((y + 1.2 * x * x) * 2 * np.pi / .0102 + 1.1 * np.sin(x * 43)) * bump(y, 1.7430, .015) * bump(x, 0, .036) + .0011 * (bump(x, .0052, .0018) + bump(x, -.0060, .0018)) * bump(y, 1.7075, .009)) * sstep(.06, .09, z)
    b.move(brow, (0, 1.735, .08), .07)
    def lips(x, y, z, d): return d + .00022 * np.sin(x * 2 * np.pi / .0031 + 2 * np.sin(y * 900)) * (bump(y, 1.6285, .0030) + bump(y, 1.5945, .0034)) * bump(x, 0, .016) * sstep(.094, .098, z)
    b.move(lips, (0, 1.611, .103), .034)


def trunk(b):
    A = b.add
    # neck: column, windpipe, the two cords from behind the ears to the breastbone, trapezius
    A(rc((0, 1.455, -.020), (0, 1.625, -.018), .0555, .047), .02, 'neck'); A(tube([(0, 1.572, .022), (0, 1.535, .0315), (0, 1.468, .024)], (.013, .0135, .0125), .006), .012, 'neck'); A(ell((0, 1.545, .0425), (.0095, .0115, .008)), .009, 'neck')
    b.both('add', lambda s: tube(curve([(s * .060, 1.650, -.022), (s * .049, 1.585, .002), (s * .031, 1.520, .022), (s * .013, 1.466, .034)], 9), (.0085, .0092, .0098, .0098, .0092, .0084, .0074, .0062, .0050)), .016, 'neck')
    b.both('add', lambda s: tube([(s * .018, 1.625, -.052), (s * .045, 1.535, -.050), (s * .125, 1.470, -.034)], (.020, .030, .022), .02), .03, 'chest')
    # rib cage, waist, pelvis
    A(ell((0, 1.300, -.008), (.143, .185, .098)), .03, 'chest'); A(ell((0, 1.395, -.014), (.142, .082, .080)), .04, 'chest'); A(ell((0, 1.105, -.004), (.131, .140, .084)), .06, 'spine')
    A(ell((0, .965, -.008), (.143, .088, .096)), .06, 'hips'); b.both('add', lambda s: ell((s * .115, 1.008, .030), (.024, .018, .034), rot(0, s * .6, -s * .4)), .035, 'hips')
    b.both('add', lambda s: ell((s * .072, .903, -.066), (.074, .080, .070)), .035, 'hips'); A(ell((0, .905, .030), (.050, .040, .048)), .035, 'hips')
    b.both('add', lambda s: tube([(s * .030, 1.440, -.018), (s * .165, 1.443, -.012)], (.050, .047)), .035, 'chest')
    b.both('add', lambda s: tube([(s * .085, 1.375, .040), (s * .160, 1.405, .022), (s * .212, 1.392, -.002)], (.030, .026, .022), .01), .030, 'chest')
    b.both('add', lambda s: tube([(s * .105, 1.330, -.052), (s * .160, 1.385, -.044), (s * .210, 1.392, -.022)], (.034, .029, .023), .01), .030, 'chest')
    # chest: flat pectorals, collarbones, the hollows round them
    b.both('add', lambda s: ell((s * .072, 1.362, .058), (.074, .046, .034), rot(0, s * .32, s * .22)), .022, 'chest')
    b.both('add', lambda s: tube(curve([(s * .014, 1.4555, .0405), (s * .062, 1.4630, .0455), (s * .115, 1.4700, .0260), (s * .165, 1.4690, -.0050)], 9), (.0092, .0076, .0066, .0062, .0062, .0064, .0068, .0072, .0074)), .0125, 'chest')
    b.cut(ell((0, 1.4650, .0480), (.0100, .0125, .0120)), .010); b.both('cut', lambda s: ell((s * .075, 1.4920, .0140), (.036, .0130, .0180), rot(0, s * .3, -s * .1)), .018)
    b.both('cut', lambda s: ell((s * .115, 1.4400, .0580), (.030, .0110, .0150), rot(0, s * .5, 0)), .018)
    # back: spine furrow with its row of bumps, shoulder blades, lats
    b.both('add', lambda s: tube([(s * .128, 1.375, -.040), (s * .118, 1.260, -.045), (s * .085, 1.120, -.050)], (.034, .034, .026), .02), .03, 'chest')
    b.both('add', lambda s: ell((s * .078, 1.375, -.082), (.040, .062, .017), rot(-.10, s * .28, -s * .16)), .012, 'chest'); b.both('add', lambda s: rc((s * .045, 1.415, -.093), (s * .150, 1.440, -.060), .0085, .0095), .012, 'chest')
    b.both('add', lambda s: rc((s * .030, 1.000, -.075), (s * .032, 1.250, -.082), .022, .022), .02, 'spine')
    b.cut(rc((0, .985, -.108), (0, 1.440, -.114), .0085, .0085), .022)
    def spine(x, y, z, d): return d - .0032 * np.maximum(0, np.cos(y * 2 * np.pi / .0345)) ** 2 * bump(x, 0, .0085) * sstep(-.02, -.05, z) * sstep(.98, 1.04, y) * sstep(1.545, 1.50, y)
    b.move(spine, (0, 1.26, -.09), .31)
    # ribs: slanting down toward the front, strongest on the flanks; costal arch, breastbone, belly wall
    def ribs(x, y, z, d):
        a = np.abs(x); front = sstep(-.02, .07, z); yy = y + .30 * (z + .02) + .10 * a; m = sstep(1.165, 1.215, y + .32 * np.maximum(0, a - .02) * front - .035 * front) * sstep(1.435, 1.375, y) * sstep(.030, .060, a) * (1 - .72 * bump(a, .078, .045) * bump(y, 1.365, .040) * front) * sstep(.185, .165, a)
        d = d + .0015 * np.cos(yy * 2 * np.pi / .0335) * m
        arch = y - (1.205 - 1.05 * np.maximum(0, a - .012) + 1.9 * np.maximum(0, a - .012) ** 2); d = d + (.0045 * sstep(0, -.030, arch) * sstep(-.10, -.03, arch) - .0026 * bump(arch, .004, .010)) * front * sstep(.150, .110, a)
        d = d + .0030 * bump(x, 0, .0065) * bump(y, 1.32, .085) * front
        d = d + (.0022 * bump(x, 0, .006) - .0016 * bump(a, .034, .022) * np.cos((y - 1.09) * 2 * np.pi / .062)) * bump(y, 1.085, .075) * front
        return d
    b.move(ribs, (0, 1.24, 0), .30); b.cut(ell((0, 1.042, .0815), (.0045, .0062, .0100)), .006)


def limbs(b):
    def upper(s):
        d, n, at = arm(s); L = 'L' if s > 0 else 'R'; A = lambda sh, k, bn: b.ops.append(('add', sh, k, bn + L))
        # shoulder cap, biceps, triceps, elbow
        A(ell(at(.018, -.002, -.004), (.047, .062, .049), axes(-n, -d, V(0, 0, 1)) @ rot(0, 0, s * .20)), .022, 'uarm'); A(tube([at(.01), at(.14, -.004), at(.262, -.012)], (.041, .0375, .0325), .01), .02, 'uarm')
        A(ell(at(.150, .017, .004), (.026, .066, .026), axes(n, d, V(0, 0, 1))), .012, 'uarm'); A(ell(at(.128, -.022, -.004), (.030, .080, .026), axes(n, d, V(0, 0, 1))), .014, 'uarm')
        A(ell(at(.268, -.034, -.004), (.0135, .0175, .0125), axes(n, d, V(0, 0, 1))), .012, 'farm'); A(ball(at(.262, -.008, .026), .0135), .012, 'farm'); A(ball(at(.264, -.012, -.028), .0125), .012, 'farm')
        # forearm: muscle bellies near the elbow, two bones and tendons at the wrist
        A(tube([at(.262, -.016), at(.36, -.012), at(.500, -.004)], (.0325, .0290, .0190), .01), .016, 'farm'); A(ell(at(.325, .006, -.012), (.020, .062, .024), axes(n, d, V(0, 0, 1))), .012, 'farm'); A(ell(at(.335, -.026, .004), (.022, .070, .019), axes(n, d, V(0, 0, 1))), .012, 'farm')
        A(rc(at(.43, .012, -.002), at(.515, .0165, -.002), .0120, .0125), .010, 'farm'); A(rc(at(.43, -.016, -.002), at(.510, -.0195, -.004), .0115, .0110), .010, 'farm'); A(ball(at(.497, -.0235, -.0115), .0070), .008, 'farm')
        for z in (-.004, .005): A(rc(at(.42, z, .0165), at(.515, z * .9, .0150), .0026, .0024), .005, 'farm')
        # hand: four long bones with tendons on the back, thumb pad, little-finger pad
        for i, (z, _, r, _) in enumerate(FING):
            k = at(.600 - .0035 * abs(i - 1.2) ** 1.4, z, -.0025); w = at(.520, z * .62, -.002); A(rc(w, k, .0112, r * 1.10), .010, 'hand'); A(ball(k - n * .0036, r * .74), .005, 'hand'); A(rc(w - n * .0105, k - n * .0078, .0016, .0019), .0045, 'hand')
        A(ell(at(.549, .0205, .0105), (.0115, .0290, .0130), axes(n, norm(d + V(0, 0, .28)), norm(np.cross(n, norm(d + V(0, 0, .28)))))), .010, 'hand'); A(ell(at(.558, -.0205, .0080), (.0100, .0320, .0100), axes(n, d, V(0, 0, 1))), .010, 'hand')
        b.ops.append(('cut', ell(at(.572, .0010, .0190), (.0085, .0240, .0130), axes(n, d, V(0, 0, 1))), .010, None))
        for j, (p, r) in enumerate(fingers(s)):
            rad = (r, r * .93, r * .86, r * .70); A(tube(p, rad, .002), .0035 if j < 4 else .008, 'hand')
            for q, k in ((p[1], .98), (p[2], .90)): A(ball(q - n * .0010, r * k), .003, 'hand')                               # knobbly joints
            ax = norm(p[3] - p[2]); up = norm(-n - ax * (-n).dot(ax)); 
            if j == 4: up = norm(V(0, 0, 1) - n * .4 - ax * (V(0, 0, 1) - n * .4).dot(ax))
            sd = np.cross(ax, up); L_ = np.linalg.norm(p[3] - p[2]); A(ell(p[3] - ax * .001, (r * .74, r * .66, r * .80), axes(sd, up, ax)), .003, 'hand')
            # nail: a long broken plate in its bed
            c = p[3] + ax * .0012 + up * r * .56; b.ops.append(('cut', box(c - ax * .0035 + up * .0008, (r * .62, .0011, .0062), .0006, axes(sd, up, ax)), .0012, None)); A(ell(c + ax * (.0004 + .0010 * (j % 2)) - up * .0006, (r * .56, .0016, .0074), axes(sd, norm(up + ax * .10), norm(ax - up * .10))), .0004, 'hand')
        def skin(x, y, z, D, p=[q for f, _ in fingers(s) for q in f[1:3]]):          # creases across the finger joints
            for q in p: r2 = (x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2; D = D + .00035 * np.cos(((x - q[0]) * d[0] + (y - q[1]) * d[1]) * 2 * np.pi / .0030) * np.exp(-r2 / .000055)
            return D
        b.move(skin, at(.64), .08)
    upper(1); upper(-1)
    def lower(s):
        L = 'L' if s > 0 else 'R'; A = lambda sh, k, bn: b.ops.append(('add', sh, k, bn + L))
        A(tube([(s * .096, .925, -.002), (s * .104, .72, .004), (s * .110, .535, .008)], (.080, .066, .0485), .02), .035, 'thigh')
        A(ell((s * .124, .735, .022), (.043, .150, .044), rot(0, 0, s * .05)), .025, 'thigh'); A(ell((s * .088, .605, .026), (.027, .055, .029), rot(0, 0, -s * .12)), .018, 'thigh'); A(ell((s * .104, .730, -.032), (.045, .140, .036)), .025, 'thigh')
        A(ell((s * .110, .530, .0480), (.0215, .0270, .0125)), .012, 'shin'); A(rc((s * .110, .505, .046), (s * .110, .470, .042), .0095, .0105), .010, 'shin'); b.ops.append(('cut', ell((s * .110, .520, -.052), (.022, .040, .012)), .018, None))
        A(tube([(s * .110, .520, .004), (s * .113, .34, .000), (s * .115, .115, -.014)], (.0455, .0360, .0265), .01), .02, 'shin'); A(rc((s * .108, .465, .034), (s * .112, .150, .010), .0125, .0085), .010, 'shin')
        A(ell((s * .096, .385, -.030), (.0290, .0850, .0310)), .014, 'shin'); A(ell((s * .130, .400, -.026), (.0260, .0800, .0290)), .014, 'shin'); A(rc((s * .114, .275, -.048), (s * .115, .080, -.050), .0125, .0095), .012, 'shin')
        A(ball((s * .0875, .105, -.012), .0125), .010, 'foot'); A(ball((s * .1420, .095, -.018), .0120), .010, 'foot')
    lower(1); lower(-1)


def shoe(b):
    """scuffed leather work shoe: sole with a welt and heel, toe cap, tongue, laces, padded collar"""
    def one(s):
        L = 'footL' if s > 0 else 'footR'; A = lambda sh, k: b.ops.append(('add', sh, k, L)); cx = s * .118
        A(tube([(s * .1155, .108, -.022), (s * .1155, .070, -.030), (s * .1160, .048, -.036)], (.0400, .0410, .0400), .02), .012)                # ankle and heel cup
        A(ell((cx, .046, .030), (.0415, .040, .085)), .020); A(tube([(cx, .086, .012), (s * .120, .055, .080)], (.0290, .0240), .01), .022); A(ell((s * .1205, .0400, .1050), (.0445, .0315, .0560)), .016)
        # sole outline: a flat slab following the last
        def slab(x, y, z):
            u = (z - .045) / .1155; c = s * (.1165 + .0045 * sstep(-.5, .9, u)); w = .0385 + .0110 * sstep(-.2, .55, u) - .0050 * bump(u, -.25, .30); e = np.sqrt(np.maximum(1 - np.abs(np.clip(u, -1, 1)) ** 3.2, 0)); q = np.maximum(np.abs(x - c) - w * e, (np.abs(u) - 1) * .1155)
            welt = smax(q, np.abs(y - .0215) - .0042, .002); heel = np.maximum(-(z + .012), 0); sole = smax(q + .0025, np.abs(y - .0100) - .0105, .002); arch = np.maximum(bump(z, .012, .020) * .006 - y, 0) * 0
            return np.minimum(welt, smax(sole, -np.maximum(y - .0058, np.abs(z - .018) - .026), .002))
        A(Shape(slab, (cx, .012, .045), .135), .0022)
        # stitched seams: toe cap, counter; laces over the tongue
        def seams(x, y, z, d):
            g = .0011 * (bump(z + .35 * (x - cx) ** 2 / .04, .100, .0013)) * sstep(.028, .034, y) + .0010 * bump(z - .25 * y, -.0165, .0013) * sstep(.030, .036, y) * sstep(.10, .09, y)
            crease = .0013 * np.cos((z + .5 * y) * 2 * np.pi / .0125) * bump(z, .0770, .0140) * sstep(.045, .055, y); return d + g + crease
        b.ops.append(('move', Shape(seams, (cx, .06, .05), .12), 0, None))
        ys = np.linspace(.03, .13, 120); f = lambda x, z: float(ys[np.argmax(b.field(np.float32(np.full(120, x)), np.float32(ys), np.float32(np.full(120, z))) > 0)])
        for i in range(5):
            z = .0330 + .0118 * i; w = .0150 - .0008 * i; z2 = z + .0045 * (i % 2 * 2 - 1); A(tube(curve([(cx - w, f(cx - w, z) - .0008, z), (cx - w * .4, f(cx - w * .4, z) + .0012, z), (cx + w * .4, f(cx + w * .4, z2) + .0012, z2), (cx + w, f(cx + w, z2) - .0008, z2)], 12), [.0019] * 12), .0008)
        A(tube([(s * .1155 + .0385 * math.cos(a), .1130 + .003 * math.cos(2 * a), -.020 + .0400 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 22)], [.0058] * 22), .004)
        b.ops.append(('cut', Shape(lambda x, y, z: y - .0008, (cx, -.05, .04), .2), .001, None))
    one(1); one(-1)


def grain(b):
    """living surface: soft dents and lumps, so nothing reads as machine made"""
    def n(x, y, z, f, p): return (np.sin(x * f + p + 1.7 * np.sin(y * f * .7 + 2 * p)) + np.sin(y * f * 1.1 - p + 1.3 * np.sin(z * f * .8 + p)) + np.sin(z * f * .9 + 3 * p + 1.5 * np.sin(x * f * .6))) / 3
    b.move(lambda x, y, z, d: d + ((.0005 + .0006 * sstep(.9, 1.1, y)) * n(x, y, z, 55, 1.3) + .0004 * n(x, y, z, 150, 4.)) * sstep(.13, .17, y) * (1 - .55 * sstep(1.55, 1.62, y)), (0, .95, 0), 1.4)


def skin():
    b = Body(); trunk(b); head(b); limbs(b); shoe(b); grain(b); return b


def teeth():
    """(part, bone, centre, half sizes, rotation) for every tooth: uneven, worn, some gone"""
    r = np.random.RandomState(11); out = []
    for up in (1, 0):
        for i in range(12):
            a = (i - 5.5) / 5.5 * 1.18; k = abs(i - 5.5); miss = r.rand() < (.06 if up else .10); j = r.rand(4)
            if miss: continue
            w = (.0043, .0036, .0038, .0036, .0040, .0044)[int(k)] if up else (.0029, .0031, .0036, .0035, .0040, .0044)[int(k)]; h = ((.0062, .0055, .0068, .0050, .0042, .0036) if up else (.0050, .0050, .0058, .0045, .0038, .0034))[int(k)] * (.86 + .24 * j[0])
            R = .0232 if up else .0222; z = (.1015 if up else .0965) - .026 + .026 * math.cos(a); y = 1.6300 - h if up else 1.5975 + h
            out.append((2, 'head' if up else 'jaw', V(R * math.sin(a), y, z), (w, h, .0030), rot((j[1] - .5) * .22 + (.10 if up else -.06), a * .95, (j[2] - .5) * .26)))
    return out


# ------------------------------------------------------------------ clothes
HEM, CUFF = .100, .522                    # where trousers and long sleeves end (zPantsLo, zSleeve in the shader)
def collar(x, z):
    """height of the neckline: round the neck, lower in front (zmaterial.js: neckLine)"""
    ax = np.abs(x); return 1.478 - .045 * sstep(0, .08, z) * (1 - sstep(.03, .10, ax)) + .075 * sstep(.052, .100, ax)
def along(x, y):
    """arm coordinate of a point on either side: distance down the arm, and across toward the body"""
    a, c = math.sin(ARM), math.cos(ARM); px, py = np.abs(x) - SHX, y - 1.44; return (px * a - py * c) / K['al'], -px * c - py * a

def tops():
    """the shirt before it is draped: a loose smooth shell"""
    b = Body(); A = b.add
    A(ell((0, 1.330, -.004), (.166, .190, .120)), .03); A(ell((0, 1.110, .002), (.163, .180, .115)), .06); A(ell((0, .960, -.004), (.160, .070, .112)), .04)
    b.both('add', lambda s: tube([(s * .030, 1.447, -.018), (s * .165, 1.443, -.012)], (.057, .057)), .04); b.both('add', lambda s: ell((s * .072, 1.360, .060), (.082, .054, .044), rot(0, s * .3, s * .2)), .04)
    b.both('add', lambda s: (lambda at: tube([at(.0, -.002), at(.13, -.006, .004), at(.262, -.014, .003), at(.40, -.010), at(.545, -.002)], (.0600, .0590, .0530, .0450, .0350), .015))(arm(s)[2]), .045)
    return b
def bottoms():
    b = Body(); A = b.add; A(ell((0, .940, -.008), (.163, .095, .115)), .03); b.both('add', lambda s: ell((s * .074, .895, -.066), (.082, .090, .078)), .05)
    b.both('add', lambda s: tube([(s * .096, .915, .000), (s * .106, .715, .004), (s * .112, .515, .008), (s * .115, .300, .000), (s * .1165, .070, .000)], (.0915, .0840, .0740, .0690, .0680), .02), .045)
    return b

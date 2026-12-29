"""Combat knife. hand_parts.py -- knife body, then this."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
g = Gun('knife', .5)
# blade: clip point, hollow grind, fuller, saw teeth on the spine; edge down
out = [(-.0560, .0140), (-.1500, .0135), (-.1850, .0060), (-.2440 + .012, -.0020)] ; edge = [(-.2250, -.0085), (-.2050, -.0125), (-.1700, -.0150), (-.0760, -.0140), (-.0720, -.0110), (-.0560, -.0110)]
bm = bmesh.new(); prof = out + edge; n = len(prof); T = [.0021] * 4 + [.00012] * 4 + [.0021, .0021]; T[3] = .0004; T[2] = .0016
mid = [(-.0560, .0010), (-.0760, .0010), (-.1500, .0008), (-.1800, -.0010), (-.2140, -.0040)]
L = [bm.verts.new((-t, y, z)) for (z, y), t in zip(prof, T)]; R_ = [bm.verts.new((t, y, z)) for (z, y), t in zip(prof, T)]
ML = [bm.verts.new((-t, y, z)) for (z, y), t in zip(mid, (.0021, .0021, .0021, .0018, .0010))]; MR = [bm.verts.new((-v.co.x, v.co.y, v.co.z)) for v in ML]
def skin(V, M, flip):
    F = [(V[0], V[1], M[2], M[1], M[0]), (V[1], V[2], M[3], M[2]), (V[2], V[3], M[4], M[3]), (V[3], V[4], M[4]), (V[4], V[5], M[4]), (V[5], V[6], M[3], M[4]), (V[6], V[7], M[1], M[2], M[3]), (V[7], V[8], M[1]), (V[8], V[9], M[0], M[1])]
    for f in F: bm.faces.new(f[::-1] if flip else f)
skin(L, ML, False); skin(R_, MR, True)
for i in range(n): bm.faces.new((L[i], R_[i], R_[(i + 1) % n], L[(i + 1) % n]))
bl = h.link('blade', bm, 'steel'); bmesh_ = None
for sx in (-1, 1): h.boolean(bl, h.prof('c', 'steel', [(-.0700, .0052, .0022), (-.0700, .0098, .0022), (-.1560, .0094, .0022), (-.1560, .0052, .0022)], .0022, sx * .0024))
h.boolean(bl, multi('steel', [(.02, .0050, .0030, 0, .0152, -.0720 - i * .0052, .5) for i in range(9)])); g.bev(bl, .00025, 2, 'body', 'blade', 28)
g.text('S9', .0060, -.00215, -.0050, -.0900, 'cavity', depth=.0001)
# guard, handle, pommel
q = h.prof('gu', 'steel', [(-.0490, .0210, .003), (-.0560, .0210, .003), (-.0580, .0000, .01), (-.0590, -.0260, .004), (-.0540, -.0280, .003), (-.0490, -.0180, .006)], .0250); h.bevel(q, .0022, 4); g.done(q, 'body', 'guard')
rings = []
for i in range(71):
    k = i / 70; z = -.0500 + k * .1040; w = .0108 + .0014 * math.exp(-((k - .5) / .28) ** 2) + .0010 * k; t = .0138; b_ = -.0142 + .0024 * (math.cos((k - .06) / .235 * 2 * PI) * -.5 + .5) * (k > .06) * (k < 1.0) - .002 * max(0, (k - .9) / .1); cy, ry = (t + b_) / 2, (t - b_) / 2
    rings.append([(w * math.copysign(abs(math.cos(a)) ** .78, math.cos(a)), cy + ry * math.copysign(abs(math.sin(a)) ** .78, math.sin(a)), z) for a in [j * 2 * PI / 44 for j in range(44)]])
q = h.loft('ha', 'grip', rings); h.boolean(q, multi('cavity', [(.04, .0009, .0016, 0, 0, .0500)])); 
for i in range(8): h.boolean(q, xf(torus('grip', .0168, .0010, None, 40, 6), Matrix.Translation((0, 0, -.0400 + i * .0115)) @ Matrix.Diagonal((.72, .86, 1, 1))))
g.bev(q, .0004, 2, 'body', 'handle', 50, handle=.8); q = h.lathe('pom', 'steel', [(.0001, .0520), (.0128, .0520), (.0138, .0545), (.0136, .0600), (.0100, .0660), (.0040, .0680), (.0001, .0680)], 0, 0, 40); h.boolean(q, h.cyl('c', 'cavity', .0030, .05, 0, 0, .0610, 'x', seg=24)); xf(q, Matrix.Diagonal((.86, 1.06, 1, 1))); g.bev(q, .0006, 2, 'body', 'pommel', 42)
g.finish((('body', 'knife_body'),), [((-.40, .12, -.05), (0, 0, -.08), 50), ((.40, .12, -.15), (0, 0, -.08), 50), ((-.14, .18, .28), (0, 0, -.06), 45), ((.2, -.2, -.35), (0, 0, -.08), 50)])

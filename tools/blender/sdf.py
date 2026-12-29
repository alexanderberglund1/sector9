"""Sculpting with signed distance fields: shapes with bounds, combined in order, evaluated block by block and
meshed with OpenVDB. Used by the zombie bodies (hands.py has its own, older set). Metres, +Y up, +Z front."""
import numpy as np, math
import openvdb as vdb
from concurrent.futures import ThreadPoolExecutor

V = lambda *a: np.array(a, np.float64)
norm = lambda v: v / np.linalg.norm(v)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bump(x, c, w): return np.exp(-((x - c) / w) ** 2)


class Shape:
    """f(x, y, z) -> distance, with a bounding sphere (c, r) used to skip it far away"""
    def __init__(self, f, c, r): self.f, self.c, self.r = f, np.asarray(c, float), float(r)

def rc(a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float); ab = b - a; L2 = max(ab.dot(ab), 1e-12)
    def f(x, y, z):
        px, py, pz = x - a[0], y - a[1], z - a[2]; t = np.clip((px * ab[0] + py * ab[1] + pz * ab[2]) / L2, 0, 1)
        return np.sqrt((px - ab[0] * t) ** 2 + (py - ab[1] * t) ** 2 + (pz - ab[2] * t) ** 2) - (ra + (rb - ra) * t)
    return Shape(f, (a + b) / 2, math.sqrt(L2) / 2 + max(ra, rb))
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def axes(*v): return np.array(v).T       # columns = local x, y, z
def loc(c, R):
    if R is None: return lambda x, y, z: (x - c[0], y - c[1], z - c[2])
    def g(x, y, z): px, py, pz = x - c[0], y - c[1], z - c[2]; return tuple(px * R[0, i] + py * R[1, i] + pz * R[2, i] for i in range(3))
    return g
def ell(c, r, R=None):
    L = loc(c, R); r = np.asarray(r, float)
    def f(x, y, z):
        p = L(x, y, z); k0 = np.sqrt(sum((q / s) ** 2 for q, s in zip(p, r))); k1 = np.sqrt(sum((q / (s * s)) ** 2 for q, s in zip(p, r)))
        return np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -r.min())
    return Shape(f, c, r.max())
def ball(c, r): return ell(c, (r, r, r))
def box(c, half, r, R=None):
    L = loc(c, R)
    def f(x, y, z):
        q = [np.abs(p) - (h - r) for p, h in zip(L(x, y, z), half)]
        return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
    return Shape(f, c, float(np.linalg.norm(half)))
def tube(pts, radii, k=0.):
    """a chain of round cones"""
    s = [rc(pts[i], pts[i + 1], radii[i], radii[i + 1]) for i in range(len(pts) - 1)]; P = np.asarray(pts, float); c = (P.min(0) + P.max(0)) / 2
    def f(x, y, z):
        d = s[0].f(x, y, z)
        for q in s[1:]: d = smin(d, q.f(x, y, z), k) if k else np.minimum(d, q.f(x, y, z))
        return d
    return Shape(f, c, np.linalg.norm(P - c, axis=1).max() + max(radii))
def curve(pts, n=24):
    """Catmull-Rom through points"""
    P = np.asarray(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for t in np.linspace(0, len(pts) - 1 - 1e-9, n):
        i = int(t); u = t - i; a, b, c, d = P[i:i + 4]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


class Body:
    """an ordered list of operations: add / cut with a blend radius, or a displacement that moves the surface"""
    def __init__(self): self.ops = []
    def add(self, s, k=.01, bone=None): self.ops.append(('add', s, k, bone)); return self
    def cut(self, s, k=.01): self.ops.append(('cut', s, k, None)); return self
    def move(self, f, c, r): self.ops.append(('move', Shape(f, c, r), 0, None)); return self   # f(x, y, z, d) -> new d
    def both(self, op, make, k=.01, bone=None):
        """the same on the left (+x) and right side; make(s) builds it for side s; bone 'uarm' becomes uarmL / uarmR"""
        for s in (1, -1): self.ops.append((op, make(s), k, bone and bone + ('L' if s > 0 else 'R')))
        return self
    def field(self, x, y, z):
        lo = V(x.min(), y.min(), z.min()); hi = V(x.max(), y.max(), z.max()); mid = (lo + hi) / 2; rad = np.linalg.norm(hi - lo) / 2
        shape = np.broadcast_shapes(x.shape, y.shape, z.shape); D = np.full(shape, 9., np.float32); near = 9.
        for op, s, k, _ in self.ops:
            lb = np.linalg.norm(mid - s.c) - rad - s.r      # nothing of this shape is closer than lb
            if op == 'add':
                if lb > near + k: continue
                D = smin(D, s.f(x, y, z), k) if D.flat[0] < 8 or near < 8 else np.broadcast_to(s.f(x, y, z), shape); near = float(D.max())
            elif op == 'cut':
                if lb > k - float(D.min()): continue
                D = smax(D, -s.f(x, y, z), k); near = float(D.max())
            elif lb < 0: D = s.f(x, y, z, D); near = float(D.max())
        return D
    def at(self, P, chunk=60000):
        """the field at points (n, 3); sorted into small runs so far shapes are skipped"""
        P = np.asarray(P); key = np.floor((P - P.min(0)) / .04).astype(np.int64); order = np.lexsort((key[:, 0], key[:, 2], key[:, 1])); out = np.empty(len(P), np.float32); kk = key[order]
        brk = np.flatnonzero(np.any(np.diff(kk, axis=0) != 0, axis=1)) + 1; runs = np.split(order, brk)
        def one(ix): out[ix] = self.field(*(P[ix, j].astype(np.float32) for j in range(3)))
        with ThreadPoolExecutor(16) as ex: list(ex.map(one, runs))
        return out
    def grad(self, P, e=.0008):
        g = np.empty((len(P), 3), np.float32)
        for j in range(3):
            o = np.zeros(3); o[j] = e; g[:, j] = self.at(P + o) - self.at(P - o)
        return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def mesh(field, lo, hi, h, n=32, coarse=4, part=None, blocks=None, adapt=0.):
    """iso surface of field(x, y, z): only blocks the surface passes through are evaluated finely. part=(k, m):
    just evaluate every m-th block and return them, so several processes can share the work; blocks: their results"""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float); B = h * n; cells = np.ceil((hi - lo) / B).astype(int); lim = h * 4
    ax = lambda i, m, s: np.meshgrid(*[np.float32(lo[k] + i[k] * B + np.arange(m) * s) for k in range(3)], indexing='ij')
    def one(i):
        c = field(*ax(i, n // coarse + 1, h * coarse)); assert not np.isnan(c).any(), 'NaN in the field'
        if np.abs(c).min() > h * coarse * 2.2: return i, None, c.flat[0]
        return i, np.clip(field(*ax(i, n, h)), -lim, lim), 0
    if blocks is None:
        todo = list(np.ndindex(*cells)); np.random.RandomState(1).shuffle(todo); todo = [tuple(int(q) for q in i) for i in todo]
        with ThreadPoolExecutor(3 if part else 20) as ex: blocks = list(ex.map(one, todo[part[0]::part[1]] if part else todo))
        if part: return blocks
    gr = vdb.FloatGrid(lim)
    for i, d, near in blocks:
        o = tuple(int(q) * n for q in i)
        if d is None:
            if near < 0: gr.copyFromArray(np.full((n, n, n), -lim, np.float32), ijk=o)
        else: gr.copyFromArray(np.array(d, np.float32, order='C'), ijk=o)
    p, t, q = gr.convertToPolygons(0.0, adapt); return p * h + lo, t, q

def shared(script, h, tag, procs=8):
    """run `script -- blocks k n h tag` in several headless Blenders and collect their blocks"""
    import subprocess, bpy, os, pickle
    W = os.environ['WORK']; P = [subprocess.Popen([bpy.app.binary_path, '-b', '--factory-startup', '--python-exit-code', '1', '--python', script, '--', 'blocks', str(k), str(procs), str(h), tag], stdout=subprocess.PIPE, stderr=subprocess.STDOUT) for k in range(procs)]; out = []
    for k, p in enumerate(P):
        log = p.communicate()[0].decode(errors='replace'); assert p.returncode == 0, log[-3000:]
        f = f'{W}/{tag}_{k}.pkl'; out += pickle.load(open(f, 'rb')); os.remove(f)
    return out

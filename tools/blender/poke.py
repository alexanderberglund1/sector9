"""Thin places (cheeks, lips, ragged skin edges) after the mesh is reduced: the inner wall can end up outside the outer one.
unpoke(P, tri, field) moves such points back; thin(P, N, tree) says where a mesh is thin, so the reducer can keep more there."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def runs(P, f, cell=.02):
    key = np.floor((P - P.min(0)) / cell).astype(np.int64); o = np.lexsort((key[:, 0], key[:, 2], key[:, 1])); kk = key[o]; out = np.empty(len(P), np.float32)
    for ix in np.split(o, np.flatnonzero(np.any(np.diff(kk, axis=0) != 0, axis=1)) + 1): out[ix] = f(*(P[ix, j].astype(np.float32) for j in range(3)))
    return out
def vnormals(P, t): f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); n = np.stack([sum(np.bincount(t[:, i], f[:, j], len(P)) for i in range(3)) for j in range(3)], 1); return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-20)
B7 = np.array([[1, 1, 1], [1, 6, 6], [6, 1, 6], [6, 6, 1]], float); B7 /= B7.sum(1, keepdims=True)
def crossed(P, t, field, reach=.0045):
    """spots on triangles whose way out runs into another front face with solid in between: (triangle, distance)"""
    f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); a = np.linalg.norm(f, axis=1); N = f / np.maximum(a, 1e-20)[:, None]; T = BVHTree.FromPolygons(P.tolist(), t.tolist()); I, D, M = [], [], []
    for b in B7:
        S = np.einsum('i,nij->nj', b, P[t])
        for i in np.flatnonzero(a > 2e-9):
            n = Vector(N[i]); h = T.ray_cast(Vector(S[i]) + n * 2e-5, n, reach)
            if h[0] is not None and h[1].dot(n) < -.2: I.append(i); D.append(h[3]); M.append(S[i] + N[i] * h[3] * .5)
    if not I: return np.zeros(0, int), np.zeros(0), N
    k = runs(np.array(M), field) < -.0001; return np.array(I)[k], np.array(D)[k], N
def unpoke(P, t, field, rounds=2):
    P = P.copy(); log = []
    for _ in range(rounds):
        I, D, N = crossed(P, t, field); log.append(len(np.unique(I)))
        if not len(I): break
        m = np.zeros(len(P)); [np.maximum.at(m, t[I, j], D * .5 + .0003) for j in range(3)]; P += vnormals(P, t) * np.minimum(m, .002)[:, None]
    return P, log
def thickness(P, N, t, top=.006):
    """how far it is to the other side, straight through"""
    T = BVHTree.FromPolygons(P.tolist(), t.tolist()); d = np.full(len(P), top)
    for i in range(len(P)):
        n = Vector(-N[i]); h = T.ray_cast(Vector(P[i]) + n * 5e-5, n, top)
        if h[0] is not None and h[1].dot(n) > .2: d[i] = h[3]
    return d
def seen(P, N, t, n=56, far=.6):
    """can anybody outside ever see this point?"""
    r = np.random.RandomState(4).normal(size=(n, 3)); r /= np.linalg.norm(r, axis=1, keepdims=True); R = [Vector(v) for v in r]; T = BVHTree.FromPolygons(P.tolist(), t.tolist()); out = np.zeros(len(P), bool)
    for i in range(len(P)):
        nn = Vector(N[i]); o = Vector(P[i]) + nn * 1e-4
        for d in [nn] + R:
            if d.dot(nn) > .08 and T.ray_cast(o, d, far)[0] is None: out[i] = True; break
    return out

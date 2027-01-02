"""finds (and with --fix repairs) scraps of a zombie model that hang on the wrong bone: pieces off the arm that stay with the trunk
when the arm swings. python loose.py drowned [--fix]"""
import sys, os, json, struct, gzip, collections, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); kind = sys.argv[1]; F = os.path.join(ROOT, f'public/models/z_{kind}.bin')
raw = open(F, 'rb').read(); gz = raw[:2] == b'\x1f\x8b'; B = bytearray(gzip.decompress(raw) if gz else raw); L = struct.unpack('<I', B[:4])[0]; H = json.loads(B[4:4 + L]); at = 4 + L
print({k: v for k, v in H.items() if k not in ('lods',)}, H['lods'], 'gzip' if gz else 'plain', len(raw))
def col(n, k, wide):
    global at; out = np.zeros((n, k), np.int64); start = at
    for c in range(k):
        if wide: b = np.frombuffer(bytes(B[at:at + 2 * n]), np.uint8).astype(np.int64); out[:, c] = np.cumsum(b[:n] | b[n:] << 8) & 65535; at += 2 * n
        else: out[:, c] = np.cumsum(np.frombuffer(bytes(B[at:at + n]), np.uint8).astype(np.int64)) & 255; at += n
    return out, start
LODS = []
for l in H['lods']:
    n, N = l['n'], l['i']; p, _ = col(n, 3, True); col(n, 2, True); col(n, 3, False); col(n, 4, False); si, a_si = col(n, 4, False); sw, a_sw = col(n, 4, False); part, _ = col(n, 1, False)
    b = np.frombuffer(bytes(B[at:at + 4 * N]), np.uint8).astype(np.int64); d = b[:N] | b[N:2 * N] << 8 | b[2 * N:3 * N] << 16 | b[3 * N:] << 24; d = np.where(d > 2 ** 31, d - 2 ** 32, d); at += 4 * N; idx = np.zeros(N, np.int64); top = 0
    for i, q in enumerate(d): v = top - q; idx[i] = v; top = max(top, v + 1)
    LODS.append(dict(P=np.array(H['lo']) + p / 65535 * H['ext'], si=si, sw=sw, part=part[:, 0], idx=idx.reshape(-1, 3), a=(a_si, a_sw), n=n))
from scipy.spatial import cKDTree
NAMES = 'hips spine chest neck head jaw clavL uarmL farmL handL clavR uarmR farmR handR thighL shinL footL thighR shinR footR'.split(); ARM = {1: (7, 8, 9), -1: (11, 12, 13)}
def hang(P, si, sw, deg=24):
    """the model with its arms swung in to the body"""
    w = sw / np.maximum(1, sw.sum(1, keepdims=True)); Q = P.copy()
    for s, bones in ARM.items():
        k = np.where(np.isin(si, bones), w, 0).sum(1, keepdims=True); a = -s * np.radians(deg); c, n = np.cos(a), np.sin(a); d = P - np.array([s * .19, 1.44, 0]); R = np.stack([c * d[:, 0] - n * d[:, 1], n * d[:, 0] + c * d[:, 1], d[:, 2]], 1); Q += k * (R - d)
    return Q
def islands(P, T):
    key = np.unique(np.round(P * 4000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); par = np.arange(key.max() + 1)
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for a, b, c in key[T]: x, y, z = f(a), f(b), f(c); par[y] = x; par[f(z)] = f(x)
    return np.array([f(i) for i in key])
def look(l):
    P, T = l['P'], l['idx']; Q = hang(P, l['si'], l['sw']); I = islands(P, T); bad = {}
    for i, n in zip(*np.unique(I, return_counts=True)):
        if n > 400: continue
        m = I == i; o = np.where(~m)[0]; d0, k = cKDTree(P[o]).query(P[m]); d1 = cKDTree(Q[o]).query(Q[m])[0]
        if d1.min() > d0.min() + .006 and d1.min() > .008: bad[int(i)] = (int(n), P[m].mean(0).round(2).tolist(), round(float(d0.min()), 3), round(float(d1.min()), 3), m, o[k])
    E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e0 = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1); e1 = np.linalg.norm(Q[E[:, 0]] - Q[E[:, 1]], axis=1); st = (e1 > 3 * e0 + .004) & (e1 > .03)
    return bad, E[st], e1[st]
if __name__ == '__main__' and '--fix' not in sys.argv:
    for j, l in enumerate(LODS):
        bad, E, e = look(l); print('lod', j, 'verts', l['n'], 'loose islands', len(bad), 'stretched edges', len(E))
        for v in bad.values(): print('   ', v[:4], collections.Counter(NAMES[b] for b in l['si'][v[4], 0]))
        for q in np.argsort(-e)[:14]: a, b = E[q]; print('    edge', l['P'][a].round(2), l['P'][b].round(2), round(e[q], 3), NAMES[l['si'][a, 0]], NAMES[l['si'][b, 0]])
def pack():
    """the file again with the new weights, everything else byte for byte"""
    out = bytearray(B)
    for l in LODS:
        for a, start in ((l['si'], l['a'][0]), (l['sw'], l['a'][1])):
            d = a.astype(np.int64).copy(); d[1:] -= a[:-1]; b = (d & 255).astype(np.uint8).T.tobytes(); out[start:start + len(b)] = b
    return gzip.compress(bytes(out), 9, mtime=0)
if __name__ == '__main__' and '--fix' in sys.argv:
    assert gzip.decompress(pack()) == bytes(B), 'the file does not come back the same'; fixed = 0
    for l in LODS:
        P = l['P']; w = l['sw'] / 255; arm = np.where(np.isin(l['si'], sum(ARM.values(), ())), w, 0).sum(1); far = np.abs(P[:, 0]) > .25; bad = far & (P[:, 1] < 1.34) & (arm < .5); good = np.where(far & (arm > .9))[0]
        k = good[cKDTree(P[good]).query(P[bad])[1]]; l['si'][bad], l['sw'][bad] = l['si'][k], l['sw'][k]; fixed += int(bad.sum()); q = look(l); print('moved', int(bad.sum()), 'left: islands', len(q[0]), 'edges', len(q[1]))
    data = pack(); open(F, 'wb').write(data); print('written', len(raw), '->', len(data), 'bytes,', fixed, 'points')

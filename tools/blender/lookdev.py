"""Painted close-ups of a sculpt in Cycles, and the same mesh into the live window.
headless Blender: lookdev.py -- <class> <h mm> <view,...>     (helper processes: blocks|paint k n h class)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, math, time, pickle, subprocess, sdf, ghoul, livemesh, shots
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; W = os.environ['WORK']; T = time.time(); ME = os.path.abspath(__file__); PR = int(os.environ.get("PR", 10))
ROUGH = float(os.environ.get('MM', 0)) >= 2          # previews: bigger paint cells, smaller mesh blocks
def runs(P, f, cell=.045 if ROUGH else .02):
    key = np.floor((P - P.min(0)) / cell).astype(np.int64); o = np.lexsort((key[:, 0], key[:, 2], key[:, 1])); kk = key[o]; out = None
    for ix in np.split(o, np.flatnonzero(np.any(np.diff(kk, axis=0) != 0, axis=1)) + 1):
        r = f(*(P[ix, j].astype(np.float32) for j in range(3)))
        if out is None: out = np.empty((len(P),) + r.shape[1:], np.float32)
        out[ix] = r
    return out
if A[0] == 'blocks': k, n, h, c = int(A[1]), int(A[2]), float(A[3]), A[4].split('-')[0]; b = getattr(ghoul, c)(); pickle.dump(sdf.mesh(b.field, b.lo, b.hi, h, n=16 if ROUGH else 32, part=(k, n)), open(f'{W}/{A[4]}_{k}.pkl', 'wb')); sys.exit(0)
if A[0] == 'paint':
    k, c = int(A[1]), A[2]; b = getattr(ghoul, c)(); z = np.load(f'{W}/{c}_p{k}.npz'); r = b.paint(z['P'], z['N'], lambda f, P: runs(P, f)); np.savez(f'{W}/{c}_q{k}.npz', c=r[0], r=r[1], d=r[2], l=r[3], ao=r[4]); sys.exit(0)
def normals(P, F):
    n = np.zeros_like(P); f = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]])
    for i in range(4): n += np.stack([np.bincount(F[:, i], f[:, j], len(P)) for j in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-20)
c, h, views = A[0], float(A[1]) / 1000 or ghoul.K['mm'] / 1000, [v for v in A[2].split(',') if v != '-']; B = getattr(ghoul, c); P, t, q = sdf.mesh(None, B.lo, B.hi, h, n=16 if ROUGH else 32, blocks=sdf.shared(ME, h, c + '-x', PR)); P = np.asarray(P, np.float64); q = np.asarray(q)[:, ::1]; N = normals(P, q)
if np.sum(N[:, 2] * (P[:, 2] - P[:, 2].mean())) < 0: q = q[:, ::-1]; N = -N
print('VERT', len(P), round(time.time() - T, 1), 's'); livemesh.put('walker', P[:, :], q, f'{ghoul.KIND}, sculpted')
o = np.argsort(np.floor(P[:, 1] / .02) * 1e4 + P[:, 0]); parts = np.array_split(o, PR); pr = []
for k, ix in enumerate(parts): np.savez(f'{W}/{c}_p{k}.npz', P=P[ix], N=N[ix]); pr.append(subprocess.Popen([bpy.app.binary_path, '-b', '--factory-startup', '--python-exit-code', '1', '--python', ME, '--', 'paint', str(k), c], stdout=subprocess.PIPE, stderr=subprocess.STDOUT))
C = np.empty((len(P), 3), np.float32); R = np.empty(len(P), np.float32); D = R.copy(); L = np.empty(len(P), np.int32)
for k, (ix, p) in enumerate(zip(parts, pr)):
    log = p.communicate()[0].decode(errors='replace'); assert p.returncode == 0, log[-2500:]
    z = np.load(f'{W}/{c}_q{k}.npz'); C[ix], R[ix], D[ix], L[ix] = z['c'], z['r'], z['d'], z['l']; z.close(); os.remove(f'{W}/{c}_q{k}.npz'); os.remove(f'{W}/{c}_p{k}.npz')
P = P + N * D[:, None]; print('VERT painted', round(time.time() - T, 1), 's')
hs = []
if ghoul.K['hair']:
    for pts, w in ghoul.hair():
        m = len(pts); t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(t, (0, .1, 1)); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(t, u); rr = w * (1 - .8 * np.linspace(0, 1, m) ** 2)[:, None]; ring = np.concatenate([pts + rr * (u * math.cos(a) + v * math.sin(a)) for a in (0, 2.094, 4.189)]); hs.append((ring, [(i + a * m, i + 1 + a * m, i + 1 + (a + 1) % 3 * m, i + (a + 1) % 3 * m) for a in range(3) for i in range(m - 1)]))
    k = 0; hp, hf = [], []
    for p, f in hs: hp.append(p); hf += [[j + k for j in g] for g in f]; k += len(p)
    n0 = len(P); hp = np.vstack(hp); P = np.vstack([P, hp]); q = np.vstack([q, np.array(hf) + n0]); C = np.vstack([C, np.tile(np.float32([.020, .014, .010]), (len(hp), 1)) * (.5 + np.random.RandomState(1).rand(len(hp), 1))]); R = np.concatenate([R, np.full(len(hp), .28, np.float32)])
np.savez(f'{W}/{c}_hi.npz', P=P, q=q, C=C, R=R, L=np.concatenate([L, np.full(len(P) - len(L), 9)])); livemesh.put('walker', P, q, f'{ghoul.KIND}, painted', C)
# ---- pictures
if views: shots.new(); shots.mesh(P, q, C, R); shots.shoot(views, W)
print('VERT done', round(time.time() - T, 1), 's')

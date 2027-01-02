"""The dressed walker: painted body (work/Walker_hi.npz from lookdev.py) plus the finished garments, pictured in Cycles and
shown in the live window. headless Blender: compose.py -- <view,...>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, time, ghoul, shots, dress, livemesh
from concurrent.futures import ThreadPoolExecutor
W = os.environ['WORK']; T = time.time(); views = sys.argv[sys.argv.index('--') + 1].split(','); shots.new(); B = ghoul.Walker(); parts = {}; gear = B.gear if B.gear.ops and ghoul.KIND in ('riot', 'nurse', 'captain', 'lineman', 'drowned') else None
z = np.load(f'{W}/Walker_hi.npz'); parts['body'] = (z['P'], z['q'], z['C'], z['R'])
f = lambda P: B.h.at(P)
for g in ghoul.K['garments']:
    P, q, C, R, M, O, r = dress.make(g, f, gear=gear); np.savez(f'{W}/{g}_hi.npz', P=P, q=q, C=C, R=R, M=M, O=O, r=r); parts[g] = (P, q, C, R); livemesh.put('w_' + g, P, q, g, C); print('VERT', g, len(P), round(time.time() - T, 1), 's')
for g in {'shirt', 'trousers'} - set(ghoul.K['garments']):
    if os.path.exists(f'{livemesh.D}/w_{g}.npz'): os.remove(f'{livemesh.D}/w_{g}.npz')
for n in ('shirt', 'trousers', 'body'):
    if os.path.exists(f'{livemesh.D}/{n}.npz'): os.remove(f'{livemesh.D}/{n}.npz')
for n, (P, q, C, R) in parts.items(): shots.mesh(P, q, C, R, sss=.15 if n == 'body' else 0., name=n)
shots.shoot(views, W); print('VERT done', round(time.time() - T, 1), 's')

"""Sculpt one hand of a weapon and store the raw meshes. In headless Blender: hand_parts.py -- <weapon> <part>"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); import numpy as np, hands
from poses import POSES
gun, part = sys.argv[-2:]; OUT = os.environ.get('WORK') or os.path.dirname(os.path.abspath(__file__)) + '/work'; os.makedirs(OUT, exist_ok=True)
for m, v, t, q in hands.build(POSES[gun][part]): np.savez(os.path.join(OUT, f'hand_{gun}_{part}_{m}.npz'), v=np.float32(v), t=np.asarray(t), q=np.asarray(q))

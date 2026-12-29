"""Live meshes for the window the user watches (live.py): headless jobs call put(name, P, F) as often as they
like, and the window shows the newest state of every name. watch.py runs inside the window."""
import os, numpy as np
D = os.environ.get('LIVE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work', 'live'); os.makedirs(D, exist_ok=True)
def put(name, P, F=None, note='', C=None):
    """P (n, 3) game space; F (m, 3|4) with -1 for a missing fourth corner; F=None keeps the faces already shown"""
    t = f'{D}/{name}.{os.getpid()}.tmp.npz'; np.savez(t, P=np.asarray(P, np.float32), F=np.zeros((0, 4), np.int32) if F is None else np.asarray(F, np.int32), note=note, C=np.zeros((0, 3), np.float32) if C is None else np.asarray(C, np.float32))
    for _ in range(5):
        try: os.replace(t, f'{D}/{name}.npz'); return
        except OSError: import time; time.sleep(.02)

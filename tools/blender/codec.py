"""Lossless squeeze for the model files: columns as differences, one plane per byte, then gzip (read by src/weapons/modelfile.js)."""
import gzip, json, struct, numpy as np
def planes(a):
    n = a.itemsize; return b''.join(a[:, c].tobytes()[k::n] for c in range(a.shape[1]) for k in range(n))
def delta(a):
    d = a.astype(np.int64); d[1:] -= a[:-1].astype(np.int64); return d.astype(a.dtype.str.replace('i', 'u'))
def index(t):
    """how far each index lies behind the next unused one: mostly small numbers"""
    i = t.reshape(-1).astype(np.int64); top = np.maximum.accumulate(np.concatenate([[-1], i]))[:-1] + 1; return (top - i).astype(np.uint32).reshape(-1, 1)
def write(path, meshes):
    """meshes: dicts of header fields plus pos u16x3, uv u16x2, nrm i8x3, wear u8x3, idx"""
    out = []; head = []
    for m in meshes:
        out += [planes(delta(m['pos'])), planes(delta(m['uv'])), planes(delta(m['nrm'])), planes(delta(m['wear'])), planes(index(m['idx']))]
        head.append({k: v for k, v in m.items() if k not in ('pos', 'uv', 'nrm', 'wear', 'idx')})
    h = json.dumps({'v': 2, 'meshes': head}, separators=(',', ':')).encode()
    b = gzip.compress(struct.pack('<I', len(h)) + h + b''.join(out), 9, mtime=0); open(path, 'wb').write(b); return len(b)

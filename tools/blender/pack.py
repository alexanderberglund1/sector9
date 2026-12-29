"""Compact model file for the game: every (part, material) merged, positions 16-bit, the rest 8/16-bit, vertices welded.
codec.py squeezes the result; src/weapons/modelfile.js reads it."""
import bpy, numpy as np, codec
def pack(path, objs):
    groups = {}
    for o in objs:
        part = o.name.split('.')[0]; me = o.data; n = len(me.loops); me.calc_loop_triangles()
        P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
        W = np.empty(len(P) * 3, np.float32); me.attributes['_WEAR'].data.foreach_get('vector', W); W = W.reshape(-1, 3)
        lv = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', lv); N = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
        U = np.empty(n * 2, np.float32); me.uv_layers['UVMap'].data.foreach_get('uv', U); U = U.reshape(-1, 2) * (1, -1) + (0, 1)   # Blender's V is flipped against three's
        T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', T); tm = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', tm); T = T.reshape(-1, 3)
        for i, m in enumerate(me.materials):
            L = T[tm == i].ravel()
            if len(L): groups.setdefault((part, m.name), []).append(np.hstack([P[lv[L]], N[L], U[L], W[lv[L]]]))
    meshes = []
    for (part, m), arrs in groups.items():
        A = np.vstack(arrs); lo = A[:, :3].min(0); ext = float((A[:, :3].max(0) - lo).max()); uo = np.floor(A[:, 6:8].min(0))
        q = np.hstack([np.round((A[:, :3] - lo) / ext * 65535), np.round(A[:, 3:6] * 127), np.round((A[:, 6:8] - uo) * 2048), np.round(np.clip(A[:, 8:], 0, 1) * 255)]).astype(np.int32)
        u, idx = np.unique(q, axis=0, return_inverse=True); idx = idx.reshape(-1); order = np.full(len(u), -1); first = np.unique(idx, return_index=True)[1]; order[np.argsort(first)] = np.arange(len(u)); inv = np.argsort(order)
        u = u[inv]; idx = order[idx]; t = idx.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        assert u[:, 6:8].max() < 65536
        meshes.append(dict(part=part, mat=m, n=len(u), i=t.size, lo=[round(float(x), 7) for x in lo], ext=round(ext, 7), uo=[float(x) for x in uo],
            pos=u[:, :3].astype(np.uint16), nrm=u[:, 3:6].astype(np.int8), uv=u[:, 6:8].astype(np.uint16), wear=u[:, 8:11].astype(np.uint8), idx=t))
    return codec.write(path, meshes), sum(x['i'] // 3 for x in meshes), len(meshes)

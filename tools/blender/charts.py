"""Cuts a triangle mesh into large, gently curved pieces for the texture atlas. Pieces grow outward from seeds over
neighbouring faces, cheapest first (turning away from the piece's mean direction costs, distance costs a little)."""
import numpy as np, heapq

def charts(P, tri, seeds=(), limit=.18, size=.16, rounds=5, small=10):
    """P points, tri (n,3). seeds: [(point, limit, size)] fixed first pieces. Returns a piece number per triangle."""
    n = len(tri); a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; N = np.cross(b - a, c - a); ar = np.linalg.norm(N, axis=1); N = N / np.maximum(ar, 1e-14)[:, None]; cen = (a + b + c) / 3; ar = ar / 2 + 1e-12
    e = np.sort(np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1).astype(np.int64); f = np.tile(np.arange(n), 3); key = e[:, 0] * (len(P) + 1) + e[:, 1]; o = np.argsort(key, kind='stable'); same = np.flatnonzero(key[o][1:] == key[o][:-1]); A, B = f[o[same]], f[o[same + 1]]
    nb = [[] for _ in range(n)]
    for i, j in zip(A.tolist(), B.tolist()): nb[i].append(j); nb[j].append(i)
    # directions smoothed over the neighbourhood, so a crease or a bump does not end a piece
    S = N * ar[:, None]
    for _ in range(4): T = S.copy(); np.add.at(T, A, S[B]); np.add.at(T, B, S[A]); S = T * .5
    S /= np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-14)
    fixed = [(int(np.argmin(((cen - np.array(p)) ** 2).sum(1))), l, s) for p, l, s in seeds]; start = [(i, S[i].copy(), l, s) for i, l, s in fixed]
    for rd in range(rounds):
        lab = np.full(n, -1); cost = np.full(n, np.inf); heap = []; C = []
        def seed(i, d, l, s): C.append((d, cen[i], l, s)); heapq.heappush(heap, (0., i, len(C) - 1))
        def grow():
            while heap:
                t, i, k = heapq.heappop(heap)
                if lab[i] >= 0: continue
                lab[i] = k; d, c0, l, s = C[k]
                for j in nb[i]:
                    if lab[j] >= 0: continue
                    dot = float(S[j] @ d)
                    if dot < l or float(N[j] @ d) < l - .35: continue
                    v = max(t, (1 - dot) + float(np.sqrt(((cen[j] - c0) ** 2).sum())) / s * .5)
                    if v < cost[j]: cost[j] = v; heapq.heappush(heap, (v, j, k))
        for i, d, l, s in start: seed(i, d, l, s)
        grow(); order = np.argsort(-ar)
        for i in order:
            if lab[i] < 0: seed(i, S[i], limit, size); grow()
        k = len(C); M = np.stack([np.bincount(lab, S[:, j] * ar, k) for j in range(3)], 1); M /= np.maximum(np.linalg.norm(M, axis=1, keepdims=True), 1e-14); W = np.bincount(lab, ar, k); G = np.stack([np.bincount(lab, cen[:, j] * ar, k) for j in range(3)], 1) / W[:, None]
        if rd == rounds - 1: break
        start = start[:len(fixed)]; cnt = np.bincount(lab, minlength=k)
        for c in np.argsort(-W):
            if c < len(fixed) or cnt[c] < small * 2: continue
            m = np.flatnonzero(lab == c); start.append((int(m[np.argmin(((cen[m] - G[c]) ** 2).sum(1) + .02 * (1 - S[m] @ M[c]))]), M[c], limit, size))
    # crumbs join the neighbour they share most edge with
    for _ in range(12):
        cnt = np.bincount(lab, minlength=lab.max() + 1); m = lab[A] != lab[B]; x = np.concatenate([lab[A][m], lab[B][m]]); y = np.concatenate([lab[B][m], lab[A][m]]); s = cnt[x] < small
        if not s.any(): break
        kk, ct = np.unique(x[s] * 1000003 + y[s], return_counts=True); X, Y = kk // 1000003, kk % 1000003; ct = ct + .001 * cnt[Y]; o = np.lexsort((ct, X)); X, Y = X[o], Y[o]; last = np.append(X[1:] != X[:-1], True); go = np.arange(len(cnt))
        for p, q in zip(X[last], Y[last]):
            if go[q] == q and cnt[p] <= cnt[q]: go[p] = q
        new = go[lab]
        if (new == lab).all(): break
        lab = new
    return np.unique(lab, return_inverse=True)[1], (A, B)

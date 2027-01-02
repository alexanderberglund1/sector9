"""Turns the sculpted, dressed zombie into the game model: low-poly with four LODs, one texture atlas (colour, normal,
AO/roughness/recolour mask) baked from the sculpt in Cycles, skinned to the game skeleton.
headless Blender: gamebody.py -- <name> <texture size>  ->  public/models/z_<name>.bin, z_<name>_c.webp, _n.webp, _o.webp"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np, math, time, json, gzip, struct, ghoul, livemesh, kinds
from kinds import K, KIND
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from sdf import sstep
import codec, poke
from charts import charts
V_ = lambda *a: np.array(a, float)
A = sys.argv[sys.argv.index('--') + 1:]; NAME, TS = A[0], int(A[1]); W = os.environ['WORK']; OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models')); T0 = time.time()
say = lambda *a: print('VERT', *a, round(time.time() - T0, 1), 's', flush=True)
BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'clavL', 'uarmL', 'farmL', 'handL', 'clavR', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']     # body.js
BUDGET = K['budget']; GAR = K['garments']; WK = KIND == 'walker'; HX = K['head'][0] - .005; HZ = -9 if WK else ghoul.Head.lo[2] + .004; LODS = (1, .46, .18, .070); HAIR = (1, .5, .22, 0)          # share of hair ribbons kept; they are never collapsed, only thinned
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; G = ghoul.Walker()
def hands(P): L = ghoul.W0.along(P[:, 0], P[:, 1])[0]; return (np.abs(P[:, 0]) > kinds.SHX + .11) & (L > .5) & (P[:, 1] > .4)
def mk(name, P, q, attrs=()):
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', np.asarray(P, np.float32).ravel()); k = q.shape[1]; me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.astype(np.int32).ravel()); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, k, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth()
    for n, v in attrs: a = me.attributes.new(n, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.asarray(v, np.float32).ravel())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def cut(P, q, keep, *more): m = keep[q].all(1); u = np.zeros(len(P), bool); u[q[m].ravel()] = True; i = np.cumsum(u) - 1; return (P[u], i[q[m]]) + tuple(a[u] for a in more)
co = lambda me: (lambda b: (me.vertices.foreach_get('co', b), b.reshape(-1, 3))[1])(np.empty(len(me.vertices) * 3, np.float32))
# ---- the sculpt: body below the collar, the finer head above it, clothes
b, h = np.load(f'{W}/Walker_hi.npz'), np.load(f'{W}/WalkerHead_hi.npz'); hi = {}; pack = lambda C, R, M: [('col', np.hstack([C, np.ones((len(C), 1))])), ('orm', np.stack([R * 0, R, M, R * 0 + 1], 1))]
bs, hs = b['L'] < 9, h['L'] < 9; inh = lambda P, y, e=0: (P[:, 1] > y) & (np.abs(P[:, 0]) < HX + e) & (P[:, 2] > HZ - e)
pale = lambda C, L: ((L == 0) * np.clip(1.9 - C[:, 0] / np.maximum(C[:, 1], 1e-4) * .55, 0, 1)).astype(np.float32)          # where the game may tint the skin: not on blood, bone or flesh
P, q, C, R, La = cut(b['P'], b['q'], bs & ~inh(b['P'], 1.5035), b['C'], b['R'], b['L']); hi['body'] = [mk('hb', P, q, pack(C, R, pale(C, La)))]
P2, q2, C2, R2, La = cut(h['P'], h['q'], hs & inh(h['P'], 1.5025, .0005), h['C'], h['R'], h['L']); hi['body'].append(mk('hh', P2, q2, pack(C2, R2, pale(C2, La))))
for g in GAR: z = np.load(f'{W}/{g}_hi.npz'); hi[g] = [mk('h_' + g, z['P'], z['q'], pack(z['C'], z['R'], z['M']))]
say('sculpt loaded')
# ---- low poly: one collapse per piece, with the face and hands kept dense
def decimate(o, tris, dens=None):
    o.vertex_groups.clear()
    if dens is not None:
        vg = o.vertex_groups.new(name='d'); lv = np.round(np.clip(dens, 0, 1) * 10).astype(int)
        for k in range(11): i = np.flatnonzero(lv == k); i.size and vg.add(i.tolist(), k / 10, 'REPLACE')
    n = sum(len(p.vertices) - 2 for p in o.data.polygons) if len(o.data.polygons) < 200000 else len(o.data.loops) - 2 * len(o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / n)
    if dens is not None: m.vertex_group = 'd'; m.invert_vertex_group = True; m.vertex_group_factor = 1.
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); old = o.data; o.modifiers.clear(); o.vertex_groups.clear(); o.data = me; o.vertex_groups.clear(); bpy.data.meshes.remove(old); return o
GEAR = KIND in ('riot', 'captain', 'lineman', 'drowned')
def kit(P): return (G.gear.at(np.asarray(P, np.float32)) < .004) if GEAR else np.zeros(len(P), bool)      # hard, flat armour needs few triangles; the face needs them
low = {}; whole = b['P'][bs] if False else None
Pw, qw = cut(b['P'], b['q'], bs); lo = mk('body', Pw, qw)
decimate(lo, 260000); bpy.data.libraries.write(f'{W}/{NAME}_mid.blend', {lo}); os.environ.get('MID') and sys.exit(0); 
def tris(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); t = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', t); return t.reshape(-1, 3)
def drop(o, dead):          # faces whose every corner is dead
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(dead[v.index] for v in f.verts)], context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(o.data); bm.free(); o.data.update()
t_ = tris(lo); Pw = co(lo.data).astype(float); drop(lo, ~poke.seen(Pw, poke.vnormals(Pw, t_), t_)); say('inner walls dropped:', len(t_) - len(lo.data.polygons), 'of', len(t_))
t_ = tris(lo); Pw = co(lo.data).astype(float); N_ = poke.vnormals(Pw, t_); th = poke.thickness(Pw, N_, t_); Pw += N_ * (np.clip(.0030 - th, 0, .0016) / 2 * ~hands(Pw))[:, None]; lo.data.vertices.foreach_set('co', Pw.astype(np.float32).ravel()); lo.data.update(); say('thin places thickened:', int((th < .003).sum())); Pw = Pw.astype(np.float32); hand = hands(Pw); face = sstep(1.50, 1.56, Pw[:, 1]) * (.70 + .30 * sstep(-.02, .05, Pw[:, 2])) * sstep(.16, .12, np.abs(Pw[:, 0])); flank = np.exp(-(((Pw[:, 0] + .10) / .06) ** 2 + ((Pw[:, 1] - 1.25) / .09) ** 2 + ((Pw[:, 2] - .05) / .07) ** 2)) if WK else 0 * face if KIND in ('nurse', 'captain') else np.exp(-(np.maximum(G.d.at(Pw.astype(np.float32)), 0) / .010) ** 2); low['body'] = decimate(lo, BUDGET['body'] * 1.55, np.maximum.reduce([.5 + 0 * face, .5 + .4 * face, hand * .8, .5 + .3 * flank, .5 + .35 * (th < .0035) * (Pw[:, 1] > 1.5)]) - .22 * kit(Pw) * (1 + face)); say('body reduced to', len(low['body'].data.polygons))
def tidy(f, P, r):                                                                      # no loose scraps, and frays smoothed: they live in the texture
    from collections import deque
    lab = np.arange(len(P)); e = np.vstack([f[:, [i, (i + 1) % 4]] for i in range(4)])
    while True:
        m = np.minimum(lab[e[:, 0]], lab[e[:, 1]]); new = lab.copy(); np.minimum.at(new, e[:, 0], m); np.minimum.at(new, e[:, 1], m); new = new[new]; new = new[new]
        if (new == lab).all(): break
        lab = new
    c = np.bincount(lab); keep = lab == c.argmax(); P, f, r = cut(P, f, keep, r); e = np.unique(np.sort(np.vstack([f[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); dg = np.bincount(e.ravel(), minlength=len(P))[:, None]
    for i in range(16):
        S = np.stack([np.bincount(e[:, 0], P[e[:, 1], j], len(P)) + np.bincount(e[:, 1], P[e[:, 0], j], len(P)) for j in range(3)], 1) / dg; P = P + (S - P) * (.6 if i % 2 == 0 else -.5)
    return f, P, r
for g in GAR:
    z = np.load(f'{W}/{g}_hi.npz'); n = len(z['P']) // 2; f = z['q']; f = f[(f < n).all(1)]; k = np.zeros(len(z['P']), bool); k[:n] = True; P, f, r = cut(z['P'], f, k, z['r']); f, P, r = tidy(f, P, r); o = mk(g, P, f); low[g] = decimate(o, BUDGET[g], .30 + .35 * sstep(.05, .5, r)); say(g, 'reduced to', len(low[g].data.polygons))
say('clothes reduced')
# ---- throw away skin nobody can see under the clothes
off = {g: sum(len(low[o].data.vertices) for o in GAR[:j]) for j, g in enumerate(GAR)}; tree = BVHTree.FromPolygons([v for g in GAR for v in map(Vector, co(low[g].data))], [[i + off[g] for i in p.vertices] for g in GAR for p in low[g].data.polygons])
me = low['body'].data; r = np.random.RandomState(2); dirs = r.normal(size=(56, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True); hid = np.zeros(len(me.vertices), bool)
for i, v in enumerate(me.vertices):
    if v.co.y > 1.50: continue
    n = np.array(v.normal); s = 0; t = 0
    for d in dirs:
        if d @ n < .12: continue
        t += 1; s += tree.ray_cast(v.co + v.normal * .0004, Vector(d), .40)[0] is not None
    hid[i] = t and s >= t - 1
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); kill = [f for f in bm.faces if all(hid[v.index] for v in f.verts)]; bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free(); say('hidden faces removed:', len(kill), 'left', len(me.polygons))
if len(me.polygons) > BUDGET['body'] * 1.08: Pw = co(me); hand = hands(Pw); decimate(low['body'], BUDGET['body'], np.maximum(.5 + .4 * sstep(1.50, 1.56, Pw[:, 1]), hand * .8) - .22 * kit(Pw) * (1 + sstep(1.50, 1.56, Pw[:, 1])))
t_ = tris(low['body']); Pu, lg = poke.unpoke(co(low['body'].data).astype(float), t_, G.field); low['body'].data.vertices.foreach_set('co', Pu.astype(np.float32).ravel()); low['body'].data.update(); say('walls crossing:', lg)
# ---- hair: flat ribbons, each a few real strands wide
r = np.random.RandomState(5); hp, hf, st = [], [], ghoul.hair(); r.shuffle(st); k = 0
NS = min(len(st), 340 if K['hair'] and 'long' in K['hair'] else 210); WD = 4.2 if WK else max(2., 1.5 * len(st) / max(NS, 1))
for pts, w in st[:NS]:
    p = pts[[0, 2, 4, 6, 8, 11]] if len(pts) == 12 else pts[[0, 3, 6, 10, 14, 17]]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); s = np.cross(t, p - np.array([0, 1.70, -.01])); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); ww = (w * WD * np.array([1, 1.15, 1.1, .9, .6, .15]))[:, None]; hp += [p - s * ww, p + s * ww]; hf += [[k + i, k + i + 1, k + 7 + i, k + 6 + i] for i in range(5)]; k += 12
if NS: low['hair'] = mk('hair', np.vstack(hp), np.array(hf))
say('hair', len(hf) * 2, 'tris')
# ---- one atlas: the face gets twice the texels
PART = {'body': 0, 'shirt': 1, 'trousers': 2, 'hair': 3}
for g, o in low.items():
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); a = o.data.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', np.full(len(o.data.polygons), PART[g], np.int32)); a = o.data.attributes.new('tone', 'FLOAT', 'POINT'); a.data.foreach_set('value', r.rand(len(o.data.vertices)).astype(np.float32))
SEEDS = {'body': [((0, 1.66, .10), -.05, .5), ((0, 1.70, -.11), -.05, .5), ((0, 1.32, .12), .0, .4), ((0, 1.30, -.12), .0, .4)], 'shirt': [((0, 1.25, .14), .0, .5), ((0, 1.25, -.14), .0, .5)], 'trousers': [((.1, .6, .10), .0, .6), ((-.1, .6, .10), .0, .6), ((.1, .6, -.10), .0, .6), ((-.1, .6, -.10), .0, .6)]}
for g, o in low.items():
    me = o.data
    if not me.uv_layers: me.uv_layers.new(name='uv')
    if g == 'hair': continue
    tri = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', tri); tri = tri.reshape(-1, 3); lab, (fa, fb) = charts(co(me).astype(float), tri, SEEDS[g]); ce = tri[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); ev = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ev); ev = np.sort(ev.reshape(-1, 2), 1).astype(np.int64); ek = ev[:, 0] * len(me.vertices) + ev[:, 1]; ks = np.sort(ce, 1).astype(np.int64); ks = ks[:, 0] * len(me.vertices) + ks[:, 1]; so = np.argsort(ek); ei = so[np.searchsorted(ek[so], ks)]; fl = np.repeat(lab, 3); mn = np.full(len(ek), 1 << 30); mx = np.full(len(ek), -1); np.minimum.at(mn, ei, fl); np.maximum.at(mx, ei, fl); me.edges.foreach_set('use_seam', mn != mx); say(g, lab.max() + 1, 'charts')
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=.001); bpy.ops.object.mode_set(mode='OBJECT')
if NS: me = low['hair'].data; me.uv_layers[0].data.foreach_set('uv', np.random.RandomState(1).rand(len(me.loops) * 2).astype(np.float32))
if NS: bpy.ops.object.select_all(action='DESELECT'); low['hair'].select_set(True); bpy.context.view_layer.objects.active = low['hair']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(); bpy.ops.object.mode_set(mode='OBJECT')
for o in low.values(): o.select_set(True)
bpy.context.view_layer.objects.active = low['body']
for g, o in low.items():
    me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2); lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); tri = lv.reshape(-1, 3); P = co(me)
    # islands: connected through shared (vertex, uv)
    key = np.round(np.hstack([lv[:, None].astype(np.float64), uv.reshape(-1, 2) * 1e5])).astype(np.int64); _, vid = np.unique(key, axis=0, return_inverse=True); vid = vid.reshape(-1, 3); lab = np.arange(vid.max() + 1)
    while True:
        m = lab[vid].min(1); new = lab.copy(); np.minimum.at(new, vid.ravel(), np.repeat(m, 3)); new = new[new]
        if (new == lab).all(): break
        lab = new
    isl = lab[vid[:, 0]]; cen = P[tri].mean(1); dens = np.ones(len(tri))
    if g == 'body': dens = np.where((cen[:, 1] > 1.53) & (np.abs(cen[:, 0]) < .105) & ((not GEAR) | (np.linalg.norm(cen - np.array([0, 1.69, .01]), axis=1) < .118)), np.where(cen[:, 2] > .02, 3.3, 1.9), np.where(hands(cen), 1.45, 1.05))
    if g == 'hair': dens[:] = .12
    u, iv = np.unique(isl, return_inverse=True); s = np.bincount(iv, dens) / np.bincount(iv); bad = 0; T3 = P[tri]; NN = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); ln = lambda X: np.linalg.norm(X - np.roll(X, -1, 1), axis=2)
    for k in range(len(u)):                                                              # true size (metres) times the wanted density; hopeless pieces are projected flat
        m = np.flatnonzero(iv == k); U = uv[m]; L3, L2 = ln(T3[m]), ln(U); f = L3.sum() / max(L2.sum(), 1e-12); st = L2 * f / np.maximum(L3, 1e-7)
        if not np.isfinite(f) or (st * L3).sum() == 0 or np.sqrt(((st - 1) ** 2 * L3).sum() / L3.sum()) > .45:
            n_ = NN[m].sum(0); n_ = n_ / max(np.linalg.norm(n_), 1e-14) if np.linalg.norm(n_) > 1e-12 else np.array([0, 0, 1.]); t_ = np.cross(n_, [0, 1, 0] if abs(n_[1]) < .9 else [1, 0, 0]); t_ /= np.linalg.norm(t_); U = np.stack([T3[m] @ t_, T3[m] @ np.cross(n_, t_)], 2); f = 1.; bad += 1
        uv[m] = (U - U.reshape(-1, 2).mean(0)) * f * s[k]
    me.uv_layers[0].data.foreach_set('uv', uv.astype(np.float32).ravel()); say(g, len(tri), 'tris', len(u), 'islands', bad, 'projected flat')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=2.5 / TS, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); say('packed')
# ---- bake
sc.render.engine = 'CYCLES'; pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'OPTIX'; pf.get_devices()
for d in pf.devices: d.use = d.type == 'OPTIX'
sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False; img = {k: bpy.data.images.new(k, TS, TS, alpha=False, float_buffer=True) for k in ('col', 'orm', 'nrm', 'ao')}
def fill(i, v): a = np.empty(TS * TS * 4, np.float32); a.reshape(-1, 4)[:] = (*v, 1); i.pixels.foreach_set(a)
fill(img['nrm'], (.5, .5, 1)); fill(img['ao'], (1, 1, 1)); fill(img['col'], (.05, .03, .025)); fill(img['orm'], (0, .7, 0))
for i in img.values(): i.colorspace_settings.name = 'Non-Color'
hm = bpy.data.materials.new('hi'); hm.use_nodes = True; nt = hm.node_tree; at = nt.nodes.new('ShaderNodeAttribute'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(at.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
lm = bpy.data.materials.new('low'); lm.use_nodes = True; tn = lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active = tn
for l in hi.values():
    for o in l: o.data.materials.append(hm)
for o in low.values(): o.data.materials.append(lm)
bk = sc.render.bake; bk.use_selected_to_active = True; bk.margin = 6; bk.margin_type = 'EXTEND'; bk.use_clear = False
def bake(g, kind, im, attr=None, samples=1, ext=.006, dist=.014):
    if attr: at.attribute_name = attr
    tn.image = img[im]; sc.cycles.samples = samples; bk.cage_extrusion = ext; bk.max_ray_distance = dist; bpy.ops.object.select_all(action='DESELECT')
    for o in hi[g]: o.select_set(True)
    low[g].select_set(True); bpy.context.view_layer.objects.active = low[g]; bpy.ops.object.bake(type=kind)
for o in low.values(): o.hide_render = True
for g in ('body', *GAR):
    low[g].hide_render = False
    for n, l in hi.items():
        for o in l: o.hide_render = n != g
    e = ((.009, .022) if GEAR else (.005, .013)) if g == 'body' else (.004, .009); bake(g, 'EMIT', 'col', 'col', ext=e[0], dist=e[1]); bake(g, 'EMIT', 'orm', 'orm', ext=e[0], dist=e[1]); bake(g, 'NORMAL', 'nrm', samples=4, ext=e[0], dist=e[1]); low[g].hide_render = True
say('colour and normals baked')
for l in hi.values():
    for o in l: o.hide_render = False
w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .22
for g in ('body', *GAR): low[g].hide_render = False; e = ((.009, .022) if GEAR else (.005, .013)) if g == 'body' else (.004, .009); bake(g, 'AO', 'ao', samples=48, ext=e[0], dist=e[1]); low[g].hide_render = True
say('occlusion baked')
px = {}
for k, i in img.items(): a = np.empty(TS * TS * 4, np.float32); i.pixels.foreach_get(a); px[k] = a.reshape(TS, TS, 4)
def paint_hair():
    me = low['hair'].data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = (uv.reshape(-1, 3, 2) * TS); lo_, hi_ = np.floor(uv.min(1)).astype(int) - 3, np.ceil(uv.max(1)).astype(int) + 3; rr = np.random.RandomState(8)
    for (a, b_), (c, d) in zip(np.clip(lo_, 0, TS), np.clip(hi_, 0, TS)): px['col'][b_:d, a:c, :3] = np.float32([.021, .015, .011]) * (.55 + .9 * rr.rand()); px['orm'][b_:d, a:c, 1] = .34; px['nrm'][b_:d, a:c, :3] = (.5, .5, 1); px['ao'][b_:d, a:c, :3] = .8
if NS: paint_hair()
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def save(name, a, quality):
    i = bpy.data.images.new(name, TS, TS, alpha=False); i.colorspace_settings.name = 'Non-Color'; o = np.ones((TS, TS, 4), np.float32); o[..., :3] = np.clip(a, 0, 1); i.pixels.foreach_set(o.ravel()); i.file_format = 'WEBP'; p = f'{OUT}/z_{NAME}_{name}.webp'; i.save(filepath=p, quality=quality); return os.path.getsize(p)
s1 = save('c', srgb(px['col'][..., :3]), 90); s2 = save('n', px['nrm'][..., :3], 94); s3 = save('o', np.stack([px['ao'][..., 0], px['orm'][..., 1], px['orm'][..., 2]], -1), 88); say('textures', s1 // 1024, s2 // 1024, s3 // 1024, 'KB')
# ---- skin weights: how close each point is to the shapes that make up each bone; teeth and eye are rigid
ops = {}
for op, s, k, bn in G.h.ops + ([] if WK else G.fx.ops + G.b.ops):
    if op == 'add' and bn in BONES: ops.setdefault(bn, []).append(s)
go = [(BONES.index(bn), s) for op, s, k, bn in G.gear.ops if op == 'add' and bn in BONES]; gv = np.vstack([b['P'][b['L'] == 5], h['P'][h['L'] == 5]])[::7] if go else []
kd = __import__('mathutils').kdtree.KDTree; n0 = len(h['P'][hs]); hv = h['P'][hs]; hl = h['L'][hs]; near = kd(len(hv[::3]))
for i, p in enumerate(hv[::3]): near.insert(p, i)
near.balance(); hl3 = hl[::3]; gk = kd(max(1, len(gv)))
for i, p in enumerate(gv): gk.insert(p, i)
gk.balance(); ch = V_(0, 1.565, .085); DJ = 0. if WK else float((ghoul.J(ch) - (ghoul.J0 @ (ch - ghoul.JO) + ghoul.JO))[1])
def weights(P, part):
    x, y, z = P.T.astype(np.float32); d = np.stack([np.minimum.reduce([s.f(x, y, z) for s in ops[bn]]) if bn in ops else np.full(len(P), 9.) for bn in BONES], 1); lift = np.where(part[:, None] > 0, d.min(1, keepdims=True), 0); w = np.exp(-np.maximum(d - np.maximum(lift, 0), 0) / np.where(part > 0, .030, .020)[:, None])
    for s, o in (('L', 'R'), ('R', 'L')): w[:, BONES.index('thigh' + s)] *= sstep(-.02, .03, x * (1 if s == 'L' else -1)); 
    iH, iJ = BONES.index('head'), BONES.index('jaw'); w[:, iJ] *= sstep(1.530 + DJ, 1.565 + DJ * .6, y) * sstep(-.03, .02, z); w[:, iH] *= sstep(1.49, 1.58, y); w[:, BONES.index('neck')] *= sstep(1.38, 1.47, y) * sstep(.16, .08, np.abs(x))
    T_ = np.flatnonzero((part == 0) & (y > 1.54 + DJ) & (z > 0)); lt = np.zeros(len(P), bool); lt[T_] = ghoul.lowtooth(P[T_]) if len(T_) else False
    for i in T_:
        c, j, dd = near.find(P[i]); l = hl3[j]
        if l in (3, 4) and dd < .003: w[i] = 0; w[i, iJ if l == 3 and (y[i] < 1.609 - .10 * (.0995 - z[i]) if WK else lt[i]) else iH] = 1
    if go:                                                                              # hard gear rides on one bone
        gi = np.array([i for i in np.flatnonzero(part == 0) if gk.find(P[i])[2] < .004], int); gd = np.stack([s.f(x[gi], y[gi], z[gi]) for _, s in go], 1); w[gi] = 0; w[gi, np.array([bi for bi, _ in go])[gd.argmin(1)]] = 1
    if KIND == 'crawler':                                                               # the torn-out spine and guts drag along with the stumps
        t_ = (sstep(.97, .87, y) * sstep(.085, .060, np.abs(x)) * (part == 0))[:, None]; g_ = np.zeros_like(w); g_[:, BONES.index('thighL')] = g_[:, BONES.index('thighR')] = 1; w = w / np.maximum(w.sum(1, keepdims=True), 1e-9) * (1 - t_) + g_ * .5 * t_
    if kinds.GOWN:                                                                      # the gown's skirt spans both legs
        t_ = (sstep(.96, .82, y) * (part == 1))[:, None]; l_ = sstep(-.11, .11, x) * .85; g_ = np.zeros_like(w); g_[:, BONES.index('thighL')] = l_; g_[:, BONES.index('thighR')] = .85 - l_; g_[:, BONES.index('hips')] = .15; w = w / np.maximum(w.sum(1, keepdims=True), 1e-9) * (1 - t_) + g_ * t_
    hr = part == 3; w[hr] = 0; t_ = 0 if WK else sstep(1.56, 1.44, y[hr]) * .7; w[hr, iH] = 1 - t_; w[hr, BONES.index('chest')] = t_; i = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, i, 1); v[v < .02 * v[:, :1]] = 0; v /= v.sum(1, keepdims=True); q = np.floor(v * 255).astype(int); q[:, 0] += 255 - q.sum(1); return i.astype(np.uint8), q.astype(np.uint8)
# ---- LODs from the unwrapped mesh, then the file
bpy.ops.object.select_all(action='DESELECT')
for o in low.values(): o.hide_render = False; o.select_set(True)
bpy.context.view_layer.objects.active = low['body']; bpy.ops.object.join(); full = low['body']; bpy.data.libraries.write(f'{W}/{NAME}_low.blend', {full}); blobs = []; head = []
HS = np.array([1, K['H'], 1], np.float32); lo3, ext = (co(full.data) * HS).min(0) - .02, 0; ext = float((co(full.data) * HS - lo3).max() + .02)          # room for points the reducer moves outward
for li, f in enumerate(LODS):
    o = full.copy(); o.data = full.data.copy(); sc.collection.objects.link(o)
    if li:                                                                               # hair apart: fewer, wider ribbons
        bm = bmesh.new(); bm.from_mesh(o.data); hl_ = bm.faces.layers.int['part']; bmesh.ops.delete(bm, geom=[f_ for f_ in bm.faces if f_[hl_] == 3], context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(o.data); bm.free(); o.data.update()
        P = co(o.data); decimate(o, (len(full.data.polygons) - NS * 10) * f, .5 + sstep(1.50, 1.56, P[:, 1]) * (.35 if li < 2 else .2) - .2 * kit(P) * (1 + sstep(1.50, 1.56, P[:, 1])))
        if HAIR[li] and NS:
            h_ = full.copy(); h_.data = full.data.copy(); sc.collection.objects.link(h_); bm = bmesh.new(); bm.from_mesh(h_.data); hl_ = bm.faces.layers.int['part']; bmesh.ops.delete(bm, geom=[f_ for f_ in bm.faces if f_[hl_] != 3], context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.verts.index_update(); bm.verts.ensure_lookup_table(); assert len(bm.verts) % 12 == 0, len(bm.verts); step = round(1 / HAIR[li])
            for i in range(0, len(bm.verts), 12):
                for j in range(6): a_, b__ = bm.verts[i + j], bm.verts[i + 6 + j]; c_ = (a_.co + b__.co) / 2; g_ = step ** .7; a_.co, b__.co = c_ + (a_.co - c_) * g_, c_ + (b__.co - c_) * g_
            bmesh.ops.delete(bm, geom=[v for i, v in enumerate(bm.verts) if (i // 12) % step], context='VERTS'); bm.to_mesh(h_.data); bm.free(); bpy.ops.object.select_all(action='DESELECT'); h_.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.calc_tangents(uvmap=me.uv_layers[0].name); n = len(me.loops); g = lambda c, k, w, t=np.float32: (lambda b: (c.foreach_get(k, b), b.reshape(-1, w))[1])(np.empty(n * w, t))
    lv = g(me.loops, 'vertex_index', 1, np.int32)[:, 0]; P = co(me); N, Tn, sg, uv = g(me.loops, 'normal', 3), g(me.loops, 'tangent', 3), g(me.loops, 'bitangent_sign', 1), g(me.uv_layers[0].data, 'uv', 2); pt = np.empty(len(me.polygons), np.int32); me.attributes['part'].data.foreach_get('value', pt); pl = np.repeat(pt, 3)
    vp = np.zeros(len(P), np.int32); vp[lv] = pl; si, sw = weights(P, vp)
    Q = np.hstack([np.round(np.clip((P[lv] * HS - lo3) / ext, 0, 1) * 65535), np.round(np.clip(uv, 0, 1) * 65535), np.round(N * 127), np.round(Tn * 127), sg * 127, si[lv], sw[lv], pl[:, None]]).astype(np.int32); u, ix = np.unique(Q, axis=0, return_inverse=True); ix = ix.ravel(); first = np.full(len(u), len(ix)); np.minimum.at(first, ix, np.arange(len(ix))); od = np.argsort(first); inv = np.argsort(od); u = u[od]; ix = inv[ix]; t = ix.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    blobs += [codec.planes(codec.delta(u[:, a:b_].astype(ty))) for a, b_, ty in ((0, 3, np.uint16), (3, 5, np.uint16), (5, 8, np.int8), (8, 12, np.int8), (12, 16, np.uint8), (16, 20, np.uint8), (20, 21, np.uint8))] + [codec.planes(codec.index(t))]; head.append({'n': len(u), 'i': int(t.size)}); say('LOD', li, len(t), 'tris', len(u), 'verts')
    if li == 0: livemesh.put('game', P + np.array([1.1, 0, 0], np.float32), lv.reshape(-1, 3), 'the game model', np.clip(px['col'][np.clip((uv[:, 1] * TS).astype(int), 0, TS - 1), np.clip((uv[:, 0] * TS).astype(int), 0, TS - 1), :3][np.unique(lv, return_index=True)[1]], 0, 1) if len(np.unique(lv)) == len(P) else None); np.savez(f'{W}/{NAME}_low.npz', P=P, lv=lv, uv=uv)
    bpy.data.objects.remove(o)
hd = json.dumps({'v': 1, 'kind': 'zombie', 'lo': [float(v) for v in lo3], 'ext': ext, 'lods': head}, separators=(',', ':')).encode(); data = gzip.compress(struct.pack('<I', len(hd)) + hd + b''.join(blobs), 9, mtime=0); open(f'{OUT}/z_{NAME}.bin', 'wb').write(data); say('file', len(data) // 1024, 'KB')

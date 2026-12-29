"""Hard-surface toolkit: filleted side profiles, real boolean cuts, two-stage bevels, and an edge mask for the game's wear shader."""
import bpy, bmesh, math, numpy as np
import common as c
from mathutils import Matrix, Vector
def fillet(pts, R=.003, seg=5):
    out = []; n = len(pts)
    for i in range(n):
        p, a, b = pts[i], pts[i - 1], pts[(i + 1) % n]; r = p[2] if len(p) > 2 else R; P, A, B = Vector(p[:2]), Vector(a[:2]), Vector(b[:2])
        if r <= 0: out.append(P); continue
        la, lb = (P - A).length, (P - B).length; t = min(r, la * .45, lb * .45); p0, p1 = P.lerp(A, t / la), P.lerp(B, t / lb)
        for k in range(seg + 1): s = k / seg; u = 1 - s; out.append(p0 * u * u + P * 2 * u * s + p1 * s * s)
    return out
def link(name, bm, m):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); me.materials.append(c.mat(m)); return ob
def prism(name, m, poly, x0, x1, axis='x'):
    """extrude a (z, y) side profile across X, or an (x, y) front profile along Z"""
    bm = bmesh.new(); f = (lambda u, v, w: (w, v, u)) if axis == 'x' else (lambda u, v, w: (u, v, w))
    A = [bm.verts.new(f(p[0], p[1], x0)) for p in poly]; B = [bm.verts.new(f(p[0], p[1], x1)) for p in poly]; n = len(poly); bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    return link(name, bm, m)
def prof(name, m, pts, w, x=0, R=.003, axis='x', z=0):
    return prism(name, m, fillet(pts, R), x - w / 2, x + w / 2, axis)
def box(name, m, w, h, d, x, y, z, rx=0, ry=0, rz=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((w, h, d, 1)); bmesh.ops.transform(bm, matrix=M, verts=bm.verts); return link(name, bm, m)
def cyl(name, m, r, L, x, y, z, axis='z', r2=None, seg=40):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=L)
    R = {'z': Matrix.Rotation(math.pi, 4, 'X'), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X')}[axis]; bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, z)) @ R, verts=bm.verts); return link(name, bm, m)
def lathe(name, m, prof_, x, y, seg=48):
    """[(r, z)...] closed profile spun round an axis along Z"""
    bm = bmesh.new(); rings = [[bm.verts.new((x + r * math.cos(t), y + r * math.sin(t), z)) for t in [i * 2 * math.pi / seg for i in range(seg)]] for r, z in prof_]
    for a, b in zip(rings, rings[1:] + rings[:1]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    return link(name, bm, m)
def loft(name, m, rings):
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0])
    for a, b in zip(V, V[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(V[0]); bm.faces.new(V[-1][::-1]); return link(name, bm, m)
def boolean(ob, cut, op='DIFFERENCE', keep=False):
    md = ob.modifiers.new('b', 'BOOLEAN'); md.operation = op; md.solver = 'EXACT'; md.object = cut; md.material_mode = 'TRANSFER'
    c.bake(ob)
    if not keep: bpy.data.objects.remove(cut)
    return ob
def bevel(ob, w, seg=3, angle=30, mark=True):
    """bevelled faces go to the EDGE slot; finish() turns them into the wear mask"""
    me = ob.data; e = next((i for i, m in enumerate(me.materials) if m and m.name == 'EDGE'), None)
    if e is None: me.materials.append(c.mat('EDGE')); e = len(me.materials) - 1
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-6); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(.6), verts=bm.verts, edges=bm.edges, delimit={'MATERIAL'}); bm.to_mesh(me); bm.free()
    md = ob.modifiers.new('v', 'BEVEL'); md.width = w; md.segments = seg; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(angle); md.use_clamp_overlap = True; md.material = e if mark else -1; md.miter_outer = 'MITER_ARC'; md.loop_slide = True
    c.bake(ob); return ob
def finish(ob, part, wear, handle=0., name=None, sharp=38):
    """EDGE faces -> wear.x on their inner vertices, then back to the neighbouring material"""
    me = ob.data; names = [m.name for m in me.materials]; e = names.index('EDGE') if 'EDGE' in names else -1
    for p in me.polygons:   # booleans can bring a second EDGE slot along
        if names[p.material_index] == 'EDGE': p.material_index = e
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table(); edge = np.zeros(len(bm.verts))
    for v in bm.verts:
        fs = v.link_faces
        if fs and all(f.material_index == e for f in fs):
            con = [ed for ed in v.link_edges if len(ed.link_faces) == 2]; s = sum(ed.calc_face_angle_signed(0) for ed in con); edge[v.index] = 1. if s > .02 else 0.
    todo = [f for f in bm.faces if f.material_index == e]
    while todo:
        nx = []
        for f in todo:
            n = [g.material_index for ed in f.edges for g in ed.link_faces if g.material_index != e and names[g.material_index] != 'cavity']
            if n: f.material_index = n[0]
            else: nx.append(f)
        if len(nx) == len(todo):
            for f in nx: f.material_index = next(i for i, q in enumerate(names) if q not in ('EDGE', 'cavity'))
            break
        todo = nx
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(sharp)); md = ob.modifiers.new('n', 'WEIGHTED_NORMAL'); md.keep_sharp = True; md.weight = 80; md2 = ob.modifiers.new('t', 'TRIANGULATE'); md2.keep_custom_normals = True; md.use_face_influence = False
    ob.name = f'{part}.{name or names[0]}'
    keep = edge; c.bake(ob); c.finish_attr(ob, wear, handle, keep if len(keep) == len(ob.data.vertices) else None); return ob

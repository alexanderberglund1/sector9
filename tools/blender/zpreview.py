"""Clay previews of a sculpt field. headless Blender: zpreview.py -- <what> <h mm> <view,...>   (WORK = output folder)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, math, time, importlib, sdf
from mathutils import Vector, Matrix
args = sys.argv[sys.argv.index('--') + 1:]; W = os.environ['WORK']; T = time.time()
import walker
VIEWS = {   # target, distance, yaw (deg, 0 = front, + = their left), pitch, lens, box lo, box hi
  'face': ((0, 1.665, .03), .62, 0, 0, 70, (-.12, 1.50, -.13), (.12, 1.84, .16)), 'face34': ((0, 1.665, .03), .62, 38, 4, 70, (-.12, 1.50, -.13), (.12, 1.84, .16)), 'side': ((0, 1.665, .0), .62, 90, 0, 70, (-.12, 1.50, -.13), (.12, 1.84, .16)),
  'mouth': ((0, 1.63, .09), .30, 12, -4, 70, (-.12, 1.50, -.13), (.12, 1.84, .16)),
  'hand': ((.455, .895, .0), .42, 100, 0, 70, (.36, .74, -.08), (.58, 1.02, .10)), 'palm': ((.455, .895, .0), .42, -80, 0, 70, (.36, .74, -.08), (.58, 1.02, .10)),
  'torso': ((0, 1.25, 0), 1.7, 20, 0, 70, (-.36, .88, -.2), (.36, 1.60, .2)), 'back': ((0, 1.25, 0), 1.7, 200, 0, 70, (-.36, .88, -.2), (.36, 1.60, .2)),
  'body': ((0, .92, 0), 4.2, 0, 0, 70, (-.58, -.01, -.2), (.58, 1.84, .2)), 'body34': ((0, .92, 0), 4.2, 40, 0, 70, (-.58, -.01, -.2), (.58, 1.84, .2)), 'bodyback': ((0, .92, 0), 4.2, 180, 0, 70, (-.58, -.01, -.2), (.58, 1.84, .2)),
  'shoe': ((.118, .06, .04), .60, 50, 18, 70, (.02, -.01, -.12), (.22, .20, .19)), 'legs': ((0, .5, 0), 2.0, 25, 0, 70, (-.24, -.01, -.2), (.24, 1.0, .2)) }
if args[0] == 'blocks':   # a helper process: evaluate a share of the blocks (sdf.shared)
    import pickle; k, n, h, tag = int(args[1]), int(args[2]), float(args[3]), args[4]; what, v = tag.split('-'); b = getattr(walker, what)(); pickle.dump(sdf.mesh(b.field, *VIEWS[v][5:7], h, part=(k, n)), open(f'{W}/{tag}_{k}.pkl', 'wb')); sys.exit(0)
what, h, views = args[:3]; h = float(h) / 1000
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def material(c, r):
    m = bpy.data.materials.new('m'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = r; return m
clay, eye, tooth = material((.36, .33, .27), .55), material((.5, .5, .42), .1), material((.5, .42, .25), .3); done = {}
for v in views.split(','):
    k = VIEWS[v][5:7]
    if k in done: continue
    P, t, q = sdf.mesh(None, *k, h, blocks=sdf.shared(os.path.abspath(__file__), h, what + '-' + v)); me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], np.asarray(t).tolist() + np.asarray(q)[:, ::1].tolist()); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('m', me); sc.collection.objects.link(o); me.materials.append(clay); done[k] = o; print(v, len(P), 'verts', round(time.time() - T, 1), 's')
def add(make, mt, M):
    make(); o = bpy.context.object; o.matrix_world = M; o.data.materials.append(mt)
    for p in o.data.polygons: p.use_smooth = True
for s in (1, -1): add(lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=walker.ER), eye, Matrix.Translation((s * walker.EYE[0], walker.EYE[1], walker.EYE[2])))
for _, _, c, hs, R in walker.teeth(): M = Matrix(R.tolist()).to_4x4() @ Matrix.Diagonal((*hs, 1)); M.translation = c; add(lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1), tooth, M)
sc.render.engine = 'BLENDER_EEVEE'; sc.view_settings.view_transform = 'AgX'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .055, .065, 1)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = .01
def look(o, eye_, tgt): z = (Vector(eye_) - Vector(tgt)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); o.matrix_world = Matrix((x, z.cross(x), z)).transposed().to_4x4(); o.matrix_world.translation = eye_
Ls = []
for e, size, c in ((1., .5, (1, .95, .88)), (.35, 1., (.7, .82, 1)), (.7, .5, (1, .85, .7))): l = bpy.data.lights.new('l', 'AREA'); l.color = c; l.size = size; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); Ls.append((o, e))
for v in views.split(','):
    tgt, dist, yaw, pit, lens, lo, hi = VIEWS[v]; y, p = math.radians(yaw), math.radians(pit); D = lambda a, b: Vector((math.sin(a) * math.cos(b), math.sin(b), math.cos(a) * math.cos(b)))
    for k, o in done.items(): o.hide_render = k != (lo, hi)
    look(cam, Vector(tgt) + D(y, p) * dist, tgt); cam.data.lens = lens; k = dist * .9
    for (o, e), (a, b) in zip(Ls, ((y - .75, .55), (y + 1.0, .1), (y + 2.6, .5))): look(o, Vector(tgt) + D(a, b) * k * 1.2, tgt); o.data.energy = e * k * k * 26; o.data.size = k * .5
    sc.render.resolution_x, sc.render.resolution_y = (700, 900) if v in ('body', 'body34', 'bodyback', 'legs') else (800, 800); sc.render.filepath = f'{W}/{what}_{v}.png'; bpy.ops.render.render(write_still=True)
print('done', round(time.time() - T, 1), 's')

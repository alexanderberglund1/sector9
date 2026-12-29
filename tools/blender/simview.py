"""clay views of draped garments: simview.py -- tag1,tag2,...  -> work/sim.png parts (front, side, back per tag)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, math
from mathutils import Vector, Matrix
W = os.environ['WORK']; tags = sys.argv[sys.argv.index('--') + 1].split(','); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(c): m = bpy.data.materials.new('m'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = .75; return m
M = [mat((.36, .30, .23)), mat((.30, .33, .38)), mat((.22, .21, .20))]
def add(f, m, dx):
    z = np.load(f); P = z['P'] + (dx, 0, 0); F = z['F'] if 'F' in z else z['q']; me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], [[int(i) for i in f if i >= 0] for f in F]); me.shade_smooth(); me.materials.append(m); o = bpy.data.objects.new('m', me); sc.collection.objects.link(o)
    if m is not M[0]: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
for i, t in enumerate(tags):
    add(f'{W}/collider.npz', M[0], i * 1.15)
    for g, m in (('shirt', M[1]), ('trousers', M[2])):
        a = t if os.path.exists(f'{W}/{g}{t}_sim.npz') else ''; add(f'{W}/{g}{a}_sim.npz', m, i * 1.15)
sc.render.engine = 'BLENDER_EEVEE'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.06, .065, .075, 1)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
def look(o, e, t): z = (Vector(e) - Vector(t)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); o.matrix_world = Matrix((x, z.cross(x), z)).transposed().to_4x4(); o.matrix_world.translation = e
suns = []
for e, c in ((3.2, (1, .95, .88)), (.7, (.7, .82, 1))): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = c; l.angle = .15; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); suns.append(o)
n = len(tags); cx = (n - 1) * .575
for v, yaw in (('f', 0), ('b', 180)):
    y = math.radians(yaw); look(cam, (cx + math.sin(y) * 6, .86, math.cos(y) * 6), (cx, .86, 0)); cam.data.ortho_scale = max(1.15 * n, 1.75)
    for o, a, p in ((suns[0], y - .9, .6), (suns[1], y + 1.1, .1)): look(o, (math.sin(a) * math.cos(p), math.sin(p), math.cos(a) * math.cos(p)), (0, 0, 0))
    sc.render.resolution_x = int(620 * max(1.15 * n, 1.75) / 1.15); sc.render.resolution_y = 900; sc.render.filepath = f'{W}/sim_{v}.png'; bpy.ops.render.render(write_still=True)

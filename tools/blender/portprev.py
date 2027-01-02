"""Contact pictures of the parts of a set, daylight, one row per picture. Used by portbox.py, portset.py and tug.py"""
import bpy, math, common as c
from mathutils import Matrix, Vector
def sheet(out, name, lay, width, depth=6, turn=.5, res=(1500, 640), default=1.6, rise=.3, back=1.0, lens=34, span=None):
    sc = bpy.context.scene; objs = [o for o in bpy.data.objects if o.type == 'MESH']; c.previews(out, [], res=res)
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    def sun(loc, e, col): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = .2; o = bpy.data.objects.new('s', l); o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    sun((-.5, .9, .7), 3, (1, .96, .9)); sun((.8, .4, .3), 1.3, (.8, .88, 1)); sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.35, .37, .40, 1); cam = sc.camera; cam.data.clip_end = 400
    for r, row in enumerate(lay):
        x = 0; pos = {}
        for p in row: w = width.get(p, default); pos[p] = x + w / 2; x += w
        for o in objs: p = o.name.split('.')[0]; o.hide_render = p not in pos; (setattr(o, 'matrix_world', Matrix.Translation((pos[p], 0, 0)) @ Matrix.Rotation(turn, 4, 'Y')) if p in pos else None)
        x = span or x; m = 0 if span else x / 2; e, t = Vector((m + x * .1, 1.2 + x * rise, x * back + 1.5)), Vector((m, 1.0, 0)); z = (e - t).normalized(); q = Vector((0, 1, 0)).cross(z).normalized(); cam.matrix_world = Matrix((q, z.cross(q), z)).transposed().to_4x4(); cam.matrix_world.translation = e; cam.data.lens = lens
        import os; sc.render.filepath = os.path.join(out, f'{name}_{r}.png'); bpy.ops.render.render(write_still=True)

"""Cycles pictures shared by lookdev.py and compose.py."""
import bpy, numpy as np, math
from mathutils import Vector, Matrix
def new(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(P, q, C, R, tone=1., sss=.15, name='m'):
    sc = bpy.context.scene; me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.astype(np.int32).ravel()); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth()
    a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([C, R[:, None]]).astype(np.float32).ravel()); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']; g = nt.nodes.new('ShaderNodeAttribute'); g.attribute_name = 'col'; nt.links.new(g.outputs['Color'], p.inputs['Base Color']); nt.links.new(g.outputs['Alpha'], p.inputs['Roughness']); p.inputs['Specular IOR Level'].default_value = .5; p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Scale'].default_value = .004; me.materials.append(m)
    return ob

def shoot(views, W, prefix='look', samples=72):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'OPTIX'; pf.get_devices()
    for d in pf.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPTIX'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.010, .013, .018, 1)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = .01
    def look(o, e, tg): z = (Vector(e) - Vector(tg)).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); o.matrix_world = Matrix((x, z.cross(x), z)).transposed().to_4x4(); o.matrix_world.translation = e
    VW = {'front': ((0, 1.650, .03), .74, 0, 0), 'l34': ((0, 1.650, .03), .74, 42, 4), 'r34': ((0, 1.650, .03), .74, -42, 4), 'side': ((0, 1.65, 0), .74, 88, 0), 'close': ((.01, 1.64, .08), .40, 24, -6), 'back': ((0, 1.65, 0), .74, 180, 5), 'bfront': ((0, .92, 0), 4.0, 0, 0), 'bl34': ((0, .92, 0), 4.0, 38, 4), 'br34': ((0, .92, 0), 4.0, -38, 4), 'bback': ((0, .92, 0), 4.0, 180, 4), 'torso': ((0, 1.22, 0), 1.75, -20, 2), 'arms': ((.36, 1.0, 0), 1.1, 60, 2)}; Ls = []
    for e, sz, col in ((9, .16, (1, .93, .82)), (5, .5, (.55, .72, 1)), (1.0, .10, (1, .97, .92))): l = bpy.data.lights.new('l', 'AREA'); l.color = col; l.size = sz; l.energy = e; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); Ls.append(o)
    for v in views:
        tg, dist, yaw, pit = VW[v]; y, pi = math.radians(yaw), math.radians(pit); D = lambda a, b: Vector((math.sin(a) * math.cos(b), math.sin(b), math.cos(a) * math.cos(b))); look(cam, Vector(tg) + D(y, pi) * dist, tg); cam.data.lens = 70
        sc.render.resolution_x = 900
        for (o, e0) in zip(Ls, (9, 5, 1.)): o.data.energy = e0 * (dist / .74) ** 2; o.data.size = .3 * dist
        for o, (aa, bb, k) in zip(Ls, ((y - .8, .75, .8), (y + 2.4, .35, .9), (y + .12, -.10, .75)) if dist < .8 else ((y - .8, .75, .8 * dist / .74), (y + 2.4, .35, .9 * dist / .74), (y + .12, -.10, .75 * dist / .74))): look(o, Vector(tg) + D(aa, bb) * k, tg)
        sc.render.resolution_x = sc.render.resolution_y = 900; sc.render.filepath = f'{W}/{prefix}_{v}.png'; bpy.ops.render.render(write_still=True)

"""Shared helpers: mesh -> object, wear attribute, box UVs, preview renders, GLB export (game space, no axis swap)."""
import bpy, bmesh, numpy as np, math, os
from mathutils import Vector, Matrix
UVK = {'wood': 9}
COL = dict(signal=((.50,.075,.010),0,.55), hardened=((.09,.085,.077),.9,.58), gunmetal=((.013,.014,.015),.85,.5), polymer=((.0085,.009,.01),0,.68), grip=((.007,.0075,.008),0,.88), steel=((.27,.28,.29),1,.33), cavity=((.0015,)*3,.3,.9), tritium=((1.,3.,1.),0,.5),
  glove=((.017,.016,.0137),0,.84), palm=((.042,.034,.024),0,.7), knuckle=((.008,)*3,0,.5), sleeve=((.023,.028,.018),0,.95), nylon=((.025,.03,.019),0,.95), brass=((.52,.32,.07),1,.3), parkerized=((.02,.021,.019),.65,.75), blued=((.0075,.009,.012),.9,.34), tan=((.147,.107,.06),0,.75), rubber=((.005,.005,.0055),0,.95), wood=((.107,.042,.016),0,.5), shell=((.25,.01,.007),.1,.5), holoGlass=((.02,.06,.055),0,.05), coat=((.01,.023,.04),.6,.08), glass=((.002,.006,.01),.5,.05), dot=((1,.03,.01),0,.5), led=((.05,.8,.1),0,.5), medshell=((.23,.245,.225),0,.72), serum=((.03,.75,.55),0,.4), EDGE=((1,0,0),0,.5))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c, me, ro = COL[n]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ro; m.use_backface_culling = False
    return m
def from_arrays(name, m, v, t, q, tris=None, smooth=2):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(x) for x in t] + [tuple(x) for x in q]); me.validate()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); me.materials.append(mat(m))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # drop hidden crumbs
    seen = set(); isl = []
    for f in bm.faces:
        if f in seen: continue
        st = [f]; seen.add(f); g = []
        while st:
            x = st.pop(); g.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y not in seen: seen.add(y); st.append(y)
        isl.append(g)
    big = max(len(g) for g in isl); bmesh.ops.delete(bm, geom=[f for g in isl if len(g) < max(60, big * .004) for f in g], context='FACES')
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    if smooth: md = ob.modifiers.new('s', 'SMOOTH'); md.factor = .5; md.iterations = smooth
    if tris:
        n = sum(len(p.vertices) - 2 for p in me.polygons)
        if n > tris: md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = tris / n
    bake(ob); return ob
def bake(ob):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); ob.modifiers.clear(); ob.data = me
def finish_attr(ob, wear=0., handle=0., edge=None):
    me = ob.data; a = me.attributes.get('_WEAR') or me.attributes.new('_WEAR', 'FLOAT_VECTOR', 'POINT'); d = np.zeros((len(me.vertices), 3), np.float32); d[:, 1] = wear; d[:, 2] = handle
    if edge is not None: d[:, 0] = edge
    a.data.foreach_set('vector', d.ravel())
    uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n = p.normal; ax, ay, az = abs(n.x), abs(n.y), abs(n.z); k = UVK.get(me.materials[p.material_index].name, 14)
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            u = (c.z, c.y) if ax >= ay and ax >= az else (c.x, c.z) if ay >= az else (c.x, c.y); uv.data[li].uv = (u[0] * k, 1 - u[1] * k)
def grain_uv(ob, yc, W, H, turns=2, k=4.5):
    """wood grain along the part: u = z, v = arc length round an ellipse (W, H(z)) centred on yc(z), a whole number of turns so it has no seam"""
    t = np.linspace(-np.pi, np.pi, 1441); me = ob.data; uv = me.uv_layers['UVMap'].data; cache = {}
    def table(H_):
        q = round(H_, 3)
        if q not in cache: s = np.cumsum(np.hypot(W * np.cos(t), q * np.sin(t))); cache[q] = (s - s[0]) / (s[-1] - s[0])
        return cache[q]
    for p in me.polygons:
        v0 = None
        for li in p.loop_indices:
            x, y, z = me.vertices[me.loops[li].vertex_index].co; h_ = H(z); v = float(np.interp(math.atan2(x / W, (y - yc(z)) / h_), t, table(h_))) * turns
            if v0 is None: v0 = v
            v += turns * round((v0 - v) / turns); uv[li].uv = (z * k, 1 - v)
def tris(): return {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'}
def export(path, objs=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs or [o for o in bpy.data.objects if o.type == 'MESH']: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_yup=False, export_apply=False, export_attributes=True, export_materials='EXPORT', export_animations=False, export_normals=True, export_texcoords=True, export_tangents=False)
def previews(out, shots, res=(960, 720), exposure=0.):
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in sc.render.bl_rna.properties['engine'].enum_items] else 'CYCLES'
    sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.exposure = exposure
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.055, .06, .07, 1)
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    for loc, e, s, c in [((.5, .7, .3), 9, .35, (1, .95, .88)), ((-.7, .3, .1), 4, .5, (.75, .85, 1)), ((.1, .4, -.9), 6, .3, (1, .8, .6))]:
        l = bpy.data.lights.new('k', 'AREA'); l.energy = e; l.size = s; l.color = c; o = bpy.data.objects.new('k', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = .01
    for name, eye, tgt, lens in shots:
        eye, tgt = Vector(eye), Vector(tgt); z = (eye - tgt).normalized(); x = Vector((0, 1, 0)).cross(z).normalized(); y = z.cross(x)
        cam.matrix_world = Matrix((x, y, z)).transposed().to_4x4(); cam.matrix_world.translation = eye; cam.data.lens = lens
        sc.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)

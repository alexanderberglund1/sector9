# runs inside the live window: polls work/live for meshes and keeps them on screen
import bpy, os, math, numpy as np
D = os.path.join(r'@WORK@', 'live'); os.makedirs(D, exist_ok=True); seen = {}
COL = {'body': (.36, .30, .23), 'shirt': (.16, .20, .27), 'trousers': (.10, .10, .11), 'walker': (.42, .38, .31)}
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
root = bpy.data.objects.new('game_space', None); root.rotation_euler = (math.pi / 2, 0, 0); bpy.context.scene.collection.objects.link(root)
def mat(n):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True; p = m.node_tree.nodes.get('Principled BSDF'); c = COL.get(n.split('_')[0], (.4, .37, .3)); p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = .7; m.diffuse_color = (*c, 1); return m
def poll():
    try:
        for f in sorted(os.listdir(D)):
            if not f.endswith('.npz') or f.endswith('.tmp.npz'): continue
            p = os.path.join(D, f); t = os.path.getmtime(p); n = f[:-4]
            if seen.get(n) == t: continue
            with np.load(p) as z: P, F, note = z['P'], z['F'], str(z['note']); C = z['C'] if 'C' in z else ()
            seen[n] = t; o = bpy.data.objects.get(n)
            if o and len(o.data.vertices) == len(P) and len(F) in (0, len(o.data.polygons)) and not len(C): o.data.vertices.foreach_set('co', P.ravel()); o.data.update()
            elif len(F):
                me = bpy.data.meshes.new(n)
                if F.shape[1] == 3: F = np.hstack([F, np.full((len(F), 1), -1)])
                q = F[:, 3] >= 0; cnt = np.where(q, 4, 3); st = np.concatenate([[0], np.cumsum(cnt)[:-1]]); li = F.ravel()[(F.ravel() >= 0)]
                me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(len(li)); me.loops.foreach_set('vertex_index', li.astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', st.astype(np.int32)); me.update(calc_edges=True); me.shade_smooth(); me.materials.append(mat(n))
                if len(C) == len(P): a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([C, np.ones((len(C), 1), np.float32)]).ravel()); me.color_attributes.active_color = a
                if o: old = o.data; o.data = me; bpy.data.meshes.remove(old)
                else: o = bpy.data.objects.new(n, me); o.parent = root; bpy.context.scene.collection.objects.link(o)
            for w in bpy.context.window_manager.windows:
                w.workspace.status_text_set(f'{n}: {note}' if note else None)
                for a in w.screen.areas: a.tag_redraw()
        for n in list(seen):
            if not os.path.exists(os.path.join(D, n + '.npz')):
                del seen[n]; o = bpy.data.objects.get(n)
                if o: bpy.data.objects.remove(o)
    except (PermissionError, OSError, ValueError, KeyError) as e: print(e)
    return .15
for w in bpy.context.window_manager.windows:
    for a in w.screen.areas:
        if a.type == 'VIEW_3D':
            s = a.spaces.active; s.shading.type = 'SOLID'; s.shading.light = 'STUDIO'; s.shading.color_type = 'VERTEX'; s.shading.show_cavity = True; s.shading.cavity_type = 'BOTH'; s.shading.show_shadows = True; r = s.region_3d; r.view_location = (0, -.02, 1.65); r.view_distance = .75; r.view_rotation = __import__('mathutils').Euler((math.radians(84), 0, math.radians(24))).to_quaternion(); r.view_perspective = 'PERSP'
if 'zpoll' in bpy.app.driver_namespace and bpy.app.timers.is_registered(bpy.app.driver_namespace['zpoll']): bpy.app.timers.unregister(bpy.app.driver_namespace['zpoll'])
bpy.app.driver_namespace['zpoll'] = poll; bpy.app.timers.register(poll, first_interval=.1, persistent=True); print('watching')

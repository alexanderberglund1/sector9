# Live Blender window for the user to watch. Start it once:
#   "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" --factory-startup --python tools/blender/live.py &
# show.sh file.blend [keep]: replace what the live window shows with the meshes of a .blend, standing upright
D="$(cd "$(dirname "$0")" && pwd)/work"; mkdir -p "$D/queue"; cat > "$D/queue/show.tmp" <<PY
import bpy, math
from mathutils import Vector
p = r"$1"
if "$2" != "keep":
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.data.orphans_purge(do_recursive=True)
with bpy.data.libraries.load(p) as (a, b): b.objects = a.objects
root = bpy.data.objects.get('game_space') or bpy.data.objects.new('game_space', None); root.rotation_euler = (math.pi/2, 0, 0)
if not root.users_collection: bpy.context.scene.collection.objects.link(root)
pts = []
for o in b.objects:
    if o and o.type == 'MESH': bpy.context.scene.collection.objects.link(o); o.parent = root; o.select_set(False)
bpy.context.view_layer.update()
for o in b.objects:
    if o and o.type == 'MESH' and 'sleeve' not in o.name: pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
lo = Vector([min(q[i] for q in pts) for i in range(3)]); hi = Vector([max(q[i] for q in pts) for i in range(3)])
for w in bpy.context.window_manager.windows:
    for a in w.screen.areas:
        if a.type == 'VIEW_3D': r = a.spaces.active.region_3d; r.view_location = (lo + hi) / 2; r.view_distance = (hi - lo).length * 1.5; a.tag_redraw()
print(len(b.objects), 'objects')
PY
mv "$D/queue/show.tmp" "$D/queue/show.py"; for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do sleep .5; [ -f "$D/queue/show.log" ] && break; done; cat "$D/queue/show.log"; rm -f "$D/queue/show.log"

"""Live window: runs every script dropped into queue/ on Blender's main thread, so the user can watch the work."""
import bpy, os, traceback, io, contextlib
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work', 'queue')
os.makedirs(D, exist_ok=True)
def setup():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for w in bpy.context.window_manager.windows:
        for a in w.screen.areas:
            if a.type == 'VIEW_3D':
                s = a.spaces.active; s.shading.type = 'MATERIAL'; s.clip_start = .001; s.overlay.show_floor = False; s.overlay.show_relationship_lines = False; s.overlay.show_extras = False
                r = s.region_3d; r.view_distance = .55; r.view_location = (0, 0, 0)
def tick():
    try:
        for f in sorted(x for x in os.listdir(D) if x.endswith('.py')):
            p = os.path.join(D, f); src = open(p, encoding='utf8').read(); os.remove(p); buf = io.StringIO(); ok = True
            with contextlib.redirect_stdout(buf):
                try: exec(compile(src, f, 'exec'), {'__name__': '__live__', 'bpy': bpy})
                except Exception: ok = False; traceback.print_exc(file=buf)
            open(os.path.join(D, f[:-3] + '.log'), 'w', encoding='utf8').write(('OK\n' if ok else 'ERR\n') + buf.getvalue())
    except Exception: traceback.print_exc()
    return .3
def boot(): setup(); open(os.path.join(D, 'ready.log'), 'w').write('OK'); return None
bpy.app.timers.register(boot, first_interval=1.0); bpy.app.timers.register(tick, first_interval=1.5, persistent=True)

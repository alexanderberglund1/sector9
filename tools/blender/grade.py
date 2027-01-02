# the last color step of a baked body, for types whose skin reads wrong in the game's light: grade.py <kind>
# drowned: under the harbor's blue sky the pale skin goes white and even, so it gets darker, a touch warmer, with harder mottling (only a touch: the game's grading makes any green loud)
import sys, os, shutil, numpy as np
from PIL import Image
kind = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); out = f'{here}/../../public/models/z_{kind}_c.webp'; raw = f'{here}/work/{kind}/color_raw.webp'
if kind != 'drowned': sys.exit(0)
if '--keep' not in sys.argv: shutil.copy(out, raw)      # --keep: grade the saved picture again
a = np.asarray(Image.open(raw).convert('RGB'), np.float32); lum = a.mean(2); sat = (a.max(2) - a.min(2)) / (a.max(2) + 1); S = lambda e0, e1, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - e0) / (e1 - e0), 0, 1))
skin = S(68, 96, lum) * (1 - S(.22, .34, sat)); w = skin[..., None]
g = a * ((lum / 168) ** .75)[..., None]; m = g.mean(2, keepdims=True); g = (m + (g - m) * .9) * np.float32([1.05, .97, .84])
b = a * (1 - w) + g * w
# wet, not chrome: dark skin with a mirror finish under a bright sky looks like metal
oo = out.replace('_c.webp', '_o.webp'); ro = raw.replace('color_raw', 'orm_raw')
if '--keep' not in sys.argv or not os.path.exists(ro): shutil.copy(oo, ro)
o = np.asarray(Image.open(ro).convert('RGB'), np.float32).copy(); o[..., 1] = o[..., 1] * (1 - skin) + (118 + o[..., 1] * .38) * skin
Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(oo, quality=90, method=6)
Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).save(out, quality=88, method=6); print('graded', kind, 'skin share', round(float((skin > .5).mean()), 3), os.path.getsize(out))

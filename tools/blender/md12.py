"""Field medic's shotgun: the MD-7's shell, injector, grip and sight with a 12 gauge barrel in a pale heat shield, a fat box magazine and a solid stock.
Built from md7.py; both hands are the MD-7's. Moving parts: mag, lhand, fluid (the serum, scaled along z from its rear end)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
SRC = open(os.path.join(HERE, 'md7.py'), encoding='utf8').read().split('\n')
def part(a, b, swap=()):
    i = next(k for k, l in enumerate(SRC) if l.startswith(a)); j = next(k for k, l in enumerate(SRC) if k > i and l.startswith(b)); s = '\n'.join(SRC[i:j])
    for x, y in swap: assert x in s, x; s = s.replace(x, y)
    exec(s, globals())
part("g = Gun(", "b = h.lathe('bar'", [("Gun('md7', .55)", "Gun('md12', .6)")])
# ---------------------------------------------------------------- 12 gauge barrel, heat shield with slots, bead brake
b = h.lathe('bar', M, [(.0093, -.1800), (.0093, -.4900), (.0120, -.4900), (.0120, -.3000), (.0135, -.2980), (.0135, -.1800)], 0, BY, 56); g.done(b, 'body', 'barrel'); g.done(h.cyl('bore', 'cavity', .0092, .001, 0, BY, -.4300, seg=40), 'body', 'bore')
q = h.lathe('sh', W, [(.0150, -.3140), (.0186, -.3140), (.0192, -.3155), (.0192, -.4340), (.0180, -.4360), (.0150, -.4360)], 0, BY, 80)
for i in range(4):
    for a in (PI * .10, PI * .36, PI * .64, PI * .90): c_ = h.box('c', 'cavity', .0070, .0200, .0170, 0, .0190, 0); xf(c_, Matrix.Translation((0, BY, -.3340 - i * .0270)) @ Matrix.Rotation(a - PI / 2, 4, 'Z')); h.boolean(q, c_)
g.bev(q, .0006, 2, 'body', 'heatshield', 42)
m = h.lathe('br', M, [(.0096, -.4780), (.0160, -.4780), (.0170, -.4796), (.0170, -.5140), (.0158, -.5160), (.0102, -.5160)], 0, BY, 56); h.boolean(m, multi('cavity', [(.0600, .0110, .0064, 0, BY + .0020, -.4900 - i * .0120) for i in range(2)])); g.bev(m, .0005, 2, 'body', 'brake', 42)
part('# ---------------------------------------------------------------- the injector', '# ---------------------------------------------------------------- magazine')
# ---------------------------------------------------------------- magazine: short fat box, pale, with a window for the shells
q = h.prof('mag', W, [(-.0868, .0140, .001), (-.1284, .0140, .001), (-.1330, -.1080, .003), (-.0880, -.1080, .003)], .0252); h.bevel(q, .0034, 4)
for sx in (-1, 1): h.boolean(q, h.prof('c', 'cavity', [(-.1010, -.0420, .003), (-.1150, -.0420, .003), (-.1170, -.0980, .003), (-.1020, -.0980, .003)], .0030, sx * .0126)); h.boolean(q, multi(W, [(.0018, .0600, .0036, sx * .0126, -.0700, z) for z in (-.0945, -.1235)]))
for i in range(3): g.done(h.cyl('rs', 'shell', .0088, .0232, 0, -.0520 - i * .0180, -.1090 - i * .0004, 'x', seg=28), 'mag', 'shellside', 0, .1)
g.bev(q, .0005, 2, 'mag', 'box', 45); q = h.prof('mb', P, [(-.1360, -.1050, .002), (-.0850, -.1050, .002), (-.0860, -.1170, .004), (-.1370, -.1170, .004)], .0296); h.bevel(q, .0026, 4); g.bev(q, .0003, 2, 'mag', 'base', 45)
g.done(h.lathe('shl', 'shell', [(.0001, -.0960), (.0096, -.0960), (.0098, -.1240), (.0070, -.1258), (.0001, -.1258)], 0, .0130, 32), 'mag', 'shell', 0, .1); g.done(h.lathe('shb', 'brass', [(.0001, -.0880), (.0106, -.0880), (.0106, -.0896), (.0099, -.0902), (.0099, -.0965), (.0001, -.0965)], 0, .0130, 32), 'mag', 'brass')
# ---------------------------------------------------------------- solid stock
q = h.prof('hi', M, [(.0680, .0140, .004), (.0680, .0720, .005), (.0830, .0720, .005), (.0830, .0140, .005)], .0340); h.bevel(q, .0022, 3); g.bev(q, .0004, 2, 'body', 'hinge', 45); g.pin(.0430, .0770, .0173, .0036)
q = h.prof('st', W, [(.0820, .0700, .005), (.0820, .0160, .006), (.1250, .0120, .02), (.2300, -.0420, .010), (.2540, -.0440, .004), (.2540, .0740, .006), (.1050, .0740, .010)], .0350); h.bevel(q, .0072, 5, 40); h.boolean(q, h.prof('c', W, [(.1500, .0460, .008), (.1500, .0260, .008), (.2320, -.0130, .008), (.2320, .0460, .008)], .06)); g.bev(q, .0007, 2, 'body', 'stock', 45, handle=.4)
q = h.prof('bp', 'rubber', [(.2530, .0750, .004), (.2530, -.0450, .004), (.2720, -.0460, .007), (.2745, .0120, .05), (.2720, .0760, .007)], .0390); h.bevel(q, .0050, 5); h.boolean(q, multi('rubber', [(.05, .0026, .0060, 0, -.0320 + i * .0086, .2740) for i in range(12)])); g.bev(q, .0005, 2, 'body', 'pad', 45, wear=.1)
part('# ---------------------------------------------------------------- tube red dot', "print('modelled'", [('MD-7', 'MD-12'), ('HALVARD  9 MM', 'HALVARD  12 GA')])
print('modelled', round(time.time() - g.t, 1), 's')
g.finish((('body', 'md7_body'), ('lhand', 'md7_lhand')) if 'nohands' not in ARGS else (), [((-.70, .22, .05), (0, .0, -.10), 48), ((.60, .22, -.40), (0, .0, -.10), 48), ((-.16, .26, .46), (0, .05, -.1), 45), ((-.45, -.20, -.75), (0, .0, -.18), 50)])

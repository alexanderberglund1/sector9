# contact sheet of tests/tmp/parts.mjs look: one row per gun (both aims, hip, both sides). args: out guns
import sys
from PIL import Image
G=sys.argv[2].split(','); N=['0ads','1ads','0hip','sideL','sideR']; w,h=480,300
S=Image.new('RGB',(w*5,h*len(G)))
for r,g in enumerate(G):
    for c,n in enumerate(N): S.paste(Image.open(f'test-shots/pt_{g}_{n}.png').convert('RGB').resize((w,h)),(w*c,h*r))
S.save(sys.argv[1],quality=88)

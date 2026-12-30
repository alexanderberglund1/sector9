# contact sheet of finlook pictures: python finsheet.py gun[,gun] out.jpg
import sys,glob,os
from PIL import Image,ImageDraw
gs=sys.argv[1].split(','); order='factory sand field woodland tiger city winter hazard nickel hardened zero'.split()
fs=[(g,f) for g in gs for f in order if os.path.exists(f'test-shots/fin_{g}_{f}.png')]; n=int(sys.argv[3]) if len(sys.argv)>3 else 4; w,h=480,281
S=Image.new('RGB',(n*w,-(-len(fs)//n)*h))
for i,(g,f) in enumerate(fs):
    im=Image.open(f'test-shots/fin_{g}_{f}.png').convert('RGB').resize((w,h)); ImageDraw.Draw(im).text((8,6),f'{g} {f}',fill=(255,220,120)); S.paste(im,(i%n*w,i//n*h))
S.save(sys.argv[2],quality=90)

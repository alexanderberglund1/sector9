import sys
from PIL import Image
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f) for f in files]
w, h = ims[0].size; w//=2; h//=2
rows = (len(ims)+cols-1)//cols
c = Image.new('RGB', (w*cols, h*rows))
for i, im in enumerate(ims): c.paste(im.resize((w,h)), ((i%cols)*w, (i//cols)*h))
c.save(out)

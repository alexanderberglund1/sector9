"""contact sheet: sheet.py out.png cols a.png b.png ... (scaled to 640 high)"""
import sys; from PIL import Image
o, c, *f = sys.argv[1:]; c = int(c); im = [Image.open(x).convert('RGB') for x in f]; h = 640; im = [i.resize((i.width * h // i.height, h)) for i in im]; w = max(i.width for i in im); S = Image.new('RGB', (w * c, h * -(-len(im) // c)))
for k, i in enumerate(im): S.paste(i, (k % c * w, k // c * h))
S.save(o)

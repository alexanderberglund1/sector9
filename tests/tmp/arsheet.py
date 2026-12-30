# sheet of test-shots/ar_<gun>_*.png: python tests/tmp/arsheet.py gun [cols]
import sys, glob; from PIL import Image
g = sys.argv[1]; c = int(sys.argv[2]) if len(sys.argv) > 2 else 4; F = sorted(glob.glob(f'test-shots/ar_{g}_*.png')); w, h = 480, 330
S = Image.new('RGB', (w * c, h * -(-len(F) // c)))
for i, f in enumerate(F): S.paste(Image.open(f).convert('RGB').crop((200, 100, 840, 540)).resize((w, h)), (w * (i % c), h * (i // c)))
S.save(f'test-shots/ars_{g}.jpg', quality=88)

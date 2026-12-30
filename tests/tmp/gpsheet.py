# contact sheet of gunpose pictures: python tests/tmp/gpsheet.py am50 v45 ... -> test-shots/s_gp.jpg (a row per gun)
import sys, os; from PIL import Image
N = ['hip', 'ads', 'parts', 'r15', 'r60']; G = sys.argv[1:]; s = Image.new('RGB', (400 * len(N), 225 * len(G)))
for j, g in enumerate(G):
    for i, n in enumerate(N):
        p = f'test-shots/ar_gp_{g}_{n}.png'
        if os.path.exists(p): s.paste(Image.open(p).convert('RGB').resize((400, 225), Image.LANCZOS), (i * 400, j * 225))
s.save('test-shots/s_gp.jpg', quality=92)

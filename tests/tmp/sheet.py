# contact sheet of test-shots: sheet.py out cols width name...
import sys
from PIL import Image
out,c,w,names=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4:]
ims=[Image.open(f'test-shots/{n}.png').convert('RGB') for n in names]; h=round(w*ims[0].height/ims[0].width)
S=Image.new('RGB',(c*w,-(-len(ims)//c)*h))
for i,m in enumerate(ims): S.paste(m.resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h))
S.save(f'test-shots/{out}.png')

# python tests/tmp/mksheet.py out.png prefix cols name name ... : contact sheet of test-shots/<prefix>_<name>.png
from PIL import Image
import sys,os
out,pre,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]); w=1920//cols; h=w*9//16
ims=[Image.open(f'test-shots/{pre}_{n}.png').convert('RGB').resize((w,h)) for n in sys.argv[4:] if os.path.exists(f'test-shots/{pre}_{n}.png')]
S=Image.new('RGB',(cols*w,-(-len(ims)//cols)*h))
for i,m in enumerate(ims): S.paste(m,((i%cols)*w,(i//cols)*h))
S.save(out); print(out,len(ims))

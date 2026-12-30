import sys
from PIL import Image
t,out,ns=sys.argv[1],sys.argv[2],sys.argv[3].split(','); w,h=960,540; S=Image.new('RGB',(2*w,-(-len(ns)//2)*h))
for i,k in enumerate(ns): S.paste(Image.open(f'test-shots/ar_{k}_{t}.png').convert('RGB').resize((w,h),Image.LANCZOS),(i%2*w,i//2*h))
S.save(out,quality=90)

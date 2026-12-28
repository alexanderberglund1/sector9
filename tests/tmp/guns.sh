# usage: bash tests/tmp/guns.sh prefix  -> hip + ads shot per weapon, plus grid
P=${1:-g_}
J='['
for w in pistol smg shotgun rifle sniper; do
  J="$J{\"name\":\"${w}\",\"weapon\":\"$w\",\"at\":[24.5,27.5],\"yaw\":-1.5708,\"pitch\":-0.05,\"wait\":1600},{\"name\":\"${w}_ads\",\"at\":[24.5,27.5],\"yaw\":-1.5708,\"ads\":1,\"wait\":900},"
done
J="${J%,}]"
node tests/tmp/look.mjs "$J" $P
python -c "
from PIL import Image
import sys
p='$P'; ws=['pistol','smg','shotgun','rifle','sniper']
c=Image.new('RGB',(1280,1800))
for i,w in enumerate(ws):
  for j,s in enumerate(['','_ads']):
    c.paste(Image.open(f'test-shots/{p}{w}{s}.png').resize((640,360)),(j*640,i*360))
c.save(f'test-shots/{p}grid.png')"

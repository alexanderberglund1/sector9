#!/bin/sh
# builds guns side by side and leaves test-shots/s_<gun>.jpg: sh tools/blender/gunprev.sh "ak pdw" [nohands]
export WORK="$(cygpath -m "$PWD/tools/blender/work/guns")"; BL="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
for q in $1; do (
  "$BL" -b --factory-startup --python-exit-code 1 --python tools/blender/$q.py -- $2 > "$WORK/$q.log" 2>&1 || { echo "$q FAILED"; tail -8 "$WORK/$q.log"; exit 1; }
  grep packed "$WORK/$q.log"; python tools/blender/sheet.py "$WORK/${q}_sheet.png" 2 "$WORK"/${q}_0.png "$WORK"/${q}_1.png "$WORK"/${q}_2.png "$WORK"/${q}_3.png
  python -c "from PIL import Image; Image.open('$WORK/${q}_sheet.png').convert('RGB').resize((1365,1024)).save('test-shots/s_$q.jpg',quality=88)" ) & done; wait

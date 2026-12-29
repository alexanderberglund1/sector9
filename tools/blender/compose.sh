# the dressed walker: compose.sh <views> -> work/look.png
cd "$(dirname "$0")"; . ./env.sh; timeout ${MAX:-110} "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python-exit-code 1 --python compose.py -- $1 2>&1 | tee "$WORK/raw.log" | grep "Error\|VERT\|Trace\|  File" | grep -v "Deprec\|HIPEW"
f=(); for v in ${1//,/ }; do f+=("$WORK/look_$v.png"); done; python sheet.py "$WORK/look.png" 2 "${f[@]}"

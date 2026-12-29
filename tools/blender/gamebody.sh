# sculpt -> game model: gamebody.sh <name> <texture size>
cd "$(dirname "$0")"; . ./env.sh; timeout ${MAX:-400} "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python-exit-code 1 --python gamebody.py -- $1 $2 2>&1 | tee "$WORK/raw.log" | grep "Error\|VERT\|Trace\|  File" | grep -v "Deprec\|HIPEW"

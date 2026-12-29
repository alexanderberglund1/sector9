# painted pictures of a sculpt: look.sh <class> <h mm> <views> -> work/look.png
cd "$(dirname "$0")"; . ./env.sh; export MM=$2; timeout ${MAX:-110} "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python-exit-code 1 --python lookdev.py -- $1 $2 $3 2>&1 | tee "$WORK/raw.log" | grep "Error\|VERT\|Trace\|  File" | grep -v Deprec
[ "$3" = - ] && exit 0; f=(); for v in ${3//,/ }; do f+=("$WORK/look_$v.png"); done; python sheet.py "$WORK/look.png" 2 "${f[@]}"

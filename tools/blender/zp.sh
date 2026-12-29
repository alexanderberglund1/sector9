# clay previews, several headless Blenders side by side: zp.sh <what> <h mm> <view group> [<view group> ...] -> work/s.png
cd "$(dirname "$0")"; export WORK="$(cygpath -m "$PWD/work")"; W=$1; H=$2; shift 2
for g in "$@"; do timeout 100 "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python-exit-code 1 --python zpreview.py -- $W $H $g 2>&1 | grep -i "error\|verts\|Trace\|  File" | grep -v Deprec & done; wait
f=(); for g in "$@"; do for v in ${g//,/ }; do f+=("$WORK/${W}_$v.png"); done; done; n=${#f[@]}; python sheet.py "$WORK/s.png" $(( n > 4 ? 3 : 2 )) "${f[@]}"

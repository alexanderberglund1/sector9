# try stiffness settings side by side: clothtry.sh <frames> "<tag> <bend> <garment> [ease] [friction]" ... then renders the tags in $SHOW -> "$WORK"/sim.png
cd "$(dirname "$0")"; . ./env.sh; B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; FR=$1; shift
for a in "$@"; do set -- $a; t=$1; [ "$t" = - ] && t=; TAG=$t BEND=$2 EASE=${4:-1.6} FRIC=${5:-3} FRAMES=$FR timeout 280 "$B" -b --factory-startup --python-exit-code 1 --python cloth.py -- $3 2>&1 | grep -i "error\|verts\|Trace\|  File" | grep -v Deprec & done; wait; [ -z "$SHOW" ] && exit 0
"$B" -b --factory-startup --python simview.py -- "$SHOW" 2>&1 | grep -i "error\|Trace"; python sheet.py "$WORK"/sim.png 1 "$WORK"/sim_f.png "$WORK"/sim_b.png

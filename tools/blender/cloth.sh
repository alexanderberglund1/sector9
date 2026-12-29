# drape both garments side by side: cloth.sh -> work/shirt_sim.npz, work/trousers_sim.npz
cd "$(dirname "$0")"; . ./env.sh
for g in ${@:-shirt trousers}; do timeout 200 "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup --python-exit-code 1 --python cloth.py -- $g 2>&1 | grep -i "error\|verts\|Trace\|  File" | grep -v Deprec & done; wait

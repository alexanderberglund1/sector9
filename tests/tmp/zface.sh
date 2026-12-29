# quick look at one zombie type in the game, evenly lit, on one sheet: bash tests/tmp/zface.sh <type> [views]  -> tools/blender/work/g_<type>.png
cd "$(dirname "$0")/../.."; V=${2:-face,face34,play,torso,body,back}; DO="${DO:-window.__game.flash.map=null}" TYPE=$1 VIEWS=$V timeout 110 node tests/tmp/zclose.mjs zf_$1_ 2>&1 | tail -4
f=(); for v in ${V//,/ }; do f+=(test-shots/zf_$1_$v.png); done; python tools/blender/sheet.py tools/blender/work/g_$1.png 3 "${f[@]}"

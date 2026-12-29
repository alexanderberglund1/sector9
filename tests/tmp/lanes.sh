# run test scripts side by side, each in its own folder (own browser profile). usage: LANES=<dir> bash lanes.sh "a|ENV=1 X=2|name|tail" ...
T=$(cd "$(dirname "$0")" && pwd)
for j in "$@"; do IFS='|' read -r lane env name tl <<< "$j"
  ( cd "$LANES/$lane" && s=$(date +%s); timeout ${MAX:-280} env $env node "$T/$name.mjs" > "$name.log" 2>&1; echo "== $name $env: exit $?, $(( $(date +%s)-s )) s"; tail -${tl:-6} "$name.log" | cut -c1-420 ) &
done; wait

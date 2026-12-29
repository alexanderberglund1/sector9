# clothes, dressing and bake of a type whose sculpt exists already: finish.sh <kind>
cd "$(dirname "$0")"; export KIND=$1; . ./env.sh; case $KIND in runner|boss) a=("- 40 trousers 1.6 4");; screamer|patient) a=("- 25 shirt 1.6 4");; *) a=("- 25 shirt 1.6 4" "- 40 trousers 1.6 4");; esac
rm -f work/$KIND/*_sim.npz; exec > work/$KIND/finish.log 2>&1
CELL=8 SHOW= bash clothtry.sh 45 "${a[@]}"; MAX=240 bash compose.sh bfront,bl34,bback,torso; bash gamebody.sh $KIND 2048; echo "== done"

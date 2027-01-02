# one zombie type from sculpt to game model: make.sh <kind> [first step 1-4]   (about 6 minutes: sculpt, head + cloth, dress, bake)
# pictures of the dressed body: work/<kind>/look.png; log: work/<kind>/make.log
cd "$(dirname "$0")"; export KIND=$1; S=${2:-1}; case $KIND in runner|boss) G="trousers";; screamer|patient) G="shirt";; *) G="shirt trousers";; esac
mkdir -p work/$KIND; exec > work/$KIND/make.log 2>&1; t() { echo "== $1 $(date +%T)"; }
[ $S -le 1 ] && { t body; PR=${PR:-10} MAX=${MAXB:-420} bash look.sh Walker 0 -; }
[ $S -le 2 ] && { t head+cloth; a=(); for g in $G; do [ $g = shirt ] && a+=("- 25 shirt 1.6 4") || a+=("- 40 trousers 1.6 4"); done; CELL=8 SHOW= bash clothtry.sh 45 "${a[@]}" & PR=${PR:-8} MAX=${MAXH:-300} bash look.sh WalkerHead ${HMM:-0.6} front,l34 ; cp work/$KIND/look.png work/$KIND/face.png; wait; }
[ $S -le 3 ] && { t dress; MAX=${MAXD:-300} bash compose.sh bfront,bl34,bback,torso; }
[ $S -le 4 ] && { t bake; bash gamebody.sh $KIND 2048; python grade.py $KIND; }
t done

# two types at once: buildtwo.sh <a> <b>
cd "$(dirname "$0")"; PR=8 bash make.sh $1 & sleep 25; PR=8 bash make.sh $2 & wait

# sourced by the zombie scripts: KIND=runner|brute|crawler|screamer|riot|boss (default walker) picks the type and its own work folder
export KIND="${KIND:-walker}"; w="$PWD/work"; export LIVE="$(cygpath -m "$w/live")"; [ "$KIND" = walker ] || w="$w/$KIND"; mkdir -p "$w"; export WORK="$(cygpath -m "$w")"; BL="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"

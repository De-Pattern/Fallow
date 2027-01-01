# the fresh-eyes sweeps: their own build, their own browser profile, one at a time, through the queue
S=${FRESH:?set FRESH to a scratch folder}
export FALLOW_CACHE="$(cygpath -w $S/cache)" FALLOW_DIST="$(cygpath -w ${DIST:-$S/dist})" FALLOW_SMALL=${SMALL-1} FRESH_OUT="$(cygpath -w $S)"
[ -z "$FALLOW_SMALL" ] && unset FALLOW_SMALL

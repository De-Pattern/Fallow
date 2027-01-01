#!/bin/bash
# One browser run of the fresh-eyes sweeps at a time, whoever starts it: bash tools/fresh/run.sh [seconds] node tools/fresh/x.mjs ...
# Its own build and browser profile (env.sh), a lock so that two never overlap, then the shared queue (tools/turn.sh), then a time limit.
cd "$(dirname "$0")/../.." && . tools/fresh/env.sh
SECS=240; case "$1" in ''|*[!0-9]*) ;; *) SECS=$1; shift;; esac
L=$S/lock; while ! mkdir $L 2>/dev/null; do [ -n "$(find $L -maxdepth 0 -mmin +12 2>/dev/null)" ] && rmdir $L 2>/dev/null; sleep 2; done; trap 'rmdir $L 2>/dev/null' EXIT INT TERM
timeout $SECS bash tools/turn.sh "$@"

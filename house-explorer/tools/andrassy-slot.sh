#!/bin/bash
# tools/andrassy-slot.sh <command …>: waits for one of the two browser slots (shared by all worktrees), then runs the command for at most LIMIT seconds
while :; do for s in 1 2; do exec 9>"/tmp/andrassy-slot$s"; if flock -n 9; then timeout "${LIMIT:-115}" "$@"; exit $?; fi; done; sleep 1; done

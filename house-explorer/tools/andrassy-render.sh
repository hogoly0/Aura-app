#!/bin/bash
# at most two software-rendered browsers at a time: waits for a free slot, then runs andrassy-shoot.mjs with the same arguments
while :; do for s in 1 2; do exec 9>"/tmp/andrassy-slot$s"; if flock -n 9; then timeout "${LIMIT:-170}" node "$(dirname "$0")/andrassy-shoot.mjs" "$@"; exit $?; fi; done; sleep 1; done

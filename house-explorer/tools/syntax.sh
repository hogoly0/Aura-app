#!/bin/bash
# quick syntax check of all modules of the Andrássy world (about 2 s): run it before anything that opens a browser
cd "$(dirname "$0")/../src/worlds/andrassy"; ls *.js | xargs -P 4 -I{} sh -c 'node --input-type=module --check < {} > /tmp/syn-$$ 2>&1 || { echo "FAIL {}"; sed -n 1,6p /tmp/syn-$$; }; rm -f /tmp/syn-$$'

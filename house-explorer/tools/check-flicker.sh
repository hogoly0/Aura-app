#!/bin/sh
# tools/check-flicker.sh – check-flicker.mjs for every storey, four at a time
cd "$(dirname "$0")/.." && printf '%s\n' 0 1 2 3 v0,yard v1 v2 a0,a1 a2,a3 b0,b1 b2,b3 d0,d1 d2,d3 f0 f1 f2,f3 g0,g1 k0,k1 r0 r1 x0 x1 x2 n0 q0 q1 out39 out58 out,out59,out61,out62,out64,out65,out52,out66,out68,out70 | xargs -P4 -I{} sh -c 'timeout 100 node tools/check-flicker.mjs {} 2>&1 | grep -v "ALL OK\|FAILURES"' | cut -c1-230 | tee /tmp/flicker.$$; if [ -s /tmp/flicker.$$ ]; then R=1; else R=0; echo 'ALL OK'; fi; rm -f /tmp/flicker.$$; exit $R

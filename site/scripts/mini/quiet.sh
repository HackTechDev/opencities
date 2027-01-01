#!/bin/bash
# Three consecutive quiet samples. A missing or unreadable sample isn't quiet.
set -euo pipefail
ok=0
for ((n=0; n<700; n++)); do
  [[ ! -f /Library/OpenCitiesSpeed/offline ]] || exit 1
  busy=$(ps -Ao command | awk '/Runner[.]Worker|[v]itest|[n]ext build|[x]codebuild|[t]sgo/{n++} END{print n+0}')
  cpu=$(top -l 2 -n 40 -o cpu -stats cpu,command | awk '
    /^%CPU/{k++;next}
    k==2 && $1 ~ /^[0-9]/ && !/fseventsd|kernel_task|top/{s+=$1; seen++}
    END{if (!seen) exit 1; print int(s)}')
  if (( busy == 0 && cpu < 120 )); then
    ok=$((ok+1))
    if (( ok == 3 )); then exit 0; fi
  else ok=0; fi
  sleep 5
done
echo "Gave up waiting for a quiet Mac." >&2
exit 1

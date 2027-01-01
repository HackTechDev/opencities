---
name: speed-worker
description: Check, join, inspect or disconnect this Mac as an OpenCities automatic speed worker. Use when a trusted developer asks to volunteer their Mac for speed tests. New Macs stand by until shared claims are ready.
---

# Lend this Mac for speed tests

Use only on the developer's own Apple silicon Mac, plugged in, from a clean,
reviewed checkout of current `main`. Never run these commands from a pull
request. Use Node 22+ and the developer's own `gh` 2+ sign-in with write
access. No Remote Login, shared key or Actions runner.

1. Run `node site/scripts/mini/worker.mjs preflight`. This only reads. Report
   blockers; don't change account permissions to get past a failed check.
2. Agree on a unique public alias (lowercase letters, digits and hyphens, not
   a host name) and get explicit permission for the administrator step.
   Run `node site/scripts/mini/worker.mjs join cedar` with that alias instead
   of `cedar`. The developer enters their own sudo password locally.
3. Run `node site/scripts/mini/worker.mjs status`. Expect **standby**, not
   polling. Registration is local only. No shared queue or public feed yet.
4. **Leave before you sleep:** `node site/scripts/mini/worker.mjs leave`.
   Wait for it to finish, then confirm offline with `status`. It drains the
   current turn and keeps the installation. Rejoin with the same alias.

`join` downloads Playwright from the root lockfile, its matching Chromium
headless shell, and `avatars/a.glb` and `avatars/clips/{idle,run,jump}.glb`
from https://opencities.dev for walk tests. Never commit these files. It
installs a copy of Node and the harness in `/Library/OpenCitiesSpeed`, a
hidden no-login `ocspeed` account, and a sudo rule for four fixed commands
as that account. A one-shot launchd check verifies GitHub access, closed
homes and sandboxed Metal graphics. On failure inspect `log.txt` there
locally; never post logs or private paths. Never run a bundle as yourself.

Only the existing timer upgrades with `join mac-mini`. That standing Mac
keeps its identity, daily reference series, `state/` and shared
`~/opencities/tools/lock`. Volunteers rank after it and never write daily
history. Upgrades are manual. To restore the previous programs and timer
while keeping current state, with consent run
`sudo bash site/scripts/mini/setup.sh rollback`. A legacy rollback restores
the old checks too; keep it on AC. Only on an explicit **uninstall** request,
after leaving, run `sudo bash site/scripts/mini/remove.sh`. This also deletes
local results, state and the backup, not the old hand-run queue.

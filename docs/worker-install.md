# OpenCities Dev Worker on a Mac

Use a clean, reviewed checkout of `main`, never a pull request. Run these
commands from its root, in Terminal on a plugged-in Apple silicon Mac with
8 GB free. The operator is the local user signed in to a stable `gh` 2+
with write access to this repository. Keep that session open. Join supplies
Node and asks for administrator permission. No inbound access is needed.

The checksum proves the staged programs match the bundle made in the
administrator's checkout, not that GitHub published it. Join trusts that
checkout and session until attested releases replace local packaging.

```sh
bash site/scripts/mini/worker.sh preflight
bash site/scripts/mini/worker.sh join cedar
bash site/scripts/mini/worker.sh status
```

Choose a unique public alias instead of `cedar`. A new worker checks its
isolated browser and stands by without a timer until shared claims exist.
Preflight only reads; without Node it does basic checks and join does the
rest before sudo. **Leave before you sleep:** `bash site/scripts/mini/worker.sh leave`
waits for the current turn and keeps the files. Join again to resume.

The operator can list additional busy processes in
`/Library/OpenCitiesSpeed/state/quiet-processes`, one exact executable name
per line. These supplement the ordinary job and CPU checks.

`Paused: less than 8 GB free` means `polling: false` and `lowDisk: true`
on the volume holding `/Library/OpenCitiesSpeed`. Let hand-run jobs finish,
move your own unneeded downloads or completed job archives off that volume,
then check `df -h /Library/OpenCitiesSpeed`. Leave the worker's state, lock
and backup alone. The timer checks again next turn. On battery, reconnect
AC power. If the lock says `unknown`, check status as the operator.

## Upgrade or roll back

1. Run `bash site/scripts/mini/worker.sh status --json`. Keep `machine` unchanged.
   `revision` identifies the installed scripts; `changed` compares those files
   and the Playwright pin with `main` (`null` means unknown, not up to date).
   Harness updates need a rejoin. Review the changes before running `update`.
2. If the operator is not the administrator, find the operator with
   `stat -f %Su /Library/OpenCitiesSpeed/state`. The administrator appends
   that account name to **join, leave, rollback and uninstall**. For the
   original timer only, from the administrator's own reviewed checkout:

   ```sh
   git pull --ff-only && bash site/scripts/mini/worker.sh join mac-mini OPERATOR
   ```

   Replace `OPERATOR` with that name. Do not remove the old tools or main
   folders. The upgrade waits for `~/opencities/tools/lock` in the operator's
   home, keeps `state/` and saves the first programs and timer in `previous/`.
   As the operator, verify status, `ocspeed`, reference `true`, the ten-minute
   timer and the next turn. Only this Mac should poll or write daily history.
3. If the check fails, inspect `/Library/OpenCitiesSpeed/log.txt` locally.
   Run `bash site/scripts/mini/worker.sh rollback OPERATOR` (omit `OPERATOR`
   only when administering your own install) to restore the first saved
   programs and timer without reverting results. An explicit leave stays
   offline. A legacy restore uses the old dependencies and power rules:
   keep it plugged in. Check status again. Never remove a busy lock.
4. Only for an explicit uninstall, leave and then run
   `bash site/scripts/mini/worker.sh uninstall`. This invokes `remove.sh` and
   deletes the test account, rule, timer, local results and backup, not the
   hand-run queue. An interrupted first install can be uninstalled without
   leaving. For an interrupted upgrade prefer rollback to preserve history.

## Release direction (not installed yet)

A workflow on `main` that any [maintainer who can merge](reviewing.md#who-can-merge)
can start should publish the bundle, checksum and GitHub build attestation.
Before installing, verify the digest and use `gh attestation verify` with
`--repo william-wei-zhu/opencities`, `--signer-workflow` set to that exact
workflow and `--source-ref refs/heads/main`. Require a CLI supporting those
flags; fail closed if verification is unavailable. The trusted updater, not
the test account, should pick up verified releases between tests without the
original installer present. No personal signing key or maintainer Mac is
part of that trust chain.

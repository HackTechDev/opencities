#!/bin/bash
# Privileged half of worker.mjs. Never run Node, gh, downloads or browser installers as root.
set -euo pipefail
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
umask 022
BOX=/Library/OpenCitiesSpeed; T=ocspeed; LABEL=dev.opencities.speed
PLIST=/Library/LaunchDaemons/$LABEL.plist; RULE=/etc/sudoers.d/opencities-speed
FROM="$(cd "$(dirname "$0")/.." && pwd)"
AGENT=${SUDO_USER:-}
fail() { echo "$*" >&2; exit 1; }
[[ $(uname) == Darwin && $(id -u) == 0 && $AGENT =~ ^[a-zA-Z_][a-zA-Z0-9_-]*$ && $AGENT != "$T" ]] || fail "Use worker.mjs from the operator's Mac account."
uid=$(id -u "$AGENT")
[[ $uid -ge 501 ]] || fail "Use a developer account."
present() { [[ -e $1 || -L $1 ]]; }
owned() { [[ ! -L $1 && $(stat -f %u "$1") == 0 ]] && (( (8#$(stat -f %Lp "$1") & 022) == 0 )); }
account() {
  local num
  num=$(id -u "$T")
  [[ $num -ge 420 && $num -le 480 && $(id -g "$T") == "$num" && $(id -gn "$T") == "$T" &&
     $(dscl . -read "/Users/$T" UserShell) == "UserShell: /usr/bin/false" &&
     $(dscl . -read "/Users/$T" NFSHomeDirectory) == "NFSHomeDirectory: $BOX/home" &&
     $(dscl . -read "/Users/$T" IsHidden) == "IsHidden: 1" &&
     $(dscl . -read "/Users/$T" Password) == "Password: *" ]] || fail "Unexpected test account."
  ! dscl . -read "/Users/$T" AuthenticationAuthority >/dev/null 2>&1 || fail "Test account has login credentials."
  # macOS supplies implicit groups. Reject explicit supplementary memberships.
  groups=$(dscl . -search /Groups GroupMembership "$T")
  [[ -z $groups ]] || fail "Unexpected group membership."
}
existing=false; standing=false
if present "$BOX"; then
  existing=true
  if ! owned "$BOX" || ! owned "$RULE"; then fail "Unexpected installation paths."; fi
  if [[ ${1:-} != rollback ]]; then owned "$BOX/start" || fail "Unexpected launcher."; fi
  [[ -d $BOX/state && ! -L $BOX/state && $(stat -f %u "$BOX/state") == "$uid" &&
     -d $BOX/in && ! -L $BOX/in && $(stat -f %u "$BOX/in") == "$uid" ]] || fail "Wrong operator or staging paths."
  account
  grep -Fxq "$AGENT ALL=($T) NOPASSWD: $BOX/start run, $BOX/start round, $BOX/start check, $BOX/start stop" "$RULE" || fail "Unexpected sudo rule."
  if present "$PLIST"; then
    if ! owned "$PLIST" || ! grep -Fq "<string>$BOX/fetch/mini/fetch.mjs</string>" "$PLIST"; then fail "Unrelated timer."; fi
  fi
  if present "$BOX/worker.json"; then
    owned "$BOX/worker.json" || fail "Unexpected configuration."
    if [[ -f $BOX/incumbent ]]; then standing=true; fi
  elif [[ ${1:-} != rollback ]]; then
    [[ -f $PLIST && -f $BOX/fetch/mini/fetch.mjs && -f $BOX/log.txt ]] || fail "Not the legacy installation."
    standing=true
  fi
else
  [[ ${1:-} == install ]] || fail "Not installed."
  users=$(dscl . -list /Users UniqueID); groups=$(dscl . -list /Groups PrimaryGroupID)
  if id "$T" >/dev/null 2>&1 || grep -Eq "^${T}[[:space:]]" <<<"$groups" || present "$RULE" || present "$PLIST" ||
     launchctl print "system/$LABEL" >/dev/null 2>&1; then fail "Account, rule or timer already exists."; fi
fi

drain() {
  touch "$BOX/offline"
  if present "$PLIST"; then launchctl disable "system/$LABEL"; fi
  if launchctl print "system/$LABEL" >/dev/null 2>&1; then
    echo "Waiting for the current turn to finish."
    while launchctl print "system/$LABEL" | grep -E '^[[:space:]]*pid = ' >/dev/null; do sleep 3; done
    launchctl bootout "system/$LABEL"
    while launchctl print "system/$LABEL" >/dev/null 2>&1; do sleep 1; done
  fi
  if pgrep -U "$T" >/dev/null; then fail "Test processes still running. Wait before changing the installation."; fi
}

# shellcheck source=site/scripts/mini/release.sh
source "$FROM/mini/release.sh"
enable() {
  rm -f "$BOX/offline" "$BOX/left"
  if [[ -f $PLIST ]]; then
    launchctl enable "system/$LABEL"
    launchctl bootstrap system "$PLIST"
    echo "Polling every ten minutes."
  else echo "Standby. No timer installed."; fi
}
case "${1:-}" in
  leave) touch "$BOX/left"; drain; echo "Offline. Programs and state kept."; exit ;;
  remove)
    [[ -f $BOX/offline ]] || fail "Leave first."
    drain
    rm -f "$RULE" "$PLIST"
    rm -rf /Library/OpenCitiesSpeed
    dscl . -delete "/Users/$T"
    dscl . -delete "/Groups/$T"
    exit ;;
  rollback)
    [[ -f $BOX/previous/complete ]] || fail "No previous installation."
    drain
    restore
    if [[ -f $BOX/left ]]; then
      if present "$PLIST"; then launchctl disable "system/$LABEL"; fi
      echo "Restored. Still offline."
    else enable; fi
    exit ;;
  install) ;;
  *) fail "Use worker.mjs, or sudo bash setup.sh rollback." ;;
esac

dir=$2; node=$3; gh=$4
[[ $node =~ ^/[a-zA-Z0-9_./+@-]+$ && $gh =~ ^/[a-zA-Z0-9_./+@-]+$ && -x $node && -x $gh ]] || fail "Invalid tool paths."
if $standing; then [[ $5 == standing ]] || fail "Keep the incumbent role."
else [[ $5 == volunteer ]] || fail "New workers can only stand by."; fi
if $existing; then
  [[ ! -d $BOX/previous || -f $BOX/checked ]] || fail "Roll back the failed upgrade first."
  drain
  save
else
  free=""
  for n in $(seq 480 -1 420); do
    if ! awk '{print $2}' <<<"$users
$groups" | grep -qx "$n"; then free=$n; break; fi
  done
  [[ -n $free ]] || fail "No free account number."
  dscl . -create "/Groups/$T"
  dscl . -create "/Groups/$T" PrimaryGroupID "$free"
  dscl . -create "/Users/$T"
  dscl . -create "/Users/$T" UniqueID "$free"
  dscl . -create "/Users/$T" PrimaryGroupID "$free"
  dscl . -create "/Users/$T" UserShell /usr/bin/false
  dscl . -create "/Users/$T" RealName "OpenCities speed tests"
  dscl . -create "/Users/$T" NFSHomeDirectory "$BOX/home"
  dscl . -create "/Users/$T" Password "*"
  dscl . -create "/Users/$T" IsHidden 1
  account
  mkdir "$BOX"
  install -d -m 0755 -o "$AGENT" -g wheel "$BOX/in"
  install -d -m 0700 -o "$AGENT" -g wheel "$BOX/state"
  install -d -m 0700 -o "$T" -g "$T" "$BOX/home" "$BOX/home/tmp"
  echo "$AGENT ALL=($T) NOPASSWD: $BOX/start run, $BOX/start round, $BOX/start check, $BOX/start stop" > "$BOX/rule"
  visudo -cqf "$BOX/rule"
  install -m 0440 -o root -g wheel "$BOX/rule" "$RULE"
  rm "$BOX/rule"
fi

install -m 0755 "$FROM/mini/start.sh" "$BOX/start"
home=$(dscl . -read "/Users/$AGENT" NFSHomeDirectory)
printf %s "${home#NFSHomeDirectory: }" > "$BOX/operator-home"
install -m 0755 "$node" "$BOX/node"
install -m 0644 "$dir/worker.json" "$FROM/mini/check.mjs" "$FROM/mini/quiet.sh" "$BOX/"
mkdir -p "$BOX/fetch/mini"
install -m 0644 "$FROM/mini/"{fetch,run,power}.mjs "$BOX/fetch/mini/"
install -m 0644 "$FROM/"{speed-result,frame-stats,frames,frame-sandbox,new-shaders}.mjs "$BOX/fetch/"
for file in browsers node_modules avatars; do
  [[ -d $dir/$file && ! -L $dir/$file ]] || fail "Missing $file."
  cp -R -P "$dir/$file" "$BOX/"
  chown -R -P root:wheel "$BOX/$file"
  chmod -R -P go-w,a+rX "$BOX/$file"
done
if $standing; then touch "$BOX/incumbent"; fi

timer() {
  /bin/bash "$FROM/mini/timer.sh" "$AGENT" "$uid" "$gh" "$2" > "$1"
  plutil -lint "$1"
}
# The one-shot check isn't in LaunchDaemons and cannot poll, even after a reboot.
probe=$BOX/check.plist
timer "$probe" check
launchctl enable "system/$LABEL"
launchctl bootstrap system "$probe"
for _ in $(seq 90); do
  sleep 2
  result=$(launchctl print "system/$LABEL" | awk '/last exit code = [0-9]+$/{print $NF}')
  [[ -z $result ]] || break
done
launchctl bootout "system/$LABEL"
while launchctl print "system/$LABEL" >/dev/null 2>&1; do sleep 1; done
rm "$probe"
[[ $result == 0 ]] || fail "Check failed. See $BOX/log.txt. Polling is off."
touch "$BOX/checked"
if $standing; then timer "$BOX/timer" poll; mv "$BOX/timer" "$PLIST"; fi
enable

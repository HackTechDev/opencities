#!/bin/bash
# Keep state, staging, scratch and logs in place. Never traverse them as root.
files=(start fetch node node_modules browsers avatars check.mjs quiet.sh worker.json operator-home checked incumbent)

clear_release() {
  rm -f "${PLIST:?}"
  for file in "${files[@]}"; do rm -rf "${BOX:?}/$file"; done
}

save() {
  rm -rf "${BOX:?}/pending"
  mkdir "$BOX/pending"
  for file in "${files[@]}"; do
    if [[ -e $BOX/$file ]]; then cp -RpP "$BOX/$file" "$BOX/pending/"; fi
  done
  if [[ -f $PLIST ]]; then cp -p "$PLIST" "$BOX/pending/timer"; fi
  touch "$BOX/pending/complete"
  rm -rf "${BOX:?}/previous"
  mv "$BOX/pending" "$BOX/previous"
  clear_release
}

restore() {
  [[ -f $BOX/previous/complete ]] || return 1
  clear_release
  for file in "${files[@]}"; do
    if [[ -e $BOX/previous/$file ]]; then cp -RpP "$BOX/previous/$file" "$BOX/"; fi
  done
  if [[ -f $BOX/previous/timer ]]; then cp -p "$BOX/previous/timer" "$PLIST"; fi
  rm -rf "${BOX:?}/previous"
}

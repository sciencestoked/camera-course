#!/bin/zsh
# Usage: tests/check.sh [chapter-file ...]   (default: all pages)
# 1) node unit tests for optics.js  2) loads each page in headless Chrome, fails on any JS error,
# 3) writes a full-page screenshot per page to tests/shots/ for visual review.
set -u
ROOT=${0:A:h:h}
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node "$ROOT/tests/optics.test.js" || exit 1
mkdir -p "$ROOT/tests/shots"
pages=("$@"); [[ ${#pages} -eq 0 ]] && pages=("$ROOT/index.html" "$ROOT"/chapters/[0-9]*.html(N))
fail=0
for p in $pages; do
  [[ $p != /* ]] && p="$ROOT/chapters/$p"
  name=${p:t:r}
  dom=$("$CH" --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=4000 --dump-dom "file://$p" 2>/dev/null)
  err=$(print -r -- "$dom" | grep -o 'data-errors="[^"]*"' | head -1)
  if [[ -n $err ]]; then print "FAIL $name: $err"; fail=1; else print "ok   $name"; fi
  "$CH" --headless=new --disable-gpu --hide-scrollbars --window-size=1100,${SHOT_H:-9000} --virtual-time-budget=4000 --screenshot="$ROOT/tests/shots/$name.png" "file://$p" >/dev/null 2>&1
done
exit $fail

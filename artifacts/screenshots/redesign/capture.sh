#!/usr/bin/env bash
# 視覺改版截圖：bash artifacts/screenshots/redesign/capture.sh <before|after>
# 需先 npm run build，並以 npx wrangler dev --local --port 8787 提供 BASE（預設 127.0.0.1:8787）。
# 6 頁 × 3 主題（light / dark / paper=護眼） × 5 尺寸（含 390 手機寬）。
set -u
PHASE=${1:?usage: capture.sh <phase>}
BASE=${BASE:-http://127.0.0.1:8787}
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
OUT="$ROOT/artifacts/screenshots/redesign/$PHASE"
S=redesign-$PHASE
mkdir -p "$OUT"
cd "$ROOT" || exit 1

pc() { npx playwright-cli -s=$S "$@"; }
go() { pc goto "$BASE/$1" >/dev/null 2>&1; }
w=0; h=0; theme=light
snap() { pc screenshot --filename="$OUT/${theme}_${w}x${h}_$1.png" >/dev/null 2>&1; }

pc open "$BASE/#/" >/dev/null 2>&1
for size in "1280 600" "1366 650" "1600 900" "1920 1080" "390 844"; do
  w=${size% *}; h=${size#* }
  pc resize "$w" "$h" >/dev/null 2>&1
  for theme in light dark paper; do
    pc eval "() => localStorage.setItem('cangjielab-settings', JSON.stringify({theme:'$theme'}))" >/dev/null 2>&1
    pc reload >/dev/null 2>&1
    go "#/"; snap home
    go "#/courses"; snap courses
    go "#/lesson/root-1-1"; snap lesson
    go "#/practice/root-1-1"; pc press Enter >/dev/null 2>&1; snap practice
    # 完成 root-1-1（日 a、月 b、金 c、木 d），取得結果頁
    for n in 1 2 3 4; do
      g=$(pc eval "() => document.querySelector('.character-row .current')?.innerText ?? ''" 2>/dev/null | grep -A2 '### Result' | sed -n 2p | tr -d '" ')
      case "$g" in
        日) k=a ;; 月) k=b ;; 金) k=c ;; 木) k=d ;; *) k=a ;;
      esac
      pc press "$k" >/dev/null 2>&1
    done
    snap result
    go "#/settings"; snap settings
  done
done
pc close >/dev/null 2>&1
echo "done: $OUT"

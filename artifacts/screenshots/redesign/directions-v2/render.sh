#!/usr/bin/env bash
# 方向預覽 v2：bash artifacts/screenshots/redesign/directions-v2/render.sh
# 需要本機 Worker 於 8787 埠提供已建置的 dist。以 adoptedStyleSheets 注入（Worker CSP 會擋 inline style）。
set -u
BASE=${BASE:-http://127.0.0.1:8787}
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
D="$ROOT/artifacts/screenshots/redesign/directions-v2"
S=dirv2
cd "$ROOT" || exit 1
pc() { npx playwright-cli -s=$S "$@"; }
inject() { # 把檔案以 adoptedStyleSheets 注入目前頁面
  local rel="${1#$ROOT/}"; local css; css=$(node -p "JSON.stringify(require('fs').readFileSync('$rel','utf8'))")
  pc eval "() => { const sh = new CSSStyleSheet(); sh.replaceSync($css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; return 'ok' }" >/dev/null 2>&1
}
tweak() { pc eval "$(cat "$D/preview.js")" >/dev/null 2>&1; }
shot() { pc screenshot --filename="$D/$1" >/dev/null 2>&1; }
result_shown() { pc eval "() => document.querySelector('.result-numbers') ? 'yes' : 'no'" 2>/dev/null | grep -A1 '### Result' | tail -1 | tr -d '" '; }
glyph_now() { pc eval "() => document.querySelector('.character-row .current')?.textContent ?? ''" 2>/dev/null | grep -A1 '### Result' | tail -1 | tr -d '" '; }
hint_code() { pc eval "() => (document.querySelector('.code-hint b')?.textContent ?? '').toLowerCase()" 2>/dev/null | grep -A1 '### Result' | tail -1 | tr -d '" '; }
answer_code() { local c; c=$(hint_code); if [ -z "$c" ] && [ "$(glyph_now)" = "昌" ]; then c=aa; fi; echo "$c"; }
type_code() { local c=$1 j; for ((j=0; j<${#c}; j++)); do pc press "${c:$j:1}" >/dev/null 2>&1; done; pc press Space >/dev/null 2>&1; }

pc open "$BASE/#/" >/dev/null 2>&1
pc resize 1366 650 >/dev/null 2>&1
for dir in precise warm; do
  for theme in light dark; do
    pfx="$dir-$theme"
    pc goto "$BASE/#/" >/dev/null 2>&1
    pc eval "() => localStorage.setItem('cangjielab-settings', JSON.stringify({theme:'$theme'}))" >/dev/null 2>&1
    pc reload >/dev/null 2>&1
    inject "$D/tokens-$([ $dir = precise ] && echo precise || echo warm).css"
    inject "$D/structure.css"
    inject "$D/feel-$dir.css"
    if [ "$dir" = warm ]; then pc eval "() => { window.__combo = 4; return 'ok' }" >/dev/null 2>&1; else pc eval "() => { window.__combo = 0; return 'ok' }" >/dev/null 2>&1; fi
    tweak; shot "$pfx-home.png"

    pc goto "$BASE/#/practice/divide-above" >/dev/null 2>&1
    pc press Enter >/dev/null 2>&1
    pc press "?" >/dev/null 2>&1
    tweak
    for i in 1 2 3 4 5 6 7 8; do
      [ "$(glyph_now)" = "昌" ] && break
      type_code "$(answer_code)"
    done
    pc press "[" >/dev/null 2>&1
    tweak; shot "$pfx-practice-decomposition.png"

    for i in 1 2 3 4 5 6 7 8; do
      [ "$(result_shown)" = "yes" ] && break
      type_code "$(answer_code)"
    done
    tweak; shot "$pfx-result.png"
    echo "$pfx done"
  done
done
pc close >/dev/null 2>&1

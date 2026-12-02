#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
src="$root/extension"
out="$root/dist"

python3 "$root/scripts/make-icons.py"
rm -rf "$out"

for target in chrome firefox safari; do
  dest="$out/$target"
  mkdir -p "$dest"
  rsync -a --exclude 'manifest.*.json' --exclude 'icons/source.png' "$src/" "$dest/"

  case "$target" in
    firefox) cp "$src/manifest.firefox.json" "$dest/manifest.json" ;;
    safari)  cp "$src/manifest.safari.json"  "$dest/manifest.json" ;;
  esac

  (cd "$dest" && zip -qr "$out/meet-assist-$target.zip" .)
  echo "built $target -> $dest"
done

echo
echo "Chrome   chrome://extensions -> Load unpacked -> dist/chrome"
echo "Firefox  about:debugging#/runtime/this-firefox -> Load Temporary Add-on -> dist/firefox/manifest.json"
echo "Safari   xcrun safari-web-extension-converter dist/safari --project-location $out/safari-xcode --macos-only"

#!/usr/bin/env bash
# Renders the branding sources into every Android density and installs the
# splash theme. Run after `npm install` whenever the SVGs change.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/assets/branding"
RES="$ROOT/android/app/src/main/res"
STAGE="$SRC/png"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

mkdir -p "$STAGE" "$TMP"

render() {
  local svg="$1" out="$2" size="$3"
  rsvg-convert -w "$size" -h "$size" "$svg" -o "$out"
}

render "$SRC/icon.svg" "$TMP/icon.png" 1024
render "$SRC/icon-round.svg" "$TMP/icon-round.png" 1024
render "$SRC/splash.svg" "$STAGE/splash-480.png" 480
cp "$TMP/icon.png" "$STAGE/icon-1024.png"
cp "$TMP/icon-round.png" "$STAGE/icon-round-512.png"

for entry in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  density="${entry%%:*}"
  size="${entry##*:}"
  mkdir -p "$RES/mipmap-$density"
  magick "$TMP/icon.png" -resize "${size}x${size}" "$RES/mipmap-$density/ic_launcher.png"
  magick "$TMP/icon-round.png" -resize "${size}x${size}" "$RES/mipmap-$density/ic_launcher_round.png"
done

mkdir -p "$RES/drawable-xxhdpi"
magick "$TMP/icon.png" -resize 288x288 "$RES/drawable-xxhdpi/launch_logo.png"

mkdir -p "$RES/drawable" "$RES/values"
cat > "$RES/drawable/launch_background.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/ink_950" />
    <item>
        <bitmap
            android:gravity="center"
            android:src="@drawable/launch_logo" />
    </item>
</layer-list>
XML

cat > "$RES/values/colors.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ink_950">#0A0A0B</color>
    <color name="brand_500">#E11D2E</color>
    <color name="white">#FFFFFF</color>
</resources>
XML

echo "Branding installed into $RES"

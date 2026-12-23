#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
SDK_DIR="${ANDROID_HOME:-/usr/local/share/android-commandlinetools}"
BUILD_TOOLS="$SDK_DIR/build-tools/36.0.0"
PLATFORM_JAR="$SDK_DIR/platforms/android-36/android.jar"

BUILD_DIR="$SCRIPT_DIR/build"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/gen" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$REPO_ROOT/public/downloads"

# 1. Generate launcher icons from Webhurry's custom folded-W app icon
python3 - <<PY
from PIL import Image
src = Image.open("$REPO_ROOT/public/logo/logo-icon.png").convert("RGBA")
full = Image.open("$REPO_ROOT/public/logo/logo-icon-maskable.png").convert("RGBA")
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for density, px in sizes.items():
    out_dir = f"$SCRIPT_DIR/res/mipmap-{density}"
    import os
    os.makedirs(out_dir, exist_ok=True)
    src.resize((px, px), Image.Resampling.LANCZOS).save(f"{out_dir}/ic_launcher.png", "PNG")
    full.resize((px, px), Image.Resampling.LANCZOS).save(f"{out_dir}/ic_launcher_round.png", "PNG")
PY

# 2. Compile resources & link base APK with aapt2
"$BUILD_TOOLS/aapt2" compile --dir "$SCRIPT_DIR/res" -o "$BUILD_DIR/res.zip"
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD_DIR/unsigned.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$SCRIPT_DIR/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  --auto-add-overlay \
  "$BUILD_DIR/res.zip"

# 3. Compile Java sources against android-36.jar
javac -source 11 -target 11 \
  -classpath "$PLATFORM_JAR" \
  -d "$BUILD_DIR/classes" \
  "$BUILD_DIR/gen/com/webhurry/app/R.java" \
  "$SCRIPT_DIR/src/com/webhurry/app/MainActivity.java"

# 4. Convert .class -> classes.dex via d8 (jar avoids spaces-in-path splitting)
jar cf "$BUILD_DIR/app-classes.jar" -C "$BUILD_DIR/classes" .
"$BUILD_TOOLS/d8" --min-api 24 --lib "$PLATFORM_JAR" --output "$BUILD_DIR/dex" "$BUILD_DIR/app-classes.jar"

# 5. Add classes.dex to APK, align, and sign with local release/debug keystore
(cd "$BUILD_DIR/dex" && zip -q "$BUILD_DIR/unsigned.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f 4 "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/aligned.apk"

KEYSTORE="$SCRIPT_DIR/webhurry-release.keystore"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -alias webhurry \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass webhurry123 -keypass webhurry123 \
    -dname "CN=Webhurry, OU=App, O=Webhurry, L=India, S=IN, C=IN"
fi

OUT_APK="$REPO_ROOT/public/downloads/webhurry-android.apk"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:webhurry123 \
  --key-pass pass:webhurry123 \
  --out "$OUT_APK" \
  "$BUILD_DIR/aligned.apk"

"$BUILD_TOOLS/apksigner" verify "$OUT_APK"
ls -lh "$OUT_APK"

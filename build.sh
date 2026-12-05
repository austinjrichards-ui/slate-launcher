#!/usr/bin/env bash
# Builds Slate.apk with the Debian/Ubuntu Android tools (aapt, dx, zipalign, apksigner).
set -euo pipefail
cd "$(dirname "$0")"
SDK=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build && mkdir -p build/gen build/obj
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$SDK" -J build/gen -F build/res.apk -0 arsc
javac -nowarn -source 8 -target 8 -bootclasspath "$SDK" -cp "$SDK" -d build/obj \
  $(find build/gen -name R.java) src/app/slate/home/*.java 2>&1 | grep -v "^warning" || true
dalvik-exchange --dex --output=build/classes.dex build/obj
cp build/res.apk build/unaligned.apk
(cd build && zip -q unaligned.apk classes.dex)
zipalign -f -p 4 build/unaligned.apk build/aligned.apk
[ -f slate.keystore ] || keytool -genkeypair -keystore slate.keystore -storepass slatehome -keypass slatehome \
  -alias slate -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Slate Launcher" >/dev/null 2>&1
apksigner sign --ks slate.keystore --ks-pass pass:slatehome --ks-key-alias slate --out Slate.apk build/aligned.apk
apksigner verify --verbose Slate.apk | head -5
ls -la Slate.apk

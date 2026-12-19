#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
BT=${BT:-"$ANDROID_HOME/build-tools/35.0.0"}
JAR=${JAR:-"$ANDROID_HOME/platforms/android-35/android.jar"}
export PATH="$BT:$PATH"
mkdir -p build/{classes,dex}
aapt2 compile --dir res -o build/res.zip
aapt2 link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml -A assets build/res.zip
if [[ -n "${ECJ:-}" ]];then
 java -jar "$ECJ" -source 1.8 -target 1.8 -proc:none -encoding UTF-8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d build/classes src/Main.java
else
 javac -source 8 -target 8 -encoding UTF-8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d build/classes src/Main.java
fi
d8 --lib "$JAR" --min-api 26 --output build/dex build/classes/app/notaai/mobile/preview/*.class
(cd build/dex;zip -q -0 ../base.apk classes.dex)
zipalign -f -p 4 build/base.apk build/aligned.apk
if [[ -z "${NOTA_STORE:-}" ]];then
 export NOTA_STORE="$PWD/build/preview.p12"
 export NOTA_PASS=android
 if [[ ! -f "$NOTA_STORE" ]];then
 keytool -genkeypair -keystore "$NOTA_STORE" -alias nota -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=NOTA AI Preview" -storepass:env NOTA_PASS
 fi
fi
apksigner sign --ks "$NOTA_STORE" --ks-pass env:NOTA_PASS --v4-signing-enabled false --out NOTA-AI-15.apk build/aligned.apk
apksigner verify --verbose --print-certs NOTA-AI-15.apk
zipalign -c 4 NOTA-AI-15.apk

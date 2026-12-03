#!/bin/bash
# Builds MHM Kids without Gradle: aapt2 -> javac -> d8 -> align -> apksigner
set -euo pipefail
unset JAVA_TOOL_OPTIONS
cd "$(dirname "$0")"
T=tools; B=build
rm -rf $B && mkdir -p $B/gen $B/classes $B/dex $B/compiled
$T/aapt2 compile --dir res -o $B/compiled/res.zip
$T/aapt2 link -o $B/base.apk -I $T/android.jar -A assets --manifest AndroidManifest.xml \
  --java $B/gen --min-sdk-version 24 --target-sdk-version 34 --version-code 1 --version-name 1.0 \
  $B/compiled/res.zip
javac -source 8 -target 8 -Xlint:-options -encoding UTF-8 -nowarn \
  -bootclasspath $T/android.jar:$T/lambda-stub.jar -d $B/classes $(find src $B/gen -name '*.java')
java -cp $T/d8.jar com.android.tools.r8.D8 --release --min-api 24 --lib $T/android.jar \
  --output $B/dex $(find $B/classes -name '*.class')
cp $B/base.apk $B/unaligned.apk
(cd $B/dex && zip -q -X ../unaligned.apk classes.dex)
python3 $T/align.py $B/unaligned.apk $B/aligned.apk
# signing key: tools/kids-release.jks (alias kids). Keep it: every update must be signed with it.
KS=${KIDS_KS:-$T/kids-release.jks}
KP=${KIDS_KS_PASS:-kids2026key}
java -jar $T/apksigner.jar sign --ks "$KS" --ks-pass pass:$KP --key-pass pass:$KP \
  --ks-key-alias kids --out $B/MHM-Kids.apk $B/aligned.apk
java -jar $T/apksigner.jar verify $B/MHM-Kids.apk && ls -la $B/MHM-Kids.apk

#!/bin/bash
set -eu
umask 077
mode="${1:---local}"
case "$mode" in
  --local|--unsigned|--release) ;;
  *) echo "Usage: bash build.sh [--local|--unsigned|--release]" >&2; exit 2 ;;
esac
case "${OS:-}" in
  Windows_NT) export PYTHONUTF8=1; exec python build-windows.py "$mode" ;;
esac
# Public updates must use the existing signing identity. Never generate one here.
key_file="${BRIDGE_KEYSTORE:-sign.p12}"
release_cert=2260a257037a121715295a7964a1ec986c4c5f9a0858c5d70dbba3b488ba9a4b
if [[ "$mode" == --release && ! -f "$key_file" ]]; then
  echo "Missing release keystore. Use --unsigned for a build without signing." >&2
  exit 1
fi
[[ -f bin/ecj.jar && -f app/assets/packages.zip ]] || { echo "Run python3 bootstrap.py first." >&2; exit 1; }
export PATH="$PWD/bin/android-15:$PATH"
node beta9.cjs
node changes/manifest-worker.cjs
# Avoid including stale classes after a package rename.
mkdir -p build/classes build/dex
find build/classes -type f -name '*.class' -delete
find build/dex -type f -name '*.dex' -delete
java -jar bin/ecj.jar -proc:none -nowarn -1.8 -bootclasspath bin/api.jar:bin/android-15/core-lambda-stubs.jar -d build/classes app/*.java
d8 --min-api 26 --lib bin/api.jar --output build/dex $(find build/classes -name '*.class')
aapt package -f -M app/AndroidManifest.xml -I bin/api.jar -S app/res -A app/assets -F build/base.apk
(cd build/dex; zip -q ../base.apk classes.dex)
zipalign -f 4 build/base.apk build/aligned.apk
zipalign -c 4 build/aligned.apk
if [[ "$mode" == --unsigned ]]; then
  echo 'Unsigned build ready at build/aligned.apk'
  exit 0
fi
if [[ -z "${KEY_PASS:-}" ]]; then
  read -rsp "Enter your signing password (at least 6 characters) " KEY_PASS
  echo
fi
if (( ${#KEY_PASS} < 6 )); then echo "The signing password must be at least 6 characters long." >&2; exit 1; fi
export KEY_PASS
if [[ "$mode" == --local && ! -f "$key_file" ]]; then
  keytool -genkeypair -storepass:env KEY_PASS -keystore "$key_file" -alias mobile -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Bridge Mobile Unofficial Test"
fi
apksigner sign --ks "$key_file" --ks-pass env:KEY_PASS --out build/signed.apk build/aligned.apk
report=$(apksigner verify --verbose --print-certs build/signed.apk)
echo "$report"
if [[ "$mode" == --release ]]; then
  cert=$(awk '/^Signer #1 certificate SHA-256 digest: /{print $NF}' <<<"$report")
  if [[ "$cert" != "$release_cert" ]]; then
    echo "Signing certificate mismatch. Refusing to produce a public update." >&2
    exit 1
  fi
fi
mv build/signed.apk SuperiorBridge-beta12.apk

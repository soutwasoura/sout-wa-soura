set -e
export JAVA_HOME=/workspace/sdk/jdk/jdk-17.0.21.1+2
export PATH=$JAVA_HOME/bin:$PATH
BT=/workspace/sdk/bt/android-14
AJ=/workspace/sdk/plat/android-35/android.jar
cd /workspace/android
rm -rf assets/www build gen classes && mkdir -p assets build gen classes build/dex
cp -r /workspace/app assets/www

# حقن أرقام المتجر (فودافون كاش + واتساب) من ملف مش متتبَّع في git.
# الأرقام مش موجودة في الريبو — مكانها {{VCASH}} و{{WHATSAPP}} في data.js.
ENV_FILE="${ENV_FILE:-/workspace/secret.env}"
if [ -f "$ENV_FILE" ]; then set -a; . "$ENV_FILE"; set +a; fi
: "${VCASH_NUMBER:?VCASH_NUMBER مش موجود — حطه في secret.env}"
: "${WHATSAPP_NUMBER:?WHATSAPP_NUMBER مش موجود — حطه في secret.env}"
: "${KEYSTORE_PASS:?KEYSTORE_PASS مش موجود — حطه في secret.env}"
sed -i "s|{{VCASH}}|$VCASH_NUMBER|g; s|{{WHATSAPP}}|$WHATSAPP_NUMBER|g" assets/www/data.js
if grep -q "{{VCASH}}\|{{WHATSAPP}}" assets/www/data.js; then
  echo "خطأ: فيه placeholders لسه في data.js — الأرقام ما اتحقنتش"; exit 1
fi
echo "أرقام المتجر اتحقنت من $ENV_FILE"
$BT/aapt2 compile --dir res -o build/res.zip
$BT/aapt2 link -o build/app-unsigned.apk -I $AJ --manifest AndroidManifest.xml -R build/res.zip \
  --java gen --min-sdk-version 21 --target-sdk-version 34 -A assets --auto-add-overlay
javac --release 11 -encoding UTF-8 -nowarn -classpath $AJ -d classes $(find src gen -name "*.java")
$BT/d8 --lib $AJ --min-api 21 --release --output build/dex $(find classes -name "*.class")
(cd build/dex && zip -q -u ../app-unsigned.apk classes.dex)
$BT/zipalign -f 4 build/app-unsigned.apk build/app-aligned.apk
$BT/apksigner sign --ks keystore.jks --ks-pass env:KEYSTORE_PASS --key-pass env:KEYSTORE_PASS \
  --out /workspace/sout-wa-soura.apk build/app-aligned.apk
$BT/apksigner verify /workspace/sout-wa-soura.apk && echo "SIGNED OK"
ls -la /workspace/sout-wa-soura.apk

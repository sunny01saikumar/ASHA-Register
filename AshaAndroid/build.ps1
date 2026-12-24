$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$sdk="$HOME\AppData\Local\Android\Sdk"
$tools="$sdk\build-tools\36.0.0"
$platform="$sdk\platforms\android-36\android.jar"
function Assert-ToolSuccess {if($LASTEXITCODE -ne 0){throw "Build failed ($LASTEXITCODE)"}}
node package.cjs
Assert-ToolSuccess
New-Item -ItemType Directory -Force -Path build\classes,build\dex,signing | Out-Null
& "$tools\aapt2.exe" compile --dir res -o build\resources.zip
Assert-ToolSuccess
& "$tools\aapt2.exe" link -I $platform --manifest AndroidManifest.xml -A assets -o build\unsigned.apk build\resources.zip
Assert-ToolSuccess
javac -encoding UTF-8 --release 8 -classpath $platform -d build\classes src\RegisterActivity.java src\RegisterStore.java src\ReviewAlarm.java
Assert-ToolSuccess
jar cf build\classes.jar -C build\classes .
Assert-ToolSuccess
java -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --lib $platform --min-api 26 --output build\dex build\classes.jar
Assert-ToolSuccess
jar uf build\unsigned.apk -C build\dex classes.dex
Assert-ToolSuccess
& "$tools\zipalign.exe" -f 4 build\unsigned.apk build\aligned.apk
Assert-ToolSuccess
if(!(Test-Path signing\key.protected)){
 if(Test-Path signing\field.p12){throw 'Existing key requires original credentials'}
 $bytes=New-Object byte[] 32
 [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
 $secure=ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
 ConvertFrom-SecureString $secure | Set-Content signing\key.protected
}
$secure=Get-Content signing\key.protected | ConvertTo-SecureString
$env:ASHA_PASS=[Net.NetworkCredential]::new('', $secure).Password
try{
 if(!(Test-Path signing\field.p12)){
 keytool -genkeypair -keystore signing\field.p12 -alias field -keyalg RSA -keysize 3072 -validity 10000 -storepass:env ASHA_PASS -keypass:env ASHA_PASS -dname 'CN=ASHA Register Local Prototype'
 Assert-ToolSuccess
 }
 java -jar "$tools\lib\apksigner.jar" sign --ks signing\field.p12 --ks-key-alias field --ks-pass env:ASHA_PASS --out build\ASHA-Register.apk build\aligned.apk
 Assert-ToolSuccess
}finally{$env:ASHA_PASS=$null}
java -jar "$tools\lib\apksigner.jar" verify --verbose build\ASHA-Register.apk
Assert-ToolSuccess
& "$tools\aapt.exe" dump badging build\ASHA-Register.apk | Select-Object -First 10

param(
    [string]$AndroidSdk = '',
    [string]$JdkHome = '',
    [string]$BuildToolsVersion = '35.0.0',
    [string]$Platform = 'android-34'
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root 'app'
$build = Join-Path $root 'build'
$keystoreDir = Join-Path $root 'keystore'
$ks = Join-Path $keystoreDir 'local.jks'
$ksPass = if ($env:JINRISHI_KEYSTORE_PASS) { $env:JINRISHI_KEYSTORE_PASS } else { 'local-dev-only' }
$ksAlias = 'local'

if (-not $JdkHome) { $JdkHome = $env:JAVA_HOME }
if (-not $AndroidSdk) {
    $AndroidSdk = $env:ANDROID_SDK_ROOT
    if (-not $AndroidSdk) { $AndroidSdk = $env:ANDROID_HOME }
}
if (-not $AndroidSdk) { $AndroidSdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }

$javac = Join-Path $JdkHome 'bin\javac.exe'
$btDir = Join-Path $AndroidSdk "build-tools\$BuildToolsVersion"
$androidJar = Join-Path $AndroidSdk "platforms\$Platform\android.jar"

if (-not (Test-Path $javac)) { throw "javac not found. Set JAVA_HOME or pass -JdkHome. Looked in: $javac" }
if (-not (Test-Path (Join-Path $btDir 'aapt2.exe'))) { throw "aapt2 not found. Install build-tools $BuildToolsVersion or pass -AndroidSdk. Looked in: $btDir" }
if (-not (Test-Path $androidJar)) { throw "android.jar not found. Install platform $Platform or pass -AndroidSdk. Looked in: $androidJar" }

function Write-Step($text) { Write-Host "`n== $text ==" -ForegroundColor Green }
function Invoke-Tool($file, [string[]]$arguments) {
    & $file @arguments
    if ($LASTEXITCODE -ne 0) { throw "command failed ($LASTEXITCODE): $file" }
}

$env:JAVA_HOME = $JdkHome
$env:Path = (Join-Path $JdkHome 'bin') + ';' + $btDir + ';' + $env:Path

Write-Host "JDK: $JdkHome"
Write-Host "build-tools: $btDir"
Write-Host "android.jar: $androidJar"

Write-Step 'prepare build'
if (Test-Path $build) { Remove-Item $build -Recurse -Force }
New-Item -ItemType Directory -Force $build | Out-Null
New-Item -ItemType Directory -Force (Join-Path $app 'assets') | Out-Null
Copy-Item (Join-Path $root '..\web\index.html') (Join-Path $app 'assets\index.html') -Force
New-Item -ItemType Directory -Force $keystoreDir | Out-Null

$resZip = Join-Path $build 'resources.zip'
$baseApk = Join-Path $build 'base-unsigned.apk'
$gen = Join-Path $build 'gen'
$classes = Join-Path $build 'classes'
$dexDir = Join-Path $build 'dex'
$classesJar = Join-Path $build 'classes.jar'
$alignedApk = Join-Path $build 'aligned.apk'
$signedApk = Join-Path $build 'signed.apk'
New-Item -ItemType Directory -Force $gen, $classes, $dexDir | Out-Null

Write-Step 'compile resources'
Invoke-Tool (Join-Path $btDir 'aapt2.exe') @('compile', '--dir', (Join-Path $app 'res'), '-o', $resZip)

Write-Step 'link resources'
Invoke-Tool (Join-Path $btDir 'aapt2.exe') @(
    'link', '-o', $baseApk,
    '-I', $androidJar,
    '--manifest', (Join-Path $app 'AndroidManifest.xml'),
    '-A', (Join-Path $app 'assets'),
    '--java', $gen,
    '--min-sdk-version', '24',
    '--target-sdk-version', '34',
    $resZip
)

Write-Step 'compile java'
Invoke-Tool (Join-Path $JdkHome 'bin\javac.exe') @(
    '-encoding', 'UTF-8', '-nowarn',
    '-source', '8', '-target', '8',
    '-bootclasspath', $androidJar,
    '-d', $classes,
    (Join-Path $app 'java\com\jinrishi\app\MainActivity.java')
)

Write-Step 'dex'
Invoke-Tool (Join-Path $JdkHome 'bin\jar.exe') @('cf', $classesJar, '-C', $classes, '.')
Invoke-Tool (Join-Path $btDir 'd8.bat') @(
    '--release', '--min-api', '24',
    '--lib', $androidJar,
    '--output', $dexDir,
    $classesJar
)

Write-Step 'add dex and align'
Invoke-Tool (Join-Path $JdkHome 'bin\jar.exe') @('uf', $baseApk, '-C', $dexDir, 'classes.dex')
Invoke-Tool (Join-Path $btDir 'zipalign.exe') @('-f', '4', $baseApk, $alignedApk)

if (-not (Test-Path $ks)) {
    Write-Step 'create local signing key'
    Invoke-Tool (Join-Path $JdkHome 'bin\keytool.exe') @(
        '-genkeypair', '-v',
        '-keystore', $ks,
        '-storetype', 'PKCS12',
        '-alias', $ksAlias,
        '-keyalg', 'RSA',
        '-keysize', '2048',
        '-validity', '10000',
        '-storepass', $ksPass,
        '-keypass', $ksPass,
        '-dname', 'CN=JinRiShi Dev,OU=OpenSource,O=JinRiShi,L=Shanghai,ST=Shanghai,C=CN'
    )
}

Write-Step 'sign'
Invoke-Tool (Join-Path $btDir 'apksigner.bat') @(
    'sign',
    '--ks', $ks,
    '--ks-key-alias', $ksAlias,
    '--ks-pass', "pass:$ksPass",
    '--key-pass', "pass:$ksPass",
    '--min-sdk-version', '24',
    '--v1-signing-enabled', 'true',
    '--v2-signing-enabled', 'true',
    '--v3-signing-enabled', 'true',
    '--out', $signedApk,
    $alignedApk
)

$final = Join-Path (Split-Path $root -Parent) 'jinrishi.apk'
Copy-Item $signedApk $final -Force

Write-Step 'verify'
Invoke-Tool (Join-Path $btDir 'apksigner.bat') @('verify', '--verbose', $signedApk)
Invoke-Tool (Join-Path $btDir 'aapt2.exe') @('dump', 'badging', $signedApk)

$hash = Get-FileHash -Algorithm SHA256 $final
Write-Host "`nAPK: $final"
Write-Host "size: $((Get-Item $final).Length) bytes"
Write-Host "sha256: $($hash.Hash)"
Write-Host 'This build uses a local development key. Do not use it for official releases.'

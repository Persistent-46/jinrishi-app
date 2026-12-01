param(
    [string]$AndroidSdk = 'D:\Android\android-sdk',
    [string]$JdkHome = '',
    [string]$BuildToolsVersion = '35.0.0',
    [string]$Platform = 'android-34',
    [string]$ApkName = ''
)

# JinRiShi v1.4 internal release build
#
# Difference from android/build.ps1 (the public/open-source script):
#   * signs with the official release keystore instead of a throwaway dev key
#   * keystore password comes from env JINRISHI_KEYSTORE_PASS or keystore\pass.txt
#   * stages sources into an ASCII temp dir, because aapt2 cannot read
#     non-ASCII paths and this project lives under D:\<CJK>\...
#   * writes the APK to ..\release\
#
# This file is ASCII-only on purpose: Windows PowerShell 5.1 decodes .ps1
# files with the system ANSI codepage unless they carry a UTF-8 BOM.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\android\build-release.ps1
#   powershell -ExecutionPolicy Bypass -File .\android\build-release.ps1 -JdkHome "C:\Program Files\Java"

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$project = Split-Path -Parent $root
$sourceApp = Join-Path $root 'app'
$sourceKs = Join-Path $root 'keystore\jinrishi-release.jks'
$ksAlias = 'jinrishi'
$releaseDir = Join-Path $project 'release'
if (-not $ApkName) { $ApkName = 'jinrishi-v1.4.apk' }

function Resolve-JdkHome([string]$Hint) {
    $candidates = New-Object System.Collections.Generic.List[string]
    if ($Hint) { $candidates.Add($Hint) }
    if ($env:JAVA_HOME) { $candidates.Add($env:JAVA_HOME) }
    $bundled = Join-Path $root 'toolchain\jdk'
    if (Test-Path (Join-Path $bundled 'bin\javac.exe')) { $candidates.Add($bundled) }
    if (Test-Path 'C:\Program Files\Java\bin\javac.exe') { $candidates.Add('C:\Program Files\Java') }
    if (Test-Path 'C:\Program Files\Java') {
        Get-ChildItem 'C:\Program Files\Java' -Directory -ErrorAction SilentlyContinue |
            Where-Object { Test-Path (Join-Path $_.FullName 'bin\javac.exe') } |
            ForEach-Object { $candidates.Add($_.FullName) }
    }
    $onPath = Get-Command javac.exe -ErrorAction SilentlyContinue
    if ($onPath) {
        $item = Get-Item $onPath.Source -ErrorAction SilentlyContinue
        if ($item -and $item.Target) {
            $real = @($item.Target)[0]
            if (Test-Path $real) { $candidates.Add((Split-Path (Split-Path $real -Parent) -Parent)) }
        }
        $candidates.Add((Split-Path (Split-Path $onPath.Source -Parent) -Parent))
    }
    foreach ($c in $candidates) {
        if ($c -and (Test-Path (Join-Path $c 'bin\javac.exe'))) { return $c }
    }
    return ''
}

$JdkHome = Resolve-JdkHome $JdkHome
$btDir = Join-Path $AndroidSdk "build-tools\$BuildToolsVersion"
$androidJar = Join-Path $AndroidSdk "platforms\$Platform\android.jar"

if (-not $JdkHome) { throw 'javac not found. Install a JDK 17 or pass -JdkHome.' }
if (-not (Test-Path (Join-Path $btDir 'aapt2.exe'))) { throw "aapt2 not found. Looked in: $btDir" }
if (-not (Test-Path $androidJar)) { throw "android.jar not found. Looked in: $androidJar" }
if (-not (Test-Path $sourceKs)) { throw "release keystore not found: $sourceKs" }
if (-not (Test-Path (Join-Path $sourceApp 'AndroidManifest.xml'))) { throw "app source incomplete: $sourceApp" }

$ksPass = $env:JINRISHI_KEYSTORE_PASS
if (-not $ksPass) {
    $passFile = Join-Path $root 'keystore\pass.txt'
    if (Test-Path $passFile) { $ksPass = (Get-Content $passFile -Raw).Trim() }
}
if (-not $ksPass) {
    throw 'keystore password missing. Set JINRISHI_KEYSTORE_PASS or create android\keystore\pass.txt'
}

$stage = Join-Path $env:TEMP ('jinrishi-build-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
if ($stage -match '[^\x00-\x7F]') { throw "staging path must be ASCII: $stage" }

function Write-Step($text) { Write-Host "`n== $text ==" -ForegroundColor Green }
function Invoke-Tool($file, [string[]]$arguments) {
    & $file @arguments
    if ($LASTEXITCODE -ne 0) { throw "command failed ($LASTEXITCODE): $file" }
}

try {
    Write-Step 'stage sources'
    $app = Join-Path $stage 'app'
    $build = Join-Path $stage 'build'
    $ks = Join-Path $stage 'release.jks'
    New-Item -ItemType Directory -Force $app, $build | Out-Null
    Copy-Item (Join-Path $sourceApp '*') $app -Recurse -Force
    Copy-Item -LiteralPath $sourceKs -Destination $ks -Force
    New-Item -ItemType Directory -Force (Join-Path $app 'assets') | Out-Null
    Copy-Item -LiteralPath (Join-Path $project 'web\index.html') -Destination (Join-Path $app 'assets\index.html') -Force

    $env:JAVA_HOME = $JdkHome
    $env:Path = (Join-Path $JdkHome 'bin') + ';' + $btDir + ';' + $env:Path

    Write-Host "JDK: $JdkHome"
    Write-Host "build-tools: $btDir"
    Write-Host "android.jar: $androidJar"
    Write-Host "stage: $stage"

    $resZip = Join-Path $build 'resources.zip'
    $baseApk = Join-Path $build 'base-unsigned.apk'
    $gen = Join-Path $build 'gen'
    $classes = Join-Path $build 'classes'
    $dexDir = Join-Path $build 'dex'
    $classesJar = Join-Path $build 'classes.jar'
    $alignedApk = Join-Path $build 'aligned.apk'
    $signedApk = Join-Path $build 'jinrishi-signed.apk'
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

    New-Item -ItemType Directory -Force $releaseDir | Out-Null
    $final = Join-Path $releaseDir $ApkName
    Copy-Item -LiteralPath $signedApk -Destination $final -Force

    Write-Step 'verify'
    Invoke-Tool (Join-Path $btDir 'apksigner.bat') @('verify', '--verbose', '--print-certs', $final)
    Invoke-Tool (Join-Path $btDir 'aapt2.exe') @('dump', 'badging', $final)

    $hash = Get-FileHash -Algorithm SHA256 -LiteralPath $final
    Write-Host "`nAPK: $final"
    Write-Host "size: $((Get-Item -LiteralPath $final).Length) bytes"
    Write-Host "sha256: $($hash.Hash)"
} finally {
    Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
}

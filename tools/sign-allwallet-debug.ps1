param(
    [Parameter(Mandatory)][string]$CiApk,
    [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{64}$')][string]$CiSha256,
    [Parameter(Mandatory)][string]$OutputDirectory
)

$ErrorActionPreference = 'Stop'
$buildTools = Join-Path $env:LOCALAPPDATA 'Android/Sdk/build-tools/36.0.0'
$signer = Join-Path $buildTools 'apksigner.bat'
$key = Join-Path $env:USERPROFILE '.android/allwallet-debug.keystore'
$expectedCertificate = 'eb805720a99851ce139899c0116438910599e0aa09bfdece861fcf463f803ae3'

$inputPath = (Resolve-Path -LiteralPath $CiApk).Path
if ((Get-FileHash -LiteralPath $inputPath -Algorithm SHA256).Hash -ine $CiSha256) {
    throw 'CI APK checksum mismatch.'
}
$metadata = & (Join-Path $buildTools 'aapt.exe') dump badging $inputPath
if ($LASTEXITCODE -ne 0 -or -not ($metadata -match "^package: name='uz\.birga\.hamyon\.debug'")) {
    throw 'Only the AllWallet debug package may be signed.'
}
$archive = [IO.Compression.ZipFile]::OpenRead($inputPath)
try {
    $entries = @($archive.Entries | Where-Object FullName -CEQ 'assets/public/config.js')
    if ($entries.Count -ne 1) { throw 'APK must contain one offline debug config.' }
    $reader = [IO.StreamReader]::new($entries[0].Open())
    try {
        $actual = $reader.ReadToEnd().Replace("`r`n", "`n")
        $expected = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '../config.debug.js')).Replace("`r`n", "`n")
        if ($actual -cne $expected) { throw 'Public release signing refuses staging or modified backend config.' }
    }
    finally { $reader.Dispose() }
}
finally { $archive.Dispose() }
if (-not (Test-Path -LiteralPath $key -PathType Leaf)) {
    throw 'Persistent AllWallet debug keystore is missing. Restore it locally.'
}

$outDir = (New-Item -ItemType Directory -Path $OutputDirectory -Force).FullName
$output = Join-Path $outDir 'allwallet-debug.apk'
$checksum = "$output.sha256"
$candidate = Join-Path $outDir "allwallet-signing-$([Guid]::NewGuid()).apk"
if ((Test-Path -LiteralPath $output) -or (Test-Path -LiteralPath $checksum)) {
    throw 'Choose a new output directory for this signed build.'
}
try {
    & $signer sign --ks $key --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --v4-signing-enabled false --out $candidate $inputPath
    if ($LASTEXITCODE -ne 0) { throw 'APK signing failed.' }
    $report = & $signer verify --print-certs $candidate
    $certs = @($report | Select-String '^Signer #[0-9]+ certificate SHA-256 digest:')
    if ($LASTEXITCODE -ne 0 -or $certs.Count -ne 1 -or ($certs[0].Line -split '\s+')[-1] -cne $expectedCertificate) {
        throw 'Signed APK does not match the pinned AllWallet debug certificate.'
    }
    & (Join-Path $buildTools 'zipalign.exe') -c -P 16 4 $candidate
    if ($LASTEXITCODE -ne 0) { throw 'APK ZIP alignment verification failed.' }
    Move-Item -LiteralPath $candidate -Destination $output
    $hash = (Get-FileHash -LiteralPath $output -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  allwallet-debug.apk" | Set-Content -LiteralPath $checksum -Encoding ascii
    Write-Output $output
}
finally {
    if (Test-Path -LiteralPath $candidate) { Remove-Item -LiteralPath $candidate }
}

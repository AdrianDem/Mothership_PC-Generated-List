#requires -Version 7.0
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^[0-9A-Fa-f]{40}$')]
    [string] $Thumbprint,

    [Parameter(Mandatory)]
    [ValidatePattern('^https?://')]
    [string] $TimestampUrl
)

$ErrorActionPreference = 'Stop'
if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
    throw 'Windows signing requires Windows and the Windows SDK.'
}

$config = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'src-tauri/tauri.windows.conf.json') | ConvertFrom-Json
$publisher = $config.bundle.publisher
$certificate = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert |
    Where-Object Thumbprint -EQ $Thumbprint |
    Select-Object -First 1

if (!$certificate -or !$certificate.HasPrivateKey) {
    throw 'The specified code-signing certificate with its private key is unavailable in CurrentUser\My.'
}
if ($certificate.NotBefore -gt (Get-Date) -or $certificate.NotAfter -lt (Get-Date)) {
    throw 'The specified code-signing certificate is outside its validity period.'
}
if ($certificate.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false) -cne $publisher) {
    throw "The certificate publisher must match '$publisher'."
}

$version = (Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot '../VERSION')).Trim()
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid release version.' }

$overlay = Join-Path ([IO.Path]::GetTempPath()) "flight-ledger-signing-$([guid]::NewGuid()).json"
try {
    @{
        bundle = @{
            windows = @{
                certificateThumbprint = $certificate.Thumbprint
                digestAlgorithm = 'sha256'
                timestampUrl = $TimestampUrl
                tsp = $true
            }
        }
    } | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $overlay -Encoding ascii

    Push-Location $PSScriptRoot
    try {
        npm.cmd run tauri build -- --target x86_64-pc-windows-msvc --config $overlay
        if ($LASTEXITCODE -ne 0) { throw "Tauri build failed with exit code $LASTEXITCODE." }
    } finally {
        Pop-Location
    }

    $targetRoot = if ($env:CARGO_TARGET_DIR) {
        [IO.Path]::GetFullPath($env:CARGO_TARGET_DIR, $PSScriptRoot)
    } else {
        Join-Path $PSScriptRoot 'src-tauri/target'
    }
    $release = Join-Path $targetRoot 'x86_64-pc-windows-msvc/release'
    $installer = Join-Path $release "bundle/nsis/Flight Ledger_${version}_x64-setup.exe"
    foreach ($path in @((Join-Path $release 'flight-ledger.exe'), $installer)) {
        $signature = Get-AuthenticodeSignature -LiteralPath $path
        if ($signature.Status -ne 'Valid' -or
            $signature.SignerCertificate.Thumbprint -ne $certificate.Thumbprint -or
            !$signature.TimeStamperCertificate) {
            throw "Signature verification failed for '$path': $($signature.Status)."
        }
    }
    Write-Output $installer
} finally {
    Remove-Item -LiteralPath $overlay -ErrorAction SilentlyContinue
}

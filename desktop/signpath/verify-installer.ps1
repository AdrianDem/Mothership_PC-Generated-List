#requires -Version 7.0
param(
    [Parameter(Mandatory)] [string] $Path,
    [Parameter(Mandatory)] [string] $Version
)
$ErrorActionPreference = 'Stop'
$file = Get-Item -LiteralPath $Path
if ($file.VersionInfo.ProductName -cne 'Flight Ledger' -or
    $file.VersionInfo.ProductVersion -cne $Version) {
    throw 'The Windows installer product metadata does not match the release.'
}
$signature = Get-AuthenticodeSignature -LiteralPath $file.FullName
if ($signature.Status -ne 'Valid' -or !$signature.SignerCertificate -or !$signature.TimeStamperCertificate) {
    throw "The installer must have a valid, timestamped Authenticode signature. Found: $($signature.Status)."
}
$publisher = $signature.SignerCertificate.GetNameInfo(
    [System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false)
if ($publisher -cne 'SignPath Foundation') {
    throw "Unexpected Windows signing publisher: $publisher."
}
Write-Output "Verified Flight Ledger $Version, signed by $publisher."

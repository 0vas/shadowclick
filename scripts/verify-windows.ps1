param([Parameter(Mandatory)][string]$File)
$ErrorActionPreference = 'Stop'
$sig = Get-AuthenticodeSignature -LiteralPath $File
if ($sig.Status -ne 'Valid' -or $sig.SignatureType -ne 'Authenticode') {
    throw "Invalid Authenticode signature for $File ($($sig.Status))"
}
$publisher = $sig.SignerCertificate.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false)
if ($publisher -cne 'SignPath Foundation' -or !$sig.TimeStamperCertificate) {
    throw "Unexpected publisher or missing timestamp for $File"
}

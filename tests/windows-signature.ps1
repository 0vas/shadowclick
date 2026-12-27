# Exercise the release gate without a certificate or a network request.
$ErrorActionPreference = 'Stop'
function Get-AuthenticodeSignature([string]$LiteralPath) {
    return $fixture
}
foreach ($case in 'valid','unsigned','wrong publisher','no timestamp','catalog') {
    $cert = [pscustomobject]@{ Name = 'SignPath Foundation' }
    $cert | Add-Member ScriptMethod GetNameInfo { $this.Name }
    $fixture = [pscustomobject]@{
        Status = 'Valid'
        SignatureType = 'Authenticode'
        SignerCertificate = $cert
        TimeStamperCertificate = $true
    }
    switch ($case) {
        'unsigned' { $fixture.Status = 'NotSigned' }
        'wrong publisher' { $cert.Name = 'Different Publisher' }
        'no timestamp' { $fixture.TimeStamperCertificate = $null }
        'catalog' { $fixture.SignatureType = 'Catalog' }
    }
    $passed = $true
    try { & "$PSScriptRoot/../scripts/verify-windows.ps1" ShadowClick.exe }
    catch { $passed = $false }
    if ($passed -ne ($case -eq 'valid')) { throw "Unexpected verification result for $case" }
}

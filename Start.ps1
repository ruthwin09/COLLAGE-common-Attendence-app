Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath '.\data\campus.sqlite') -and -not $env:ADMIN_PASSWORD) {
    do {
        $secret = Read-Host 'Create admin password (12 to 128 characters)' -AsSecureString
    } until ($secret.Length -ge 12 -and $secret.Length -le 128)
    $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
}
try {
    node server.mjs
} finally {
    Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
}

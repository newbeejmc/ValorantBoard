# Run from a local PowerShell with the existing SSH key alias.
[CmdletBinding()]
param([switch]$Repair)
$ErrorActionPreference = 'Stop'
$target = 'valorantboard-vps-key'
$domain = 'dsgtacticboard.cloud'
$port = 27604
$options = @('-o','StrictHostKeyChecking=yes','-o','BatchMode=yes','-o','ConnectTimeout=10')
function Invoke-BoardSsh([string]$Command) {
    & ssh.exe @options $target $Command
    if ($LASTEXITCODE -ne 0) { throw "SSH or remote check failed ($LASTEXITCODE). Check the preceding output." }
}
function Test-BoardPublic {
    $url = "https://${domain}:$port"
    $health = & curl.exe -fsS --max-time 12 "$url/health"
    if ($LASTEXITCODE -ne 0 -or $health -ne 'ValorantBoard OK') { return $false }
    $hello = & curl.exe -fsS --max-time 12 -H "Origin: $url" "$url/socket.io/?EIO=4&transport=polling"
    return ($LASTEXITCODE -eq 0 -and $hello -match '^0\{"sid":')
}
$addresses = @([System.Net.Dns]::GetHostAddresses($domain) | ForEach-Object { $_.IPAddressToString })
Write-Host "DNS $domain -> $addresses"
if (Test-BoardPublic) {
    Write-Host "Public HTTPS and Socket.IO handshake OK: https://${domain}:$port/"
    return
}
Invoke-BoardSsh 'hostname; head -n 2 /etc/os-release; node -v; command -v certbot || echo Certbot-missing; systemctl is-active valorantboard nginx; ss -lnt | grep -E ":(80|443|4175) "; nginx -t; curl -fsS --max-time 5 http://127.0.0.1:4175/health; echo'
if (!$Repair) { Write-Host 'Diagnostics only. Use -Repair to install missing packages and enable HTTPS.'; return }
if ($addresses -notcontains '103.236.82.211') { throw 'Unexpected A record. Check DNS before issuing a certificate.' }
$nonce = [guid]::NewGuid().ToString('N')
$folder = "/root/board-repair-$nonce"
$challenge = "/.well-known/acme-challenge/$nonce"
Invoke-BoardSsh "mkdir -m 700 $folder"
try {
    & scp.exe @options (Join-Path $PSScriptRoot 'repair-vps.sh') (Join-Path $PSScriptRoot 'nginx-valorantboard.conf') (Join-Path $PSScriptRoot 'nginx-valorantboard-http.conf') "${target}:$folder/"
    if ($LASTEXITCODE -ne 0) { throw 'Failed to copy configuration files.' }
    Invoke-BoardSsh "cd $folder && sed -i 's/\r$//' repair-vps.sh && bash -n repair-vps.sh && bash repair-vps.sh prepare $nonce"
    $mode = Invoke-BoardSsh "cd $folder && bash repair-vps.sh status $nonce"
    if ($mode -ne 'valid') {
        $result = & curl.exe -fsS --max-time 12 "http://$domain$challenge"
        if ($LASTEXITCODE -ne 0 -or $result -ne $nonce) {
            throw 'Public HTTP challenge failed. Check port 80 NAT website mapping, ICP access, AAAA and firewall. No certificate requested.'
        }
        Write-Host 'Review the certificate provider prompts in this terminal.'
        & ssh.exe @options -t $target "cd $folder && bash repair-vps.sh issue $nonce"
        if ($LASTEXITCODE -ne 0) { throw 'Certificate issuance failed. HTTP challenge configuration retained.' }
    }
    Invoke-BoardSsh "cd $folder && bash repair-vps.sh activate $nonce"
    if (!(Test-BoardPublic)) { throw 'Local TLS works but public check failed. Verify Tianhuoyun TCP 27604 -> 443 mapping and inbound policy.' }
    Write-Host "Verified HTTPS and Socket.IO: https://${domain}:$port/"
} finally {
    Invoke-BoardSsh "rm -f /var/www/letsencrypt$challenge $folder/repair-vps.sh $folder/nginx-valorantboard.conf $folder/nginx-valorantboard-http.conf; rmdir $folder"
}

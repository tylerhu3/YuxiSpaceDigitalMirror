# Mirror Wi-Fi Diagnostic & ScreenSaverTime Probe Script (PowerShell 5.1 compatible)
# Run while connected to mirror Wi-Fi: YUXI SPACE_AP_d1fb58_3627 (192.168.43.1)

$BaseIp   = "192.168.43.1"
$BaseUrl  = "http://$BaseIp/cgi-bin/Config.cgi"
$LogFile  = Join-Path $PSScriptRoot "mirror_probe_results.txt"

function Write-Log {
    param([string]$Text)
    Write-Host $Text
    Add-Content -Path $LogFile -Value $Text -Encoding UTF8
}

function Invoke-MirrorGet {
    param([string]$Url)
    $client = $null
    try {
        $uri = [System.Uri]$Url
        $client = New-Object System.Net.Sockets.TcpClient
        $async = $client.BeginConnect($uri.Host, $uri.Port, $null, $null)
        if (-not $async.AsyncWaitHandle.WaitOne(5000, $false)) {
            throw "Connection timed out after 5s"
        }
        $client.EndConnect($async)
        $client.ReceiveTimeout = 2500
        $client.SendTimeout = 3000

        $stream = $client.GetStream()
        $reqText = "GET $($uri.PathAndQuery) HTTP/1.0`r`nHost: $($uri.Host)`r`nConnection: close`r`n`r`n"
        $reqBytes = [System.Text.Encoding]::ASCII.GetBytes($reqText)
        $stream.Write($reqBytes, 0, $reqBytes.Length)
        $stream.Flush()

        $ms = New-Object System.IO.MemoryStream
        $buf = New-Object byte[] 4096
        while ($true) {
            try {
                $read = $stream.Read($buf, 0, $buf.Length)
                if ($read -le 0) { break }
                $ms.Write($buf, 0, $read)
            }
            catch [System.IO.IOException] {
                if ($ms.Length -gt 0) { break }
                throw
            }
        }

        $rawAll = [System.Text.Encoding]::UTF8.GetString($ms.ToArray())
        $ms.Dispose()

        $status = "RAW"
        $body = $rawAll
        $sepMatch = [regex]::Match($rawAll, "\r\n\r\n")
        if (-not $sepMatch.Success) { $sepMatch = [regex]::Match($rawAll, "\n\n") }
        if (-not $sepMatch.Success) { $sepMatch = [regex]::Match($rawAll, "(?:\r\n|\n|\r){2}") }

        if ($sepMatch.Success) {
            $headerPart = $rawAll.Substring(0, $sepMatch.Index)
            $body = $rawAll.Substring($sepMatch.Index + $sepMatch.Length)
            $firstLine = ($headerPart -split "\r\n|\n|\r")[0]
            if ($firstLine -match "HTTP/\S+\s+(\d+)") {
                $status = $matches[1]
            }
        }

        return [PSCustomObject]@{
            Ok      = $true
            Status  = $status
            Content = ($body -replace "\r\n|\r|\n", " | ").Trim()
            Raw     = $body
        }
    }
    catch {
        return [PSCustomObject]@{
            Ok      = $false
            Status  = "ERR"
            Content = $_.Exception.Message
            Raw     = ""
        }
    }
    finally {
        if ($client) { $client.Close() }
    }
}

# Start fresh log
Set-Content -Path $LogFile -Value ("=== Mirror Probe Log: " + (Get-Date -Format "yyyy-MM-dd HH:mm:ss") + " ===") -Encoding UTF8
Write-Log "Target: $BaseUrl"
Write-Log ""

# ------------------------------------------------------------------
# STEP 0: Connectivity check & capture initial ScreenSaverTime
# ------------------------------------------------------------------
Write-Log "--- STEP 0: Connectivity & Initial State ---"
$initCheck = Invoke-MirrorGet "${BaseUrl}?action=get&property=Camera.Menu.ScreenSaverTime"
Write-Log "Initial ScreenSaverTime -> [$($initCheck.Status)] $($initCheck.Content)"
if (-not $initCheck.Ok) {
    Write-Log "ERROR: Could not reach $BaseIp. Make sure you are connected to Wi-Fi 'YUXI SPACE_AP_d1fb58_3627' and re-run."
    exit 1
}

# ------------------------------------------------------------------
# STEP 1: Dump all Config.cgi namespaces & web root
# ------------------------------------------------------------------
Write-Log ""
Write-Log "--- STEP 1: Read-Only Property & Endpoint Dump ---"

$ReadQueries = @(
    "http://$BaseIp/",
    "$BaseUrl",
    "${BaseUrl}?action=get&property=*",
    "${BaseUrl}?action=get&property=Camera.Menu.*",
    "${BaseUrl}?action=get&property=Camera.Operator.*",
    "${BaseUrl}?action=get&property=Camera.Preview.*",
    "${BaseUrl}?action=get&property=Net.*",
    "${BaseUrl}?action=get&property=UI.*",
    "${BaseUrl}?action=get&property=system.*",
    "${BaseUrl}?action=get&property=wireless.*",
    "${BaseUrl}?action=get&property=Camera.Menu.ScreenSaver",
    "${BaseUrl}?action=get&property=Camera.Menu.LCDPowerSave",
    "${BaseUrl}?action=get&property=Camera.Menu.PowerOffDelay",
    "${BaseUrl}?action=get&property=Camera.Menu.AutoPowerOff",
    "${BaseUrl}?action=get&property=Camera.Menu.Backlight"
)

foreach ($q in $ReadQueries) {
    $r = Invoke-MirrorGet $q
    $preview = $r.Content
    if ($preview.Length -gt 2000) {
        $preview = $preview.Substring(0, 2000) + "... [truncated]"
    }
    Write-Log "GET $q"
    Write-Log "  -> [$($r.Status)] $preview"
}

# ------------------------------------------------------------------
# STEP 2: Interactive Touchscreen Menu Capture (Optional)
# ------------------------------------------------------------------
Write-Log ""
Write-Log "--- STEP 2: Touchscreen Menu Mapping (Optional) ---"
Write-Host ""
Write-Host "OPTIONAL: Let's map every Screensaver option shown on the mirror's touchscreen." -ForegroundColor Cyan
Write-Host "For each option in the mirror's Settings -> Screensaver menu:" -ForegroundColor Cyan
Write-Host "  1. Select an option on the mirror touchscreen." -ForegroundColor Cyan
Write-Host "  2. Type the label shown on the mirror (e.g. 'Off', '1min', '3min') and press Enter." -ForegroundColor Cyan
Write-Host "  3. When done (or to skip), just press Enter with an empty line." -ForegroundColor Cyan
Write-Host ""

while ($true) {
    $label = Read-Host "Touchscreen option label (or press Enter to continue to automated tests)"
    if ([string]::IsNullOrWhiteSpace($label)) {
        break
    }
    $valResp = Invoke-MirrorGet "${BaseUrl}?action=get&property=Camera.Menu.ScreenSaverTime"
    Write-Log "UI Label '$label' -> [$($valResp.Status)] $($valResp.Content)"
}

# ------------------------------------------------------------------
# STEP 3: Automated set + get sweep on Camera.Menu.ScreenSaverTime
# ------------------------------------------------------------------
Write-Log ""
Write-Log "--- STEP 3: Automated Set/Get Sweep on Camera.Menu.ScreenSaverTime ---"

$TestValues = @(
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10",
    "30", "60", "180", "300", "600", "1800",
    "OFF", "10S", "30S", "10SEC", "30SEC", "1MIN", "2MIN", "3MIN", "5MIN", "10MIN", "15MIN", "30MIN"
)

foreach ($v in $TestValues) {
    $setUrl = "${BaseUrl}?action=set&property=Camera.Menu.ScreenSaverTime&value=$v"
    $getUrl = "${BaseUrl}?action=get&property=Camera.Menu.ScreenSaverTime"

    $setRes = Invoke-MirrorGet $setUrl
    Start-Sleep -Milliseconds 250
    $getRes = Invoke-MirrorGet $getUrl

    Write-Log ("SET '{0}' -> [{1}] {2}  ||  GET -> [{3}] {4}" -f $v, $setRes.Status, $setRes.Content, $getRes.Status, $getRes.Content)
}

# ------------------------------------------------------------------
# STEP 4: Set a final value for live testing
# ------------------------------------------------------------------
Write-Log ""
Write-Log "--- STEP 4: Final Value Selection ---"
Write-Host ""
$finalVal = Read-Host "Enter a value to leave ScreenSaverTime set to (default: 60, or e.g. 0 for Off, 1800, 30MIN)"
if ([string]::IsNullOrWhiteSpace($finalVal)) {
    $finalVal = "60"
}
$finalSet = Invoke-MirrorGet "${BaseUrl}?action=set&property=Camera.Menu.ScreenSaverTime&value=$finalVal"
Start-Sleep -Milliseconds 250
$finalGet = Invoke-MirrorGet "${BaseUrl}?action=get&property=Camera.Menu.ScreenSaverTime"
Write-Log ("FINAL SET '{0}' -> [{1}] {2}  ||  GET -> [{3}] {4}" -f $finalVal, $finalSet.Status, $finalSet.Content, $finalGet.Status, $finalGet.Content)

Write-Log ""
Write-Log "=== Done! Results saved to: $LogFile ==="
Write-Host ""
Write-Host "All done! Reconnect to the internet and tell Antigravity you ran the script." -ForegroundColor Green

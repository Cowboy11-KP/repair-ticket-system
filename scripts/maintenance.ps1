[CmdletBinding()]
param(
    [ValidateSet('Check','Backup','Install')]
    [string]$Mode = 'Check',
    [switch]$Notify
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $root
$folder = Join-Path $root 'backups'
$null = New-Item -ItemType Directory -Force -Path $folder
$log = Join-Path $folder 'maintenance.log'

function Write-RepairDeskLog([string]$Message) {
    $line = "$(Get-Date -Format o) $Mode $Message"
    Add-Content -LiteralPath $log -Value $line -Encoding UTF8
    Write-Output $line
}

if ($Mode -eq 'Install') {
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
    $account = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
    $principal = New-ScheduledTaskPrincipal -UserId $account -LogonType Interactive -RunLevel Limited
    $triggers = @{
        Backup = New-ScheduledTaskTrigger -Daily -At '19:00'
        Check = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
    }
    foreach ($job in 'Backup','Check') {
        $name = "RepairDesk-$job"
        $argsText = "-NoProfile -ExecutionPolicy RemoteSigned -NonInteractive -WindowStyle Hidden -File `"$PSCommandPath`" -Mode $job -Notify"
        $action = New-ScheduledTaskAction -Execute "$PSHOME\powershell.exe" -Argument $argsText -WorkingDirectory $root
        $existing = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
        if ($existing) {
            if ($existing.Actions.Arguments -ne $argsText) { throw "Task name in use: $name" }
            Write-Output "$name already installed"
            continue
        }
        Register-ScheduledTask -TaskName $name -Action $action -Trigger $triggers[$job] -Principal $principal -Settings $settings
    }
    return
}

$marker = Join-Path $folder "$Mode.failed"
try {
    if ($Mode -eq 'Backup') {
        $env:BACKUP_DIR = $folder.Replace('\','/')
        $env:BACKUP_PREFIX = 'repairdesk-daily'
        $env:KEEP_DAYS = '7'
        & "$env:ProgramFiles\Git\bin\bash.exe" scripts/backup.sh
        if ($LASTEXITCODE -ne 0) { throw 'Backup failed. Check Docker, MySQL and free disk space.' }
        $latest = Get-ChildItem -LiteralPath $folder -Filter 'repairdesk-daily-*.sql.gz' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if (!$latest) { throw 'Missing backup file.' }
        Write-RepairDeskLog "OK $($latest.Name)"
    } else {
        $port = docker compose port web 80
        if ($LASTEXITCODE -ne 0 -or $port -notmatch ':(\d+)$') { throw 'Web service unavailable.' }
        $health = Invoke-RestMethod -Uri "http://127.0.0.1:$($Matches[1])/api/health" -TimeoutSec 10
        if ($health.status -ne 'ok' -or $health.db -ne 'connected') { throw 'API or database unavailable.' }
        $latest = Get-ChildItem -LiteralPath $folder -Filter 'repairdesk-daily-*.sql.gz' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if (!$latest -or $latest.LastWriteTime -lt (Get-Date).AddHours(-26)) { throw 'Daily backup missing or older than 26 hours.' }
        if ((Test-Path -LiteralPath $marker) -or !$Notify) { Write-RepairDeskLog 'OK web, API, MySQL and backup' }
    }
    if (Test-Path -LiteralPath $marker) { Remove-Item -LiteralPath $marker }
} catch {
    $message = $_.Exception.Message
    $previous = Get-Item -LiteralPath $marker -ErrorAction SilentlyContinue
    if (!$previous -or $previous.LastWriteTime -lt (Get-Date).AddHours(-1)) {
        Write-RepairDeskLog "FAILED $message"
        Set-Content -LiteralPath $marker -Value $message
        if ($Notify) { $null = (New-Object -ComObject WScript.Shell).Popup("$Mode failed. See $log", 30, 'RepairDesk', 48) }
    }
    throw
}

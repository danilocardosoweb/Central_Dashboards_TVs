<#
  Faz a Central local ligar sozinha quando você entrar no Windows (sem janela aberta).
  Uso:  powershell -ExecutionPolicy Bypass -File scripts\instalar-inicio-automatico.ps1          (instala)
        powershell -ExecutionPolicy Bypass -File scripts\instalar-inicio-automatico.ps1 -Remover  (desinstala)
#>
param([switch]$Remover)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$taskName = "Central de TVs (local)"

if ($Remover) {
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue
    Write-Output "Início automático removido."
    return
}

$node = (Get-Command node -ErrorAction Stop).Source
$logDir = Join-Path $root "logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$command = "`"$node`" server\index.mjs >> logs\central.log 2>&1"
$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c $command" -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
    -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero)
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Write-Output "Pronto. A Central vai ligar sozinha quando você entrar no Windows (registro em logs\central.log)."
Write-Output "Para ligar agora sem reiniciar: Start-ScheduledTask -TaskName '$taskName'"

<#
  Gera o ZIP do aplicativo Roku já apontando para esta Central local.
  Uso:  powershell -ExecutionPolicy Bypass -File scripts\package-roku.ps1
        (usa o endereço do config.json ou o IP deste PC)
        powershell -ExecutionPolicy Bypass -File scripts\package-roku.ps1 -CentralUrl http://192.168.0.122:8787 -ReserveUrl http://192.168.0.159:8787 -Force
  Gera 1 pacote geral + 1 pacote por TV (nomes em scripts
oku-tv-monitor.config.json). Cada pacote por TV já abre
  sozinho na estação com o mesmo nome (a estação precisa existir na Central, em "TVs e setores").
#>
param(
    [string]$CentralUrl = "",
    [string]$ReserveUrl = "",
    [switch]$Force
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root "roku"
$manifestPath = Join-Path $source "manifest"
if (-not (Test-Path -LiteralPath $manifestPath)) { throw "Manifesto Roku não encontrado em $source" }

# --- endereços da Central ----------------------------------------------------------------
$config = $null
$configPath = Join-Path $root "config.json"
if (Test-Path -LiteralPath $configPath) { $config = Get-Content -LiteralPath $configPath -Raw -Encoding UTF8 | ConvertFrom-Json }
$port = 8787
if ($config -and $config.porta) { $port = [int]$config.porta }

$addresses = @(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" } |
    Sort-Object @{ Expression = { if ($_.InterfaceAlias -match 'Wi-?Fi|Wireless|Sem fio') { 1 } else { 0 } } }, InterfaceMetric |
    ForEach-Object { "http://$($_.IPAddress):$port" })

if ([string]::IsNullOrWhiteSpace($CentralUrl)) {
    if ($config -and $config.enderecoPublico) { $CentralUrl = [string]$config.enderecoPublico }
    elseif ($addresses.Count -gt 0) { $CentralUrl = $addresses[0] }
    else { throw "Não encontrei o IP deste PC. Informe -CentralUrl http://192.168.0.x:$port" }
}
$CentralUrl = $CentralUrl.TrimEnd('/')
if ([string]::IsNullOrWhiteSpace($ReserveUrl)) {
    if ($config -and $config.enderecoReserva) { $ReserveUrl = [string]$config.enderecoReserva }
    else {
        $other = $addresses | Where-Object { $_ -ne $CentralUrl } | Select-Object -First 1
        if ($other) { $ReserveUrl = $other } else { $ReserveUrl = $CentralUrl }
    }
}
$ReserveUrl = $ReserveUrl.TrimEnd('/')

# --- versão ------------------------------------------------------------------------------
$versionLine = Get-Content -LiteralPath $manifestPath | Where-Object { $_ -match '^build_version=(\d+)\s*$' } | Select-Object -First 1
if (-not $versionLine -or $versionLine -notmatch '^build_version=(\d+)\s*$') { throw "build_version não encontrado no manifesto Roku." }
$buildVersion = [int]$Matches[1]

$dist = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $dist | Out-Null

# Pacotes: o geral (a TV escolhe a estação no controle) e um por TV do monitor.
$packages = @(@{ Name = ""; File = "Central_Local_TVs_Roku_V_$buildVersion.zip" })
$monitorConfig = Join-Path $PSScriptRoot "roku-tv-monitor.config.json"
if (Test-Path -LiteralPath $monitorConfig) {
    foreach ($station in (Get-Content -LiteralPath $monitorConfig -Raw -Encoding UTF8 | ConvertFrom-Json).stations) {
        $slug = (($station.name -replace '[^\p{L}\p{N}]+', '_').Trim('_'))
        $packages += @{ Name = [string]$station.name; File = "Central_Local_V_${buildVersion}_$slug.zip" }
    }
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$skip = @("README.md", "bsconfig.json", "splash_hd.png", "splash_fhd.png", "splash_hd.jpg", "splash_fhd.jpg", "emergency.mp4")

foreach ($package in $packages) {
    $outputPath = Join-Path $dist $package.File
    if (Test-Path -LiteralPath $outputPath) {
        if ($Force) { Remove-Item -LiteralPath $outputPath -Force }
        else { throw "O pacote $($package.File) já existe. Aumente build_version no manifesto (para preservar a versão anterior) ou use -Force." }
    }
    # cópia de trabalho com os endereços (e a estação padrão) trocados
    $stage = Join-Path $dist "staging"
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
    Copy-Item -LiteralPath $source -Destination $stage -Recurse
    $scene = Join-Path $stage "components\MainScene.brs"
    $text = Get-Content -LiteralPath $scene -Raw -Encoding UTF8
    $text = $text.Replace("__CENTRAL_URL_RESERVA__", $ReserveUrl).Replace("__CENTRAL_URL__", $CentralUrl).Replace("__ESTACAO_PADRAO__", $package.Name.Replace('"', ''))
    if ($text -match "__CENTRAL_URL|__ESTACAO_PADRAO__") { throw "Sobrou um marcador sem substituir em MainScene.brs." }
    [System.IO.File]::WriteAllText($scene, $text, (New-Object System.Text.UTF8Encoding($false)))

    $archive = [System.IO.Compression.ZipFile]::Open($outputPath, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($file in (Get-ChildItem -LiteralPath $stage -File -Recurse -Force | Where-Object { $_.Name -notin $skip })) {
            $entry = $file.FullName.Substring($stage.Length).TrimStart([char[]]@('\', '/')).Replace('\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $entry, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
    }
    finally { $archive.Dispose() }
    Remove-Item -LiteralPath $stage -Recurse -Force
    $label = if ($package.Name) { "TV: $($package.Name)" } else { "Geral (escolher a TV no controle)" }
    Write-Output ("{0,-34} {1}" -f $label, $outputPath)
}

Write-Output ""
Write-Output "Versão: V_$buildVersion"
Write-Output "Endereço principal: $CentralUrl/api/state"
Write-Output "Endereço reserva:   $ReserveUrl/api/state"

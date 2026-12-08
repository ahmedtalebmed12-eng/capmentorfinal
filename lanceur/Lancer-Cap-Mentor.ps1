# Lance Cap Mentor en local : moteur IA (port 8765) puis site Laravel (port 8082).
# Double-cliquer sur "Lancer Cap Mentor" (Bureau) ; les serveurs tournent en arriere-plan.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Logs = Join-Path $Root 'storage\logs'
$Php = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Packages\PHP.PHP.8.4_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe'
$Python = Join-Path $Root 'services\cap-mentor-engine\.venv-win\Scripts\python.exe'
$Url = 'http://127.0.0.1:8082'
$Host.UI.RawUI.WindowTitle = 'Cap Mentor - demarrage'

function Step($text) { Write-Host ''; Write-Host "  > $text" -ForegroundColor Cyan }
function Ok($text) { Write-Host "    OK  $text" -ForegroundColor Green }
function Fail($text) {
    Write-Host ''
    Write-Host "    PROBLEME : $text" -ForegroundColor Red
    Write-Host "    Journaux : $Logs\lanceur-*.log" -ForegroundColor Yellow
    if (-not $env:CAP_LAUNCHER_NO_PAUSE) { Read-Host '    Appuyez sur Entree pour fermer' }
    exit 1
}
function Stop-CapMentor {
    foreach ($port in 8082, 8765) {
        $ids = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($id in $ids) { try { Stop-Process -Id $id -Force -ErrorAction Stop } catch {} }
    }
    Get-CimInstance Win32_Process -Filter "Name='php.exe' OR Name='python.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -match 'artisan.+serve.+8082|-S 127.0.0.1:8082|uvicorn.+engine:app' } |
        ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }
}
function Test-Http($address, $method = 'GET') {
    try {
        Invoke-WebRequest $address -Method $method -UseBasicParsing -TimeoutSec 5 | Out-Null
        return $true
    } catch [System.Net.WebException] {
        return $_.Exception.Response -ne $null
    }
}
function Wait-Until($seconds, [scriptblock]$test) {
    $deadline = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $deadline) {
        try { if (& $test) { return $true } } catch {}
        Start-Sleep -Milliseconds 800
    }
    return $false
}

Write-Host ''
Write-Host '  ==============================' -ForegroundColor Blue
Write-Host '         CAP MENTOR - DEMO      ' -ForegroundColor White
Write-Host '  ==============================' -ForegroundColor Blue

Step 'Verification de l''installation'
if (-not (Test-Path $Php)) { Fail "PHP introuvable ($Php)." }
if (-not (Test-Path $Python)) { Fail 'Environnement Python du moteur introuvable (services\cap-mentor-engine\.venv-win).' }
if (-not (Test-Path (Join-Path $Root 'vendor\autoload.php'))) { Fail 'Dependances PHP absentes (dossier vendor).' }
if (-not (Test-Path (Join-Path $Root 'public\build\manifest.json'))) { Fail 'Interface non compilee (public\build). Lancer : npm run build' }
$envFile = Join-Path $Root '.env'
if (-not (Test-Path $envFile)) { Fail 'Fichier .env absent.' }
if (-not (Select-String -Path $envFile -Pattern '^GEMINI_API_KEY=.+' -Quiet)) { Fail 'Cle GEMINI_API_KEY vide dans .env : l''IA ne pourra pas repondre.' }
New-Item -ItemType Directory -Force $Logs | Out-Null
Ok 'PHP, Python, dependances, interface et cle IA presents'

Step 'Arret d''eventuels anciens serveurs'
Stop-CapMentor
$null = Wait-Until 15 { -not ((Test-Http "$Url/up") -or (Test-Http 'http://127.0.0.1:8765/health' 'POST')) }
if ((Test-Http "$Url/up") -or (Test-Http 'http://127.0.0.1:8765/health' 'POST')) { Fail 'Un ancien serveur occupe encore le port 8082 ou 8765. Redemarrez le PC puis relancez.' }
Ok 'Ports 8082 et 8765 libres'

Step 'Preparation de l''application'
Push-Location $Root
& $Php artisan config:clear *> $null
& $Php artisan migrate --force *> (Join-Path $Logs 'lanceur-migration.log')
if ($LASTEXITCODE -ne 0) { Pop-Location; Fail 'La mise a jour de la base a echoue (voir lanceur-migration.log).' }
Pop-Location
Ok 'Configuration rechargee, base a jour'

Step 'Demarrage du moteur IA (voix, simulation, agents)'
$env:PYTHONIOENCODING = 'utf-8'
Start-Process -FilePath $Python -WorkingDirectory (Join-Path $Root 'services\cap-mentor-engine') -WindowStyle Hidden `
    -ArgumentList '-m', 'uvicorn', 'engine:app', '--host', '127.0.0.1', '--port', '8765', '--no-access-log' `
    -RedirectStandardOutput (Join-Path $Logs 'lanceur-moteur.log') -RedirectStandardError (Join-Path $Logs 'lanceur-moteur-erreurs.log') | Out-Null
# Toute reponse HTTP (401 sans jeton compris) prouve que le moteur ecoute.
$engineUp = Wait-Until 120 { Test-Http 'http://127.0.0.1:8765/health' 'POST' }
if (-not $engineUp) { Fail 'Le moteur IA ne demarre pas (voir lanceur-moteur-erreurs.log).' }
Ok 'Moteur IA en ecoute sur le port 8765'

Step 'Demarrage du site'
Start-Process -FilePath $Php -WorkingDirectory $Root -WindowStyle Hidden `
    -ArgumentList 'artisan', 'serve', '--host=127.0.0.1', '--port=8082', '--no-reload' `
    -RedirectStandardOutput (Join-Path $Logs 'lanceur-site.log') -RedirectStandardError (Join-Path $Logs 'lanceur-site-erreurs.log') | Out-Null
$siteUp = Wait-Until 90 { (Invoke-WebRequest "$Url/up" -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200 }
if (-not $siteUp) { Fail 'Le site ne repond pas (voir lanceur-site-erreurs.log).' }
Ok "Site en ligne sur $Url"

Step 'Verification de la liaison site <-> moteur IA'
Push-Location $Root
$status = & $Php artisan cap:agent-status 2>&1
$code = $LASTEXITCODE
Pop-Location
$status | ForEach-Object { Write-Host "        $_" }
if ($code -ne 0) { Fail 'Le site ne parvient pas a joindre le moteur IA.' }
Ok 'Liaison verifiee'

Step 'Ouverture de Cap Mentor dans le navigateur'
Start-Process $Url
Write-Host ''
Write-Host '  ======================================================' -ForegroundColor Green
Write-Host "   TOUT EST PRET : $Url" -ForegroundColor Green
Write-Host '   Les serveurs continuent meme si cette fenetre se ferme.' -ForegroundColor Green
Write-Host '   Pour tout arreter : "Arreter Cap Mentor" sur le Bureau.' -ForegroundColor Green
Write-Host '  ======================================================' -ForegroundColor Green
Write-Host ''
if (-not $env:CAP_LAUNCHER_NO_PAUSE) { Read-Host '  Appuyez sur Entree pour fermer cette fenetre' }

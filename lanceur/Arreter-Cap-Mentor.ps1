# Arrete le site (port 8082) et le moteur IA (port 8765) lances par "Lancer Cap Mentor".
$Host.UI.RawUI.WindowTitle = 'Cap Mentor - arret'
foreach ($port in 8082, 8765) {
    $ids = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($id in $ids) { try { Stop-Process -Id $id -Force -ErrorAction Stop } catch {} }
}
Get-CimInstance Win32_Process -Filter "Name='php.exe' OR Name='python.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match 'artisan.+serve.+8082|-S 127.0.0.1:8082|uvicorn.+engine:app' } |
    ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }
Write-Host ''
Write-Host '  Cap Mentor est arrete (ports 8082 et 8765 liberes).' -ForegroundColor Green
Start-Sleep -Seconds 3

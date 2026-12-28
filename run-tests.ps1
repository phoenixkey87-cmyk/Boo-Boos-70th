# Runs the planner's built-in self-test in headless Edge or Chrome and prints the results.
# Usage:  powershell -ExecutionPolicy Bypass -File .\run-tests.ps1
# The self-test uses its own storage key, so your real planning data is never touched.
$candidates = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
)
$browser = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { Write-Host "Edge or Chrome was not found."; exit 2 }

$index = (Resolve-Path (Join-Path $PSScriptRoot 'index.html')).Path -replace '\\', '/'
$url = 'file:///' + ($index -replace ' ', '%20') + '?selftest'
$profile = Join-Path $env:TEMP ('bb70-test-' + [guid]::NewGuid().ToString('N'))
$out = Join-Path $env:TEMP 'bb70-selftest-dom.html'

$browserArgs = @('--headless=new', '--disable-gpu', '--no-sandbox', "--user-data-dir=`"$profile`"", '--virtual-time-budget=120000', '--dump-dom', $url)
# Headless Edge/Chrome occasionally stalls its virtual clock; retry up to 3 times before giving up.
$m = $null
foreach ($attempt in 1..3) {
  $p = Start-Process -FilePath $browser -ArgumentList $browserArgs -RedirectStandardOutput $out -RedirectStandardError (Join-Path $env:TEMP 'bb70-selftest-err.txt') -PassThru -Wait -NoNewWindow
  $dom = Get-Content $out -Raw -Encoding UTF8
  $m = [regex]::Match($dom, '<pre id="selftest-results"[^>]*>(.*?)</pre>', 'Singleline')
  if ($m.Success) { break }
}
Remove-Item $profile -Recurse -Force -ErrorAction SilentlyContinue
if (-not $m.Success) { Write-Host 'Self-test did not finish. Check the browser console.'; exit 1 }
$text = [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
$lines = $text -split "`n"
$lines | Where-Object { $_ -notmatch '^ok: ' } | ForEach-Object { Write-Host $_ }
if ($text -match 'SELFTEST PASSED') { exit 0 } else { exit 1 }

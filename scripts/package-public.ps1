$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$out = Join-Path $root 'public-release'
if (Test-Path -LiteralPath $out) { throw "public-release already exists; rename it first to avoid replacing any files." }
New-Item -ItemType Directory -Path $out | Out-Null
foreach ($name in @('index.html','styles.css','README.md','LICENSE','CONTRIBUTING.md')) {
    Copy-Item -LiteralPath (Join-Path $root $name) -Destination $out
}
$jsOut = Join-Path $out 'js'
New-Item -ItemType Directory -Path $jsOut | Out-Null
foreach ($name in @('exams_catalog.js','catalog.js','cases.js','special_cases.js','ai_engine.js','monitor.js','station.js','assessment.js','group.js','night.js','case_text.js','invite.js','app.js')) {
    Copy-Item -LiteralPath (Join-Path $root ('js\'+$name)) -Destination $jsOut
}
Write-Host "Static deployment package: $out"

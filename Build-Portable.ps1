param([string]$NodeArchive)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$repo = $PSScriptRoot
$dist = Join-Path $repo 'dist'
$null = New-Item -ItemType Directory -Path $dist -Force
$expected = '7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772'
if (-not $NodeArchive) {
    $NodeArchive = Join-Path $dist 'node-v24.23.0-win-x64.zip'
    if (-not (Test-Path -LiteralPath $NodeArchive)) {
        Invoke-WebRequest -UseBasicParsing -Uri 'https://nodejs.org/dist/v24.23.0/node-v24.23.0-win-x64.zip' -OutFile $NodeArchive
    }
}
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $NodeArchive).Hash -ne $expected) { throw 'Invalid Node.js archive checksum.' }
$tempZip = Join-Path $dist (([guid]::NewGuid()).ToString('N') + '.zip')
$nodeZip = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $NodeArchive))
try {
    $zip = [IO.Compression.ZipFile]::Open($tempZip, [IO.Compression.ZipArchiveMode]::Create)
    try {
        $files = 'Start.cmd','index.html','styles.css','airports-data.js','planner.js','sources.js','evidence.js','cards.js','connections.js','app.js','server.js','README.md','DATA-SOURCES.md'
        foreach ($name in $files) {
            $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $repo $name),$name)
        }
        foreach ($file in 'node.exe','LICENSE') {
            $name = if ($file -eq 'LICENSE') {'runtime/LICENSE.txt'} else {'runtime/node.exe'}
            $source = $nodeZip.GetEntry("node-v24.23.0-win-x64/$file").Open()
            try {
                $dest = $zip.CreateEntry($name).Open()
                try { $source.CopyTo($dest) } finally { $dest.Dispose() }
            } finally { $source.Dispose() }
        }
    } finally { $zip.Dispose() }
} finally { $nodeZip.Dispose() }
$release = Join-Path $dist 'Hanglu-Flight-Search-Windows-x64.zip'
Move-Item -LiteralPath $tempZip -Destination $release -Force
Get-Item -LiteralPath $release | Select-Object FullName,Length

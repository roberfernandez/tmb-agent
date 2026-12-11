# Icon-only update of the existing El meu servei miniapp. No page or app-side changes.
& {
    $ErrorActionPreference = 'Stop'
    $base = Join-Path $HOME 'Documents\zeus-local'
    $projects = @()
    foreach ($directory in (Get-ChildItem -LiteralPath $base -Directory)) {
        $manifestPath = Join-Path $directory.FullName 'app.json'
        if (-not (Test-Path -LiteralPath $manifestPath -PathType Leaf)) { continue }
        try {
            $candidate = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
        } catch { continue }
        if ([string]$candidate.app.appId -eq '71264193') {
            $projects += $directory.FullName
        }
    }
    if ($projects.Count -ne 1) { throw ("Expected exactly one El meu servei project (appId 71264193); found " + $projects.Count + ": " + ($projects -join ', ')) }
    $root = $projects[0]
    $manifestPath = Join-Path $root 'app.json'
    $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($manifest.app.version.name -notin @('0.6.0','0.6.1') -or $manifest.app.version.code -notin @(6,7)) {
        throw ("Unexpected installed source version: " + $manifest.app.version.name + " (" + $manifest.app.version.code + "). No files modified.")
    }
    if ($manifest.app.icon -ne 'icon.png') { throw 'Unexpected app icon path; no files modified' }
    $zeus = Join-Path $base 'node_modules\.bin\zeus.cmd'
    if (-not (Test-Path -LiteralPath $zeus -PathType Leaf)) { throw "Zeus not found: $zeus" }
    $iconPaths = @()
    $assetsRoot = Join-Path $root 'assets'
    $directIcon = Join-Path $assetsRoot 'icon.png'
    if (Test-Path -LiteralPath $directIcon -PathType Leaf) { $iconPaths += $directIcon }
    foreach ($directory in (Get-ChildItem -LiteralPath $assetsRoot -Directory)) {
        $iconPath = Join-Path $directory.FullName 'icon.png'
        if (Test-Path -LiteralPath $iconPath -PathType Leaf) { $iconPaths += $iconPath }
    }
    $iconPaths = @($iconPaths | Sort-Object -Unique)
    if ($iconPaths.Count -eq 0) { throw 'No existing Zepp launcher icons found' }
    $chrome = @(
        (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
        (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
    )
    if ([Environment]::GetEnvironmentVariable('ProgramFiles(x86)')) {
        $chrome += (Join-Path ([Environment]::GetEnvironmentVariable('ProgramFiles(x86)')) 'Google\Chrome\Application\chrome.exe')
    }
    $chrome = $chrome | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if (-not $chrome) { throw 'Google Chrome not found; no files modified' }
    Add-Type -AssemblyName System.Drawing
    $work = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString())
    [void](New-Item -ItemType Directory -Path $work)
    try {
        $original = Join-Path $work 'el-meu-servei-512.webp'
        Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/roberfernandez/tmb-agent/2f96ce93014fd2295d5643a1ab970fb5dba3b29d/public/assets/icons/el-meu-servei-512.webp' -OutFile $original
        $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($original))
        $html = Join-Path $work 'convert.html'
        $markup = '<!doctype html><meta charset="utf-8"><body><pre id="result">PENDING</pre><script>const img=new Image();img.onload=()=>{if(img.naturalWidth!==512||img.naturalHeight!==512){document.getElementById("result").textContent="BAD_SIZE";return}const c=document.createElement("canvas");c.width=512;c.height=512;c.getContext("2d").drawImage(img,0,0);document.getElementById("result").textContent="PNG_BEGIN"+c.toDataURL("image/png").split(",")[1]+"PNG_END"};img.onerror=()=>{document.getElementById("result").textContent="BAD_IMAGE"};img.src="data:image/webp;base64,' + $data + '";</script></body>'
        [IO.File]::WriteAllText($html,$markup,(New-Object System.Text.UTF8Encoding($false)))
        $stdout = Join-Path $work 'chrome-output.txt'
        $stderr = Join-Path $work 'chrome-error.txt'
        $profile = Join-Path $work 'chrome-profile'
        $uri = ([Uri]$html).AbsoluteUri
        $args = @('--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',('--user-data-dir="' + $profile + '"'),'--dump-dom','--virtual-time-budget=3000',('"' + $uri + '"'))
        $process = Start-Process -FilePath $chrome -ArgumentList $args -RedirectStandardOutput $stdout -RedirectStandardError $stderr -Wait -PassThru
        $result = Get-Content -LiteralPath $stdout -Raw
        $match = [regex]::Match($result,'PNG_BEGIN([A-Za-z0-9+/=]+)PNG_END')
        if (-not $match.Success) { throw 'WebP conversion failed; no files modified' }
        $png = Join-Path $work 'source.png'
        [IO.File]::WriteAllBytes($png,[Convert]::FromBase64String($match.Groups[1].Value))
        $source = [System.Drawing.Image]::FromFile($png)
        try {
            if ($source.Width -ne 512 -or $source.Height -ne 512) { throw 'Unexpected converted icon size' }
            $i = 0
            foreach ($iconPath in $iconPaths) {
                $current = [System.Drawing.Image]::FromFile($iconPath)
                try { $w = $current.Width; $h = $current.Height } finally { $current.Dispose() }
                if ($w -ne $h -or $w -le 0) { throw "Unexpected existing icon dimensions: $iconPath" }
                $output = Join-Path $work ("icon-" + $i + ".png")
                $bmp = [System.Drawing.Bitmap]::new($w,$h,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
                try {
                    $g = [System.Drawing.Graphics]::FromImage($bmp)
                    try {
                        $g.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
                        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
                        $g.DrawImage($source,0,0,$w,$h)
                    } finally { $g.Dispose() }
                    $bmp.Save($output,[System.Drawing.Imaging.ImageFormat]::Png)
                } finally { $bmp.Dispose() }
                $i++
            }
        } finally { $source.Dispose() }
        # Preserve rollback copy outside the app; do not touch functional sources.
        $backup = Join-Path (Join-Path $base 'icon-backups') ('ElMeuServei-' + [Guid]::NewGuid().ToString())
        [void](New-Item -ItemType Directory -Path $backup -Force)
        Copy-Item -LiteralPath $manifestPath -Destination (Join-Path $backup 'app.json')
        for ($i = 0; $i -lt $iconPaths.Count; $i++) {
            Copy-Item -LiteralPath $iconPaths[$i] -Destination (Join-Path $backup ("icon-" + $i + ".png"))
        }
        [IO.File]::WriteAllLines((Join-Path $backup 'paths.txt'),[string[]]$iconPaths)
        try {
            for ($i = 0; $i -lt $iconPaths.Count; $i++) {
                Copy-Item -LiteralPath (Join-Path $work ("icon-" + $i + ".png")) -Destination $iconPaths[$i] -Force
                Write-Output ("Icono El meu servei actualizado: " + $iconPaths[$i])
            }
            $manifest.app.version.code = 7
            $manifest.app.version.name = '0.6.1'
            [IO.File]::WriteAllText($manifestPath,($manifest | ConvertTo-Json -Depth 30),(New-Object System.Text.UTF8Encoding($false)))
        } catch {
            for ($i = 0; $i -lt $iconPaths.Count; $i++) {
                Copy-Item -LiteralPath (Join-Path $backup ("icon-" + $i + ".png")) -Destination $iconPaths[$i] -Force
            }
            Copy-Item -LiteralPath (Join-Path $backup 'app.json') -Destination $manifestPath -Force
            throw
        }
        Write-Output ("El meu servei 0.6.1 preparado. Copia anterior: " + $backup)
    } finally { Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue }
    Push-Location -LiteralPath $root
    try { & $zeus preview -t 'Amazfit Balance' } finally { Pop-Location }
}

& {
    $ErrorActionPreference = 'Stop'
    $base = Join-Path $HOME 'Documents\zeus-local'
    $root = Join-Path $base 'ElMeuServei'
    if (Test-Path -LiteralPath $root) { throw "Project already exists: $root. No files modified." }
    $stage = Join-Path $base ('ElMeuServei-restore-' + [Guid]::NewGuid().ToString())
    $source = 'https://raw.githubusercontent.com/roberfernandez/tmb-agent/2f96ce93014fd2295d5643a1ab970fb5dba3b29d/zepp-el-meu-servei/'
    try {
        [void](New-Item -ItemType Directory -Path $stage)
        foreach ($file in @('app.json','app.js','package.json','package-lock.json','graphics.json','page/index.js','app-side/index.js','Instalar-en-Balance.cmd')) {
            $destination = Join-Path $stage $file
            [void](New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force)
            Invoke-WebRequest -UseBasicParsing -Uri ($source + $file) -OutFile $destination
        }
        $manifest = Get-Content -LiteralPath (Join-Path $stage 'app.json') -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($manifest.app.appId -ne 71264193 -or $manifest.app.version.code -ne 6 -or $manifest.app.version.name -ne '0.6.0') { throw 'Incorrect source version' }
        $graphics = Get-Content -LiteralPath (Join-Path $stage 'graphics.json') -Raw -Encoding UTF8 | ConvertFrom-Json
        $assets = Join-Path $stage 'assets\balance.r'
        [void](New-Item -ItemType Directory -Path $assets -Force)
        foreach ($name in @('front9000.png','refresh.png','chevron.png','double-chevron.png')) {
            if (-not $graphics.$name) { throw "Missing graphic: $name" }
            [IO.File]::WriteAllBytes((Join-Path $assets $name),[Convert]::FromBase64String($graphics.$name))
        }
        $installer = Get-Content -LiteralPath (Join-Path $stage 'Instalar-en-Balance.cmd') -Raw
        $icon = [regex]::Match($installer,"FromBase64String\('([A-Za-z0-9+/=]+)'\)")
        if (-not $icon.Success) { throw 'Missing original icon' }
        [IO.File]::WriteAllBytes((Join-Path $assets 'icon.png'),[Convert]::FromBase64String($icon.Groups[1].Value))
        Push-Location -LiteralPath $stage
        try {
            & npm.cmd ci
            if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
        } finally { Pop-Location }
        Move-Item -LiteralPath $stage -Destination $root
        Write-Output ("El meu servei 0.6.0 recuperado en " + $root)
    } finally {
        if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
    }
    # Reuse the versioned icon-only updater; it makes a rollback copy and generates the QR.
    & ([scriptblock]::Create((Invoke-RestMethod 'https://raw.githubusercontent.com/roberfernandez/tmb-agent/93adf9aab80888c19fca43c9e8113cb88b7c3cea/zepp-el-meu-servei/update-tmbagent-icon.ps1')))
}

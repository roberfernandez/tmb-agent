$root = 'C:\Users\Roberto\Documents\zeus-local\MiralinL4'
$page = @'
import { createWidget, deleteWidget, widget, align, setStatusBarVisible } from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
import { getDeviceInfo } from '@zos/device'

const stops = ["La Pau","Besòs","Besòs Mar","El Maresme · Fòrum",
            "Selva de Mar","Poblenou","Llacuna","Bogatell","Ciutadella · Vila Olímpica",
            "Barceloneta","Jaume I","Urquinaona","Passeig de Gràcia","Girona",
            "Verdaguer","Joanic","Alfons X","Guinardó · Hospital de Sant Pau",
            "Maragall","Llucmajor","Via Júlia","Trinitat Nova"]
const info = getDeviceInfo()
const W = info.width
const H = info.height
const GOLD = 0xffffd400
const WHITE = 0xffffffff
const MUTED = 0xffb7c1d1
const BG = 0xff081321
const HEADER = 0xffffa800
const ROW_A = 0xfffff4c2
const ROW_B = 0xffffd86a
const DARK = 0xff151515

function textStyle(x, y, w, h, value, size, color, alignH = align.CENTER_H) {
  return createWidget(widget.TEXT, {
    x, y, w, h,
    text: value,
    text_size: size,
    color,
    align_h: alignH,
    align_v: align.CENTER_V,
  })
}

// Local UI state is deliberately independent of BasePage's lifecycle receiver.
const state = {
    station: 'La Pau',
    rows: [],
    loading: true,
    error: '',
}
let widgets = []
let picking = true
let generationCounter = 0
let footer = []
let retry = null
let deadline = null
let sendRequest = null


function clear() {
    widgets.forEach((item) => { deleteWidget(item) })
    widgets = []
}

function add(type, props) {
    const item = createWidget(type, props)
    widgets.push(item)
    return item
}

function render() {
    clear()
    setStatusBarVisible(false)
    add(widget.FILL_RECT, { x: 0, y: 0, w: W, h: H, color: BG })
    add(widget.TEXT, { x: 80, y: 6, w: W-160, h: 32, text: 'MIRALÍN 1.0.8', text_size: 23, color: GOLD, align_h: align.CENTER_H })
    add(widget.BUTTON, { x: 70, y: 40, w: W-140, h: 44, radius: 12, normal_color: HEADER, press_color: ROW_B, color: DARK, text_size: 21,
      text: picking ? 'Tria una estació' : state.station,
      click_func: () => { if (!picking) { generationCounter++; cancelTimers(); picking = true; render() } } })
    if (picking) {
      add(widget.SCROLL_LIST, { x: 56, y: 98, w: W-112, h: H-190,
        item_config: [{ type_id: 1, item_height: 50, item_bg_color: ROW_A, item_bg_radius: 4,
          text_view_count: 1, text_view: [{ x: 12, y: 8, w: W-136, h: 38, key: 'name', text_size: 21, color: DARK, action: true }] }],
        item_config_count: 1, item_space: 3, data_array: stops.map(name => ({ name })), data_count: stops.length,
        item_click_func: (_, index) => {
          if (!stops[index]) return
          state.station = stops[index]
          picking = false
          load()
        } })
      return
    }
    const cols = ['Tren', 'Hora', 'Temps', 'Estació', 'Via']
    const widths = [54, 72, 72, W - 316, 38]
    let x = 40
    cols.forEach((label, i) => {
      add(widget.TEXT, {
        x, y: 88, w: widths[i], h: 24,
        text: label, text_size: 17, color: GOLD,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
      })
      x += widths[i]
    })
    if (state.loading) {
      add(widget.TEXT, {
        x: 30, y: 135, w: W - 60, h: 50,
        text: 'Consultant Miralín…', text_size: 16, color: MUTED,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
      })
      return
    }
    if (state.error) {
      add(widget.TEXT, {
        x: 25, y: 135, w: W - 50, h: 60,
        text: state.error, text_size: 15, color: WHITE,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
      })
      return
    }
    const rows = []
    let section = 0
    state.rows.forEach(row => {
      if (row.section !== section) {
        section = row.section
        rows.push({ label: 'Via ' + section })
      }
      rows.push({ ...row, track: String(row.track || '').replace(/^Via\s+/i, '') })
    })
    footer.forEach((text, i) => add(widget.TEXT, {
      x: 40, y: H-99+i*25, w: W-80, h: 26, text, text_size: 17,
      color: WHITE, align_h: align.CENTER_H, align_v: align.CENTER_V
    }))
    if (!rows.length) return
    let left = 0
    const columns = ['train', 'time', 'gap', 'station', 'track'].map((key, index) => {
      const field = { x: left, y: 13, w: widths[index], h: 36, key,
        color: DARK, text_size: key === 'station' ? 19 : 25 }
      left += widths[index]
      return field
    })
    const styles = [ROW_A, ROW_B].map((color, i) => ({
      type_id: i + 1, item_height: 58, item_bg_color: color, item_bg_radius: 0,
      text_view: columns, text_view_count: columns.length
    }))
    styles.push({ type_id: 3, item_height: 34, item_bg_color: HEADER, item_bg_radius: 0,
      text_view_count: 1, text_view: [{ x: 16, y: 3, w: 200, h: 29, key: 'label', text_size: 20, color: DARK }] })
    const stripes = rows.map((row, i) => ({ start: i, end: i, type_id: row.label ? 3 : 1 + i % 2 }))
    add(widget.SCROLL_LIST, {
      x: 40, y: 116, w: W - 80, h: H - 220, item_space: 2,
      item_config: styles, item_config_count: styles.length,
      data_array: rows, data_count: rows.length,
      data_type_config: stripes, data_type_config_count: stripes.length,
      item_enable_horizon_drag: false, snap_to_center: false
    })
}

function load() {
    const generation = ++generationCounter
    cancelTimers()
    state.loading = true
    state.error = ''
    render()
    const fail = (message) => {
      if (generation !== generationCounter) return
      generationCounter++
      cancelTimers()
      state.loading = false
      state.error = message
      if (!picking) render()
    }
    deadline = setTimeout(() => fail('Temps exhaurit · toca l’estació'), 35000)
    const query = (attempt) => Promise.resolve().then(() => sendRequest({
      method: 'miralin.consultar',
      params: { stop: 413 + stops.indexOf(state.station) },
    })).then((result) => {
      if (generation !== generationCounter) return
      if (result && result.pending && attempt < 30) {
        retry = setTimeout(() => query(attempt+1), 1000)
        return
      }
      if (!result || !Array.isArray(result.rows)) throw new Error('Sense dades')
      const f = (result.footer || '').split('|')
      footer = [[f[0], 'MDM: ' + (result.mdm || '—'), f[1]], [f[2] || 'Trens: —', f[3] || 'Ind. Reg: —']].map(parts => parts.filter(Boolean).join(' · '))
      cancelTimers()
      state.rows = result.rows
      state.loading = false
      if (!picking) render()
    }).catch(() => fail('Consulta fallida · toca l’estació'))
    query(0)
}

function cancelTimers() {
    if (retry != null) clearTimeout(retry)
    if (deadline != null) clearTimeout(deadline)
    retry = null
    deadline = null
}

Page(BasePage({
  build() {
    generationCounter++
    cancelTimers()
    clear()
    picking = true
    state.station = 'La Pau'
    state.rows = []
    state.loading = false
    state.error = ''
    footer = []
    sendRequest = (args) => this.request(args)
    render()
  },
  onDestroy() {
    generationCounter++
    cancelTimers()
    clear()
    sendRequest = null
  },
}))

'@
$side = @'
import { BaseSideService } from '@zeppos/zml/base-side'

AppSideService(BaseSideService({
  onRequest(req, res) {
    if (req.method !== 'miralin.consultar') {
      res(null, { ok: false, error: 'Peticio desconeguda' })
      return
    }
    fetch({
      url: 'http://127.0.0.1:18766/board/' + req.params.stop,
      method: 'GET',
    }).then((response) => {
      const body = typeof response.body === 'string'
        ? JSON.parse(response.body)
        : response.body
      if (body && body.pending) { res(null, { pending: true }); return }
      if (!body || body.protocol !== 1 || !Array.isArray(body.rows)) {
        throw new Error('Resposta invalida')
      }
      res(null, {
        ok: true,
        station: body.station || (req.params && req.params.station) || 'La Pau',
        rows: body.rows,
        mdm: body.mdm, footer: body.footer,
        updatedAt: body.updatedAt || 0,
      })
    }).catch((error) => {
      res(null, {
        ok: false,
        error: String(error).slice(0, 100),
      })
    })
  },
}))

'@
# Reuse the exact TMBAgent Miralin icon, preserving the existing Zepp icon dimensions.
$ErrorActionPreference = 'Stop'
$manifestPath = Join-Path $root 'app.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($manifest.app.version.name -notin @('1.0.7','1.0.8')) { throw 'Expected MiralinL4 1.0.7 or 1.0.8' }
if ($manifest.app.appId -eq 71264193) { throw 'App ID belongs to El meu servei; do not overwrite it' }
if (-not $manifest.app.icon) { throw 'No existing icon configured in app.json' }
$iconPaths = @()
foreach ($target in $manifest.targets.PSObject.Properties.Name) {
    $assetsRoot = Join-Path $root 'assets'
    $directories = @(Get-ChildItem -LiteralPath $assetsRoot -Directory | Where-Object { $_.Name -eq $target -or $_.Name.StartsWith($target + '.') })
    foreach ($directory in $directories) {
        $iconPath = Join-Path $directory.FullName $manifest.app.icon
        if (Test-Path -LiteralPath $iconPath -PathType Leaf) { $iconPaths += $iconPath }
    }
}
$iconPaths = @($iconPaths | Sort-Object -Unique)
if ($iconPaths.Count -eq 0) { throw 'No existing Zepp target icons found' }
Add-Type -AssemblyName System.Drawing
$work = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString())
[void](New-Item -ItemType Directory -Path $work)
try {
    $original = Join-Path $work 'miralin-192.png'
    Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/roberfernandez/tmb-agent/2f96ce93014fd2295d5643a1ab970fb5dba3b29d/public/assets/icons/miralin-192.png' -OutFile $original
    $source = [System.Drawing.Image]::FromFile($original)
    try {
        if ($source.Width -ne 192 -or $source.Height -ne 192) { throw 'Unexpected TMBAgent icon dimensions' }
        $i = 0
        foreach ($iconPath in $iconPaths) {
            $current = [System.Drawing.Image]::FromFile($iconPath)
            try { $w = $current.Width; $h = $current.Height } finally { $current.Dispose() }
            if ($w -ne $h -or $w -le 0) { throw "Unexpected existing icon dimensions: $iconPath" }
            $output = Join-Path $work ("icon-" + $i + ".png")
            if ($w -eq 192) {
                Copy-Item -LiteralPath $original -Destination $output
            } else {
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
            }
            $i++
        }
    } finally { $source.Dispose() }
    for ($i = 0; $i -lt $iconPaths.Count; $i++) {
        Copy-Item -LiteralPath (Join-Path $work ("icon-" + $i + ".png")) -Destination $iconPaths[$i] -Force
        Write-Output ("Icono Miralin actualizado: " + $iconPaths[$i])
    }
} finally { Remove-Item -LiteralPath $work -Recurse -Force }
Set-Content (Join-Path $root 'page\index.js') $page -Encoding UTF8
Set-Content (Join-Path $root 'app-side\index.js') $side -Encoding UTF8
$manifest.app.version.code = 9
$manifest.app.version.name = '1.0.8'
[IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 30), (New-Object System.Text.UTF8Encoding($false)))
Write-Output 'MiralinL4 1.0.8 preparado'

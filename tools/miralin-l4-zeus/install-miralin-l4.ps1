$root = 'C:\Users\Roberto\Documents\zeus-local\MiralinL4'
$page = @'
import { createWidget, deleteWidget, widget, prop, align, setStatusBarVisible } from '@zos/ui'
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
const RED = 0xffb00000
const REFRESH_MS = 20000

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
let footer = ''
let disconnected = false
let retry = null
let deadline = null
let sendRequest = null
let selectedTrain = ''
let refresh = null
let boardList = null
let shownRows = []
let footerWidget = null
let hasBoard = false
let inFlight = false
let stale = false


function clear() {
    widgets.forEach((item) => { deleteWidget(item) })
    widgets = []
    boardList = null
    footerWidget = null
    shownRows = []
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
    add(widget.TEXT, { x: 80, y: 6, w: W-160, h: 32, text: 'MIRALÍN 1.0.10', text_size: 23, color: GOLD, align_h: align.CENTER_H })
    add(widget.BUTTON, { x: 70, y: 40, w: W-140, h: 44, radius: 12, normal_color: HEADER, press_color: ROW_B, color: DARK, text_size: 21,
      text: picking ? 'Tria una estació' : state.station,
      click_func: () => { if (!picking) { generationCounter++; cancelTimers(); inFlight = false; picking = true; render() } } })
    if (picking) {
      add(widget.SCROLL_LIST, { x: 56, y: 98, w: W-112, h: H-190,
        item_config: [{ type_id: 1, item_height: 50, item_bg_color: ROW_A, item_bg_radius: 4,
          text_view_count: 1, text_view: [{ x: 12, y: 8, w: W-136, h: 38, key: 'name', text_size: 21, color: DARK, action: true }] }],
        item_config_count: 1, item_space: 3, data_array: stops.map(name => ({ name })), data_count: stops.length,
        item_click_func: (_, index) => {
          if (!stops[index]) return
          state.station = stops[index]
          picking = false
          hasBoard = false
          stale = false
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
    footerWidget = add(widget.TEXT, {
      x: Math.round(W*0.25), y: H-39, w: Math.round(W*0.5), h: 22,
      text: footer, text_size: 17, color: WHITE,
      align_h: align.CENTER_H, align_v: align.CENTER_V
    })
    let left = 0
    const columns = ['train', 'time', 'gap', 'station', 'track'].map((key, index) => {
      const field = { x: left, y: 13, w: widths[index], h: 36, key,
        color: DARK, text_size: key === 'station' ? 19 : 25, action: true }
      left += widths[index]
      return field
    })
    const styles = [ROW_A, ROW_B].map((color, i) => ({
      type_id: i + 1, item_height: 58, item_bg_color: color, item_bg_radius: 0,
      text_view: columns, text_view_count: columns.length
    }))
    styles.push({ type_id: 3, item_height: 34, item_bg_color: HEADER, item_bg_radius: 0,
      text_view_count: 1, text_view: [{ x: 16, y: 3, w: 200, h: 29, key: 'label', text_size: 20, color: DARK }] })
    // SCROLL_LIST TextView has no documented font-weight option. Draw a second
    // red copy one pixel to the right for a heavier appearance, preserving width.
    const redColumns = columns.flatMap(field => {
      const normal = {...field, color: RED}
      return [normal, {...normal, x: normal.x+1, w: normal.w-1}]
    })
    ;[ROW_A, ROW_B].forEach((color, i) => styles.push({
      type_id: 4+i, item_height: 58, item_bg_color: color, item_bg_radius: 0,
      text_view: redColumns, text_view_count: redColumns.length
    }))
    const data = tableData()
    boardList = add(widget.SCROLL_LIST, {
      x: 40, y: 116, w: W - 80, h: H - 159, item_space: 2,
      item_config: styles, item_config_count: styles.length,
      ...data,
      item_click_func: (_, index) => {
        const row = shownRows[index]
        if (!row || row.label || !trainId(row.train)) return
        const id = trainId(row.train)
        selectedTrain = selectedTrain === id ? '' : id
        updateBoard()
        scheduleRefresh()
      },
      item_enable_horizon_drag: false, snap_to_center: false
    })
    updateStatus()
}

function trainId(value) {
    return value == null ? '' : String(value).trim()
}

function tableData() {
    const rows = []
    let section = 0
    state.rows.forEach(row => {
      if (row.section !== section) {
        section = row.section
        rows.push({ label: 'Via ' + section })
      }
      rows.push({ ...row, track: String(row.track || '').replace(/^Via\s+/i, '') })
    })
    if (!rows.length) rows.push({label:'Sense trens'})
    shownRows = rows
    const stripes = rows.map((row,i) => ({
      start:i, end:i, type_id: row.label ? 3 :
        (selectedTrain && trainId(row.train) === selectedTrain ? 4 : 1) + i%2
    }))
    return {data_array:rows, data_count:rows.length,
      data_type_config:stripes, data_type_config_count:stripes.length}
}

function compactFooter(result) {
    const f = String(result.footer || '').split('|')
    const mdm = String(result.mdm == null ? '' : result.mdm).trim().match(/^(\d{1,3})[.:]([0-5]\d)$/)
    const trains = String(f[2] || '').match(/Trens\s*:\s*(\d+)/i)
    const regularity = String(f[3] || '').match(/Ind\.?\s*Reg\.?\s*:\s*(\d+)/i)
    return 'M:' + (mdm ? Number(mdm[1]) + ':' + mdm[2] : '—') +
      ' T:' + (trains ? trains[1] : '—') +
      ' I.R:' + (regularity ? regularity[1] : '—')
}

function updateStatus() {
    if (!footerWidget) return
    const warning = disconnected ? 'Desconnectada' :
      stale ? 'Dades antigues' :
      selectedTrain && !state.rows.some(r => trainId(r.train) === selectedTrain)
      ? 'Tren ' + selectedTrain + ' no visible' : ''
    footerWidget.setProperty(prop.MORE,{text:warning || footer,color:warning ? GOLD : WHITE})
}

function updateBoard() {
    if (picking) return
    if (!boardList) { render(); return }
    boardList.setProperty(prop.UPDATE_DATA,{...tableData(),on_page:1})
    updateStatus()
}

function scheduleRefresh() {
    if (refresh != null) clearTimeout(refresh)
    refresh = null
    if (!selectedTrain || picking || !sendRequest || inFlight) return
    refresh = setTimeout(() => {
      refresh = null
      if (selectedTrain && !picking && sendRequest && !inFlight) load(true)
    }, REFRESH_MS)
}

function load(background = false) {
    if (inFlight) return
    const generation = ++generationCounter
    cancelTimers()
    inFlight = true
    state.loading = !background || !hasBoard
    state.error = ''
    if (state.loading) render()
    const fail = (message) => {
      if (generation !== generationCounter) return
      generationCounter++
      cancelTimers()
      inFlight = false
      state.loading = false
      if (background && hasBoard) {
        stale = true
        updateStatus()
      } else {
        state.error = message
        if (!picking) render()
      }
      scheduleRefresh()
    }
    deadline = setTimeout(() => fail('Temps exhaurit · toca l’estació'), 35000)
    const query = (attempt) => Promise.resolve().then(() => {
      if (generation !== generationCounter || !sendRequest || picking) return null
      return sendRequest({
      method: 'miralin.consultar',
      params: { stop: 413 + stops.indexOf(state.station) },
    }) }).then((result) => {
      if (generation !== generationCounter) return
      if (result && result.pending && attempt < 30) {
        retry = setTimeout(() => query(attempt+1), 1000)
        return
      }
      if (!result || !Array.isArray(result.rows)) throw new Error('Sense dades')
      footer = compactFooter(result)
      disconnected = /^DESCONNECTADA$/i.test(String(result.footer || '').split('|')[0].trim())
      cancelTimers()
      state.rows = result.rows
      state.loading = false
      hasBoard = true
      inFlight = false
      stale = false
      if (!picking) updateBoard()
      scheduleRefresh()
    }).catch(() => fail('Consulta fallida · toca l’estació'))
    query(0)
}

function cancelTimers() {
    if (refresh != null) clearTimeout(refresh)
    refresh = null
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
    selectedTrain = ''
    inFlight = false
    hasBoard = false
    stale = false
    state.station = 'La Pau'
    state.rows = []
    state.loading = false
    state.error = ''
    footer = ''
    disconnected = false
    sendRequest = (args) => this.request(args)
    render()
  },
  onDestroy() {
    generationCounter++
    cancelTimers()
    clear()
    sendRequest = null
    inFlight = false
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
$ErrorActionPreference = 'Stop'
$manifestPath = Join-Path $root 'app.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($manifest.app.version.name -notin @('1.0.8','1.0.9','1.0.10') -or $manifest.app.appId -ne 26217) { throw 'Expected existing MiralinL4 1.0.8, 1.0.9 or 1.0.10; no files modified' }
$backup = Join-Path (Join-Path (Split-Path -Parent $root) 'icon-backups') (('MiralinL4-' + $manifest.app.version.name + '-') + [Guid]::NewGuid().ToString())
[void](New-Item -ItemType Directory -Path $backup -Force)
Copy-Item -LiteralPath $manifestPath -Destination (Join-Path $backup 'app.json')
Copy-Item -LiteralPath (Join-Path $root 'page\index.js') -Destination (Join-Path $backup 'page-index.js')
Copy-Item -LiteralPath (Join-Path $root 'app-side\index.js') -Destination (Join-Path $backup 'side-index.js')
Set-Content (Join-Path $root 'page\index.js') $page -Encoding UTF8
Set-Content (Join-Path $root 'app-side\index.js') $side -Encoding UTF8
$manifest.app.version.code = 11
$manifest.app.version.name = '1.0.10'
[IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 30), (New-Object System.Text.UTF8Encoding($false)))
Write-Output 'MiralinL4 1.0.10 preparado'
Write-Output ("Copia anterior: " + $backup)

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

Page(BasePage({
  state: {
    station: 'La Pau',
    rows: [],
    loading: true,
    error: '',
  },

  widgets: [],
  picking: false,
  generation: 0,
  footer: [],

  clear() {
    this.widgets.forEach((item) => { deleteWidget(item) })
    this.widgets = []
  },

  add(type, props) {
    const item = createWidget(type, props)
    this.widgets.push(item)
    return item
  },

  render() {
    this.clear()
    setStatusBarVisible(false)
    this.add(widget.FILL_RECT, { x: 0, y: 0, w: W, h: H, color: BG })
    this.add(widget.TEXT, { x: 80, y: 6, w: W-160, h: 32, text: 'MIRALÍN 1.0.6', text_size: 23, color: GOLD, align_h: align.CENTER_H })
    this.add(widget.BUTTON, { x: 70, y: 40, w: W-140, h: 44, radius: 12, normal_color: HEADER, press_color: ROW_B, color: DARK, text_size: 21,
      text: this.picking ? 'Tria una estació' : this.state.station,
      click_func: () => { if (!this.picking) { this.picking = true; this.render() } } })
    if (this.picking) {
      this.add(widget.SCROLL_LIST, { x: 56, y: 98, w: W-112, h: H-190,
        item_config: [{ type_id: 1, item_height: 50, item_bg_color: ROW_A, item_bg_radius: 4,
          text_view_count: 1, text_view: [{ x: 12, y: 8, w: W-136, h: 38, key: 'name', text_size: 21, color: DARK, action: true }] }],
        item_config_count: 1, item_space: 3, data_array: stops.map(name => ({ name })), data_count: stops.length,
        item_click_func: (_, index) => {
          if (!stops[index]) return
          this.state.station = stops[index]
          this.picking = false
          this.load()
        } })
      return
    }
    const cols = ['Tren', 'Hora', 'Temps', 'Estació', 'Via']
    const widths = [54, 72, 72, W - 316, 38]
    let x = 40
    cols.forEach((label, i) => {
      this.add(widget.TEXT, {
        x, y: 88, w: widths[i], h: 24,
        text: label, text_size: 17, color: GOLD,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
      })
      x += widths[i]
    })
    if (this.state.loading) {
      this.add(widget.TEXT, {
        x: 30, y: 135, w: W - 60, h: 50,
        text: 'Consultant Miralín…', text_size: 16, color: MUTED,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
      })
      return
    }
    if (this.state.error) {
      this.add(widget.TEXT, {
        x: 25, y: 135, w: W - 50, h: 60,
        text: this.state.error, text_size: 15, color: WHITE,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
      })
      return
    }
    const rows = []
    let section = 0
    this.state.rows.forEach(row => {
      if (row.section !== section) {
        section = row.section
        rows.push({ label: 'Via ' + section })
      }
      rows.push({ ...row, track: String(row.track || '').replace(/^Via\s+/i, '') })
    })
    this.footer.forEach((text, i) => this.add(widget.TEXT, {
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
    this.add(widget.SCROLL_LIST, {
      x: 40, y: 116, w: W - 80, h: H - 220, item_space: 2,
      item_config: styles, item_config_count: styles.length,
      data_array: rows, data_count: rows.length,
      data_type_config: stripes, data_type_config_count: stripes.length,
      item_enable_horizon_drag: false, snap_to_center: false
    })
  },

  load() {
    const generation = ++this.generation
    this.cancelTimers()
    this.state.loading = true
    this.state.error = ''
    this.render()
    const fail = (message) => {
      if (generation !== this.generation) return
      this.generation++
      this.cancelTimers()
      this.state.loading = false
      this.state.error = message
      if (!this.picking) this.render()
    }
    this.deadline = setTimeout(() => fail('Temps exhaurit · toca l’estació'), 35000)
    const query = (attempt) => Promise.resolve().then(() => this.request({
      method: 'miralin.consultar',
      params: { stop: 413 + stops.indexOf(this.state.station) },
    })).then((result) => {
      if (generation !== this.generation) return
      if (result && result.pending && attempt < 30) {
        this.retry = setTimeout(() => query(attempt+1), 1000)
        return
      }
      if (!result || !Array.isArray(result.rows)) throw new Error('Sense dades')
      const f = (result.footer || '').split('|')
      this.footer = [[f[0], 'MDM: ' + (result.mdm || '—'), f[1]], [f[2] || 'Trens: —', f[3] || 'Ind. Reg: —']].map(parts => parts.filter(Boolean).join(' · '))
      this.cancelTimers()
      this.state.rows = result.rows
      this.state.loading = false
      if (!this.picking) this.render()
    }).catch(() => fail('Consulta fallida · toca l’estació'))
    query(0)
  },

  cancelTimers() {
    if (this.retry != null) clearTimeout(this.retry)
    if (this.deadline != null) clearTimeout(this.deadline)
    this.retry = null
    this.deadline = null
  },

  build() {
    this.generation = 0
    this.picking = true
    this.widgets = []
    this.footer = []
    this.render()
  },

  onDestroy() {
    this.generation++
    this.cancelTimers()
    this.clear()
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
Set-Content (Join-Path $root 'page\index.js') $page -Encoding UTF8
Set-Content (Join-Path $root 'app-side\index.js') $side -Encoding UTF8
$manifestPath = Join-Path $root 'app.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
$manifest.app.version.code = 7
$manifest.app.version.name = '1.0.6'
[IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 30), (New-Object System.Text.UTF8Encoding($false)))
Write-Output 'MiralinL4 1.0.6 preparado'

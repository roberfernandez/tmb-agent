$root = 'C:\Users\Roberto\Documents\zeus-local\MiralinL4'
$page = @'
import { createWidget, deleteWidget, widget, align, setStatusBarVisible } from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
import { getDeviceInfo } from '@zos/device'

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
    this.add(widget.FILL_RECT, { x: 8, y: 8, w: W - 16, h: 38, color: HEADER })
    this.add(widget.TEXT, {
      x: 18, y: 8, w: W - 36, h: 38,
      text: this.state.station + ' ▾',
      text_size: 22, color: DARK,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    })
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
    const rows = this.state.rows.map(row => ({
      ...row, track: String(row.track || '').replace(/^Via\s+/i, '')
    }))
    this.add(widget.TEXT, {
      x: 65, y: H - 80, w: W - 130, h: 30, text: rows.length + ' files',
      text_size: 18, color: WHITE, align_h: align.CENTER_H, align_v: align.CENTER_V
    })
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
    const stripes = rows.map((row, i) => ({ start: i, end: i, type_id: 1 + i % 2 }))
    this.add(widget.SCROLL_LIST, {
      x: 40, y: 116, w: W - 80, h: H - 202, item_space: 2,
      item_config: styles, item_config_count: styles.length,
      data_array: rows, data_count: rows.length,
      data_type_config: stripes, data_type_config_count: stripes.length,
      item_enable_horizon_drag: false, snap_to_center: false
    })
  },

  load() {
    this.state.loading = true
    this.state.error = ''
    this.render()
    this.request({
      method: 'miralin.consultar',
      params: { station: this.state.station },
    }).then((result) => {
      if (!result || !Array.isArray(result.rows)) throw new Error('Sense dades')
      this.state.rows = result.rows
      this.state.loading = false
      this.render()
    }).catch(() => {
      this.state.loading = false
      this.state.error = 'Motor no connectat'
      this.render()
    })
  },

  onInit() {
    this.render()
    this.load()
  },

  onDestroy() {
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
      url: 'http://127.0.0.1:18766/board',
      method: 'GET',
    }).then((response) => {
      const body = typeof response.body === 'string'
        ? JSON.parse(response.body)
        : response.body
      if (!body || body.protocol !== 1 || !Array.isArray(body.rows)) {
        throw new Error('Resposta invalida')
      }
      res(null, {
        ok: true,
        station: body.station || (req.params && req.params.station) || 'La Pau',
        rows: body.rows,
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
Write-Output 'MiralinL4 preparado'

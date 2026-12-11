$root = 'C:\Users\Roberto\Documents\zeus-local\MiralinL4'
$page = @'
import { createWidget, widget, prop, align, setStatusBarVisible } from '@zos/ui'
import { onGesture, offGesture, GESTURE_UP, GESTURE_DOWN } from '@zos/interaction'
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
    offset: 0,
    loading: true,
    error: '',
  },

  widgets: [],

  clear() {
    this.widgets.forEach((item) => { try { item && item.remove() } catch (e) {} })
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
    const widths = [62, 72, 72, 180, 62]
    let x = 10
    cols.forEach((label, i) => {
      this.add(widget.TEXT, {
        x, y: 52, w: widths[i], h: 24,
        text: label, text_size: 14, color: GOLD,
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
    const rows = this.state.rows.slice(this.state.offset, this.state.offset + 4)
    rows.forEach((row, i) => {
      const y = 84 + i * 58
      this.add(widget.FILL_RECT, { x: 8, y: y - 2, w: W - 16, h: 54, color: i % 2 === 0 ? ROW_A : ROW_B })
      const values = [row.train, row.time, row.gap, row.station, row.track]
      let px = 10
      values.forEach((value, col) => {
        this.add(widget.TEXT, {
          x: px, y, w: widths[col], h: 42,
          text: String(value || '—'), text_size: col === 3 ? 17 : 23,
          color: DARK, align_h: align.CENTER_H, align_v: align.CENTER_V,
        })
        px += widths[col]
      })
    })
    this.add(widget.TEXT, {
      x: 25, y: H - 32, w: W - 50, h: 24,
      text: '▲ / ▼ tocar per desplaçar · dades reals',
      text_size: 11, color: WHITE,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    })
    this.add(widget.TEXT, {
      x: W - 48, y: 8, w: 36, h: 36,
      text: '▲', text_size: 20, color: DARK,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
      click_func: () => {
        this.state.offset = Math.max(0, this.state.offset - 1)
        this.render()
      },
    })
    this.add(widget.TEXT, {
      x: W - 48, y: H - 40, w: 36, h: 30,
      text: '▼', text_size: 20, color: WHITE,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
      click_func: () => {
        this.state.offset = Math.min(Math.max(0, this.state.rows.length - 4), this.state.offset + 1)
        this.render()
      },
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
      this.state.offset = 0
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
    onGesture(GESTURE_UP, () => {
      this.state.offset = Math.max(0, this.state.offset - 1)
      this.render()
    })
    onGesture(GESTURE_DOWN, () => {
      this.state.offset = Math.min(Math.max(0, this.state.rows.length - 4), this.state.offset + 1)
      this.render()
    })
  },

  onDestroy() {
    offGesture(GESTURE_UP)
    offGesture(GESTURE_DOWN)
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

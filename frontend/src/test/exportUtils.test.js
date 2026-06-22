import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { exportComparisonImage } from '../components/compare/exportUtils.js'

function mockCtx() {
  return {
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    fillStyle: '',
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() }))
  }
}

const CONTAINER_WIDTH = 800
const CONTAINER_HEIGHT = 400

describe('exportComparisonImage', () => {
  let clickSpy
  let getCtxSpy
  let toDataSpy
  let containerRectSpy

  beforeEach(() => {
    clickSpy = vi.fn()
    HTMLAnchorElement.prototype.click = clickSpy
    getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => mockCtx())
    toDataSpy = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,mock')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  function addCanvas(container, width, height, left = 0, top = 0) {
    const canvas = document.createElement('canvas')
    canvas.width = width * 2
    canvas.height = height * 2
    container.appendChild(canvas)
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left, top,
      right: left + width, bottom: top + height,
      width, height, x: left, y: top
    })
    return canvas
  }

  function makeContainer() {
    const div = document.createElement('div')
    vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0,
      right: CONTAINER_WIDTH, bottom: CONTAINER_HEIGHT,
      width: CONTAINER_WIDTH, height: CONTAINER_HEIGHT,
      x: 0, y: 0
    })
    return div
  }

  it('does nothing when container is null', () => {
    exportComparisonImage(null, 'svc1')
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('does nothing when container has no canvases', () => {
    const div = makeContainer()
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('does nothing when canvases have zero dimensions', () => {
    const div = makeContainer()
    const c = document.createElement('canvas')
    c.width = 0
    c.height = 0
    div.appendChild(c)
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('triggers download when 2 canvases exist', () => {
    const div = makeContainer()
    addCanvas(div, 400, 300, 24, 24)
    addCanvas(div, 400, 300, 430, 24)
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).toHaveBeenCalled()
  })

  it('triggers download when 4 canvases exist', () => {
    const div = makeContainer()
    addCanvas(div, 400, 300, 24, 24)
    addCanvas(div, 400, 40, 24, 340)
    addCanvas(div, 400, 300, 430, 24)
    addCanvas(div, 400, 40, 430, 340)
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).toHaveBeenCalled()
  })

  it('calls toDataURL on merged canvas with image/png', () => {
    const div = makeContainer()
    addCanvas(div, 400, 300, 24, 24)
    addCanvas(div, 400, 300, 430, 24)
    exportComparisonImage(div, 'svc1')
    const pngCalls = toDataSpy.mock.calls.filter(c => c[0] === 'image/png')
    expect(pngCalls.length).toBeGreaterThanOrEqual(1)
  })

  it('calls drawImage once per source canvas at different positions', () => {
    const div = makeContainer()
    addCanvas(div, 400, 300, 24, 24)
    addCanvas(div, 400, 300, 430, 24)

    const capturedCtxs = []
    getCtxSpy.mockImplementation(() => {
      const ctx = mockCtx()
      capturedCtxs.push(ctx)
      return ctx
    })

    exportComparisonImage(div, 'svc1')

    const mergedCtx = capturedCtxs[capturedCtxs.length - 1]
    expect(mergedCtx.drawImage).toHaveBeenCalledTimes(2)
    const [, x1, y1, w1, h1] = mergedCtx.drawImage.mock.calls[0]
    const [, x2, y2, w2, h2] = mergedCtx.drawImage.mock.calls[1]
    expect(x1).toBeGreaterThan(0)
    expect(y1).toBeGreaterThan(0)
    expect(w1).toBeGreaterThan(0)
    expect(h1).toBeGreaterThan(0)
    expect(x2).toBeGreaterThan(x1)
    expect(y2).toBe(y1)
    expect(w2).toBe(w1)
    expect(h2).toBe(h1)
  })

  it('creates merged canvas at 2x scale of container CSS dimensions', () => {
    const div = makeContainer()
    addCanvas(div, 400, 300, 24, 24)
    addCanvas(div, 400, 300, 430, 24)

    const recordedSizes = []
    const origDefine = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width')
    Object.defineProperty(HTMLCanvasElement.prototype, 'width', {
      configurable: true,
      set(v) {
        recordedSizes.push({ type: 'width', value: v })
        return origDefine.set ? origDefine.set.call(this, v) : undefined
      },
      get() { return origDefine.get ? origDefine.get.call(this) : 0 }
    })

    exportComparisonImage(div, 'svc1')

    Object.defineProperty(HTMLCanvasElement.prototype, 'width', origDefine)

    const widths = recordedSizes.filter(r => r.type === 'width').map(r => r.value)
    const maxWidth = Math.max(...widths)
    expect(maxWidth).toBe(CONTAINER_WIDTH * 2)
  })
})

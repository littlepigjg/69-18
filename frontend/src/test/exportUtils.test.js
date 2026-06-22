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

describe('exportComparisonImage', () => {
  let clickSpy
  let getCtxSpy
  let toDataSpy

  beforeEach(() => {
    clickSpy = vi.fn()
    HTMLAnchorElement.prototype.click = clickSpy
    getCtxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCtx())
    toDataSpy = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,mock')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  function addCanvas(container, width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    container.appendChild(canvas)
    return canvas
  }

  it('does nothing when container is null', () => {
    exportComparisonImage(null, 'svc1')
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('does nothing when container has no canvases', () => {
    const div = document.createElement('div')
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('does nothing when canvases have zero dimensions', () => {
    const div = document.createElement('div')
    const c = addCanvas(div, 0, 0)
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).not.toHaveBeenCalled()
  })

  it('triggers download when 2 canvases exist', () => {
    const div = document.createElement('div')
    addCanvas(div, 400, 300)
    addCanvas(div, 400, 300)
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).toHaveBeenCalled()
  })

  it('triggers download when 4 canvases exist', () => {
    const div = document.createElement('div')
    addCanvas(div, 400, 300)
    addCanvas(div, 400, 300)
    addCanvas(div, 400, 40)
    addCanvas(div, 400, 40)
    exportComparisonImage(div, 'svc1')
    expect(clickSpy).toHaveBeenCalled()
  })

  it('calls toDataURL on the merged canvas', () => {
    const div = document.createElement('div')
    addCanvas(div, 400, 300)
    addCanvas(div, 400, 300)
    exportComparisonImage(div, 'svc1')
    const pngCalls = toDataSpy.mock.calls.filter(c => c[0] === 'image/png')
    expect(pngCalls.length).toBeGreaterThanOrEqual(1)
  })

  it('calls drawImage for source canvases', () => {
    const div = document.createElement('div')
    addCanvas(div, 400, 300)
    addCanvas(div, 400, 300)
    exportComparisonImage(div, 'svc1')
    const allCtxCalls = getCtxSpy.mock.results.filter(r => r.type === 'return' && r.value)
    const mergedCtx = allCtxCalls[allCtxCalls.length - 1].value
    expect(mergedCtx.drawImage).toHaveBeenCalled()
  })
})

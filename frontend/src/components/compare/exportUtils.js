export function exportComparisonImage(containerEl, serviceId) {
  if (!containerEl) return

  const canvases = containerEl.querySelectorAll('canvas')
  if (canvases.length === 0) return

  const validCanvases = Array.from(canvases).filter(c => c.width > 0 && c.height > 0)
  if (validCanvases.length === 0) return

  const EXPORT_SCALE = 2
  const containerRect = containerEl.getBoundingClientRect()

  const cssWidth = containerRect.width
  const cssHeight = containerRect.height
  if (cssWidth <= 0 || cssHeight <= 0) return

  const totalWidth = Math.round(cssWidth * EXPORT_SCALE)
  const totalHeight = Math.round(cssHeight * EXPORT_SCALE)

  const mergedCanvas = document.createElement('canvas')
  mergedCanvas.width = totalWidth
  mergedCanvas.height = totalHeight
  const ctx = mergedCanvas.getContext('2d')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, totalWidth, totalHeight)

  const containerLeft = containerRect.left
  const containerTop = containerRect.top

  for (const sourceCanvas of validCanvases) {
    const r = sourceCanvas.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) continue

    const relativeX = r.left - containerLeft
    const relativeY = r.top - containerTop

    const targetX = relativeX * EXPORT_SCALE
    const targetY = relativeY * EXPORT_SCALE
    const targetW = r.width * EXPORT_SCALE
    const targetH = r.height * EXPORT_SCALE

    try {
      ctx.drawImage(sourceCanvas, targetX, targetY, targetW, targetH)
    } catch (e) {
      console.warn('Failed to draw canvas segment:', e)
    }
  }

  const link = document.createElement('a')
  link.download = `comparison-${serviceId}-${Date.now()}.png`
  link.href = mergedCanvas.toDataURL('image/png')
  link.click()
}

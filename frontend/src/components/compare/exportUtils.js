export function exportComparisonImage(containerEl, serviceId) {
  if (!containerEl) return

  const canvases = containerEl.querySelectorAll('canvas')
  if (canvases.length === 0) return

  const canvasArray = Array.from(canvases)

  const chartCanvases = canvasArray.filter(c => c.width > 0 && c.height > 0)
  if (chartCanvases.length === 0) return

  const gap = 16
  const dividerWidth = 6
  const padding = 24

  let leftWidth = 0
  let rightWidth = 0
  let leftHeight = 0
  let rightHeight = 0

  const halfCount = Math.ceil(chartCanvases.length / 2)
  for (let i = 0; i < chartCanvases.length; i++) {
    const c = chartCanvases[i]
    if (i < halfCount) {
      leftWidth = Math.max(leftWidth, c.width)
      leftHeight += c.height + gap
    } else {
      rightWidth = Math.max(rightWidth, c.width)
      rightHeight += c.height + gap
    }
  }

  leftHeight -= gap
  rightHeight -= gap

  const totalWidth = padding * 2 + leftWidth + dividerWidth + rightWidth
  const totalHeight = padding * 2 + Math.max(leftHeight, rightHeight)

  const mergedCanvas = document.createElement('canvas')
  mergedCanvas.width = totalWidth
  mergedCanvas.height = totalHeight
  const ctx = mergedCanvas.getContext('2d')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, totalWidth, totalHeight)

  let yOffset = padding
  for (let i = 0; i < halfCount && i < chartCanvases.length; i++) {
    const c = chartCanvases[i]
    ctx.drawImage(c, padding, yOffset, c.width, c.height)
    yOffset += c.height + gap
  }

  const dividerX = padding + leftWidth + dividerWidth / 2
  const gradient = ctx.createLinearGradient(dividerX, 0, dividerX, totalHeight)
  gradient.addColorStop(0, '#e5e7eb')
  gradient.addColorStop(0.5, '#9ca3af')
  gradient.addColorStop(1, '#e5e7eb')
  ctx.fillStyle = gradient
  ctx.fillRect(dividerX - 1.5, padding, 3, totalHeight - padding * 2)

  yOffset = padding
  for (let i = halfCount; i < chartCanvases.length; i++) {
    const c = chartCanvases[i]
    ctx.drawImage(c, padding + leftWidth + dividerWidth, yOffset, c.width, c.height)
    yOffset += c.height + gap
  }

  const link = document.createElement('a')
  link.download = `comparison-${serviceId}-${Date.now()}.png`
  link.href = mergedCanvas.toDataURL('image/png')
  link.click()
}

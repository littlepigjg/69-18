export function generateComparisonSummary(statsA, statsB, periodALabel, periodBLabel) {
  const parts = []

  if (!statsA.hasData || !statsB.hasData) {
    const missingPeriod = statsA.hasData ? periodBLabel : periodALabel
    return `${missingPeriod}数据不足，无法完成对比。可能原因：该时段内无监控数据。`
  }

  const availDiff = statsB.avgAvailability - statsA.avgAvailability
  if (Math.abs(availDiff) >= 0.01) {
    const direction = availDiff > 0 ? '提升' : '下降'
    parts.push(`${periodBLabel}可用率较${periodALabel}${direction}${Math.abs(availDiff).toFixed(2)}个百分点`)
  } else {
    parts.push(`${periodBLabel}可用率与${periodALabel}持平`)
  }

  const rtDiff = statsB.avgResponseTime - statsA.avgResponseTime
  if (Math.abs(rtDiff) >= 1) {
    const direction = rtDiff > 0 ? '增加' : '减少'
    parts.push(`响应时间${direction}${Math.abs(Math.round(rtDiff))}毫秒`)
  }

  const faultDiff = statsB.faultCount - statsA.faultCount
  if (faultDiff !== 0) {
    const direction = faultDiff > 0 ? '增加' : '减少'
    parts.push(`故障次数${direction}${Math.abs(faultDiff)}次`)
  }

  return parts.join('，') + '。'
}

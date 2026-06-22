export function buildComparisonLineData(periodData, label, primaryColor, secondaryColor) {
  const availabilityData = periodData.map(d => (d.checks > 0 ? d.availability : null))
  const responseData = periodData.map(d => (d.checks > 0 ? d.avgResponseTime : null))
  return {
    labels: periodData.map(d => d.timestamp),
    datasets: [
      {
        label: `${label} - 可用率 (%)`,
        data: availabilityData,
        borderColor: primaryColor,
        backgroundColor: primaryColor + '22',
        yAxisID: 'y',
        fill: true,
        tension: 0.3,
        pointRadius: 0,
        spanGaps: false,
        segment: {
          borderDash: (ctx) => {
            if (ctx.p0.parsed.y === null || ctx.p1.parsed.y === null) return [4, 4]
            return undefined
          }
        }
      },
      {
        label: `${label} - 响应时间 (ms)`,
        data: responseData,
        borderColor: secondaryColor,
        backgroundColor: 'transparent',
        yAxisID: 'y1',
        borderDash: [4, 4],
        pointRadius: 0,
        spanGaps: false,
        segment: {
          borderDash: (ctx) => {
            if (ctx.p0.parsed.y === null || ctx.p1.parsed.y === null) return [6, 3]
            return [4, 4]
          }
        }
      }
    ]
  }
}

export const comparisonLineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top', labels: { font: { size: 11 } } },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          if (ctx.parsed.y === null) return `${ctx.dataset.label}: 无数据`
          return `${ctx.dataset.label}: ${typeof ctx.parsed.y === 'number' ? ctx.parsed.y.toFixed(1) : ctx.parsed.y}`
        }
      }
    }
  },
  scales: {
    y: {
      type: 'linear', position: 'left', min: 0, max: 100,
      title: { display: true, text: '可用率 %', font: { size: 11 } }
    },
    y1: {
      type: 'linear', position: 'right',
      grid: { drawOnChartArea: false },
      title: { display: true, text: '响应 ms', font: { size: 11 } }
    },
    x: {
      ticks: { maxTicksLimit: 8, font: { size: 10 } }
    }
  }
}

export function buildMiniBarData(periodData, getAvailabilityColor) {
  return {
    labels: periodData.map(d => d.timestamp),
    datasets: [{
      data: periodData.map(d => d.checks > 0 ? 1 : 0),
      backgroundColor: periodData.map(d => d.checks > 0 ? getAvailabilityColor(d.availability, true) : '#e5e7eb'),
      barPercentage: 1,
      categoryPercentage: 1,
      borderWidth: 0
    }]
  }
}

export const miniBarOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { enabled: false } },
  scales: {
    x: { display: false },
    y: { display: false, max: 1 }
  }
}

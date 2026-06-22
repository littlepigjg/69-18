import React from 'react'
import { Line, Bar } from 'react-chartjs-2'
import { buildComparisonLineData, comparisonLineOptions, buildMiniBarData, miniBarOptions } from './chartData.js'
import { COMPARISON_COLORS } from './constants.js'
import { getAvailabilityColor } from '../../lib/constants.js'

export default function SideBySideCharts({ dataA, dataB, periodALabel, periodBLabel }) {
  const { periodA, periodB } = COMPARISON_COLORS

  const lineDataA = buildComparisonLineData(dataA, '时段A', periodA.primary, periodA.secondary)
  const lineDataB = buildComparisonLineData(dataB, '时段B', periodB.primary, periodB.secondary)

  const chartOptionsA = {
    ...comparisonLineOptions,
    plugins: {
      ...comparisonLineOptions.plugins,
      title: { display: true, text: `时段A: ${periodALabel}`, font: { size: 13, weight: 600 } }
    }
  }
  const chartOptionsB = {
    ...comparisonLineOptions,
    plugins: {
      ...comparisonLineOptions.plugins,
      title: { display: true, text: `时段B: ${periodBLabel}`, font: { size: 13, weight: 600 } }
    }
  }

  const barDataA = buildMiniBarData(dataA, getAvailabilityColor)
  const barDataB = buildMiniBarData(dataB, getAvailabilityColor)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 0, minHeight: 300 }}>
      <div>
        <div style={{ height: 260 }}>
          <Line data={lineDataA} options={chartOptionsA} />
        </div>
        <div style={{ height: 32 }}>
          <Bar data={barDataA} options={miniBarOptions} />
        </div>
      </div>

      <div style={{
        width: 3,
        background: 'linear-gradient(to bottom, #e5e7eb, #9ca3af, #e5e7eb)',
        margin: '10px 4px',
        borderRadius: 2
      }} />

      <div>
        <div style={{ height: 260 }}>
          <Line data={lineDataB} options={chartOptionsB} />
        </div>
        <div style={{ height: 32 }}>
          <Bar data={barDataB} options={miniBarOptions} />
        </div>
      </div>
    </div>
  )
}

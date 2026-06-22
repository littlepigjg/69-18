import React from 'react'
import MetricCard from './MetricCard.jsx'

export default function ComparisonMetrics({ statsA, statsB, viewMode }) {
  const availDiff = statsB.avgAvailability - statsA.avgAvailability
  const availPctChange = statsA.avgAvailability > 0
    ? (availDiff / statsA.avgAvailability) * 100
    : 0

  const rtDiff = statsB.avgResponseTime - statsA.avgResponseTime
  const rtPctChange = statsA.avgResponseTime > 0
    ? (rtDiff / statsA.avgResponseTime) * 100
    : 0

  const faultDiff = statsB.faultCount - statsA.faultCount
  const faultPctChange = statsA.faultCount > 0
    ? (faultDiff / statsA.faultCount) * 100
    : (faultDiff > 0 ? 100 : 0)

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: 12,
      marginTop: 16,
      marginBottom: 12
    }}>
      <MetricCard
        label="平均可用率"
        valueA={statsA.avgAvailability}
        valueB={statsB.avgAvailability}
        diff={availDiff}
        pctChange={availPctChange}
        unit="%"
        viewMode={viewMode}
        hasDataA={statsA.hasData}
        hasDataB={statsB.hasData}
        invertColor
      />
      <MetricCard
        label="平均响应时间"
        valueA={statsA.avgResponseTime}
        valueB={statsB.avgResponseTime}
        diff={rtDiff}
        pctChange={rtPctChange}
        unit="ms"
        viewMode={viewMode}
        hasDataA={statsA.hasData}
        hasDataB={statsB.hasData}
      />
      <MetricCard
        label="故障次数"
        valueA={statsA.faultCount}
        valueB={statsB.faultCount}
        diff={faultDiff}
        pctChange={faultPctChange}
        unit="次"
        viewMode={viewMode}
        hasDataA={statsA.hasData}
        hasDataB={statsB.hasData}
        invertColor
      />
    </div>
  )
}

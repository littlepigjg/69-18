import React from 'react'

export default function MetricCard({ label, valueA, valueB, diff, pctChange, unit, viewMode, hasDataA, hasDataB, invertColor = false }) {
  const isSignificant = Math.abs(pctChange) > 10
  const positive = diff > 0

  const diffColor = (() => {
    if (!hasDataA || !hasDataB) return '#9ca3af'
    if (!isSignificant) return '#6b7280'
    if (invertColor) return positive ? '#dc2626' : '#059669'
    return positive ? '#dc2626' : '#059669'
  })()

  const diffDisplay = (() => {
    if (!hasDataA || !hasDataB) return '数据不足'
    const sign = diff > 0 ? '+' : ''
    if (viewMode === 'relative') {
      return `${sign}${pctChange.toFixed(1)}%`
    }
    return `${sign}${typeof diff === 'number' && diff % 1 !== 0 ? diff.toFixed(1) : diff}${unit}`
  })()

  const arrowSymbol = (() => {
    if (!hasDataA || !hasDataB || Math.abs(diff) < 0.01) return ''
    if (!isSignificant) return ''
    return diff > 0 ? ' ↑' : ' ↓'
  })()

  const formatValue = (v) => {
    if (typeof v !== 'number') return v
    return v % 1 !== 0 ? v.toFixed(1) : v
  }

  return (
    <div style={{
      background: '#f9fafb',
      padding: 14,
      borderRadius: 10,
      border: isSignificant ? `2px solid ${diffColor}33` : '2px solid transparent'
    }}>
      <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>{label}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 2 }}>时段A</div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>
            {hasDataA ? `${formatValue(valueA)}${unit}` : '—'}
          </div>
        </div>
        <div style={{ textAlign: 'center', flex: 1.2 }}>
          <div style={{ fontSize: 11, color: diffColor, fontWeight: isSignificant ? 700 : 500 }}>
            {diffDisplay}{arrowSymbol}
          </div>
        </div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 2 }}>时段B</div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>
            {hasDataB ? `${formatValue(valueB)}${unit}` : '—'}
          </div>
        </div>
      </div>
    </div>
  )
}

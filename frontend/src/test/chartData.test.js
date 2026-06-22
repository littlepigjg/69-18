import { describe, it, expect } from 'vitest'
import { buildComparisonLineData, comparisonLineOptions, buildMiniBarData } from '../components/compare/chartData.js'

describe('buildComparisonLineData', () => {
  const sampleData = [
    { timestamp: '2025-01-01 00:00', availability: 99.5, avgResponseTime: 100, checks: 12 },
    { timestamp: '2025-01-01 00:05', availability: 98.0, avgResponseTime: 150, checks: 10 },
    { timestamp: '2025-01-01 00:10', availability: 0, avgResponseTime: 0, checks: 0 }
  ]

  it('builds correct number of data points', () => {
    const result = buildComparisonLineData(sampleData, '时段A', '#6366f1', '#818cf8')
    expect(result.labels).toHaveLength(3)
    expect(result.datasets[0].data).toHaveLength(3)
    expect(result.datasets[1].data).toHaveLength(3)
  })

  it('maps availability data correctly', () => {
    const result = buildComparisonLineData(sampleData, '时段A', '#6366f1', '#818cf8')
    expect(result.datasets[0].data[0]).toBe(99.5)
    expect(result.datasets[0].data[1]).toBe(98.0)
    expect(result.datasets[0].data[2]).toBeNull()
  })

  it('maps response time data correctly', () => {
    const result = buildComparisonLineData(sampleData, '时段A', '#6366f1', '#818cf8')
    expect(result.datasets[1].data[0]).toBe(100)
    expect(result.datasets[1].data[1]).toBe(150)
    expect(result.datasets[1].data[2]).toBeNull()
  })

  it('sets null for missing data (checks=0)', () => {
    const result = buildComparisonLineData(sampleData, '时段A', '#6366f1', '#818cf8')
    expect(result.datasets[0].data[2]).toBeNull()
    expect(result.datasets[1].data[2]).toBeNull()
  })

  it('includes label in dataset names', () => {
    const result = buildComparisonLineData(sampleData, '时段B', '#f59e0b', '#fbbf24')
    expect(result.datasets[0].label).toContain('时段B')
    expect(result.datasets[1].label).toContain('时段B')
  })

  it('uses provided colors', () => {
    const result = buildComparisonLineData(sampleData, 'A', '#ff0000', '#00ff00')
    expect(result.datasets[0].borderColor).toBe('#ff0000')
    expect(result.datasets[1].borderColor).toBe('#00ff00')
  })

  it('handles empty data', () => {
    const result = buildComparisonLineData([], '空', '#000', '#111')
    expect(result.labels).toHaveLength(0)
    expect(result.datasets[0].data).toHaveLength(0)
  })
})

describe('comparisonLineOptions', () => {
  it('has correct y-axis range for availability', () => {
    expect(comparisonLineOptions.scales.y.min).toBe(0)
    expect(comparisonLineOptions.scales.y.max).toBe(100)
  })

  it('has right-side y1 axis for response time', () => {
    expect(comparisonLineOptions.scales.y1.position).toBe('right')
  })

  it('has interaction mode index', () => {
    expect(comparisonLineOptions.interaction.mode).toBe('index')
  })
})

describe('buildMiniBarData', () => {
  const sampleData = [
    { timestamp: 't1', availability: 99.5, avgResponseTime: 100, checks: 12 },
    { timestamp: 't2', availability: 0, avgResponseTime: 0, checks: 0 }
  ]

  const mockGetColor = (avail, hasData) => hasData ? '#10b981' : '#e5e7eb'

  it('builds bar data with correct length', () => {
    const result = buildMiniBarData(sampleData, mockGetColor)
    expect(result.labels).toHaveLength(2)
    expect(result.datasets[0].data).toHaveLength(2)
  })

  it('returns 1 for data with checks, 0 for no checks', () => {
    const result = buildMiniBarData(sampleData, mockGetColor)
    expect(result.datasets[0].data[0]).toBe(1)
    expect(result.datasets[0].data[1]).toBe(0)
  })

  it('uses provided color function', () => {
    const result = buildMiniBarData(sampleData, mockGetColor)
    expect(result.datasets[0].backgroundColor[0]).toBe('#10b981')
    expect(result.datasets[0].backgroundColor[1]).toBe('#e5e7eb')
  })
})

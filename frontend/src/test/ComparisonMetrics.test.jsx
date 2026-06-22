import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import ComparisonMetrics from '../components/compare/ComparisonMetrics.jsx'

const makeStats = (overrides = {}) => ({
  avgAvailability: 99.5,
  avgResponseTime: 100,
  totalChecks: 288,
  faultCount: 1,
  hasData: true,
  ...overrides
})

describe('ComparisonMetrics', () => {
  it('renders three metric cards', () => {
    render(<ComparisonMetrics statsA={makeStats()} statsB={makeStats()} viewMode="absolute" />)
    expect(screen.getByText('平均可用率')).toBeTruthy()
    expect(screen.getByText('平均响应时间')).toBeTruthy()
    expect(screen.getByText('故障次数')).toBeTruthy()
  })

  it('shows dash when hasData is false', () => {
    const statsA = makeStats({ hasData: false })
    const statsB = makeStats()
    render(<ComparisonMetrics statsA={statsA} statsB={statsB} viewMode="absolute" />)
    const dashes = screen.getAllByText('—')
    expect(dashes.length).toBeGreaterThanOrEqual(1)
  })

  it('shows data不足 when no data', () => {
    const statsA = makeStats({ hasData: false })
    const statsB = makeStats()
    render(<ComparisonMetrics statsA={statsA} statsB={statsB} viewMode="absolute" />)
    expect(screen.getAllByText('数据不足').length).toBeGreaterThanOrEqual(1)
  })

  it('shows correct availability values in absolute mode', () => {
    const statsA = makeStats({ avgAvailability: 99.0 })
    const statsB = makeStats({ avgAvailability: 99.5 })
    render(<ComparisonMetrics statsA={statsA} statsB={statsB} viewMode="absolute" />)
    expect(screen.getByText('99%')).toBeTruthy()
    expect(screen.getByText('99.5%')).toBeTruthy()
  })

  it('shows percentage change in relative mode', () => {
    const statsA = makeStats({ avgAvailability: 99.0, avgResponseTime: 100, faultCount: 2 })
    const statsB = makeStats({ avgAvailability: 99.5, avgResponseTime: 150, faultCount: 3 })
    render(<ComparisonMetrics statsA={statsA} statsB={statsB} viewMode="relative" />)
    const availPct = ((99.5 - 99.0) / 99.0 * 100).toFixed(1)
    expect(screen.getByText(`+${availPct}%`)).toBeTruthy()
  })

  it('shows response time percentage change correctly in relative mode', () => {
    const statsA = makeStats({ avgAvailability: 99.0, avgResponseTime: 100, faultCount: 1 })
    const statsB = makeStats({ avgAvailability: 99.5, avgResponseTime: 150, faultCount: 2 })
    render(<ComparisonMetrics statsA={statsA} statsB={statsB} viewMode="relative" />)
    const rtPct = ((150 - 100) / 100 * 100).toFixed(1)
    expect(screen.getByText((content) => content.includes(`+${rtPct}%`))).toBeTruthy()
  })

  it('shows arrow for significant changes (>10%)', () => {
    const statsA = makeStats({ avgResponseTime: 100, faultCount: 0 })
    const statsB = makeStats({ avgResponseTime: 200, faultCount: 5 })
    const { container } = render(<ComparisonMetrics statsA={statsA} statsB={statsB} viewMode="absolute" />)
    const arrows = container.querySelectorAll('div')
    const arrowTexts = Array.from(arrows).filter(el => el.textContent.includes('↑') || el.textContent.includes('↓'))
    expect(arrowTexts.length).toBeGreaterThan(0)
  })

  it('shows fault count difference in absolute mode', () => {
    const statsA = makeStats({ faultCount: 2 })
    const statsB = makeStats({ faultCount: 5 })
    render(<ComparisonMetrics statsA={statsA} statsB={statsB} viewMode="absolute" />)
    expect(screen.getByText('2次')).toBeTruthy()
    expect(screen.getByText('5次')).toBeTruthy()
  })
})
